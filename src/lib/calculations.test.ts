import { describe, expect, it } from "vitest";
import {
  calcAccuracy,
  calcProgressPercent,
  calcRemainingSeconds,
  calcWpm,
  countChars,
  roundAccuracy,
  roundWpm,
} from "./calculations";

describe("countChars — correct and incorrect character detection", () => {
  it("counts a perfect input", () => {
    expect(countChars("hello world", "hello world")).toEqual({
      correct: 11,
      incorrect: 0,
    });
  });

  it("counts mismatches at their positions", () => {
    expect(countChars("hello", "hxllp")).toEqual({ correct: 3, incorrect: 2 });
  });

  it("returns zeros for empty input", () => {
    expect(countChars("hello", "")).toEqual({ correct: 0, incorrect: 0 });
  });

  it("treats a wrong space as incorrect", () => {
    expect(countChars("a b", "a  b".slice(0, 3))).toEqual({
      correct: 2,
      incorrect: 1,
    });
  });

  it("ignores input beyond the passage length (defensive)", () => {
    expect(countChars("ab", "abcd")).toEqual({ correct: 2, incorrect: 0 });
  });
});

describe("calcWpm", () => {
  it("converts characters per minute into words per minute (5 chars = 1 word)", () => {
    expect(calcWpm(100, 60_000)).toBe(20); // 20 words in 1 minute
    expect(calcWpm(150, 30_000)).toBe(60); // 30 words in 0.5 minutes
    expect(calcWpm(5, 60_000)).toBe(1); // 1 word in 1 minute
  });

  it("handles partial minutes", () => {
    // 60 chars = 12 words in 0.25 minutes = 48 wpm
    expect(calcWpm(60, 15_000)).toBe(48);
  });

  it("guards against zero and negative inputs", () => {
    expect(calcWpm(100, 0)).toBe(0);
    expect(calcWpm(100, -1)).toBe(0);
    expect(calcWpm(0, 60_000)).toBe(0);
    expect(calcWpm(-5, 60_000)).toBe(0);
  });
});

describe("calcAccuracy", () => {
  it("computes the correct percentage", () => {
    expect(calcAccuracy(8, 2)).toBe(80);
    expect(calcAccuracy(10, 0)).toBe(100);
    expect(calcAccuracy(1, 3)).toBe(25);
  });

  it("returns 0 when nothing was typed (no division by zero)", () => {
    expect(calcAccuracy(0, 0)).toBe(0);
  });

  it("can produce fractional values (rounded later for display)", () => {
    expect(calcAccuracy(2, 1)).toBeCloseTo(66.666, 2);
  });
});

describe("calcRemainingSeconds", () => {
  it("shows the full duration before the test starts", () => {
    expect(calcRemainingSeconds(60, 0)).toBe(60);
  });

  it("rounds remaining time up", () => {
    expect(calcRemainingSeconds(60, 1)).toBe(60);
    expect(calcRemainingSeconds(60, 999)).toBe(60);
    expect(calcRemainingSeconds(60, 1_000)).toBe(59);
    expect(calcRemainingSeconds(60, 59_999)).toBe(1);
  });

  it("clamps at zero and never goes negative", () => {
    expect(calcRemainingSeconds(60, 60_000)).toBe(0);
    expect(calcRemainingSeconds(60, 61_000)).toBe(0);
  });
});

describe("calcProgressPercent", () => {
  it("stays within 0–100", () => {
    expect(calcProgressPercent(30, 0)).toBe(0);
    expect(calcProgressPercent(30, 15_000)).toBe(50);
    expect(calcProgressPercent(30, 30_000)).toBe(100);
    expect(calcProgressPercent(30, 45_000)).toBe(100);
    expect(calcProgressPercent(30, -5)).toBe(0);
  });
});

describe("display rounding", () => {
  it("rounds WPM to whole numbers", () => {
    expect(roundWpm(72.4)).toBe(72);
    expect(roundWpm(72.5)).toBe(73);
    expect(roundWpm(0)).toBe(0);
  });

  it("rounds accuracy to one decimal place", () => {
    expect(roundAccuracy(96.44)).toBe(96.4);
    expect(roundAccuracy(96.46)).toBe(96.5);
    expect(roundAccuracy(100)).toBe(100);
  });
});
