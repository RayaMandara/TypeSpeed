import {
  calcAccuracy,
  calcProgressPercent,
  calcRemainingSeconds,
  calcWpm,
  countChars,
  roundAccuracy,
  roundWpm,
} from "@/lib/calculations";
import type {
  LiveStats,
  TestLanguage,
  TestMode,
  TestResult,
  TestStatus,
} from "@/types/typing";

/**
 * The pure typing-test state machine. All timing is passed in explicitly
 * (timestamp-based, never accumulated intervals), which keeps the logic
 * deterministic and directly unit-testable.
 */
export interface TestState {
  status: TestStatus;
  mode: TestMode;
  language: TestLanguage;
  passage: string;
  input: string;
  /** Date.now() timestamp of the first keystroke; null until the test starts. */
  startedAt: number | null;
  /** Date.now() timestamp when the test ended; null while unfinished. */
  endedAt: number | null;
  /** Latest known clock reading, used for the live countdown. */
  now: number;
}

export type TestAction =
  | {
      type: "restart";
      mode: TestMode;
      language: TestLanguage;
      passage: string;
      now: number;
    }
  | { type: "input"; value: string; now: number }
  | { type: "tick"; now: number };

export function createInitialState(
  mode: TestMode,
  language: TestLanguage,
  passage: string,
  now = 0,
): TestState {
  return {
    status: "idle",
    mode,
    language,
    passage,
    input: "",
    startedAt: null,
    endedAt: null,
    now,
  };
}

function finish(state: TestState, endedAt: number): TestState {
  return { ...state, status: "finished", endedAt, now: endedAt };
}

/** Elapsed test time in ms: 0 before the first keystroke. */
export function getElapsedMs(state: TestState): number {
  if (state.startedAt === null) return 0;
  const end = state.endedAt ?? state.now;
  return Math.max(0, end - state.startedAt);
}

export function testReducer(state: TestState, action: TestAction): TestState {
  switch (action.type) {
    case "restart": {
      return createInitialState(
        action.mode,
        action.language,
        action.passage,
        action.now,
      );
    }

    case "input": {
      if (state.status === "finished") return state;

      const deadline =
        state.startedAt !== null ? state.startedAt + state.mode * 1000 : null;

      // A keystroke that lands after the deadline belongs to no test:
      // finish at the deadline and discard it.
      if (deadline !== null && action.now >= deadline) {
        return finish(state, deadline);
      }

      const value = action.value.slice(0, state.passage.length);
      if (value === state.input) return state;

      let startedAt = state.startedAt;
      let status = state.status;
      if (status === "idle" && value.length > 0) {
        startedAt = action.now;
        status = "running";
      }

      const next: TestState = {
        ...state,
        status,
        input: value,
        startedAt,
        now: action.now,
      };

      // Passage completed before the clock ran out.
      if (next.startedAt !== null && value.length === state.passage.length) {
        return finish(next, action.now);
      }

      return next;
    }

    case "tick": {
      if (state.status !== "running" || state.startedAt === null) return state;

      const deadline = state.startedAt + state.mode * 1000;
      if (action.now >= deadline) {
        // Finish exactly on the deadline, not whenever the interval fired.
        return finish(state, deadline);
      }

      return { ...state, now: action.now };
    }
  }
}

/** Derived live statistics for the HUD (guards every division by zero). */
export function computeStats(state: TestState): LiveStats {
  const elapsedMs = getElapsedMs(state);
  const { correct, incorrect } = countChars(state.passage, state.input);
  const started = state.startedAt !== null;

  return {
    wpm: started ? roundWpm(calcWpm(correct, elapsedMs)) : 0,
    rawWpm: started ? roundWpm(calcWpm(correct + incorrect, elapsedMs)) : 0,
    accuracy: roundAccuracy(calcAccuracy(correct, incorrect)),
    correct,
    incorrect,
    remainingSeconds: calcRemainingSeconds(state.mode, elapsedMs),
    progressPercent: calcProgressPercent(state.mode, elapsedMs),
  };
}

/** Final record for a completed test (ready for the results screen + history). */
export function buildResult(state: TestState, id: string): TestResult {
  const elapsedMs = getElapsedMs(state);
  const { correct, incorrect } = countChars(state.passage, state.input);

  return {
    id,
    date: new Date(state.endedAt ?? Date.now()).toISOString(),
    mode: state.mode,
    wpm: roundWpm(calcWpm(correct, elapsedMs)),
    rawWpm: roundWpm(calcWpm(correct + incorrect, elapsedMs)),
    accuracy: roundAccuracy(calcAccuracy(correct, incorrect)),
    correct,
    incorrect,
    durationSec: Math.round(elapsedMs / 100) / 10,
  };
}
