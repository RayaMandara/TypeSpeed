import { cn } from "cn";
import type { LiveStats } from "@/types/typing";

interface TypingStatsProps {
  stats: LiveStats;
  running: boolean;
}

interface StatProps {
  label: string;
  value: string;
  className?: string;
}

function Stat({ label, value, className }: StatProps) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
        {label}
      </span>
      <span
        className={cn(
          "font-mono text-xl tabular-nums",
          className ?? "text-foreground",
        )}
      >
        {value}
      </span>
    </div>
  );
}

/** Live statistics shown while the test is idle or running. */
export default function TypingStats({ stats, running }: TypingStatsProps) {
  const hasTyped = stats.correct + stats.incorrect > 0;

  const timeClassName = !running
    ? "text-foreground"
    : stats.remainingSeconds <= 5
      ? "text-red-400"
      : "text-sky-400";

  return (
    <div
      className="flex flex-wrap items-start justify-center gap-x-7 gap-y-4 sm:gap-x-10"
      aria-live="polite"
      aria-label="Live statistics"
    >
      <Stat label="wpm" value={String(stats.wpm)} className="text-sky-400" />
      <Stat label="raw" value={String(stats.rawWpm)} />
      <Stat
        label="acc"
        value={hasTyped ? `${stats.accuracy.toFixed(1)}%` : "–"}
      />
      <Stat label="correct" value={String(stats.correct)} />
      <Stat label="incorrect" value={String(stats.incorrect)} />
      <Stat label="time" value={String(stats.remainingSeconds)} className={timeClassName} />
    </div>
  );
}
