import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useSoundSettings } from "@/hooks/useSoundSettings";
import { SOUND_PROFILES, type SoundProfile } from "@/lib/sound";

interface SoundSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PROFILE_LABELS: Record<SoundProfile, string> = {
  creamy: "creamy",
  thocky: "thocky",
  "soft-pop": "soft pop",
};

/** Compact sound settings: on/off, volume and profile. */
export default function SoundSettings({
  open,
  onOpenChange,
}: SoundSettingsProps) {
  const { settings, update } = useSoundSettings();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Sound</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-muted-foreground">sound</span>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={settings.enabled ? "on" : "off"}
              onValueChange={(value) => {
                if (value) update({ enabled: value === "on" });
              }}
              aria-label="Sound on or off"
            >
              <ToggleGroupItem value="on">on</ToggleGroupItem>
              <ToggleGroupItem value="off">off</ToggleGroupItem>
            </ToggleGroup>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">volume</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(settings.volume * 100)}
              onChange={(event) =>
                update({ volume: Number(event.target.value) / 100 })
              }
              aria-label="Volume percent"
              className="h-1 flex-1 cursor-pointer accent-sky-400"
            />
            <span className="w-10 text-right font-mono text-xs text-foreground tabular-nums">
              {Math.round(settings.volume * 100)}%
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-muted-foreground">profile</span>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={settings.profile}
              onValueChange={(value) => {
                if (value) update({ profile: value as SoundProfile });
              }}
              aria-label="Sound profile"
            >
              {SOUND_PROFILES.map((profile) => (
                <ToggleGroupItem key={profile} value={profile}>
                  {PROFILE_LABELS[profile]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
