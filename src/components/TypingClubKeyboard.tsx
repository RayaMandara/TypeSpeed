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
  rowPitch: number;
  velocity: Point[];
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
    rowPitch: 44,
    velocity: Array.from({ length: 6 }, () => ({ x: 0, y: 0 })),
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

// Work in key-width units, mirrored around the palm for the right hand.
function handShape(h: HandAnimState, side: number) {
  const local = (pt: Point) => ({
    x: side * (pt.x - h.palm.x) / h.keyPitch,
    y: (pt.y - h.palm.y) / h.rowPitch,
  });
  const tips = h.fingers.map(local);
  const bases = [-0.93, -0.36, 0.24, 0.84];
  const heights = [-0.98, -1.16, -1.23, -1.1];
  const widths = [0.204, 0.228, 0.244, 0.236];
  const digits = bases.map((x, i) => {
    const y = heights[i];
    const { x: tx, y: ty } = tips[i];
    const r = widths[i];
    const dx = tx - x;
    const reach = Math.max(0.12, y - ty);
    // A curled finger projects a shorter last segment. Uncurl as it reaches forward.
    const curl = Math.max(0, Math.min(1, (2.05 - reach) / 0.92));
    const bend = [0.15, 0.15, 0.14, 0.11][i] * curl * Math.max(0, 1 - Math.abs(dx) * 0.7);
    const joint = x + dx * 0.61 - bend * 0.8;
    const jy = y - reach * (0.53 + curl * 0.11);
    const slope = dx * 0.18 + bend * 0.09;
    const knuckle = r * Math.min(1.48, Math.hypot(1.12, dx / reach));
    const angle = Math.atan2(tx - joint, jy - ty) * 0.78;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const cap = (across: number, forward: number) =>
      `${tx + across*cos + forward*sin} ${ty + across*sin - forward*cos}`;
    const crown = r * (1.46 - 0.32*curl);
    const start = `${x - r * 1.15} ${y}`;
    const end = `${x + r * 1.15} ${y}`;
    const edge = `
      C ${x-r*1.13+(joint-x)*0.31} ${y-reach*0.24} ${joint-knuckle-slope} ${jy+reach*0.18} ${joint-knuckle} ${jy}
      S ${cap(-r, -reach*0.12)} ${cap(-r, 0)}
      C ${cap(-r, crown)} ${cap(r, crown)} ${cap(r, 0)}
      C ${cap(r, -reach*0.12)} ${joint+knuckle+slope} ${jy-reach*0.18} ${joint+knuckle} ${jy}
      S ${x+r*1.13+(joint-x)*0.31} ${y-reach*0.24} ${end}`;
    return { start, edge, end, r, angle: angle * 180 / Math.PI,
      crease: `M ${joint-r*0.52} ${jy} q ${r*0.5} -0.055 ${r} 0` };
  });

  const { x, y } = tips[4];
  digits.push({
    start: '1.22 -0.23',
    edge: `C 1.44 -0.26 ${x-0.32} ${y+0.08} ${x-0.22} ${y-0.12}
      C ${x-0.06} ${y-0.44} ${x+0.32} ${y-0.26} ${x+0.24} ${y+0.11}
      C ${x+0.12} ${y+0.57} 1.51 0.47 1.13 0.74`,
    end: '1.13 0.74', angle: 26, r: 0.265, crease: '',
  });
  let outline = 'M -1.97 2.52 C -1.69 1.83 -1.16 1.27 -1.19 0.58 Q -1.26 -0.25 ' + digits[0].start;
  digits.forEach(({ edge }, i) => {
    outline += edge;
    if (i < 3) {
      const gap = (bases[i] + bases[i+1]) / 2;
      const low = Math.max(heights[i], heights[i+1]) + 0.12;
      outline += ` C ${gap-0.06} ${low} ${gap+0.06} ${low} ${digits[i+1].start}`;
    } else if (i === 3) {
      outline += ' C 1.13 -0.68 0.99 -0.21 1.22 -0.23';
    }
  });
  outline += ' C 0.69 1.07 0.4 1.12 0.16 1.56 L -0.33 2.52';
  return { outline, digits, tips };
}

