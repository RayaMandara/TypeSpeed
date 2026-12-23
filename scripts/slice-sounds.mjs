// Slices real recorded typing WAVs into individual keystroke samples.
//
//   node scripts/slice-sounds.mjs
//
// Sources (downloaded from https://mechvibes.com/sound-effects, real
// mechanical keyboard recordings — see public/sounds/ATTRIBUTION.md):
//   creamy.wav <- aula-f75-max-typing-sl4rzx.wav    (CC0)
//   thocky.wav <- steelseries-apex-3-tkl-typing-nqdv.wav (CC0)
//   poppy.wav  <- verve68-he-typing-a1.wav          (CC BY 4.0)
//
// For every source it detects keystroke onsets, cuts one strike per file,
// and assigns key roles by measured character:
//   key-press  - clean, representative strike
//   spacebar   - deepest strike (highest low-band energy ratio)
//   enter      - second-deepest distinct strike
//   backspace  - brightest distinct strike (highest zero-crossing rate)
// Output: public/sounds/<profile>/{key-press,spacebar,enter,backspace}.wav

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCES = {
  creamy: join(process.env.TEMP, "mv-creamy.wav"),
  thocky: join(process.env.TEMP, "mv-thocky.wav"),
  poppy: join(process.env.TEMP, "mv-poppy.wav"),
};
const OUT_DIR = join(ROOT, "public", "sounds");

const FRAME = 220; // ~5 ms
const MIN_GAP_FRAMES = 12; // ~60 ms between strikes
const PRE_ROLL = 176; // 4 ms before the onset
const MAX_LEN = 9680; // 220 ms cap
const TARGET_PEAK = 0.75;

function readWavMono(filePath) {
  const b = readFileSync(filePath);
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error(`not a WAV: ${filePath}`);
  }
  let off = 12;
  let fmt = null;
  let data = null;
  while (off + 8 <= b.length) {
    const id = b.toString("ascii", off, off + 4);
    const size = b.readUInt32LE(off + 4);
    if (id === "fmt ") {
      fmt = {
        format: b.readUInt16LE(off + 8),
        channels: b.readUInt16LE(off + 10),
        rate: b.readUInt32LE(off + 12),
        bits: b.readUInt16LE(off + 22),
      };
    }
    if (id === "data") data = b.subarray(off + 8, off + 8 + size);
    off += 8 + size + (size % 2);
  }
  if (!fmt || !data) throw new Error("missing fmt/data chunk");
  if (fmt.format !== 1 || fmt.bits !== 16) {
    throw new Error(`unsupported WAV encoding: format=${fmt.format} bits=${fmt.bits}`);
  }

  const frames = data.length / (2 * fmt.channels);
  const mono = new Float64Array(frames);
  for (let i = 0; i < frames; i += 1) {
    let sum = 0;
    for (let c = 0; c < fmt.channels; c += 1) {
      sum += data.readInt16LE((i * fmt.channels + c) * 2) / 32768;
    }
    mono[i] = sum / fmt.channels;
  }
  return { mono, rate: fmt.rate };
}

function detectOnsets(mono) {
  const frames = Math.floor(mono.length / FRAME);
  const rms = new Float64Array(frames);
  for (let f = 0; f < frames; f += 1) {
    let sum = 0;
    for (let i = 0; i < FRAME; i += 1) {
      const v = mono[f * FRAME + i];
      sum += v * v;
    }
    rms[f] = Math.sqrt(sum / FRAME);
  }
  const sorted = Float64Array.from(rms).sort();
  const peak = sorted[sorted.length - 1];
  const floor = sorted[Math.floor(sorted.length * 0.3)];
  const threshold = Math.max(floor * 3, peak * 0.12);

  const onsets = [];
  for (let f = 1; f < frames; f += 1) {
    if (
      rms[f] > threshold &&
      rms[f] > rms[f - 1] &&
      (onsets.length === 0 || f - onsets[onsets.length - 1] >= MIN_GAP_FRAMES)
    ) {
      onsets.push(f);
    }
  }
  return onsets.map((f) => f * FRAME);
}

