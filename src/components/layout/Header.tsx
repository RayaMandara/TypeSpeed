import { History, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  TEST_LANGUAGES,
  TEST_MODES,
  type TestLanguage,
  type TestMode,
} from "@/types/typing";

interface HeaderProps {
  mode: TestMode;
  language: TestLanguage;
  onModeChange: (mode: TestMode) => void;
  onLanguageChange: (language: TestLanguage) => void;
  onRestart: () => void;
  onOpenHistory: () => void;
  onOpenSound: () => void;
}

const LANGUAGE_LABELS: Record<TestLanguage, string> = {
  en: "EN",
  id: "ID",
};

export default function Header({
  mode,
  language,
  onModeChange,
  onLanguageChange,
  onRestart,
  onOpenHistory,
  onOpenSound,
}: HeaderProps) {
  return (
    <header className="w-full">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 sm:flex-nowrap sm:px-6 sm:py-5">
        <span className="font-mono text-sm font-semibold tracking-tight select-none">
          Sam<span className="text-sky-400">TypeShii</span>
        </span>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5 gap-y-1.5 sm:gap-2">
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={String(mode)}
            onValueChange={(value) => {
              if (value) onModeChange(Number(value) as TestMode);
            }}
            aria-label="Test duration"
          >
            {TEST_MODES.map((testMode) => (
              <ToggleGroupItem
                key={testMode}
                value={String(testMode)}
                // Keep keyboard focus where it was so clicking a mode never
                // steals keystrokes from the typing area.
                onMouseDown={(event) => event.preventDefault()}
              >
                {testMode}s
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={language}
            onValueChange={(value) => {
              if (value) onLanguageChange(value as TestLanguage);
            }}
            aria-label="Passage language"
          >
            {TEST_LANGUAGES.map((testLanguage) => (
              <ToggleGroupItem
                key={testLanguage}
                value={testLanguage}
                onMouseDown={(event) => event.preventDefault()}
                aria-label={
                  testLanguage === "en" ? "English" : "Bahasa Indonesia"
                }
              >
                {LANGUAGE_LABELS[testLanguage]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onRestart}
            aria-label="Restart test"
            title="restart — tab + enter"
          >
            <RotateCcw />
          </Button>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onOpenSound}
            aria-label="Sound settings"
            title="sound"
          >
            <Volume2 />
          </Button>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onOpenHistory}
            aria-label="Open history"
            title="history"
          >
            <History />
          </Button>
        </div>
      </div>
    </header>
  );
}
