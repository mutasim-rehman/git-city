# Finishing the film

`finish.py` makes the film from the cut list. `check.py` proves it is clean. In the lines below, `python` is
`C:/Users/Victus/AppData/Local/Programs/Python/Python313/python.exe`.

| Step | Command | Result | Time |
|---|---|---|---|
| Judge the rhythm | `python film/finish.py proof` | `proof.mp4`, 960 wide, frame number and shot name in the black bar | 20 s, up to 50 s while the studio films |
| Sound alone | `python film/finish.py mix` | `northstar-mix.wav`, 48 kHz, 24 bit | 5 to 10 s |
| Finished film | `python film/finish.py master` | `northstar.mp4` | 70 s |
| Without the two lines | `python film/finish.py master --clean` | `northstar-clean.mp4` | 45 s |
| 4K | `python film/finish.py master --4k` | `northstar-4k.mp4`, needs `<name>-4k.mkv` for every take | 4 to 5 min |
| Small pictures | `python film/finish.py thumbs` | PNG and JPG, 1920 x 1080 | 3 s |
| Text cards on stills | `python film/finish.py card --still a.jpg --steps` | PNG, `--steps` adds the arrival | 5 s |
| Everything and the check | `python film/finish.py all` | all of the above except 4K | 3 to 4 min |
| Check | `python film/check.py film/out/versions/v07/northstar.mp4 --sheets` | verdict, `-check.txt`, sheets of all frames in `frames/` | 40 s, 4K 55 s |
| Check one take | `python film/check.py film/out/takes/s01.mkv` | verdict for that shot, small drafts fail on size only | 3 s |

Every run makes a new folder `film/out/versions/vNN` with a copy of the cut list. `--into v07` adds to a folder that is there,
but no film, sound or picture is ever written over. Only one run of `finish.py` works at a time. `--cut other.json` uses another cut list.

## The cut list, `film/cut.json`

- **shots.** `take` is the file name without `.mkv`. `start` and `frames` are in film frames, `from` is the first frame used of the take.
  Shots must follow each other without a gap and end at 900. `in` and `out` fade from and to black, in frames.
  `clean` names a second take of the same shot without the words. The clean film uses it. `points` asks for more spots on the lens
  when `roll.mjs` films the shot. Bright things far out of focus need it.
- **cards.** Lines of text on top of the picture. This film has none: its words are things in the world, made in `film/title/words.js`.
  The tool can still set them, at most three. `x` and `y` are the middle of the line, 0 to 1 across the picture without the bars. `size` is in pixels at 1080.
  I use 44, because 34 gets hard to read on a phone. Letters arrive for the first 24 frames and leave over the last 14, so 60 frames or more read well.
  The shadow sets its own strength from the picture behind the line. `shade`, 0 to 1, overrules it. `weight` goes from 100 to 900.
- **sound.score.** `file`, `gain` in dB, and `moves`, a list of `[second, dB]` for a volume curve.
- **sound.effects.** `file` is a name in `film/out/sound/effects`. `at` is the second in the film, `gain` is dB.
  `pan` goes from -1 left to 1 right, and `[-0.8, 0.8]` makes the sound travel. `from` and `to` cut the file, in seconds.
  `in` and `out` are fades in seconds. `duck` is how many dB the score steps back while the effect sounds, 2 to 4 is enough.
- **sound.quiet.** Planned silences, `[[24.4, 25.0]]`, so the check does not report them.
- **thumbs.** `take`, `frame`, `name`. The picture fills 1920 x 1080 and loses its sides. `x` moves the crop, `"bars": true` keeps the whole width.

`proof` accepts missing takes and missing sounds and names them. `master` stops and lists what is not ready.

## Reading the check

- **FAIL** is certain: wrong format, black, repeated or flashing frames, the whole picture flickering, sound off target. Mend it.
- **LOOK** names frames for your eyes: a camera jerk, a jump inside a shot, single areas that flicker or blink.
  A real bump in the road is a jerk too, and something that rushes past close to the camera can look like a flicker.
- `change` is how much the picture moves from frame to frame. `shake` is how far it leaves a smooth path, in pixels at 1920.
- `python film/check.py --selftest` breaks a clean clip in eight ways and must find each one.

## If something stops

- **The limiter works hard.** One hit is much louder than the rest. Lower its `gain`.
- **Card leaves the safe area.** Make `size` smaller or move `x`.
- **Another run is still working.** Wait. The lock goes away with the program.

To try the tools without real takes: `python film/finish.py testtakes --cut film/out/test-cut.json`, then `all` with the same `--cut`.
The type is Fraunces, in `film/type` with its free licence.
