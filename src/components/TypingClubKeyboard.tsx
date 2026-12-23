import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface TypingClubKeyEvent {
  /** KeyboardEvent.code (e.g. "KeyA", "Space", "ShiftLeft") or character */
  code: string;
  status: 'correct' | 'error' | 'neutral';
  /** Unique timestamp/counter so repeated presses of the same key retrigger animation */
  timestamp: number;
}

export interface TypingClubKeyboardProps {
  /** Next expected character to highlight in blue & guide the finger (e.g. "k", "K", " ") */
  expectedChar?: string;
  /** Optional key press feedback event from parent typing engine */
  lastKeyEvent?: TypingClubKeyEvent | null;
  /** Color theme ('dark' matches SamTypeShii, 'light' matches original TypingClub) */
  theme?: 'dark' | 'light';
  /** Show/hide TypingClub animated hand overlay */
  showHands?: boolean;
  /** Highlight next expected key(s) in blue */
  showKeyHint?: boolean;
  /** Optional callback when a keycap is clicked with mouse/touch */
  onVirtualKey?: (key: string, code: string) => void;
  /** Optional className for outer container */
  className?: string;
}

interface KeyDef {
  code: string;
  label: string;
  sub?: string;
  key?: string;
  mod?: boolean;
  homing?: boolean;
  u?: number;
  h: 'L' | 'R';
  /** 0=pinky, 1=ring, 2=middle, 3=index, 4=thumb */
  f: 0 | 1 | 2 | 3 | 4;
}

interface Point {
  x: number;
  y: number;
}

interface HandAnimState {
  restPalm: Point;
  palm: Point;
  targetPalm: Point;
  restFingers: Point[];
  fingers: Point[];
  targetFingers: Point[];
  guideFinger: number;
  pressFinger: number;
  pressState: 'correct' | 'error' | 'neutral';
  pressTimer: ReturnType<typeof setTimeout> | null;
  keyPitch: number;
}

