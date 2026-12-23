import { memo, useEffect, useRef } from "react";
import type {
  ChangeEvent,
  ClipboardEvent,
  FocusEvent,
  MouseEvent,
} from "react";
import { cn } from "cn";
import type { TestStatus } from "@/types/typing";

interface TypingAreaProps {
  passage: string;
  input: string;
  status: TestStatus;
  onInputChange: (value: string) => void;
}

/**
 * The centerpiece: renders the passage character by character and captures
 * keystrokes through an invisible input so both hardware keyboards and
 * mobile virtual keyboards work.
 */
/** Number of text lines visible at once in the passage viewport. */
const VISIBLE_LINES = 3;

function TypingArea({ passage, input, status, onInputChange }: TypingAreaProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);

  // Focus the sink on mount, whenever the test returns to idle, and after
  // every restart (new passage) — except while the user is cycling modes
  // with the keyboard, where focus has to stay on the toggle group for
  // arrow-key navigation to keep working.
  useEffect(() => {
    if (status !== "idle") return;
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      active.getAttribute("data-slot") === "toggle-group-item"
    ) {
      return;
    }
    inputRef.current?.focus();
  }, [status, passage]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onInputChange(event.target.value);
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault(); // pasting a passage would defeat the test
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    // Losing focus to nothing in particular mid-test would silently swallow
    // keystrokes; focus on real controls (buttons, dialogs) is respected.
    if (status === "running" && !event.relatedTarget) {
      inputRef.current?.focus();
    }
  };

  const handleContainerClick = (_event: MouseEvent<HTMLDivElement>) => {
    inputRef.current?.focus();
  };

  // Fixed 3-line viewport: long passages slide upward as the caret moves
  // down (smooth transform, no layout shift), clipped under a soft fade at
  // both edges so the text never dumps its full height onto the page.
  useEffect(() => {
    const viewport = viewportRef.current;
    const text = textRef.current;
    if (!viewport || !text) return;

    const apply = () => {
      const lineH = parseFloat(getComputedStyle(text).lineHeight);
      if (!Number.isFinite(lineH) || lineH <= 0) return;
      viewport.style.height = `${lineH * VISIBLE_LINES}px`;

      const caret = text.querySelector<HTMLElement>("[data-current]");
      if (!caret) {
        text.style.transform = "translateY(0px)";
        return;
      }
      // Anchor the caret line half a line from the top: the next line is
      // already peeking through the bottom fade while the current line is
      // still being typed (never waits for the last word).
      const shift = Math.max(0, caret.offsetTop - lineH * 0.5);
      text.style.transform = `translateY(${-shift}px)`;
    };

    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [input, passage]);

  const caretIndex = input.length;

  return (
    <div className="relative w-full" onClick={handleContainerClick}>
      <input
        ref={inputRef}
        value={input}
        onChange={handleChange}
        onPaste={handlePaste}
        onBlur={handleBlur}
        aria-label="Typing input"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        // Invisible keyboard sink. 16px keeps mobile browsers from zooming.
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        style={{ fontSize: 16 }}
      />

      <div ref={viewportRef} className="ta-viewport relative overflow-hidden">
        <p
          ref={textRef}
          className="ta-text font-mono text-xl leading-[1.9] break-words text-muted-foreground/50 sm:text-2xl"
        >
          {Array.from(passage).map((char, index) => {
            const typed = index < input.length;
            const correct = typed && input[index] === char;
            const isCaret = index === caretIndex;

            return (
              <span
                key={index}
                data-current={isCaret ? "1" : undefined}
                className={cn(
                  "relative",
                  typed && correct && "text-foreground",
                  typed && !correct && "text-red-400",
                  typed && !correct && char === " " && "border-b border-red-400/80",
                )}
              >
                {char}
                {isCaret && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 left-0 w-0.5 animate-[caret-blink_1s_step-end_infinite] bg-[var(--color-primary)]"
                  />
                )}
              </span>
            );
          })}
        </p>
      </div>

      {/* Reserved space keeps the layout from shifting when typing starts. */}
      <p
        aria-hidden="true"
        className={cn(
          "mt-3 text-center text-xs tracking-wide text-muted-foreground/60 transition-opacity duration-300",
          status === "idle" && input.length === 0 ? "opacity-100" : "opacity-0",
        )}
      >
        type to start
      </p>
    </div>
  );
}

export default memo(TypingArea);