function reachKey(h: HandAnimState, finger: number, key: Point, pressed: boolean) {
  const rest = h.restFingers[finger];
  // Use the thumb's natural contact point within the long spacebar.
  const contactX = finger === 4 && Math.abs(key.x - rest.x) < 2 * h.keyPitch
    ? rest.x + (key.x - rest.x) * 0.2
    : key.x;
  const dx = contactX - rest.x;
  const dy = key.y - rest.y;
  const p = h.keyPitch;
  const row = h.rowPitch;
  // Let the wrist carry long reaches, keeping the fingers in order.
  const stretch = p * (finger === 4 ? 0.52 : dy > 0 ? 0.32 : 0.58);
  const shiftX = dx - Math.max(-stretch, Math.min(stretch, dx*0.56));
  const shiftY = dy < 0 ? dy * 0.46 : Math.max(dy * 0.72, dy - row * 0.38);
  const dip = pressed ? row*0.09 : 0;
  h.targetPalm = { x: h.restPalm.x + shiftX, y: h.restPalm.y + shiftY + dip*0.45 };
  h.targetFingers = h.restFingers.map((pt, i) => {
    if (i === finger) return { x: contactX, y: key.y + dip };
    if (i === 4) {
      const thumbDrift = Math.max(-0.25*p, Math.min(0.25*p, shiftX*0.26));
      return { x: pt.x + shiftX - thumbDrift, y: pt.y + shiftY };
    }
    // Move adjacent fingers out of the way, but allow a gap on the trailing side.
    const distance = Math.abs(i - finger);
    const follow = 1 / (1 + distance);
    const freeReach = dx - shiftX;
    const pushing = (pt.x - rest.x) * freeReach > 0;
    const spread = finger === 4 ? 0 : pushing
      ? Math.sign(freeReach) * Math.max(0, Math.abs(freeReach) - distance * p * 0.015)
      : freeReach * follow * 0.58;
    const clearance = pushing && finger !== 4 && dy > 0
      ? Math.sign(pt.x - rest.x) * Math.min(1, dy/row) * p * 0.14 * follow
      : 0;
    return {
      x: pt.x + shiftX + spread + clearance,
      y: pt.y + shiftY + (dy-shiftY)*follow*0.38 - dip*follow,
    };
  });
}

