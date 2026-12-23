import { describe, expect, it } from "vitest";
import {
  buildResult,
  computeStats,
  createInitialState,
  getElapsedMs,
  testReducer,
  type TestAction,
  type TestState,
} from "./typingMachine";

const PASSAGE = "abcdef"; // 6 chars
const MODE = 30; // seconds

function idleState(
  passage = PASSAGE,
  mode: 15 | 30 | 60 | 120 = MODE,
  language: "en" | "id" = "en",
): TestState {
  return createInitialState(mode, language, passage);
}

function run(state: TestState, ...actions: TestAction[]): TestState {
  return actions.reduce(testReducer, state);
}

describe("lifecycle — start on first keystroke", () => {
  it("starts idle with no clock", () => {
    const state = idleState();
    expect(state.status).toBe("idle");
    expect(state.startedAt).toBeNull();
    expect(state.endedAt).toBeNull();
    expect(state.input).toBe("");
  });

  it("does not start on an empty input event", () => {
    const state = run(idleState(), { type: "input", value: "", now: 1_000 });
    expect(state.status).toBe("idle");
    expect(state.startedAt).toBeNull();
  });

  it("starts the timer on the first typed character", () => {
    const state = run(idleState(), { type: "input", value: "a", now: 5_000 });
    expect(state.status).toBe("running");
    expect(state.startedAt).toBe(5_000);
  });

  it("ignores ticks before the first keystroke", () => {
    const state = run(idleState(), { type: "tick", now: 999_999 });
    expect(state.status).toBe("idle");
    expect(state.startedAt).toBeNull();
  });
});

describe("input handling", () => {
  it("builds up the input character by character", () => {
    const state = run(
      idleState(),
      { type: "input", value: "a", now: 1_000 },
      { type: "input", value: "ab", now: 1_100 },
      { type: "input", value: "abc", now: 1_200 },
    );
    expect(state.input).toBe("abc");
    expect(state.status).toBe("running");
    expect(state.startedAt).toBe(1_000); // timer anchored to the first keystroke
  });

  it("supports backspace — the input shrinks but the clock keeps running", () => {
    const state = run(
      idleState(),
      { type: "input", value: "abc", now: 1_000 },
      { type: "input", value: "ab", now: 2_000 },
    );
    expect(state.input).toBe("ab");
    expect(state.status).toBe("running");
    expect(state.startedAt).toBe(1_000);
  });

  it("caps input at the passage length", () => {
    const state = run(
      idleState(),
      { type: "input", value: "abcde", now: 1_000 },
      { type: "input", value: "abcdefg-extra", now: 1_100 },
    );
    expect(state.input).toBe(PASSAGE); // sliced to the passage…
    expect(state.status).toBe("finished"); // …which also completes it
  });

  it("returns the same state for a no-op input event", () => {
    const started = run(idleState(), { type: "input", value: "a", now: 1_000 });
    const again = testReducer(started, { type: "input", value: "a", now: 1_500 });
    expect(again).toBe(started);
  });
});

describe("finishing", () => {
  it("finishes as soon as the passage is completed", () => {
    const state = run(
      idleState(),
      { type: "input", value: "ab", now: 1_000 },
      { type: "input", value: PASSAGE, now: 4_500 },
    );
    expect(state.status).toBe("finished");
    expect(state.endedAt).toBe(4_500);
    expect(getElapsedMs(state)).toBe(3_500);
  });

  it("finishes exactly on the deadline when time expires", () => {
    const state = run(
      idleState(),
      { type: "input", value: "abc", now: 10_000 },
      { type: "tick", now: 10_000 + MODE * 1000 - 1 },
      { type: "tick", now: 10_000 + MODE * 1000 + 5_000 }, // interval overshot
    );
    expect(state.status).toBe("finished");
    expect(state.endedAt).toBe(10_000 + MODE * 1000);
    expect(getElapsedMs(state)).toBe(MODE * 1000);
  });

  it("ignores keystrokes after the test has finished", () => {
    const finished = run(
      idleState(),
      { type: "input", value: "abc", now: 1_000 },
      { type: "tick", now: 1_000 + MODE * 1000 },
    );
    expect(finished.status).toBe("finished");
    const after = testReducer(finished, { type: "input", value: "abcd", now: 99_999 });
    expect(after).toBe(finished);
  });

  it("discards a keystroke that lands after the deadline and finishes on time", () => {
    const state = run(
      idleState(),
      { type: "input", value: "abc", now: 10_000 },
      // Arrives late, inside the tick granularity window.
      { type: "input", value: "abcd", now: 10_000 + MODE * 1000 + 50 },
    );
    expect(state.status).toBe("finished");
    expect(state.endedAt).toBe(10_000 + MODE * 1000);
    expect(state.input).toBe("abc"); // late character did not count
    expect(getElapsedMs(state)).toBe(MODE * 1000);
  });

  it("never ticks a finished test", () => {
    const finished = run(
      idleState(),
      { type: "input", value: "abc", now: 1_000 },
      { type: "tick", now: 1_000 + MODE * 1000 },
    );
    const after = testReducer(finished, { type: "tick", now: 99_999 });
    expect(after).toBe(finished);
  });
});