function features(slice, rate) {
  let peak = 0;
  let energy = 0;
  let zc = 0;
  let prev = 0;
  // One-pole low-pass at 500 Hz to measure depth.
  let lp = 0;
  let lowEnergy = 0;
  let highEnergy = 0;
  const a = 1 - Math.exp((-2 * Math.PI * 500) / rate);

  for (const v of slice) {
    peak = Math.max(peak, Math.abs(v));
    energy += v * v;
    if ((v >= 0) !== (prev >= 0)) zc += 1;
    prev = v;
    lp += a * (v - lp);
    lowEnergy += lp * lp;
    const high = v - lp;
    highEnergy += high * high;
  }
  const lowRatio = lowEnergy + highEnergy > 0 ? lowEnergy / (lowEnergy + highEnergy) : 0;
  return {
    peak,
    rms: Math.sqrt(energy / slice.length),
    zcr: zc / slice.length,
    lowRatio,
  };
}

function normalize(slice) {
  let peak = 0;
  for (const v of slice) peak = Math.max(peak, Math.abs(v));
  if (peak === 0) return slice;
  const scale = TARGET_PEAK / peak;
  const out = Float64Array.from(slice, (v) => v * scale);
  const fadeIn = Math.min(88, Math.floor(out.length / 8)); // 2 ms
  const fadeOut = Math.min(440, Math.floor(out.length / 4)); // 10 ms
  for (let i = 0; i < fadeIn; i += 1) out[i] *= i / fadeIn;
  for (let i = 0; i < fadeOut; i += 1) out[out.length - 1 - i] *= i / fadeOut;
  return out;
}

function writeWavMono(filePath, samples, rate) {
  const buffer = Buffer.alloc(44 + samples.length * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + samples.length * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  writeFileSync(filePath, buffer);
}

const report = {};

for (const [profile, source] of Object.entries(SOURCES)) {
  const { mono, rate } = readWavMono(source);
  const onsets = detectOnsets(mono);

  const strikes = [];
  for (let i = 0; i < onsets.length; i += 1) {
    const start = Math.max(0, onsets[i] - PRE_ROLL);
    const nextStart = i + 1 < onsets.length ? onsets[i + 1] - 110 : mono.length;
    const end = Math.min(mono.length, nextStart, start + MAX_LEN);
    if (end - start < rate * 0.03) continue; // skip slivers
    const slice = mono.subarray(start, end);
    const feat = features(slice, rate);
    if (feat.peak < 0.02) continue;
    strikes.push({ index: i, start, slice, ...feat });
  }

  if (strikes.length < 4) {
    throw new Error(`${profile}: only ${strikes.length} strikes detected`);
  }

  const loudest = Math.max(...strikes.map((s) => s.peak));
  const candidates = strikes.filter((s) => s.peak >= loudest * 0.5);

  const used = new Set();
  const pick = (score, filter = () => true) => {
    const pool = candidates
      .filter((s) => !used.has(s.index) && filter(s))
      .sort((a, b) => score(b) - score(a));
    const chosen = pool[0] ?? candidates.filter((s) => !used.has(s.index))[0];
    used.add(chosen.index);
    return chosen;
  };

  // Representative strike: loudest, isolated (median brightness).
  const keyPress = pick((s) => s.peak * (1 - Math.abs(s.zcr - medianZcr(candidates))));
  const spacebar = pick((s) => s.lowRatio); // deepest
  const enter = pick((s) => s.lowRatio); // second deepest
  const backspace = pick((s) => s.zcr); // brightest

  function medianZcr(list) {
    const sorted = list.map((s) => s.zcr).sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }

  const dir = join(OUT_DIR, profile);
  mkdirSync(dir, { recursive: true });

  report[profile] = {};
  const assign = { "key-press": keyPress, spacebar, enter, backspace };
  for (const [name, strike] of Object.entries(assign)) {
    const normalized = normalize(Float64Array.from(strike.slice));
    writeWavMono(join(dir, `${name}.wav`), normalized, rate);
    report[profile][name] = {
      onsetSec: +(strike.start / rate).toFixed(2),
      durMs: Math.round((strike.slice.length / rate) * 1000),
      peak: +strike.peak.toFixed(3),
      lowRatio: +strike.lowRatio.toFixed(3),
      zcr: +strike.zcr.toFixed(4),
    };
  }
}

console.log(JSON.stringify(report, null, 2));
