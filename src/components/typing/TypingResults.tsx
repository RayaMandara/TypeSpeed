import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TestResult } from "@/types/typing";

interface TypingResultsProps {
  result: TestResult;
  onRestart: () => void;
}

interface ResultStatProps {
  label: string;
  value: string;
}

function ResultStat({ label, value }: ResultStatProps) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="font-mono text-xl tabular-nums text-foreground sm:text-2xl">
        {value}
      </span>
      <span className="text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
        {label}
      </span>
    </div>
  );
}

/** Final scoreboard shown once a test completes. */
export default function TypingResults({ result, onRestart }: TypingResultsProps) {
  return (
    <div className="flex flex-col items-center gap-8 text-center">
      <div className="flex flex-col items-center gap-2">
        <span className="font-mono text-7xl leading-none font-medium tabular-nums text-sky-400 sm:text-8xl">
          {result.wpm}
        </span>
        <span className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
          wpm
        </span>
      </div>

      <div className="flex flex-wrap items-start justify-center gap-x-8 gap-y-5 sm:gap-x-12">
        <ResultStat label="raw" value={String(result.rawWpm)} />
        <ResultStat label="accuracy" value={`${result.accuracy.toFixed(1)}%`} />
        <ResultStat label="correct" value={String(result.correct)} />
        <ResultStat label="incorrect" value={String(result.incorrect)} />
        <ResultStat label="duration" value={`${result.durationSec}s`} />
      </div>

      <div className="flex flex-col items-center gap-3">
        <Button variant="outline" size="lg" onClick={onRestart} className="gap-2">
          <RotateCcw className="size-3.5" />
          restart
          <span className="ml-1 rounded border border-border px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
            tab + enter
          </span>
        </Button>
        <p className="text-[11px] text-muted-foreground/70">esc — reset</p>
      </div>
    </div>
  );
}