describe("restart behavior", () => {
  it("resets everything and takes a fresh passage", () => {
    const state = run(
      idleState("old passage"),
      { type: "input", value: "old", now: 1_000 },
      { type: "restart", mode: MODE, language: "en", passage: "new passage", now: 2_000 },
    );

    expect(state.status).toBe("idle");
    expect(state.passage).toBe("new passage");
    expect(state.input).toBe("");
    expect(state.startedAt).toBeNull();
    expect(state.endedAt).toBeNull();
    expect(state.now).toBe(2_000);
    expect(state.language).toBe("en");
  });

  it("restart can switch the mode", () => {
    const state = run(
      idleState(),
      { type: "restart", mode: 60, language: "en", passage: PASSAGE, now: 1_000 },
    );
    expect(state.mode).toBe(60);
    expect(state.status).toBe("idle");
  });

  it("restart can switch the language and resets the session", () => {
    const state = run(
      idleState("hello world"),
      { type: "input", value: "hello", now: 1_000 },
      {
        type: "restart",
        mode: MODE,
        language: "id",
        passage: "hari ini cerah",
        now: 2_000,
      },
    );

    expect(state.language).toBe("id");
    expect(state.passage).toBe("hari ini cerah");
    expect(state.status).toBe("idle");
    expect(state.input).toBe("");
    expect(state.startedAt).toBeNull();
  });

  it("recovers from a finished test", () => {
    const state = run(
      idleState(),
      { type: "input", value: PASSAGE, now: 1_000 },
      { type: "restart", mode: MODE, language: "en", passage: "fresh text", now: 5_000 },
    );
    expect(state.status).toBe("idle");
    expect(state.input).toBe("");
    expect(state.endedAt).toBeNull();
  });
});

describe("computeStats", () => {
  it("reports zeros before the test starts", () => {
    const stats = computeStats(idleState());
    expect(stats.wpm).toBe(0);
    expect(stats.rawWpm).toBe(0);
    expect(stats.accuracy).toBe(0);
    expect(stats.correct).toBe(0);
    expect(stats.incorrect).toBe(0);
    expect(stats.remainingSeconds).toBe(MODE);
    expect(stats.progressPercent).toBe(0);
  });

  it("computes wpm, raw wpm and accuracy from the final input state", () => {
    // 10 correct + 2 incorrect chars, almost exactly one minute elapsed.
    const passage = "aaaaaaaaaaXX";
    const state = run(
      idleState(passage, 60),
      { type: "input", value: "aaaaaaaaabY", now: 0 },
      { type: "tick", now: 59_999 },
    );
    expect(state.status).toBe("running");

    const stats = computeStats(state);
    expect(stats.correct).toBe(9);
    expect(stats.incorrect).toBe(2);
    expect(stats.accuracy).toBe(81.8); // 9 / 11 = 81.818…
    expect(stats.rawWpm).toBe(2); // 11 chars / 5 = 2.2 words → round(2.2)
    expect(stats.wpm).toBe(2); // 9 chars / 5 = 1.8 words → round(1.8) = 2
  });

  it("does not count characters that were deleted (final-state stats)", () => {
    const state = run(
      idleState("aaaa"),
      { type: "input", value: "ax", now: 0 }, // typo…
      { type: "input", value: "a", now: 1_000 }, // …then corrected
      { type: "tick", now: 60_000 },
    );

    const stats = computeStats(state);
    expect(stats.correct).toBe(1);
    expect(stats.incorrect).toBe(0);
    expect(stats.accuracy).toBe(100);
    expect(stats.rawWpm).toBe(0); // 1 char = 0.2 words → rounds to 0
  });

  it("counts down remaining time and tracks progress", () => {
    const state = run(
      idleState(),
      { type: "input", value: "a", now: 0 },
      { type: "tick", now: 15_000 },
    );
    const stats = computeStats(state);
    expect(stats.remainingSeconds).toBe(15);
    expect(stats.progressPercent).toBe(50);
  });
});

describe("buildResult", () => {
  it("produces a complete, correctly rounded record", () => {
    const passage = "aaaaaaaaaa"; // 10 chars = exactly 2 words
    const state = run(
      idleState(passage),
      { type: "input", value: "aaaa", now: 10_000 },
      // Completed with one wrong character in the middle, just before the deadline.
      { type: "input", value: "aaaaabaaaa", now: 39_999 },
    );
    expect(state.status).toBe("finished");

    const result = buildResult(state, "result-id");
    expect(result.id).toBe("result-id");
    expect(result.mode).toBe(MODE);
    expect(result.correct).toBe(9);
    expect(result.incorrect).toBe(1);
    expect(result.accuracy).toBe(90);
    expect(result.durationSec).toBe(30); // 39_999 − 10_000 = 29.999s → 30.0s
    expect(result.wpm).toBe(4); // 9 chars = 1.8 words over 0.5 min = 3.6 → 4
    expect(result.rawWpm).toBe(4); // 10 chars = 2 words over 0.5 min = 4
    expect(Date.parse(result.date)).toBe(39_999);
  });

  it("rounds duration to one decimal place", () => {
    const state = run(
      idleState("abcdefgh"), // 8 chars
      { type: "input", value: "abcdef", now: 0 },
      { type: "input", value: "abcdefgh", now: 12_345 },
    );
    expect(buildResult(state, "x").durationSec).toBe(12.3);
  });
});
