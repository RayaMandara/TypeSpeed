interface TypingTimerProps {
  /** 0–100 — how much of the test duration has elapsed. */
  progressPercent: number;
}

/** Thin progress line visualizing the remaining test time. */
export default function TypingTimer({ progressPercent }: TypingTimerProps) {
  const rounded = Math.round(progressPercent);

  return (
    <div
      role="progressbar"
      aria-label="Test time progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={rounded}
      className="h-0.5 w-full overflow-hidden bg-muted"
    >
      <div
        className="h-full bg-sky-400 transition-[width] duration-150 ease-linear"
        style={{ width: `${progressPercent}%` }}
      />
    </div>
  );
}
