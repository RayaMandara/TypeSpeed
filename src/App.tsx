import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import HistoryPanel from "@/components/history/HistoryPanel";
import SoundSettings from "@/components/settings/SoundSettings";
import TypingClubKeyboard, {
  type TypingClubKeyEvent,
} from "@/components/TypingClubKeyboard";
import TypingArea from "@/components/typing/TypingArea";
import TypingResults from "@/components/typing/TypingResults";
import TypingStats from "@/components/typing/TypingStats";
import TypingTimer from "@/components/typing/TypingTimer";
import { useTypingHistory } from "@/hooks/useTypingHistory";
import { useTypingTest } from "@/hooks/useTypingTest";
import { buildResult, computeStats } from "@/lib/typingMachine";
import { generateId } from "@/lib/storage";
import { keyTypeForCode, playKey, playTypo, primeAudioOnFirstGesture } from "@/lib/sound";

/** Non-printable keys that still deserve neutral feedback on the keyboard. */
const NEUTRAL_KEY_CODES = new Set([
  "Backspace",
  "Tab",
  "CapsLock",
  "Enter",
  "NumpadEnter",
  "ShiftLeft",
  "ShiftRight",
  "ControlLeft",
  "ControlRight",
  "AltLeft",
  "AltRight",
  "MetaLeft",
  "MetaRight",
  "OSLeft",
  "OSRight",
]);

export default function App() {
  const { state, restart, setMode, setLanguage, handleInputChange } =
    useTypingTest(30);
  const { entries, add, remove } = useTypingHistory();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [lastKeyEvent, setLastKeyEvent] = useState<TypingClubKeyEvent | null>(null);

  // Audio starts only after the first user gesture (autoplay policy).
  useEffect(primeAudioOnFirstGesture, []);

  // Mirror the typing state for the long-lived keydown listener below.
  const stateRef = useRef(state);
  useEffect(() => {
    const previous = stateRef.current;
    stateRef.current = state;
    if (state.input.length > previous.input.length &&
        state.input.slice(previous.input.length) !==
          state.passage.slice(previous.input.length, state.input.length)) {
      playTypo();
    }
  });

  // Single global keydown source for the keyboard visuals and the
  // mechanical sound (both lived in the old VirtualKeyboard). Typing
  // itself still flows only through TypingArea's hidden input, so there
  // is no double-input.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const current = stateRef.current;
      // Keyboard is hidden on the results screen: stay quiet, like before.
      if (current.status === "finished") return;

      // Mechanical click — never while driving an unrelated control.
      const target = event.target;
      const inUnrelatedControl =
        target instanceof Element &&
        target.closest(
          'button, [role="dialog"], textarea, select, input:not([aria-label="Typing input"])',
        ) !== null;
      if (!inUnrelatedControl && !event.repeat) {
        const soundType = keyTypeForCode(event.code);
        if (soundType) playKey(soundType);
      }

      // Feedback for TypingClubKeyboard: correct/error per character,
      // neutral for backspace and modifier keys.
      if (event.key.length === 1) {
        const expected = current.passage[current.input.length];
        setLastKeyEvent({
          code: event.code,
          status:
            expected !== undefined && event.key === expected
              ? "correct"
              : "error",
          timestamp: Date.now(),
        });
      } else if (NEUTRAL_KEY_CODES.has(event.code)) {
        setLastKeyEvent({
          code: event.code,
          status: "neutral",
          timestamp: Date.now(),
        });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const stats = computeStats(state);

  // Built once per finished test so the results screen and the history
  // record share the same id.
  const result = useMemo(
    () => (state.status === "finished" ? buildResult(state, generateId()) : null),
    [state],
  );

  // Save the finished test exactly once (the guard also protects against
  // React StrictMode's double-invoked effects in development).
  const savedStartedAtRef = useRef<number | null>(null);
  useEffect(() => {
    if (state.status !== "finished" || state.startedAt === null || !result) return;
    if (savedStartedAtRef.current === state.startedAt) return;
    savedStartedAtRef.current = state.startedAt;
    add(result);
  }, [state.status, state.startedAt, result, add]);

  const handleRestart = useCallback(() => restart(), [restart]);
  const handleOpenHistory = useCallback(() => setHistoryOpen(true), []);
  const handleCloseHistory = useCallback(
    (open: boolean) => setHistoryOpen(open),
    [],
  );
  const handleOpenSound = useCallback(() => setSoundOpen(true), []);
  const handleCloseSound = useCallback((open: boolean) => setSoundOpen(open), []);

  return (
    <div className="flex min-h-svh flex-col">
      <Header
        mode={state.mode}
        language={state.language}
        onModeChange={setMode}
        onLanguageChange={setLanguage}
        onRestart={handleRestart}
        onOpenHistory={handleOpenHistory}
        onOpenSound={handleOpenSound}
      />

      <main className="flex flex-1 items-center justify-center px-4 py-4">
        <div className="w-full max-w-3xl">
          {state.status === "finished" && result ? (
            <TypingResults result={result} onRestart={handleRestart} />
          ) : (
            <div className="flex flex-col gap-5">
              <TypingStats
                stats={stats}
                running={state.status === "running"}
              />
              <div className="flex flex-col gap-4">
                <TypingArea
                  passage={state.passage}
                  input={state.input}
                  status={state.status}
                  onInputChange={handleInputChange}
                />
                <TypingTimer progressPercent={stats.progressPercent} />
              </div>
              <TypingClubKeyboard
                expectedChar={
                  state.input.length < state.passage.length
                    ? state.passage[state.input.length]
                    : undefined
                }
                lastKeyEvent={lastKeyEvent}
                theme="dark"
                showHands={true}
                showKeyHint={true}
              />
            </div>
          )}
        </div>
      </main>

      <Footer />

      <HistoryPanel
        open={historyOpen}
        onOpenChange={handleCloseHistory}
        entries={entries}
        onDelete={remove}
      />

      <SoundSettings open={soundOpen} onOpenChange={handleCloseSound} />

      <Analytics />
    </div>
  );
}
