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

type SoundBank = Map<KeySoundType, Promise<AudioBuffer | null>>;

let settings: SoundSettings = loadSettings();

let context: AudioContext | null = null;
let master: GainNode | null = null;
const banks = new Map<SoundProfile, SoundBank>();

let activeVoices = 0;
let quack: Promise<AudioBuffer | null> | undefined;
let lastTypo = -Infinity;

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
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -4;
      compressor.knee.value = 3;
      compressor.ratio.value = 12;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.08;
      master.connect(compressor).connect(context.destination);
      quack = loadSample(context, "/sounds/quack.wav");
    } catch {
      context = null;
      return;
    }
  }
  ensureProfile(settings.profile);
  if (context.state === "suspended") {
    try {
      await context.resume();
    } catch {
      // Blocked by the browser — stays silent until the next gesture.
    }
  }
  SOUND_PROFILES.forEach(ensureProfile);
  await Promise.all(Array.from(banks.values(), bank => Promise.all(bank.values())));
}

async function loadSample(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  try {
    const response = await fetch(url);
    if (response.ok) return await ctx.decodeAudioData(await response.arrayBuffer());
  } catch {
    // A missing or undecodable sample should never interrupt typing.
  }
  return null;
}

function ensureProfile(profile: SoundProfile) {
  if (!context || banks.has(profile)) return;
  const bank: SoundBank = new Map();
  for (const type of Object.keys(FILE_FOR_KEY) as KeySoundType[]) {
    const file = profile === "creamy" && type === "letter" ? "linear" : FILE_FOR_KEY[type];
    bank.set(type, loadSample(context, `/sounds/${PROFILE_DIRS[profile]}/${file}.wav`));
  }
  banks.set(profile, bank);
}

export function playKey(type: KeySoundType): void {
  if (!settings.enabled || !settings.volume || !context) return;
  const profile = settings.profile;
  const rate = profile === "creamy" && type === "letter" ? 0.96 + Math.random() * 0.08 : 1;
  const start = performance.now();
  void banks.get(profile)?.get(type)?.then((sample) => {
    if (performance.now() - start < 300 && profile === settings.profile) {
      playSample(sample, rate);
    }
  });
}

export function playTypo(): void {
  if (!settings.enabled || !settings.volume || !quack) return;
  const start = performance.now();
  void quack.then((sample) => {
    const now = performance.now();
    if (now - start > 300 || now - lastTypo < 105) return;
    lastTypo = now;
    playSample(sample);
  });
}

function playSample(buffer: AudioBuffer | null | undefined, rate = 1): void {
  if (!settings.enabled || settings.volume <= 0) return;
  if (!context || context.state !== "running" || !master) return;
  if (activeVoices >= MAX_VOICES) return;

  if (!buffer) return;

  try {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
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
export function primeAudioOnFirstGesture() {
  if (typeof window === "undefined") return;
  const onGesture = () => {
    window.removeEventListener("pointerdown", onGesture);
    window.removeEventListener("keydown", onGesture);
    void ensureAudio();
  };
  window.addEventListener("pointerdown", onGesture);
  window.addEventListener("keydown", onGesture);
  return () => {
    window.removeEventListener("pointerdown", onGesture);
    window.removeEventListener("keydown", onGesture);
  };
}
