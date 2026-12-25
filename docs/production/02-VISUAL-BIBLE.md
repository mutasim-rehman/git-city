# Visual bible

Updated 2026-12-25. This page describes the look called **Project Ink**. It replaces the soft storybook look of 24 December.

## The idea

**A graphic novel for grown-ups that you can drive, walk and fly through.**

The mix is 70% comic book, 25% anime and 5% realism. The setting is South Asian, mostly Pakistani.

The benchmark is one image: [approved.png](../project-ink/approved.png). Look at it before you draw anything.

## Seven questions for every picture

A picture passes only if every answer is the good one.

| Ask | Good answer |
|---|---|
| Could it be a children's game? | No |
| Could it be any low-poly game? | No |
| Is it a filter on ordinary models? | No, the shapes themselves are drawn |
| Does it repeat? | No two neighbours share an outline |
| Does it feel empty? | Somebody is doing something in it |
| Would you know the game from this picture alone? | Yes |
| Would you send it to a friend? | Yes |

**Never:** pastel, sugary, toy-like, blocky, harsh black-and-white contrast, lines or dots that crawl over the screen, fog that hides missing work.

## How things are drawn

| Element | Rule |
|---|---|
| Line | Dark ink. Thick on outlines, thin on folds, thinner with distance. Sky, clouds and glass get none |
| Tone | Three printed tones: paint in sun, paint in cool shade, solid ink in hollows |
| Strokes | Pen strokes show where light turns to shade. They stick to the surface, so they never swim |
| Colour | Terracotta, ochre, deep teal, indigo, olive, sandstone, crimson, amber. Shadows are ink blue, never grey |
| Material | Each one has its own marks: brick courses, tile joints, plank ends, cloth folds, leaf clumps |
| Distance | Things turn into cut paper: one warm tone in the sun, one cool tone in the shade. They keep their outline |
| Focal point | The palace on the hill stays clearer in the haze than the hill, so you can steer by it from town |
| Night | Ink-blue air and amber windows. Lamps throw pools of light on the ground |
| Wet ground | The street is mirrored in broken upright strokes |
| Lettering | Hand-painted boards in Urdu and English |

## The colour script

Each hour is a page of the same book. The values live in `web/src/ink/chapters.ts`.

| Hour | Sky, top to bottom | Mood |
|---|---|---|
| 06:00 first light | `#7693bd` to `#f9b08c` | Dove blue over rose |
| 08:00 morning | `#78b2cf` to `#fcdfbc` | Cool paper, long clean shadows |
| 12:00 noon | `#4f9fa3` to `#f1e6c4` | Turquoise and bone |
| **16:24 signature** | `#f3b596` to `#fdd3b0` | Flat peach sky, terracotta walls, teal shade |
| 17:30 golden hour | `#ee9f78` to `#fcd092` | Honey light, plum shade |
| 18:24 sundown | `#6a5270` to `#f39a50` | Crimson band over an indigo street |
| 19:24 blue hour | `#22365f` to `#b0767c` | Windows switch on |
| 24:00 midnight | `#121c33` to `#2c4562` | Ink-blue air, amber windows |

| Weather | What changes |
|---|---|
| Rain | Steel-blue air, drawn white strokes, wet mirror streets, lamps on |
| Fog | Pale stone air that lies low, like water in a bowl. It fills the streets. Roofs, hills and the palace stand out of it. Near things keep their full ink |
| Snow | Lilac-grey air, drawn dots, white on the ground |
| Overcast | Sandy paper sky, soft shade |
| Any weather after dark | Ink blue, each in its own shade. The moon and the lamps stay the light |

## Places and what makes each one itself

| Place | The shape you remember | Lead colour |
|---|---|---|
| Crown Park | Stepped tank, channel garden, minar, cricket ground | Green and sandstone |
| Main avenue | Tall brick towers with pavilions on their roofs | Terracotta |
| Anarkali gate | One great tiled arch over the road, with the hill behind it | Pomegranate brick, blue tile |
| Old quarter | 320 family houses, carved doors, washing lines, goats | Lime and faded green |
| Food street | Lanterns over a narrow lane of kitchens | Amber |
| Station | Clock tower, iron roof, a real train on a viaduct | Red brick |
| Cinema | Curved corner with painted film faces | Crimson |
| Saffron harbour | Wooden boats, lighthouse, houses up a slope | Teal and ochre |
| Lake Azure | White pavilion in the water, lodge, cedars | Ink blue |
| Cedar forest | Trunks like columns, one shaft of light | Olive and honey |
| Mountain pass | Banded rock, switchbacks, waterfall | Rust and rose |
| Village and farm | Terraces, mill, orchard, barley | Ochre |
| Genesis Heights | A stone lotus on a hill, homes along a winding road | Ivory, gold and garden green |

## People and cars

- People are about eight heads tall, with long legs and few facial lines. Clothes are local: shalwar kameez, dupatta, waistcoat, school uniform, work clothes.
- Bystanders sit, talk, lean, cook, carry and play. Nobody just stands in a row.
- Our cars are our own designs, built in code. No downloaded car models.
- Car paint gets one crisp highlight and a reflection cut into bands.
- Ambulances and the hospital carry a white H on blue. Never use a red cross or a red crescent: they are protected signs.

## Screens

Every menu, map and panel is a page from the book: uncoated paper, hand-ruled ink frames whose corners cross, serif captions and a few strong printed colours. Build with the pieces in `web/src/app/paper.css`.

- Body text: Alegreya Sans. The open licence is in `web/public/fonts/OFL.txt`.
- Words: plain English, short, no marketing language.

## Rules for people and faith

- Draw no real person.
- Model no religious site without local review.
- Have a native speaker check all Urdu before release.
