# Visual bible

## North star

**A playable comic book about a living Pakistani city.** Every frame should work as a printed panel.

Test any frame with three questions:

1. Do you see what matters within one second?
2. Is something alive in it?
3. Could it only be this game?

## The base look: soft storybook

The owner asked for a comic style that does not look cheap or high in contrast. This replaces bold ink.

- Lines take the colour they sit on. They are never black.
- Shadows stay open and readable. Highlights lean to cream.
- Colours shift smoothly. No hard bands, dots or stripes.
- Grass is green, stone is grey, water is blue. Check these first in every screenshot.

![The avenue in the storybook look](../../qa/production/gallery/refined-look/n4-avenue.jpg)

## Halfway to anime

The owner asked for a middle ground between anime and comic books. Anime leads outdoors. Comic leads on people, signs and screens.

| Part | Take from anime | Keep from comics |
|---|---|---|
| Sky | Tall piled clouds, pastel bands, sun rays, stars at night | No lines on clouds |
| Trees | Leaves in layers: dark below, bright on top. Bent trunks, cherry blossom | Soft coloured outline |
| Water | Turquoise pools, silky falls, mist | Drawn white ripples |
| Hills | Layers that fade to violet with distance | Flat shapes |
| Streets | Violet shade, power poles and wires, stone walls, patched road | Hand-lettered signs |
| Rooms | Warm light, small lived-in details | Open-front dollhouse view |

Roads never look ruler-straight. The drawn world curves and rises, while the game underneath stays on a simple grid.

## Three looks tested earlier

Same street, same camera. Top left is today.

![Today, bold ink, clean line and print pop](../../qa/production/gallery/2026-12-24-baseline/sheet-look-avenue.jpg)

| Look | What it is | Decision |
|---|---|---|
| **Bold ink** | Thick lines, flat tones, warm light and cool shadow | Rejected by the owner: too much contrast |
| **Clean line** | Thin lines, soft flat colour | Use for far distance |
| **Print pop** | Heavy dots, offset colour, high saturation | Moments only: discoveries, boosts, festival |

These were prototypes and are no longer in the code.

## What we borrow

Principles only. Copy no characters, art or layouts.

| Reference | Borrow |
|---|---|
| Spider-Verse films | Print texture used for emphasis |
| Sable | Calm flat skies, line weight that shows distance |
| Hi-Fi Rush | Crisp toon shading, a world that reacts |
| The Artful Escape | Staged, saturated light at big moments |
| Sunset Overdrive | Loud, readable effects for speed |
| Breath of the Wild | Landmarks you can steer by, haze that separates distance |
| Editorial illustration | One focal point and a small palette per scene |

## Rules

### Line

- Lines are a darker, cooler version of the colour beneath. Use dark violet `#1B1533` only in menus and signs.
- Lines are thickest on outer shapes and thinner inside.
- Lines fade out by about 210 m on the street and 1.7 km from the air.
- Cars and people get their own outline so it stays steady.
- Sky, clouds, water and particles get no lines.

### Colour

| Name | Hex | Name | Hex |
|---|---|---|---|
| Ink | `#1B1533` | Marigold | `#E9A52C` |
| Paper cream | `#F3E2C0` | Teal | `#1F7A78` |
| Brick | `#B5553B` | Leaf | `#3F7D4A` |
| Terracotta | `#D98A5C` | Plum | `#7A3B7D` |
| Vermilion | `#C8402F` | Lamp amber | `#FFC45C` |

- Ground is never near white.
- One accent colour leads each scene.
- Shadows are cool violet, never grey.

### Light

- Three tones: light, middle, shadow.
- Warm light, cool shadow.
- Contact shadows under cars, people and props.
- Glow only on lamps, signs and windows.

### Depth

| Layer | Treatment |
|---|---|
| Near | Full contrast, full lines |
| Middle | Flat fills, fewer lines |
| Far | Flat shape tinted by the sky |

The Margalla-style hills stay visible as the player's compass.

### Materials

| Material | Treatment |
|---|---|
| Brick and plaster | Flat colour with a few drawn strokes |
| Glass | Two tones with diagonal reflection bands |
| Car paint | One hard highlight and a crisp reflection |
| Water | Flat colour, drawn white ripples, simple reflections |
| Leaves | Clumped shapes, no fuzzy detail |
| Road | Violet grey with drawn cracks and puddles |
| Cloth | Two flat tones |

### Texture and craft

- Print dots go in shadows and sky only. Never on faces, text or far objects.
- Add imperfection by design: hand-painted signs, crooked kerbs, awnings, wires, patched walls.
- No identical neighbours in the same view.

### Effects and camera