function spring(pt: Point, goal: Point, velocity: Point, speed: number, dt: number) {
  // Analytic damped spring, preserving momentum when a new key interrupts a reach.
  const ratio = 0.73;
  const damping = speed * ratio;
  const frequency = speed * Math.sqrt(1 - ratio ** 2);
  const decay = Math.exp(-damping*dt);
  const c = Math.cos(frequency*dt);
  const s = Math.sin(frequency*dt)/frequency;
  let moving = false;
  for (const axis of ['x','y'] as const) {
    const offset = pt[axis]-goal[axis];
    const v = velocity[axis];
    if (Math.abs(offset)<0.025 && Math.abs(v)<0.7) {
      pt[axis] = goal[axis];
      velocity[axis] = 0;
    } else {
      pt[axis] = goal[axis] + decay*(offset*c + (v+damping*offset)*s);
      velocity[axis] = decay*(v*c - (damping*v+speed*speed*offset)*s);
      moving = true;
    }
  }
  return moving;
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
  const redraw = useRef(() => {});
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

  const guideCodes = useRef(expectedCodes);
  const syncGuideHands = useCallback(() => {
    redraw.current();
    const { L, R } = handsRef.current;
    for (const hs of [L, R]) {
      hs.guideFinger = -1;
      if (!hs.restFingers.length) continue;
      if (hs.pressFinger === -1) {
        hs.targetPalm = { ...hs.restPalm };
        hs.targetFingers = hs.restFingers.map((pt) => ({ ...pt }));
      }
    }

    if (!showHands || !guideCodes.current.length) return;

    for (const code of guideCodes.current) {
      const meta = KEY_META_BY_CODE.get(code);
      const target = getKeyCenter(code);
      if (!meta || !target) continue;
      const hs = handsRef.current[meta.h];
      if (!hs.restFingers.length) continue;

      hs.guideFinger = meta.f;
      if (hs.pressFinger === -1) {
        reachKey(hs, meta.f, target, false);
      }
    }
  }, [getKeyCenter, showHands]);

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

      hs.pressFinger = meta.f;
      hs.pressState = status;
      reachKey(hs, meta.f, target, true);
      redraw.current();

      hs.pressTimer = setTimeout(() => {
        hs.pressFinger = -1;
        hs.pressState = 'neutral';
        syncGuideHands();
      }, 96);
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

    const pitch = pS.x - pA.x;
    const rowPitch = (pSpace.y - pD.y)/2;
    const palmDrop = rowPitch * 2.32;

    // Rest in a small arc. Only the reaching finger needs to land on a key center.
    const leftPalmX = (pS.x + pD.x) / 2 - pitch * 0.32;
    const rightPalmX = (pK.x + pL.x) / 2 + pitch * 0.32;
    const relaxed = (palmX: number, side: number, homeY: number) => [
      { x: palmX - side * pitch * 0.59, y: homeY + rowPitch * 0.38 },
      { x: palmX - side * pitch * 0.04, y: homeY + rowPitch * 0.14 },
      { x: palmX + side * pitch * 0.56, y: homeY + rowPitch * 0.03 },
      { x: palmX + side * pitch * 1.2, y: homeY + rowPitch * 0.2 },
      { x: palmX + side * pitch * 1.94, y: pSpace.y - rowPitch * 0.24 },
    ];
    const leftRest = relaxed(leftPalmX, 1, pD.y);
    const rightRest = relaxed(rightPalmX, -1, pK.y);

    const L = handsRef.current.L;
    const R = handsRef.current.R;

    const layoutUnchanged =
      L.restFingers.length === 5 &&
      R.restFingers.length === 5 &&
      Math.abs(L.restFingers[0].x - leftRest[0].x) < 0.5 &&
      Math.abs(L.restFingers[0].y - leftRest[0].y) < 0.5 &&
      Math.abs(R.restFingers[0].x - rightRest[0].x) < 0.5 &&
      Math.abs(R.restFingers[0].y - rightRest[0].y) < 0.5 &&
      Math.abs(L.keyPitch - pitch) < 0.5;
    if (layoutUnchanged && Math.abs(L.rowPitch - rowPitch) < 0.5) return;

    for (const hand of [L, R]) {
      hand.velocity.forEach(v => { v.x = v.y = 0; });
    }

    L.rowPitch = R.rowPitch = rowPitch;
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
    guideCodes.current = expectedCodes;
    syncGuideHands();
  }, [expectedCodes, syncGuideHands]);

  useEffect(() => {
    const timers = flashTimersRef.current;
    const hands = handsRef.current;
    return () => {
      timers.forEach(clearTimeout);
      for (const hand of Object.values(hands)) {
        if (hand.pressTimer) clearTimeout(hand.pressTimer);
      }
    };
  }, []);

  // Observe container resizes for accurate finger alignment
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    computeRestPositions();
    const ro = new ResizeObserver(() => computeRestPositions());
    ro.observe(stage);
    return () => ro.disconnect();
  }, [computeRestPositions]);

  useEffect(() => {
    if (!showHands) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const dark = theme === 'dark';
    const draw = (group: SVGGElement | null, h: HandAnimState, side: number) => {
      if (!group || !h.fingers.length) return;
      const { outline, digits, tips } = handShape(h, side);
      group.setAttribute('transform', `translate(${h.palm.x} ${h.palm.y}) scale(${side*h.keyPitch} ${h.rowPitch})`);
      let index = 0;
      function path(d: string, fill: string, stroke: string, width: number, transform = '') {
        let el = group!.children[index++];
        if (!el) {
          el = document.createElementNS(SVG_NS, 'path');
          el.setAttribute('vector-effect', 'non-scaling-stroke');
          el.setAttribute('stroke-linecap', 'round');
          el.setAttribute('stroke-linejoin', 'round');
          group!.appendChild(el);
        }
        el.setAttribute('d', d);
        el.setAttribute('fill', fill);
        el.setAttribute('stroke', stroke);
        el.setAttribute('stroke-width', String(width));
        el.setAttribute('transform', transform);
      }
      const detail = dark ? '#dceafe55' : '#53678666';
      path(outline, dark ? 'url(#tcDarkHandFill)' : 'url(#tcLightHandFill)',
        dark ? 'url(#tcDarkStroke)' : 'url(#tcLightStroke)', 1.4);
      const active = h.pressFinger >= 0 ? h.pressFinger : showKeyHint ? h.guideFinger : -1;
      const color = h.pressState === 'error' ? '#fb7185' : h.pressState === 'correct' ? '#34d399' : dark ? '#55d6ff' : '#2563eb';

      const finger = digits[active];
      const gradient = `tc${active === 4 ? 'Thumb' : 'Finger'}${color.slice(1)}`;
      const edge = finger ? 'M '+finger.start+finger.edge : '';
      path(edge, `url(#${gradient})`, 'none', 0);
      path(edge, 'none', `url(#${gradient}Stroke)`, 2);
      path('M 1.32 0.04 Q 0.98 0.15 0.8 0.55 M -0.86 -0.56 Q -0.82 -0.25 -0.72 -0.1', 'none', detail, 0.85);
      digits.forEach(({ r, angle, crease }, i) => {
        const { x, y } = tips[i];
        path(crease, 'none', detail, 0.9);
        path('M -.56 -.27 Q -.55 -.72 0 -.72 Q .55 -.72 .56 -.27 L .52 .25 Q .48 .55 0 .55 Q -.48 .55 -.52 .25 Z',
          active === i ? '#ffffff25' : '#ffffff10', active === i ? color : detail, 0.9,
          `translate(${x} ${y}) rotate(${angle}) scale(${r})`);
      });
    };

    let frame = 0;
    let last = 0;
    const tick = (time: number) => {
      const dt = reduced.matches ? 1 : last ? Math.min((time-last)/1000, 0.05) : 1/60;
      last = time;
      let moving = false;
      const { L, R } = handsRef.current;
      for (const h of [L,R]) {
        moving = spring(h.palm,h.targetPalm,h.velocity[5],29,dt) || moving;
        h.fingers.forEach((pt,i) => {
          const active = h.pressFinger >= 0 ? h.pressFinger : h.guideFinger;
          const speed = active === i ? (h.pressFinger === i ? 58 : 39) : 31;
          moving = spring(pt,h.targetFingers[i],h.velocity[i],speed,dt) || moving;
        });
      }
      draw(leftHandRef.current,L,1);
      draw(rightHandRef.current,R,-1);
      frame = moving && !reduced.matches ? requestAnimationFrame(tick) : 0;
    };
    redraw.current = () => {
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    redraw.current();
    return () => {
      cancelAnimationFrame(frame);
      redraw.current = () => {};
    };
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
          {['#fb7185', '#34d399', isDark ? '#55d6ff' : '#2563eb'].flatMap(color =>
            ['Thumb', 'Finger'].flatMap(name => ['', 'Stroke'].map(suffix => (
              <linearGradient key={name+color+suffix} id={'tc'+name+color.slice(1)+suffix}
                x1={name === 'Thumb' ? 1 : 0} x2="0" y1="0" y2={name === 'Thumb' ? 0 : 1}>
                <stop stopColor={color} stopOpacity={suffix ? 1 : 0.32} />
                <stop offset=".38" stopColor={color} stopOpacity={suffix ? 0.85 : 0.29} />
                <stop offset="1" stopColor={color} stopOpacity="0" />
              </linearGradient>
            )))
          )}
          <linearGradient id="tcLightHandFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="78%" stopColor="#ffffff" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="tcDarkHandFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7895bb" stopOpacity="0.31" />
            <stop offset="78%" stopColor="#47618c" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="tcLightStroke" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b95a5" stopOpacity="0.9" />
            <stop offset="80%" stopColor="#9ca3af" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#9ca3af" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="tcDarkStroke" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.84" />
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
