# Sound sources of the score

Checked and downloaded on 25 December 2026. Both packs are CC0 1.0 (public domain dedication): no credit needed, commercial use allowed. I read the licence file of each pack, and copies sit next to the samples in `film/out/samples/`.

`score.py` holds the full list of 440 files (601 MB) in its tables `SUS`, `SPIC`, `PLUCK`, `HIT` and `ONE`. It downloads any file that is missing.

## 1. VSCO 2 Community Edition

- Address: https://github.com/sgossner/VSCO-2-CE
- Licence: CC0 1.0, https://github.com/sgossner/VSCO-2-CE/blob/master/LICENSE
- Files used: 297

| Folder | Used for | Files |
|---|---|---|
| Strings/Violin Section: susVib, Spic, Trem | melody, string figure, tension | 68 |
| Strings/Viola Section: susvib, spic, trem | inner voices, string figure, tension | 60 |
| Strings/Cello Section: susvib, spic | low lines, string figure | 64 |
| Strings/Solo Contrabass: SusVib, Spic | bass | 38 |
| Brass: F Horn/sus, Tenor Trombone/sus, Trumpet/sus, Tuba/sus | brass | 56 |
| Woodwinds/Flute/susvib | the bansuri-like flute | 6 |
| VSCO 1 Percussion/drums/other/ethnic/giant: mallet | big drums | 4 |
| VSCO 1 Percussion/varMetal/Cymbals/clash | one crash | 1 |

## 2. Versilian Community Sample Library (VCSL)

- Address: https://github.com/sgossner/VCSL
- Licence: CC0 1.0, https://github.com/sgossner/VCSL/blob/master/LICENSE
- Files used: 143

| Folder | Used for | Files |
|---|---|---|
| Chordophones: Concert Harp, Strumstick/Finger, Dan Tranh/Normal, Grand Piano Kawai/Sustains | harp, rubab-like pluck, body of the santoor, low piano under hits | 76 |
| Idiophones: Clash Cymbals 1, Suspended Cymbal 1 and 2, Gong 1, Glockenspiel, Shaker Small, Vibraphone/Bowed | cymbals, gong, glints, halo | 17 |
| Membranophones: Bass Drum 2, Legacy Toms, Timpani 1, Conga, Darbuka, Frame Drum, Snare Drum Rope Tension/Low | big drums, dhol colour, timpani | 50 |

## 3. Made in code, no recording

Tanpura, the struck strings of the santoor, the distant voices, night air, breath noise of the flute, low synth, booms, risers and the hall.

## Tuning

Every pitched file was measured. These packs call middle C "C3", an octave lower than usual, except the harp, which uses normal names. `score.py` corrects each note by its measured pitch.
