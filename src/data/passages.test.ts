import { describe, expect, it } from "vitest";
import { TEST_LANGUAGES, type TestLanguage } from "@/types/typing";
import { PASSAGE_POOLS, pickPassage } from "./passages";

/** Hard rule: only lowercase letters and single spaces. */
const LOWERCASE_NO_PUNCTUATION = /^[a-z ]+$/;

function allPassages(language: TestLanguage): string[] {
  const pools = PASSAGE_POOLS[language];
  return [...pools.short, ...pools.long];
}

describe("passage pools", () => {
  it("provides at least 30 short passages per language", () => {
    for (const language of TEST_LANGUAGES) {
      expect(PASSAGE_POOLS[language].short.length).toBeGreaterThanOrEqual(30);
    }
  });

  it("provides long passages per language for the 120s mode", () => {
    for (const language of TEST_LANGUAGES) {
      expect(PASSAGE_POOLS[language].long.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("keeps every passage lowercase with no punctuation, numbers or symbols", () => {
    for (const language of TEST_LANGUAGES) {
      for (const passage of allPassages(language)) {
        expect(passage).toMatch(LOWERCASE_NO_PUNCTUATION);
        expect(passage.includes("  ")).toBe(false);
        expect(passage).toBe(passage.trim());
      }
    }
  });

  it("keeps every short passage between 150 and 400 characters", () => {
    for (const language of TEST_LANGUAGES) {
      for (const passage of PASSAGE_POOLS[language].short) {
        expect(passage.length).toBeGreaterThanOrEqual(150);
        expect(passage.length).toBeLessThanOrEqual(400);
      }
    }
  });

  it("keeps every long passage between 600 and 900 characters", () => {
    for (const language of TEST_LANGUAGES) {
      for (const passage of PASSAGE_POOLS[language].long) {
        expect(passage.length).toBeGreaterThanOrEqual(600);
        expect(passage.length).toBeLessThanOrEqual(900);
      }
    }
  });

  it("has enough longer shorts for the 60s mode in both languages", () => {
    for (const language of TEST_LANGUAGES) {
      const medium = PASSAGE_POOLS[language].short.filter(
        (passage) => passage.length >= 300,
      );
      expect(medium.length).toBeGreaterThanOrEqual(5);
    }
  });

  it("contains no duplicates and no overlap between languages", () => {
    const english = allPassages("en");
    const indonesian = allPassages("id");
    expect(new Set(english).size).toBe(english.length);
    expect(new Set(indonesian).size).toBe(indonesian.length);
    const overlap = english.filter((passage) => indonesian.includes(passage));
    expect(overlap).toEqual([]);
  });
});

describe("pickPassage", () => {
  it("returns a long passage for the 120-second mode in every language", () => {
    for (const language of TEST_LANGUAGES) {
      for (let i = 0; i < 20; i += 1) {
        expect(PASSAGE_POOLS[language].long).toContain(pickPassage(120, language));
      }
    }
  });

  it("returns a sufficiently long passage for the 60-second mode", () => {
    for (const language of TEST_LANGUAGES) {
      for (let i = 0; i < 20; i += 1) {
        const passage = pickPassage(60, language);
        expect(PASSAGE_POOLS[language].short).toContain(passage);
        expect(passage.length).toBeGreaterThanOrEqual(300);
      }
    }
  });

  it("returns a short passage for 15 and 30 second modes", () => {
    for (const language of TEST_LANGUAGES) {
      for (let i = 0; i < 20; i += 1) {
        expect(PASSAGE_POOLS[language].short).toContain(pickPassage(15, language));
        expect(PASSAGE_POOLS[language].short).toContain(pickPassage(30, language));
      }
    }
  });

  it("only ever picks from the requested language", () => {
    for (const language of TEST_LANGUAGES) {
      for (let i = 0; i < 30; i += 1) {
        expect(allPassages(language)).toContain(pickPassage(30, language));
      }
    }
  });

  it("never repeats the previous passage when it can be avoided", () => {
    for (const language of TEST_LANGUAGES) {
      const first = pickPassage(30, language);
      for (let i = 0; i < 20; i += 1) {
        expect(pickPassage(30, language, first)).not.toBe(first);
      }
    }
  });
});
