import { useCallback, useState } from "react";
import {
  getSoundSettings,
  updateSoundSettings,
  type SoundSettings,
} from "@/lib/sound";

export interface UseSoundSettingsResult {
  settings: SoundSettings;
  update: (patch: Partial<SoundSettings>) => void;
}

/**
 * Sound preferences (on/off, volume, profile), persisted to LocalStorage.
 * The audio module owns the authoritative values; this hook mirrors them
 * for rendering.
 */
export function useSoundSettings(): UseSoundSettingsResult {
  const [settings, setSettings] = useState<SoundSettings>(getSoundSettings);

  const update = useCallback((patch: Partial<SoundSettings>) => {
    setSettings(updateSoundSettings(patch));
  }, []);

  return { settings, update };
}