const KEYBOARD_ROWS: KeyDef[][] = [
  [
    { code: 'Backquote', sub: '~', label: '`', key: '`', h: 'L', f: 0 },
    { code: 'Digit1', sub: '!', label: '1', key: '1', h: 'L', f: 0 },
    { code: 'Digit2', sub: '@', label: '2', key: '2', h: 'L', f: 1 },
    { code: 'Digit3', sub: '#', label: '3', key: '3', h: 'L', f: 2 },
    { code: 'Digit4', sub: '$', label: '4', key: '4', h: 'L', f: 3 },
    { code: 'Digit5', sub: '%', label: '5', key: '5', h: 'L', f: 3 },
    { code: 'Digit6', sub: '^', label: '6', key: '6', h: 'R', f: 3 },
    { code: 'Digit7', sub: '&', label: '7', key: '7', h: 'R', f: 3 },
    { code: 'Digit8', sub: '*', label: '8', key: '8', h: 'R', f: 2 },
    { code: 'Digit9', sub: '(', label: '9', key: '9', h: 'R', f: 1 },
    { code: 'Digit0', sub: ')', label: '0', key: '0', h: 'R', f: 0 },
    { code: 'Minus', sub: '_', label: '-', key: '-', h: 'R', f: 0 },
    { code: 'Equal', sub: '+', label: '=', key: '=', h: 'R', f: 0 },
    { code: 'Backspace', label: 'Backspace', mod: true, u: 2.0, h: 'R', f: 0 },
  ],
  [
    { code: 'Tab', label: 'Tab', mod: true, u: 1.5, h: 'L', f: 0 },
    { code: 'KeyQ', label: 'Q', key: 'q', h: 'L', f: 0 },
    { code: 'KeyW', label: 'W', key: 'w', h: 'L', f: 1 },
    { code: 'KeyE', label: 'E', key: 'e', h: 'L', f: 2 },
    { code: 'KeyR', label: 'R', key: 'r', h: 'L', f: 3 },
    { code: 'KeyT', label: 'T', key: 't', h: 'L', f: 3 },
    { code: 'KeyY', label: 'Y', key: 'y', h: 'R', f: 3 },
    { code: 'KeyU', label: 'U', key: 'u', h: 'R', f: 3 },
    { code: 'KeyI', label: 'I', key: 'i', h: 'R', f: 2 },
    { code: 'KeyO', label: 'O', key: 'o', h: 'R', f: 1 },
    { code: 'KeyP', label: 'P', key: 'p', h: 'R', f: 0 },
    { code: 'BracketLeft', sub: '{', label: '[', key: '[', h: 'R', f: 0 },
    { code: 'BracketRight', sub: '}', label: ']', key: ']', h: 'R', f: 0 },
    { code: 'Backslash', sub: '|', label: '\\', key: '\\', u: 1.5, h: 'R', f: 0 },
  ],
  [
    { code: 'CapsLock', label: 'CapsLock', mod: true, u: 1.75, h: 'L', f: 0 },
    { code: 'KeyA', label: 'A', key: 'a', h: 'L', f: 0 },
    { code: 'KeyS', label: 'S', key: 's', h: 'L', f: 1 },
    { code: 'KeyD', label: 'D', key: 'd', h: 'L', f: 2 },
    { code: 'KeyF', label: 'F', key: 'f', homing: true, h: 'L', f: 3 },
    { code: 'KeyG', label: 'G', key: 'g', h: 'L', f: 3 },
    { code: 'KeyH', label: 'H', key: 'h', h: 'R', f: 3 },
    { code: 'KeyJ', label: 'J', key: 'j', homing: true, h: 'R', f: 3 },
    { code: 'KeyK', label: 'K', key: 'k', h: 'R', f: 2 },
    { code: 'KeyL', label: 'L', key: 'l', h: 'R', f: 1 },
    { code: 'Semicolon', sub: ':', label: ';', key: ';', h: 'R', f: 0 },
    { code: 'Quote', sub: '"', label: "'", key: "'", h: 'R', f: 0 },
    { code: 'Enter', label: 'Enter', mod: true, u: 2.25, h: 'R', f: 0 },
  ],
  [
    { code: 'ShiftLeft', label: 'Shift', mod: true, u: 2.25, h: 'L', f: 0 },
    { code: 'KeyZ', label: 'Z', key: 'z', h: 'L', f: 0 },
    { code: 'KeyX', label: 'X', key: 'x', h: 'L', f: 1 },
    { code: 'KeyC', label: 'C', key: 'c', h: 'L', f: 2 },
    { code: 'KeyV', label: 'V', key: 'v', h: 'L', f: 3 },
    { code: 'KeyB', label: 'B', key: 'b', h: 'L', f: 3 },
    { code: 'KeyN', label: 'N', key: 'n', h: 'R', f: 3 },
    { code: 'KeyM', label: 'M', key: 'm', h: 'R', f: 3 },
    { code: 'Comma', sub: '<', label: ',', key: ',', h: 'R', f: 2 },
    { code: 'Period', sub: '>', label: '.', key: '.', h: 'R', f: 1 },
    { code: 'Slash', sub: '?', label: '/', key: '/', h: 'R', f: 0 },
    { code: 'ShiftRight', label: 'Shift', mod: true, u: 2.75, h: 'R', f: 0 },
  ],
  [
    { code: 'ControlLeft', label: 'Ctrl', mod: true, u: 1.5, h: 'L', f: 0 },
    { code: 'AltLeft', label: 'Alt', mod: true, u: 1.5, h: 'L', f: 4 },
    { code: 'Space', label: '', key: ' ', u: 8.0, h: 'R', f: 4 },
    { code: 'AltRight', label: 'Alt', mod: true, u: 1.5, h: 'R', f: 4 },
    { code: 'ControlRight', label: 'Ctrl', mod: true, u: 1.5, h: 'R', f: 0 },
  ],
];

const SHIFT_CHAR_MAP: Record<string, string> = {
  '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', '$': 'Digit4', '%': 'Digit5',
  '^': 'Digit6', '&': 'Digit7', '*': 'Digit8', '(': 'Digit9', ')': 'Digit0',
  '_': 'Minus', '+': 'Equal', '{': 'BracketLeft', '}': 'BracketRight',
  '|': 'Backslash', ':': 'Semicolon', '"': 'Quote', '<': 'Comma',
  '>': 'Period', '?': 'Slash', '~': 'Backquote',
};

const KEY_META_BY_CODE = new Map<string, KeyDef>();
const KEY_CODE_BY_CHAR = new Map<string, string>();

