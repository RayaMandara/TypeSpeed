/**
 * Creamy mechanical-keyboard sound engine.
 *
 * Plays real recorded keystroke samples (see public/sounds/ATTRIBUTION.md
 * for sources and licenses) through a single shared AudioContext.
 *
 * - One AudioContext + one master gain, created only after the first user
 *   gesture (autoplay policy) and reused for every keystroke.
 * - Local WAV samples per profile/key-type, decoded once and cached.
 * - Volume lives on the master gain so OFF/mute is instant.
 * - Missing assets or a suspended context degrade to silence, never errors.
 */

export type SoundProfile = "creamy" | "thocky" | "soft-pop";
export type KeySoundType = "letter" | "space" | "enter" | "backspace" | "modifier";

export interface SoundSettings {
  enabled: boolean;
  /** 0–1 */
  volume: number;
  profile: SoundProfile;
}

export const SOUND_PROFILES: readonly SoundProfile[] = [
  "creamy",
  "thocky",
  "soft-pop",
];

/** Profile id -> directory of recorded samples. */
const PROFILE_DIRS: Record<SoundProfile, string> = {
  creamy: "creamy",
  thocky: "thocky",
  "soft-pop": "poppy",
};

/**
 * Key type -> recorded sample. Dedicated modifier recordings were not
 * available, so modifiers reuse a real keystroke sample (per spec).
 */
const FILE_FOR_KEY: Record<KeySoundType, string> = {
  letter: "key-press",
  space: "spacebar",
  enter: "enter",
  backspace: "backspace",
  modifier: "key-press",
};

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  enabled: true,
  volume: 1,
  profile: "creamy",
};

// v2: fresh defaults on purpose — volume is now full (1.0) by default.
const SETTINGS_KEY = "typespeed.sound.v2";
/** Cap on simultaneous voices so rapid typing never turns into noise. */
const MAX_VOICES = 10;

type SoundBank = Partial<Record<KeySoundType, AudioBuffer>>;

let settings: SoundSettings = loadSettings();

let context: AudioContext | null = null;
let master: GainNode | null = null;
const banks = new Map<SoundProfile, SoundBank>();
const loading = new Map<SoundProfile, Promise<void>>();
let activeVoices = 0;

function isValidProfile(value: unknown): value is SoundProfile {
  return value === "creamy" || value === "thocky" || value === "soft-pop";
}

function loadSettings(): SoundSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SOUND_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return { ...DEFAULT_SOUND_SETTINGS };
    }
    const candidate = parsed as Partial<SoundSettings>;
    return {
      enabled:
        typeof candidate.enabled === "boolean"
          ? candidate.enabled
          : DEFAULT_SOUND_SETTINGS.enabled,
      volume:
        typeof candidate.volume === "number" &&
        Number.isFinite(candidate.volume) &&
        candidate.volume >= 0 &&
        candidate.volume <= 1
          ? candidate.volume
          : DEFAULT_SOUND_SETTINGS.volume,
      profile: isValidProfile(candidate.profile)
        ? candidate.profile
        : DEFAULT_SOUND_SETTINGS.profile,
    };
  } catch {
    return { ...DEFAULT_SOUND_SETTINGS };
  }
}

function persistSettings(): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage unavailable — settings still work for this session.
  }
}

export function getSoundSettings(): SoundSettings {
  return settings;
}

/** Applies a settings patch, persists it, and updates playback instantly. */
export function updateSoundSettings(patch: Partial<SoundSettings>): SoundSettings {
  settings = { ...settings, ...patch };
  persistSettings();
  applyMasterGain();
  if (settings.enabled) void ensureProfile(settings.profile);
  return settings;
}

function applyMasterGain(): void {
  if (master && context) {
    master.gain.value = settings.enabled ? settings.volume : 0;
  }
}

/** Maps a KeyboardEvent.code to its sound category. */
export function keyTypeForCode(code: string): KeySoundType | null {
  if (code === "Space") return "space";
  if (code === "Enter" || code === "NumpadEnter") return "enter";
  if (code === "Backspace") return "backspace";
  if (
    code.startsWith("Control") ||
    code.startsWith("Shift") ||
    code.startsWith("Alt") ||
    code.startsWith("Meta") ||
    code === "CapsLock" ||
    code === "Tab"
  ) {
    return "modifier";
  }
  if (
    code.startsWith("Key") ||
    code.startsWith("Digit") ||
    code.startsWith("Numpad")
  ) {
    return "letter";
  }
  // Punctuation and symbol rows.
  if (
    [
      "Backquote",
      "Minus",
      "Equal",
      "BracketLeft",
      "BracketRight",
      "Backslash",
      "Semicolon",
      "Quote",
      "Comma",
      "Period",
      "Slash",
    ].includes(code)
  ) {
    return "letter";
  }
  return null;
}

/** Creates/resumes the shared AudioContext on the first user gesture. */
export async function ensureAudio(): Promise<void> {
  if (!context) {
    try {
      const Ctor =
        window.AudioContext ??
        (window as typeof window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = settings.enabled ? settings.volume : 0;
      master.connect(context.destination);
    } catch {
      context = null;
      return;
    }
  }
  if (context.state === "suspended") {
    try {
      await context.resume();
    } catch {
      // Blocked by the browser — stays silent until the next gesture.
    }
  }
  // Preload every profile up-front: local files, one fetch burst, and
  // switching profiles later never leaves a keystroke silent.
  await Promise.all(SOUND_PROFILES.map((profile) => ensureProfile(profile)));
}

async function ensureProfile(profile: SoundProfile): Promise<void> {
  if (banks.has(profile) || loading.has(profile) || !context) return;

  const promise = (async () => {
    const bank: SoundBank = {};
    const types: KeySoundType[] = [
      "letter",
      "space",
      "enter",
      "backspace",
      "modifier",
    ];
    await Promise.all(
      types.map(async (type) => {
        try {
          const response = await fetch(
            `/sounds/${PROFILE_DIRS[profile]}/${FILE_FOR_KEY[type]}.wav`,
          );
          if (!response.ok) return;
          const bytes = await response.arrayBuffer();
          bank[type] = await context!.decodeAudioData(bytes);
        } catch {
          // Missing or undecodable sample — that key stays silent.
        }
      }),
    );
    banks.set(profile, bank);
    loading.delete(profile);
  })();

  loading.set(profile, promise);
  await promise;
}

/**
 * Plays one keystroke sample. Safe to call on every keydown: it no-ops when
 * sound is off, the context is not ready, the bank is missing, or the voice
 * cap is reached.
 */
export function playKey(type: KeySoundType): void {
  if (!settings.enabled || settings.volume <= 0) return;
  if (!context || context.state !== "running" || !master) return;
  if (activeVoices >= MAX_VOICES) return;

  const buffer = banks.get(settings.profile)?.[type];
  if (!buffer) return;

  try {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(master);
    activeVoices += 1;
    source.onended = () => {
      activeVoices -= 1;
    };
    source.start();
  } catch {
    activeVoices = Math.max(0, activeVoices - 1);
  }
}

/** Preloads the active profile once the user interacts for the first time. */
export function primeAudioOnFirstGesture(): void {
  if (typeof window === "undefined") return;
  const onGesture = () => {
    window.removeEventListener("pointerdown", onGesture);
    window.removeEventListener("keydown", onGesture);
    void ensureAudio();
  };
  window.addEventListener("pointerdown", onGesture);
  window.addEventListener("keydown", onGesture);
}
