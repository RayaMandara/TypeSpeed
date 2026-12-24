# Sound attribution

The default Creamy letter sample, `creamy/linear.wav`, is from
[ASMR KEYBOARD](https://mechvibes.com/sound-packs/asmr-keyboard-2)
by Angel Lozano (MechVibes, revision 2, CC0). A strike starting at 482 ms
was pitch-shifted, low-pass filtered, amplified, limited and faded.

`quack.wav` is trimmed, amplified and faded from
[single quack from a duck](https://freesound.org/people/Mikes-MultiMedia/sounds/418509/)
by Mikes-MultiMedia, extracted from squashy555's ducks1.wav (CC0).

The remaining keyboard samples are short slices of **real mechanical keyboard typing
recordings** downloaded from [MechVibes Sound Effects](https://mechvibes.com/sound-effects).
Slicing script: `scripts/slice-sounds.mjs` (original WAV downloads are kept
outside the repository; re-download from the source URLs below to regenerate).

| Files | Source recording | Author | License |
| --- | --- | --- | --- |
| `creamy/{key-press,spacebar,enter,backspace}.wav` | [Aula F75 Max typing](https://mechvibes.com/sound-packs/aula-f75-max-leobog-reaper-switch-2) — Leobog Reaper switches | SL4RZX (`samuel-quiceno`) | **CC0** — no credit required |
| `thocky/*.wav` | [SteelSeries Apex 3 TKL typing](https://mechvibes.com/sound-packs/thocky-keyboard) — Whisper-Quiet Gaming switches | Nqdv | **CC0** — no credit required |
| `poppy/*.wav` | [Verve68 HE typing](https://mechvibes.com/sound-packs/verve68-he) — Akko magnetic switches | a1. ☆ (`member-160`) | **CC BY 4.0** — credit required |

## Required attribution (poppy profile, CC BY 4.0)

"Verve68 HE typing" by a1. ☆, sourced from MechVibes, licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Notes

- `key-press`, `spacebar`, `enter` and `backspace` are distinct strikes cut
  from the same source recording. Roles were assigned by measured spectral
  character (low-band energy ratio for depth, zero-crossing rate for
  brightness) — the physical key pressed in each slice is not identifiable.
- Explored but not used: pixabay.com (HTTP 403, unreachable) and
  freesound.org sound 546165 "Keyboard Typing 8 (HHKB, Topre)" by grcekh
  (CC0, reachable but not required once MechVibes samples covered all three
  profiles).