- Speed lines on boost, drawn smoke on drift, stars on impact, drawn rain strokes, sound words used rarely.
- The camera sits low and frames the road with a landmark. It widens slightly at speed.

## Colour by time and weather

| Moment | Sky, top to bottom | Light and shadow | Accent |
|---|---|---|---|
| Morning | `#A9DBE8` to `#F3E2C0` | Soft cream, blue shadow | Teal |
| Noon | `#8FD0E6` to `#FFE0B0` | Hard, short shadows | Vermilion |
| Golden hour | `#F27A6A` to `#FFD27A` | Long plum shadows | Marigold |
| Dusk | `#5B4A8A` to `#F7A66A` | Windows switch on | Amber |
| Night | `#161A42` to `#3A3A72` | Pools of lamp light, lit edges | Amber and red |
| Rain | A darker version of the hour | Banded reflections | Bright signs |

## The 11 target scenes

![Colour keys for the 11 scenes](../../qa/production/targets/colour-scripts.png)

The colour keys set mood and composition only. They are not finish quality. No image generator was connected. The `approved-` images are panels from the art sheet the owner already approved. All files sit in `qa/production/targets/` unless noted.

| Scene | Reference | The frame must contain |
|---|---|---|
| Downtown street | `approved-p1` | Shops, people, traffic, clock landmark |
| City skyline | `approved-p5` | Layered city, hills, kites |
| Residential lane | Key 03, `approved-p2` | Neighbours, garden walls, bougainvillea, washing lines |
| Countryside road | Key 04 | Fields, trees, far hills, roadside stall |
| Mountain outskirts | `approved-p3` | Switchbacks, a drop, water, a village |
| Rainy night | `approved-p6`, `approved-p7` | Wet reflections, lit signs, umbrellas |
| Golden-hour drive | Key 07 | Long shadows, sun at the end of the road |
| Vehicle showroom | `ui-03-showroom` in the gallery | One hero car, stage light, city behind |
| Festival district | Key 09 | Crowds, bunting, lamps, kites |
| Rooftop view | Key 10 | A kite flyer, rooftops, a landmark |
| Whole world from above | `approved-p8` | Districts you can tell apart by shape and colour |

## Good and bad, from the real game

| Good | Why |
|---|---|
| ![Bold ink](../../qa/production/gallery/2026-12-24-baseline/look-avenue-1-bold-ink.jpg) | Strong shapes, warm light against cool shadow |
| ![Showroom](../../qa/production/gallery/2026-12-24-baseline/ui-03-showroom.png) | One focal point, staged light |

| Bad | Why |
|---|---|
| ![High pass](../../qa/production/gallery/2026-12-24-baseline/now-08-high-pass.jpg) | Bare ground, blank shapes, nothing alive |
| ![Bazaar](../../qa/production/gallery/2026-12-24-baseline/now-05-bazaar-street.jpg) | A bazaar with no market, one facade repeated |
| ![Noon](../../qa/production/gallery/2026-12-24-baseline/now-12-avenue-noon.jpg) | Washed out, ground reads as snow |

## Islamabad districts

| District | Inspired by | Shape you remember | Lead colour |
|---|---|---|---|
| Blue Avenue | Blue Area | Straight boulevard of mid-rise blocks, clock | Vermilion |
| Markaz bazaar | Sector markets | Arcades, signs, crowds | Marigold |
| Sector lanes | Residential sectors | Two-storey homes, walls, trees | Cream and pink |
| Developer campus | University campuses | Courtyards, lawns, labs | Teal |
| Foothill village | Saidpur | Houses stacked on a slope | Terracotta |
| Lake front | Rawal Lake | Quay, boats, water | Blue |
| Festival ground | Shakarparian | Open lawn, bunting, kites | Plum |
| Hill trails | Margalla, Daman-e-Koh | Switchbacks and lookouts | Green |

Model no religious sites without local review. Have a native speaker check all Urdu.

## Screens

Every screen is a piece of paper: cream page, thin brown line, round corners, a soft drop shadow and one coral button for the main action. No dark glass cards. Colours and pieces live in `web/src/app/paper.css`; use them instead of inventing new ones.

Type: Nunito for all text. Noto Nastaliq Urdu is the candidate for Urdu.

## Sound

| Layer | Direction |
|---|---|
| Car | One engine voice per car, tyres that change with the surface, drift squeal |
| Nature | Birds by day, crickets by night, rain, wind, water |
| City | Traffic, horns, vendors and chatter that fade with distance |
| Music | Original or licensed radio stations that dip for voice |
| Feedback | Short sounds for menus and discoveries |

Every audio file needs a recorded source and licence before it ships.
