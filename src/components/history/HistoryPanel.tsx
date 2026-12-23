import { Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { TestResult } from "@/types/typing";

interface HistoryPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: TestResult[];
  onDelete: (id: string) => void;
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

/** Dialog with the latest completed tests, opened from the header. */
export default function HistoryPanel({
  open,
  onOpenChange,
  entries,
  onDelete,
}: HistoryPanelProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>History</DialogTitle>
          <DialogDescription>
            Your latest {entries.length === 10 ? "10" : entries.length} completed{" "}
            {entries.length === 1 ? "test" : "tests"}.
          </DialogDescription>
        </DialogHeader>

        {entries.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No completed tests yet — finish one to see it here.
          </p>
        ) : (
          <ul className="max-h-80 divide-y divide-border overflow-y-auto">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3 py-2.5">
                <span className="w-14 shrink-0 rounded bg-muted px-1.5 py-1 text-center font-mono text-[11px] text-muted-foreground tabular-nums">
                  {entry.mode}s
                </span>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm text-foreground">
                    <span className="font-mono tabular-nums text-sky-400">
                      {entry.wpm}
                    </span>{" "}
                    wpm ·{" "}
                    <span className="font-mono tabular-nums">
                      {entry.accuracy.toFixed(1)}%
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(entry.date)} · {entry.durationSec}s
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Delete test from ${formatDate(entry.date)}`}
                  onClick={() => onDelete(entry.id)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
