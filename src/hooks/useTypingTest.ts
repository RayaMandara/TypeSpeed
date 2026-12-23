import { useCallback, useEffect, useReducer } from "react";
import { pickPassage } from "@/data/passages";
import {
  createInitialState,
  testReducer,
  type TestState,
} from "@/lib/typingMachine";
import type { TestLanguage, TestMode } from "@/types/typing";

const TICK_INTERVAL_MS = 100;
/** How long after pressing Tab an Enter still counts as the restart chord. */
const TAB_ENTER_WINDOW_MS = 800;

/** Returns focus to the hidden typing input after React has committed. */
function focusTypingSink(): void {
  window.setTimeout(() => {
    document
      .querySelector<HTMLInputElement>('input[aria-label="Typing input"]')
      ?.focus();
  }, 0);
}

export interface UseTypingTestResult {
  state: TestState;
  /** Starts a fresh test (optionally in a different mode or language). */
  restart: (nextMode?: TestMode, nextLanguage?: TestLanguage) => void;
  /** Switches duration mode; switching always starts a fresh test. */
  setMode: (mode: TestMode) => void;
  /** Switches passage language; switching always starts a fresh test. */
  setLanguage: (language: TestLanguage) => void;
  /** Feeds the hidden input's value into the state machine. */
  handleInputChange: (value: string) => void;
}

/**
 * Owns the typing-test lifecycle: the reducer, the display tick, and the
 * global keyboard shortcuts. UI components only render what it exposes.
 */
export function useTypingTest(initialMode: TestMode = 30): UseTypingTestResult {
  const [state, dispatch] = useReducer(testReducer, initialMode, (mode) =>
    createInitialState(mode, "en", pickPassage(mode, "en")),
  );

  const restart = useCallback(
    (nextMode?: TestMode, nextLanguage?: TestLanguage) => {
      const mode = nextMode ?? state.mode;
      const language = nextLanguage ?? state.language;
      dispatch({
        type: "restart",
        mode,
        language,
        passage: pickPassage(mode, language, state.passage),
        now: Date.now(),
      });
    },
    [state.mode, state.language, state.passage],
  );

  const setMode = useCallback(
    (mode: TestMode) => {
      if (mode === state.mode) return;
      restart(mode);
    },
    [restart, state.mode],
  );

  const setLanguage = useCallback(
    (language: TestLanguage) => {
      if (language === state.language) return;
      restart(undefined, language);
    },
    [restart, state.language],
  );

  const handleInputChange = useCallback((value: string) => {
    dispatch({ type: "input", value, now: Date.now() });
  }, []);

  // Display tick while the test runs. All math happens against timestamps,
  // so a late interval can never stretch the test duration.
  useEffect(() => {
    if (state.status !== "running") return;
    const id = window.setInterval(() => {
      dispatch({ type: "tick", now: Date.now() });
    }, TICK_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [state.status]);

  // Global shortcuts. They never fire while the user is typing: during a
  // running test only Tab is swallowed (to keep focus in the typing area),
  // and everything is ignored while a dialog owns the focus.
  useEffect(() => {
    let tabArmedAt = 0;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest('[role="dialog"]')) return;

      if (state.status === "running") {
        if (event.key === "Tab") event.preventDefault();
        return;
      }

      // Idle / results screen: Tab + Enter restarts, Escape resets.
      if (event.key === "Tab") {
        tabArmedAt = Date.now();
        return;
      }
      if (event.key === "Enter" && Date.now() - tabArmedAt < TAB_ENTER_WINDOW_MS) {
        event.preventDefault();
        tabArmedAt = 0;
        restart();
        focusTypingSink();
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        restart();
        focusTypingSink();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.status, restart]);

  return { state, restart, setMode, setLanguage, handleInputChange };
}