for (const row of KEYBOARD_ROWS) {
  for (const k of row) {
    KEY_META_BY_CODE.set(k.code, k);
    if (k.key) KEY_CODE_BY_CHAR.set(k.key.toLowerCase(), k.code);
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function createEmptyHand(defaultX: number): HandAnimState {
  return {
    restPalm: { x: defaultX, y: 270 },
    palm: { x: defaultX, y: 270 },
    targetPalm: { x: defaultX, y: 270 },
    restFingers: [],
    fingers: [],
    targetFingers: [],
    guideFinger: -1,
    pressFinger: -1,
    pressState: 'neutral',
    pressTimer: null,
    keyPitch: 48,
  };
}

function getExpectedCodes(expectedChar?: string): string[] {
  if (!expectedChar) return [];
  const ch = expectedChar[0];
  if (!ch) return [];

  if (SHIFT_CHAR_MAP[ch]) {
    const mainCode = SHIFT_CHAR_MAP[ch];
    const meta = KEY_META_BY_CODE.get(mainCode);
    return meta ? [mainCode, meta.h === 'L' ? 'ShiftRight' : 'ShiftLeft'] : [mainCode];
  }
  if (ch >= 'A' && ch <= 'Z') {
    const mainCode = KEY_CODE_BY_CHAR.get(ch.toLowerCase());
    if (!mainCode) return [];
    const meta = KEY_META_BY_CODE.get(mainCode);
    return meta ? [mainCode, meta.h === 'L' ? 'ShiftRight' : 'ShiftLeft'] : [mainCode];
  }
  const mainCode = KEY_CODE_BY_CHAR.get(ch.toLowerCase());
  return mainCode ? [mainCode] : [];
}

function resolveKeyCode(codeOrChar: string): string {
  if (KEY_META_BY_CODE.has(codeOrChar)) return codeOrChar;
  if (SHIFT_CHAR_MAP[codeOrChar]) return SHIFT_CHAR_MAP[codeOrChar];
  return KEY_CODE_BY_CHAR.get(codeOrChar.toLowerCase()) || codeOrChar;
}

function buildTypingClubHand(hs: HandAnimState, isLeft: boolean) {
  const px = hs.palm.x;
  const py = hs.palm.y;
  const p = hs.keyPitch;
  const s = isLeft ? 1 : -1;
  const tips = hs.fingers;

  const rTip = [p * 0.24, p * 0.26, p * 0.27, p * 0.26, p * 0.29];

  const w01 = { x: px - p * 1.02 * s, y: py - p * 0.72 };
  const w12 = { x: px - p * 0.34 * s, y: py - p * 0.86 };
  const w23 = { x: px + p * 0.36 * s, y: py - p * 0.84 };
  const w34 = { x: px + p * 1.08 * s, y: py - p * 0.18 };

  const pinkyOuter = { x: px - p * 1.56 * s, y: py - p * 0.45 };
  const palmOuter = { x: px - p * 1.62 * s, y: py + p * 0.32 };
  const wristOuter = { x: px - p * 1.32 * s, y: py + p * 1.25 };
  const armOuter = { x: px - p * 1.48 * s, y: py + p * 2.25 };

  const thumbHeel = { x: px + p * 1.18 * s, y: py + p * 0.62 };
  const wristInner = { x: px + p * 0.78 * s, y: py + p * 1.35 };
  const armInner = { x: px + p * 0.74 * s, y: py + p * 2.25 };

  function fingerGeom(bL: Point, bR: Point, tip: Point, r: number, isThumb: boolean) {
    const bx = (bL.x + bR.x) / 2;
    const by = (bL.y + bR.y) / 2;
    const dx = tip.x - bx;
    const dy = tip.y - by;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    let nx = -uy;
    let ny = ux;
    if ((bR.x - bL.x) * nx + (bR.y - bL.y) * ny < 0) {
      nx = -nx;
      ny = -ny;
    }

    const rMid = r * 1.04;
    const tipL = { x: tip.x - nx * r, y: tip.y - ny * r };
    const tipR = { x: tip.x + nx * r, y: tip.y + ny * r };
    const apex = { x: tip.x + ux * (r * 1.12), y: tip.y + uy * (r * 1.12) };

    const curve = isThumb ? 0.14 : 0.04;
    const midL = {
      x: bx + dx * 0.52 - nx * rMid + nx * (dist * curve * (isThumb ? -1 : 0)),
      y: by + dy * 0.52 - ny * rMid + ny * (dist * curve * (isThumb ? -1 : 0)),
    };
    const midR = {
      x: bx + dx * 0.52 + nx * rMid,
      y: by + dy * 0.52 + ny * rMid,
    };

    const c1 = { x: tipL.x + ux * r * 0.88, y: tipL.y + uy * r * 0.88 };
    const c2 = { x: apex.x - nx * r * 0.58, y: apex.y - ny * r * 0.58 };
    const c3 = { x: apex.x + nx * r * 0.58, y: apex.y + ny * r * 0.58 };
    const c4 = { x: tipR.x + ux * r * 0.88, y: tipR.y + uy * r * 0.88 };

    return { bL, bR, tipL, tipR, apex, midL, midR, c1, c2, c3, c4, ux, uy, nx, ny, bx, by, dx, dy };
  }

  const f0 = fingerGeom(pinkyOuter, w01, tips[0], rTip[0], false);
  const f1 = fingerGeom(w01, w12, tips[1], rTip[1], false);
  const f2 = fingerGeom(w12, w23, tips[2], rTip[2], false);
  const f3 = fingerGeom(w23, w34, tips[3], rTip[3], false);
  const f4 = fingerGeom(w34, thumbHeel, tips[4], rTip[4], true);

  const pt = (v: Point) => `${v.x.toFixed(1)} ${v.y.toFixed(1)}`;

  const outline = [
    `M ${pt(armOuter)}`,
    `C ${pt({ x: wristOuter.x - p * 0.08 * s, y: wristOuter.y + p * 0.45 })}, ${pt({ x: palmOuter.x - p * 0.05 * s, y: palmOuter.y + p * 0.55 })}, ${pt(palmOuter)}`,
    `C ${pt({ x: palmOuter.x - p * 0.02 * s, y: palmOuter.y - p * 0.35 })}, ${pt({ x: pinkyOuter.x - p * 0.04 * s, y: pinkyOuter.y + p * 0.18 })}, ${pt(pinkyOuter)}`,
    `Q ${pt(f0.midL)}, ${pt(f0.tipL)}`,
    `C ${pt(f0.c1)}, ${pt(f0.c2)}, ${pt(f0.apex)}`,
    `C ${pt(f0.c3)}, ${pt(f0.c4)}, ${pt(f0.tipR)}`,
    `Q ${pt(f0.midR)}, ${pt({ x: w01.x - 1.5 * s, y: w01.y - 2 })}`,
    `Q ${pt({ x: w01.x, y: w01.y + 3 })}, ${pt({ x: w01.x + 1.5 * s, y: w01.y - 2 })}`,
    `Q ${pt(f1.midL)}, ${pt(f1.tipL)}`,
    `C ${pt(f1.c1)}, ${pt(f1.c2)}, ${pt(f1.apex)}`,
    `C ${pt(f1.c3)}, ${pt(f1.c4)}, ${pt(f1.tipR)}`,
    `Q ${pt(f1.midR)}, ${pt({ x: w12.x - 1.5 * s, y: w12.y - 2 })}`,
    `Q ${pt({ x: w12.x, y: w12.y + 3 })}, ${pt({ x: w12.x + 1.5 * s, y: w12.y - 2 })}`,
    `Q ${pt(f2.midL)}, ${pt(f2.tipL)}`,
    `C ${pt(f2.c1)}, ${pt(f2.c2)}, ${pt(f2.apex)}`,
    `C ${pt(f2.c3)}, ${pt(f2.c4)}, ${pt(f2.tipR)}`,
    `Q ${pt(f2.midR)}, ${pt({ x: w23.x - 1.5 * s, y: w23.y - 2 })}`,
    `Q ${pt({ x: w23.x, y: w23.y + 3 })}, ${pt({ x: w23.x + 1.5 * s, y: w23.y - 2 })}`,
    `Q ${pt(f3.midL)}, ${pt(f3.tipL)}`,
    `C ${pt(f3.c1)}, ${pt(f3.c2)}, ${pt(f3.apex)}`,
    `C ${pt(f3.c3)}, ${pt(f3.c4)}, ${pt(f3.tipR)}`,
    `C ${pt({ x: f3.midR.x - p * 0.04 * s, y: f3.midR.y + p * 0.18 })}, ${pt({ x: w34.x - p * 0.16 * s, y: w34.y - p * 0.25 })}, ${pt(w34)}`,
    `C ${pt({ x: w34.x + p * 0.22 * s, y: w34.y + p * 0.12 })}, ${pt({ x: f4.midL.x - p * 0.08 * s, y: f4.midL.y + p * 0.04 })}, ${pt(f4.tipL)}`,
    `C ${pt(f4.c1)}, ${pt(f4.c2)}, ${pt(f4.apex)}`,
    `C ${pt(f4.c3)}, ${pt(f4.c4)}, ${pt(f4.tipR)}`,
    `C ${pt({ x: f4.midR.x + p * 0.08 * s, y: f4.midR.y + p * 0.2 })}, ${pt({ x: thumbHeel.x + p * 0.28 * s, y: thumbHeel.y - p * 0.12 })}, ${pt(thumbHeel)}`,
    `C ${pt({ x: thumbHeel.x - p * 0.06 * s, y: thumbHeel.y + p * 0.36 })}, ${pt({ x: wristInner.x + p * 0.12 * s, y: wristInner.y - p * 0.2 })}, ${pt(wristInner)}`,
    `L ${pt(armInner)}`,
  ].join(' ');

  const fingerList = [f0, f1, f2, f3, f4].map((fc, idx) => {
    const baseCtrl = {
      x: fc.bx - fc.ux * (p * 0.12),
      y: fc.by - fc.uy * (p * 0.12),
    };
    return {
      d: [
        `M ${pt(fc.bL)}`,
        `Q ${pt(fc.midL)}, ${pt(fc.tipL)}`,
        `C ${pt(fc.c1)}, ${pt(fc.c2)}, ${pt(fc.apex)}`,
        `C ${pt(fc.c3)}, ${pt(fc.c4)}, ${pt(fc.tipR)}`,
        `Q ${pt(fc.midR)}, ${pt(fc.bR)}`,
        `Q ${pt(baseCtrl)}, ${pt(fc.bL)}`,
        'Z',
      ].join(' '),
      fc,
      r: rTip[idx],
      tip: tips[idx],
    };
  });

  return { outline, fingerList, px, py, p, s };
}

export const TypingClubKeyboard: React.FC<TypingClubKeyboardProps> = ({
  expectedChar,
  lastKeyEvent = null,
  theme = 'dark',
  showHands = true,
  showKeyHint = true,
  onVirtualKey,
  className = '',
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const leftHandRef = useRef<SVGGElement | null>(null);
  const rightHandRef = useRef<SVGGElement | null>(null);
  const keyButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const flashTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const handsRef = useRef<{ L: HandAnimState; R: HandAnimState }>({
    L: createEmptyHand(200),
    R: createEmptyHand(520),
  });

  const [pressedCodes, setPressedCodes] = useState<Set<string>>(() => new Set());
  const [flashStates, setFlashStates] = useState<Record<string, 'correct' | 'error' | 'neutral'>>({});

  const expectedCodes = useMemo(() => getExpectedCodes(expectedChar), [expectedChar]);
  const expectedSet = useMemo(() => new Set(expectedCodes), [expectedCodes]);

  const getKeyCenter = useCallback((code: string): Point | null => {
    const stage = stageRef.current;
    const btn = keyButtonRefs.current.get(code);
    if (!stage || !btn) return null;
    const stageRect = stage.getBoundingClientRect();
    const keyRect = btn.getBoundingClientRect();
    return {
      x: keyRect.left - stageRect.left + keyRect.width / 2,
      y: keyRect.top - stageRect.top + keyRect.height / 2,
    };
  }, []);

  const syncGuideHands = useCallback(() => {
    const { L, R } = handsRef.current;
    for (const hs of [L, R]) {
      hs.guideFinger = -1;
      if (!hs.restFingers.length) continue;
      if (hs.pressFinger === -1) {
        hs.targetPalm = { ...hs.restPalm };
        hs.targetFingers = hs.restFingers.map((pt) => ({ ...pt }));
      }
    }

    if (!showHands || !expectedCodes.length) return;

    for (const code of expectedCodes) {
      const meta = KEY_META_BY_CODE.get(code);
      const target = getKeyCenter(code);
      if (!meta || !target) continue;
      const hs = handsRef.current[meta.h];
      if (!hs.restFingers.length) continue;

      hs.guideFinger = meta.f;
      if (hs.pressFinger === -1) {
        const restTip = hs.restFingers[meta.f];
        const dx = target.x - restTip.x;
        const dy = target.y - restTip.y;
        hs.targetPalm = { x: hs.restPalm.x + dx * 0.18, y: hs.restPalm.y + dy * 0.16 };
        hs.targetFingers = hs.restFingers.map((rf, idx) =>
          idx === meta.f
            ? { x: target.x, y: target.y }
            : { x: rf.x + dx * 0.1, y: rf.y + dy * 0.09 }
        );
      }
    }
  }, [expectedCodes, getKeyCenter, showHands]);

  const triggerKeyFeedback = useCallback(
    (rawCode: string, status: 'correct' | 'error' | 'neutral') => {
      const code = resolveKeyCode(rawCode);
      const existingTimer = flashTimersRef.current.get(code);
      if (existingTimer) clearTimeout(existingTimer);

      setFlashStates((prev) => ({ ...prev, [code]: status }));
      const tid = setTimeout(() => {
        setFlashStates((prev) => {
          const next = { ...prev };
          delete next[code];
          return next;
        });
        flashTimersRef.current.delete(code);
      }, 170);
      flashTimersRef.current.set(code, tid);

      if (!showHands) return;
      const meta = KEY_META_BY_CODE.get(code);
      const target = getKeyCenter(code);
      if (!meta || !target) return;

      const hs = handsRef.current[meta.h];
      if (!hs.restFingers.length) return;
      if (hs.pressTimer) clearTimeout(hs.pressTimer);

      const restTip = hs.restFingers[meta.f];
      const dx = target.x - restTip.x;
      const dy = target.y - restTip.y;

      hs.pressFinger = meta.f;
      hs.pressState = status;
      hs.targetPalm = { x: hs.restPalm.x + dx * 0.22, y: hs.restPalm.y + dy * 0.2 + 3 };
      hs.targetFingers = hs.restFingers.map((rf, idx) =>
        idx === meta.f
          ? { x: target.x, y: target.y + 3 }
          : { x: rf.x + dx * 0.12, y: rf.y + dy * 0.1 }
      );

      hs.pressTimer = setTimeout(() => {
        hs.pressFinger = -1;
        hs.pressState = 'neutral';
        syncGuideHands();
      }, 145);
    },
    [getKeyCenter, showHands, syncGuideHands]
  );

  // Sync external key event from the SamTypeShii parent
  useEffect(() => {
    if (!lastKeyEvent) return;
    triggerKeyFeedback(lastKeyEvent.code, lastKeyEvent.status);
  }, [lastKeyEvent, triggerKeyFeedback]);

  // Listen to physical keydown/keyup for physical pressed visual state
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = resolveKeyCode(KEY_META_BY_CODE.has(e.code) ? e.code : e.key);
      if (!KEY_META_BY_CODE.has(code)) return;
      setPressedCodes((prev) => {
        if (prev.has(code)) return prev;
        const next = new Set(prev);
        next.add(code);
        return next;
      });
      // If parent doesn't pass lastKeyEvent, still animate hand & neutral flash automatically
      if (!lastKeyEvent) {
        triggerKeyFeedback(code, 'neutral');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = resolveKeyCode(KEY_META_BY_CODE.has(e.code) ? e.code : e.key);
      setPressedCodes((prev) => {
        if (!prev.has(code)) return prev;
        const next = new Set(prev);
        next.delete(code);
        return next;
      });
    };

    const onBlur = () => setPressedCodes(new Set());

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [lastKeyEvent, triggerKeyFeedback]);

  // Compute resting hand positions dynamically from rendered DOM keys
  const computeRestPositions = useCallback(() => {
    const stage = stageRef.current;
    const svg = svgRef.current;
    if (!stage || !svg) return;

    const stageRect = stage.getBoundingClientRect();
    if (stageRect.width === 0) return;
    svg.setAttribute('viewBox', `0 0 ${stageRect.width} ${stageRect.height}`);

    const pA = getKeyCenter('KeyA');
    const pS = getKeyCenter('KeyS');
    const pD = getKeyCenter('KeyD');
    const pF = getKeyCenter('KeyF');
    const pJ = getKeyCenter('KeyJ');
    const pK = getKeyCenter('KeyK');
    const pL = getKeyCenter('KeyL');
    const pSemi = getKeyCenter('Semicolon');
    const pSpace = getKeyCenter('Space');
    if (!pA || !pS || !pD || !pF || !pJ || !pK || !pL || !pSemi || !pSpace) return;

    const pitch = Math.max(24, pS.x - pA.x);
    const palmDrop = pitch * 2.05;

    const leftPalmX = (pS.x + pD.x) / 2 + pitch * 0.05;
    const leftRest: Point[] = [
      { x: pA.x + pitch * 0.14, y: pA.y + pitch * 0.14 },
      { x: pS.x + pitch * 0.06, y: pS.y + pitch * 0.02 },
      { x: pD.x, y: pD.y - pitch * 0.04 },
      { x: pF.x - pitch * 0.06, y: pF.y + pitch * 0.06 },
      { x: leftPalmX + pitch * 2.05, y: pSpace.y - pitch * 0.04 },
    ];

    const rightPalmX = (pK.x + pL.x) / 2 - pitch * 0.05;
    const rightRest: Point[] = [
      { x: pSemi.x - pitch * 0.14, y: pSemi.y + pitch * 0.14 },
      { x: pL.x - pitch * 0.06, y: pL.y + pitch * 0.02 },
      { x: pK.x, y: pK.y - pitch * 0.04 },
      { x: pJ.x + pitch * 0.06, y: pJ.y + pitch * 0.06 },
      { x: rightPalmX - pitch * 2.05, y: pSpace.y - pitch * 0.04 },
    ];

    const L = handsRef.current.L;
    const R = handsRef.current.R;

    // This callback is re-created on every keystroke (expectedChar flows
    // into its dependency chain), so the ResizeObserver effect re-runs it
    // constantly. Snapping the animated fingers back to rest on each of
    // those runs cancels all motion during fast typing — only (re)initialize
    // on mount or when the layout genuinely changed.
    const layoutUnchanged =
      L.restFingers.length === 5 &&
      R.restFingers.length === 5 &&
      Math.abs(L.restFingers[0].x - leftRest[0].x) < 0.5 &&
      Math.abs(L.restFingers[0].y - leftRest[0].y) < 0.5 &&
      Math.abs(R.restFingers[0].x - rightRest[0].x) < 0.5 &&
      Math.abs(R.restFingers[0].y - rightRest[0].y) < 0.5 &&
      Math.abs(L.keyPitch - pitch) < 0.5;
    if (layoutUnchanged) {
      syncGuideHands();
      return;
    }

    L.keyPitch = pitch;
    L.restPalm = { x: leftPalmX, y: pD.y + palmDrop };
    L.restFingers = leftRest;
    L.palm = { ...L.restPalm };
    L.targetPalm = { ...L.restPalm };
    L.fingers = leftRest.map((pt) => ({ ...pt }));
    L.targetFingers = leftRest.map((pt) => ({ ...pt }));

    R.keyPitch = pitch;
    R.restPalm = { x: rightPalmX, y: pK.y + palmDrop };
    R.restFingers = rightRest;
    R.palm = { ...R.restPalm };
    R.targetPalm = { ...R.restPalm };
    R.fingers = rightRest.map((pt) => ({ ...pt }));
    R.targetFingers = rightRest.map((pt) => ({ ...pt }));

    syncGuideHands();
  }, [getKeyCenter, syncGuideHands]);

  // Re-sync guide whenever expectedChar changes
  useEffect(() => {
    syncGuideHands();
  }, [syncGuideHands]);

  // Observe container resizes for accurate finger alignment
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    computeRestPositions();
    const ro = new ResizeObserver(() => computeRestPositions());
    ro.observe(stage);
    return () => ro.disconnect();
  }, [computeRestPositions]);

  // Smooth 60fps SVG hand animation loop
  useEffect(() => {
    let rafId = 0;
    const isDark = theme === 'dark';

    const drawSingleHand = (groupEl: SVGGElement | null, hs: HandAnimState, isLeft: boolean) => {
      if (!groupEl || !hs.fingers.length) return;
      groupEl.innerHTML = '';

      const { outline, fingerList, px, py, p, s } = buildTypingClubHand(hs, isLeft);
      const baseFill = isDark ? 'url(#tcDarkHandFill)' : 'url(#tcLightHandFill)';
      const baseStroke = isDark ? 'url(#tcDarkStroke)' : 'url(#tcLightStroke)';
      const detailStroke = isDark ? 'rgba(203, 213, 225, 0.25)' : 'rgba(139, 149, 165, 0.42)';

      const handPath = document.createElementNS(SVG_NS, 'path');
      handPath.setAttribute('d', outline);
      handPath.setAttribute('fill', baseFill);
      handPath.setAttribute('stroke', baseStroke);
      handPath.setAttribute('stroke-width', '1.35');
      handPath.setAttribute('stroke-linecap', 'round');
      handPath.setAttribute('stroke-linejoin', 'round');
      groupEl.appendChild(handPath);

      fingerList.forEach((fp, idx) => {
        const isPressed = hs.pressFinger === idx;
        const isGuided = hs.guideFinger === idx && showKeyHint;

        if (isPressed || isGuided) {
          const hl = document.createElementNS(SVG_NS, 'path');
          hl.setAttribute('d', fp.d);
          if (isPressed && hs.pressState === 'error') {
            hl.setAttribute('fill', 'rgba(239, 68, 68, 0.2)');
            hl.setAttribute('stroke', '#ef4444');
          } else {
            hl.setAttribute('fill', 'rgba(56, 189, 248, 0.18)');
            hl.setAttribute('stroke', isDark ? '#38bdf8' : '#3b82f6');
          }
          hl.setAttribute('stroke-width', '1.8');
          hl.setAttribute('stroke-linejoin', 'round');
          groupEl.appendChild(hl);
        }

        const { fc, r, tip } = fp;
        const nailCx = tip.x + fc.ux * (r * 0.14);
        const nailCy = tip.y + fc.uy * (r * 0.14);
        const nail = document.createElementNS(SVG_NS, 'ellipse');
        nail.setAttribute('cx', nailCx.toFixed(1));
        nail.setAttribute('cy', nailCy.toFixed(1));
        nail.setAttribute('rx', (r * 0.44).toFixed(1));
        nail.setAttribute('ry', (r * 0.54).toFixed(1));
        const deg = (Math.atan2(fc.dy, fc.dx) * 180) / Math.PI + 90;
        nail.setAttribute('transform', `rotate(${deg.toFixed(1)} ${nailCx.toFixed(1)} ${nailCy.toFixed(1)})`);
        nail.setAttribute('fill', 'none');
        nail.setAttribute(
          'stroke',
          isPressed || isGuided
            ? isPressed && hs.pressState === 'error'
              ? '#ef4444'
              : isDark
              ? '#38bdf8'
              : '#3b82f6'
            : detailStroke
        );
        nail.setAttribute('stroke-width', '0.9');
        groupEl.appendChild(nail);
      });

      const palmCurve = document.createElementNS(SVG_NS, 'path');
      palmCurve.setAttribute(
        'd',
        `M ${(px + p * 0.45 * s).toFixed(1)} ${(py + p * 0.12).toFixed(1)} Q ${(px + p * 0.22 * s).toFixed(1)} ${(py + p * 0.48).toFixed(1)}, ${(px + p * 0.58 * s).toFixed(1)} ${(py + p * 0.78).toFixed(1)}`
      );
      palmCurve.setAttribute('fill', 'none');
      palmCurve.setAttribute('stroke', detailStroke);
      palmCurve.setAttribute('stroke-width', '1');
      palmCurve.setAttribute('stroke-linecap', 'round');
      groupEl.appendChild(palmCurve);
    };

    const tick = () => {
      const lerp = 0.24;
      const { L, R } = handsRef.current;
      for (const hs of [L, R]) {
        if (!hs.fingers.length) continue;
        hs.palm.x += (hs.targetPalm.x - hs.palm.x) * lerp;
        hs.palm.y += (hs.targetPalm.y - hs.palm.y) * lerp;
        for (let i = 0; i < hs.fingers.length; i++) {
          hs.fingers[i].x += (hs.targetFingers[i].x - hs.fingers[i].x) * lerp;
          hs.fingers[i].y += (hs.targetFingers[i].y - hs.fingers[i].y) * lerp;
        }
      }
      if (showHands) {
        drawSingleHand(leftHandRef.current, L, true);
        drawSingleHand(rightHandRef.current, R, false);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [showHands, showKeyHint, theme]);

  const isDark = theme === 'dark';

  return (
    <div
      ref={stageRef}
      className={`relative w-full max-w-[740px] mx-auto pb-28 select-none ${className}`}
    >
      {/* TypingClub Flat Minimalist Keyboard */}
      <div
        className={`w-full flex flex-col gap-1 p-2 rounded-lg border transition-colors ${
          isDark ? 'bg-[#0f141e] border-[#1e293b]' : 'bg-[#fafafa] border-[#e5e7eb]'
        }`}
        aria-label="Interactive Keyboard"
      >
        {KEYBOARD_ROWS.map((row, rowIdx) => (
          <div key={rowIdx} className="flex gap-1 w-full">
            {row.map((k) => {
              const isHint = showKeyHint && expectedSet.has(k.code);
              const isPressed = pressedCodes.has(k.code);
              const flash = flashStates[k.code];

              let keyColorClass = isDark
                ? 'bg-[#141a26] border-[#263145] text-slate-400 shadow-[0_1px_0_#090c12] hover:border-[#3b4b66] hover:text-slate-200'
                : 'bg-white border-[#d1d5db] text-gray-500 shadow-[0_1px_0_#e5e7eb] hover:border-gray-400 hover:text-gray-700';

              if (flash === 'correct') {
                keyColorClass = 'bg-emerald-500 border-emerald-600 text-white shadow-[0_0_10px_rgba(34,197,94,0.35)]';
              } else if (flash === 'error') {
                keyColorClass = 'bg-rose-500 border-rose-600 text-white shadow-[0_0_10px_rgba(239,68,68,0.35)]';
              } else if (isHint) {
                keyColorClass = isDark
                  ? 'bg-sky-500 border-sky-400 text-slate-950 font-semibold shadow-[0_2px_10px_rgba(56,189,248,0.4)]'
                  : 'bg-[#4285f4] border-[#2563eb] text-white font-semibold shadow-[0_2px_8px_rgba(66,133,244,0.38)]';
              }

              return (
                <button
                  key={k.code}
                  ref={(el) => {
                    if (el) keyButtonRefs.current.set(k.code, el);
                    else keyButtonRefs.current.delete(k.code);
                  }}
                  type="button"
                  tabIndex={-1}
                  style={{ flex: `${k.u ?? 1} 1 0%` }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setPressedCodes((prev) => new Set(prev).add(k.code));
                    if (onVirtualKey && k.key) {
                      onVirtualKey(k.key, k.code);
                    } else {
                      triggerKeyFeedback(k.code, 'neutral');
                    }
                  }}
                  onPointerUp={() =>
                    setPressedCodes((prev) => {
                      const next = new Set(prev);
                      next.delete(k.code);
                      return next;
                    })
                  }
                  onPointerLeave={() =>
                    setPressedCodes((prev) => {
                      if (!prev.has(k.code)) return prev;
                      const next = new Set(prev);
                      next.delete(k.code);
                      return next;
                    })
                  }
                  className={`relative h-9 sm:h-10 min-w-0 flex flex-col items-center justify-center rounded-[5px] border transition-all duration-75 cursor-pointer ${
                    k.mod ? 'text-[8px] sm:text-[10px] font-normal' : 'text-[10px] sm:text-xs font-medium'
                  } ${isPressed ? 'translate-y-[1.5px] scale-[0.97]' : ''} ${keyColorClass}`}
                >
                  {k.sub && (
                    <span className="text-[8px] opacity-60 leading-none mb-0.5">{k.sub}</span>
                  )}
                  <span className="leading-none">{k.label}</span>
                  {k.homing && (
                    <span className="absolute bottom-[5px] left-1/2 -translate-x-1/2 w-2.5 h-[1.5px] rounded-full bg-current opacity-35" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* TypingClub Animated Hand Guide SVG Overlay */}
      <svg
        ref={svgRef}
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible transition-opacity duration-200 ${
          showHands ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <defs>
          <linearGradient id="tcLightHandFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="78%" stopColor="#ffffff" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="tcDarkHandFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" stopOpacity="0.58" />
            <stop offset="78%" stopColor="#0f172a" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="tcLightStroke" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b95a5" stopOpacity="0.9" />
            <stop offset="80%" stopColor="#9ca3af" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#9ca3af" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="tcDarkStroke" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.65" />
            <stop offset="80%" stopColor="#94a3b8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <g ref={leftHandRef} />
        <g ref={rightHandRef} />
      </svg>
    </div>
  );
};

export default TypingClubKeyboard;
