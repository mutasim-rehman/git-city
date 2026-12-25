# Sound effects

Every file is in `film/out/sound/effects/`: WAV, 48 kHz, 24 bit, stereo, highest peak at -3 dBFS.

Rebuild with `python -I film/sound/effects.py` (about a minute). It fetches missing recordings itself.
Add a part or a file name to build less, for example `effects.py rain thunder_far`. `--list` shows the names.
The seeds are fixed, so the result is always the same.

## Files

- **Sync** is the moment (in seconds) to put on the picture. Each file has a little air around it.
- **Loudness** is the average over the whole file. **Loudest** is the strongest 0.4 seconds. Both in LUFS.
- All files peak at the same level, not at the same loudness. Set the balance in the mix.

| File | Length (s) | Sync (s) | What happens at the sync point, and other moments | Loudness | Loudest | Made from |
|---|---|---|---|---|---|---|
| dusk_terrace.wav | 10.00 | - | steady bed; three crickets, left, right and far right | -14.0 | -12.1 | both |
| telescope_turn.wav | 1.30 | 1.00 | the closing click; the turn starts at 0.05 | -18.8 | -16.5 | both |
| star_glint_1.wav | 2.60 | 0.12 | the glint, notes D and A | -23.0 | -14.7 | both |
| star_glint_2.wav | 2.60 | 0.62 | the glint, after small sparks that gather from 0.0 | -22.6 | -15.0 | both |
| lamps_on.wav | 1.00 | 0.14 | left lamp; switch at 0.05, right lamp at 0.16 | -19.8 | -15.9 | both |
| big_lamp_1.wav | 1.90 | 0.06 | clunk, then the hum | -20.1 | -14.5 | both |
| big_lamp_2.wav | 1.90 | 0.06 | clunk, then the hum | -21.9 | -14.6 | both |
| big_lamp_3.wav | 1.90 | 0.06 | clunk, then the hum | -18.8 | -13.4 | both |
| big_lamp_4.wav | 1.90 | 0.06 | clunk, then the hum | -19.7 | -14.0 | both |
| big_lamp_5.wav | 1.90 | 0.06 | clunk, then the hum | -23.4 | -16.1 | both |
| big_lamp_6.wav | 1.90 | 0.06 | clunk, then the hum | -20.5 | -14.4 | both |
| big_lamp_7.wav | 1.90 | 0.06 | clunk, then the hum | -19.1 | -13.3 | both |
| big_lamp_8.wav | 1.90 | 0.06 | clunk, then the hum | -22.8 | -14.7 | both |
| big_lamp_9.wav | 1.90 | 0.06 | clunk, then the hum | -21.8 | -15.3 | both |
| engine_start.wav | 3.70 | 0.98 | the engine catches; starter from 0.08, top of the rev at 2.1, idle from 3.1 | -16.3 | -10.3 | both |
| pull_away.wav | 3.20 | 0.45 | tyre chirp; the engine takes the load just before it | -13.1 | -10.9 | both |
| slide_bend.wav | 2.50 | 0.48 | nearest to the ear, right to left; the tyres cry from 0.26 to 1.8 | -15.5 | -10.7 | both |
| pass_wet_1.wav | 2.70 | 1.05 | nearest to the ear (1.5 m, 90 km/h), left to right | -18.1 | -12.1 | both |
| pass_wet_2.wav | 2.70 | 0.50 | nearest to the ear, then away into the distance on the right | -16.9 | -11.3 | both |
| pass_forest.wav | 2.20 | 0.95 | nearest to the ear (5 m, 110 km/h), left to right | -15.5 | -11.3 | both |
| cabin_fast.wav | 3.20 | 1.55 | gear change begins; the pull is back at 1.97 | -10.3 | -8.9 | both |
| engine_off.wav | 5.20 | 0.90 | ignition off; engine still at 1.4, ticks from 1.6 | -18.5 | -12.2 | both |
| rain_street.wav | 12.20 | - | steady bed | -20.2 | -18.9 | both |
| rain_cloth.wav | 12.20 | - | steady bed | -20.6 | -18.3 | both |
| thunder_far.wav | 6.00 | 0.90 | first swell; second swell at 2.5 | -16.4 | -11.3 | recordings |
| market_night.wav | 10.30 | 6.35 | bicycle bell; pan hisses at 1.75, cups at 1.35, 3.95, 5.6, 7.9, three-wheeler nearest at 6.5 | -13.5 | -9.3 | recordings |
| dawn_hills.wav | 8.30 | - | steady bed; nearest bird from 1.9 | -12.8 | -7.8 | recordings |
| waterfall_lake.wav | 10.30 | - | steady bed; small waves about every 1.5 s | -14.4 | -11.3 | recordings |
| palace_water.wav | 4.40 | 1.10 | over the lip of the falls; fountains before it, the whole wall of water after it | -13.6 | -10.6 | both |
| train_far.wav | 6.60 | 1.00 | whistle starts; answers at 2.72, 3.55 and 4.5 | -16.9 | -12.2 | both |
| kite_rush_1.wav | 2.30 | 0.95 | through the paper gate, left to right | -20.5 | -14.2 | both |
| kite_rush_2.wav | 2.30 | 1.30 | through the paper gate, right to left | -18.8 | -12.7 | both |
| rotor_pass.wav | 4.30 | 1.90 | overhead, left to right | -17.2 | -12.3 | both |
| rotor_inside.wav | 3.30 | - | steady bed | -12.7 | -11.8 | both |
| bat_and_cheer.wav | 3.00 | 0.15 | bat meets ball; the crowd answers from 0.5 | -17.6 | -14.6 | both |
| pen_stroke_1.wav | 0.64 | 0.03 | nib touches the paper; line of 0.42 s | -22.6 | -20.6 | both |
| pen_stroke_2.wav | 0.97 | 0.03 | nib touches the paper; line of 0.75 s | -24.4 | -21.3 | both |
| pen_stroke_3.wav | 0.50 | 0.03 | nib touches the paper; line of 0.28 s | -21.4 | -17.7 | both |
| swoosh_1.wav | 0.75 | 0.52 | peak | -20.4 | -17.7 | both |
| swoosh_2.wav | 1.00 | 0.74 | peak | -23.2 | -19.2 | both |
| swoosh_3.wav | 1.25 | 0.95 | peak | -19.6 | -14.8 | both |
| swoosh_4.wav | 1.35 | 1.02 | peak, the darkest | -20.5 | -15.6 | both |
| sub_drop_1.wav | 2.60 | 0.02 | starts at once, 84 down to 29 Hz | -16.3 | -7.7 | built |
| sub_drop_2.wav | 3.60 | 0.06 | swells in, 63 down to 26 Hz, longer | -15.1 | -7.4 | built |
| impact_1.wav | 5.60 | 0.04 | hit | -20.9 | -11.0 | both |
| impact_2.wav | 6.60 | 0.04 | hit, lower and longer, with a gong inside | -21.1 | -12.0 | both |
| riser_short.wav | 2.50 | 2.50 | ends abruptly: put the cut here | -18.4 | -11.8 | both |
| riser_long.wav | 5.00 | 5.00 | ends abruptly: put the cut here | -18.9 | -10.5 | both |

## Recordings and licences

All recordings come from one place: **FSD50K**, an open research collection of sounds from Freesound.

- Collection: https://zenodo.org/records/4060432 (DOI 10.5281/zenodo.4060432)
- Files were fetched one by one from this copy, no account needed: https://huggingface.co/datasets/Fhrozen/FSD50k
- The collection lists a licence for every clip (`metadata/dev_clips_info_FSD50K.json` and `eval_clips_info_FSD50K.json`).
  Only clips marked **CC0 1.0** (http://creativecommons.org/publicdomain/zero/1.0/) are used. CC0 asks for no credit.
- Clips whose notes say they were cut from someone else's video were left out.
- Not required, but kind: the author of the two crowd clips 267250 and 267251 asks for the credit "BerlinGameScene.com".

Address of a file: `https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/ccf1acaff12f3f4a4c10052dddafbb6d22152c9b/clips/<folder>/<id>.wav`

| Id | Folder | Title | Author | Licence | Used in |
|---|---|---|---|---|---|
| 9922 | eval | steam_locomotive_close.aif | Heigh-hoo | CC0 1.0 | train_far |
| 10425 | dev | rustle.paper_Tear_6.aif | batchku | CC0 1.0 | kite_rush_1, kite_rush_2 |
| 21189 | eval | Louisiana Rain 1.wav | uberhuberman | CC0 1.0 | rain_street, rain_cloth |
| 43122 | eval | helicopter_over_the_park.aif | Heigh-hoo | CC0 1.0 | rotor_pass |
| 46624 | dev | drawing fast lines with pencil on paper.wav | 123jorre456 | CC0 1.0 | pen_stroke_1, pen_stroke_2, pen_stroke_3 |
| 46629 | dev | quick lines with marker on paper.wav | 123jorre456 | CC0 1.0 | pen_stroke_1, pen_stroke_2, pen_stroke_3 |
| 48980 | dev | Metal Door Slam_SoundSmith.wav | Lunardrive | CC0 1.0 | big_lamp_7 |
| 56779 | dev | ForestBirdsBeesKustaviErkkiT.wav | ekiekitabaang | CC0 1.0 | dawn_hills |
| 60002 | dev | Swoosh 15 Windy | qubodup | CC0 1.0 | swoosh_3 |
| 60470 | dev | teasounds_click.04.wav | thumpmonk | CC0 1.0 | engine_off |
| 96078 | eval | ThunderRoll02.wav | higginsdj | CC0 1.0 | thunder_far |
| 104002 | dev | Wood_Knocks_Muffled_1.aif | RutgerMuller | CC0 1.0 | bat_and_cheer |
| 104026 | dev | Tires Squeaking.aif | RutgerMuller | CC0 1.0 | pull_away, slide_bend |
| 113180 | dev | Aston Exhaust 2.aif | victormalloy | CC0 1.0 | engine_start, pull_away, slide_bend, pass_wet_1 and 4 more |
| 117556 | dev | Schlonk.aif | kougloff | CC0 1.0 | lamps_on, rotor_inside |
| 117625 | eval | Tent - int - rain on canvas.wav | soundmary | CC0 1.0 | rain_cloth |
| 118243 | dev | Column Gear Select Up (mono).wav | E-Audio | CC0 1.0 | telescope_turn, lamps_on, big_lamp_1, big_lamp_3 and 4 more |
| 123022 | dev | carstart.wav | j1987 | CC0 1.0 | engine_start |
| 133889 | dev | Large wood door Knocking | aroth4 | CC0 1.0 | impact_2 |
| 134772 | dev | CricketFallEveningNov2011.wav | kvgarlic | CC0 1.0 | dusk_terrace |
| 139972 | dev | Crowd.Yay.Applause.25ppl.Short.wav | jessepash | CC0 1.0 | bat_and_cheer |
| 141440 | dev | rain on a tarp.mp3 | freezound5 | CC0 1.0 | rain_cloth |
| 152657 | dev | Wheel Spin on Gravel.wav | alexftw123 | CC0 1.0 | pull_away, slide_bend |
| 152661 | dev | Car Acceleration Inside Car.wav | alexftw123 | CC0 1.0 | cabin_fast |
| 153362 | dev | 020_emergency_gate_closing.wav | Lau7 | CC0 1.0 | big_lamp_5 |
| 166717 | dev | Moped driving by | Bradovic | CC0 1.0 | market_night |
| 171233 | dev | clock / music-box spring mechanism wind-up | OrbitalChiller | CC0 1.0 | telescope_turn |
| 176227 | dev | Clank2.wav | markgia | CC0 1.0 | train_far |
| 181071 | dev | helicopter1.wav | dwareing | CC0 1.0 | rotor_pass, rotor_inside |
| 182571 | dev | Short Crowd Cheer.flac | qubodup | CC0 1.0 | bat_and_cheer |
| 182923 | dev | living room window 11 - 3.2.11.wav | toiletrolltube | CC0 1.0 | dusk_terrace, engine_off |
| 187772 | dev | 6th May 2013 distant thunder | csengeri | CC0 1.0 | thunder_far |
| 188032 | eval | Rotating Bicycle Bell | AntumDeluge | CC0 1.0 | market_night |
| 192766 | dev | Tall Grass and Seagulls | jemtman | CC0 1.0 | dawn_hills |
| 199277 | eval | Applause | KentVideoProduction | CC0 1.0 | bat_and_cheer |
| 203175 | dev | Jacobite Steam Train.wav | BenNevis | CC0 1.0 | train_far |
| 235459 | dev | Gong_Hits_slow.wav | jcdecha | CC0 1.0 | impact_2 |
| 241195 | dev | Heavy Rain Short | presidentevil4zombie | CC0 1.0 | rain_street |
| 241722 | dev | MERCEDES passing fast.wav | addiofbaddi | CC0 1.0 | pass_wet_1, pass_wet_2 |
| 244947 | dev | People  02.wav | VKProduktion | CC0 1.0 | market_night |
| 244976 | eval | Wing Flap (Flag Flapping) 4a | ani_music | CC0 1.0 | kite_rush_1, kite_rush_2 |
| 244978 | eval | Wing Flap (Flag Flapping) 2a | ani_music | CC0 1.0 | kite_rush_1, kite_rush_2 |
| 244979 | eval | Wing Flap (Flag Flapping) 1a | ani_music | CC0 1.0 | kite_rush_1, kite_rush_2 |
| 249931 | dev | pressing a light toggle switch | hintringer | CC0 1.0 | lamps_on |
| 251759 | dev | BOOMING PUNCHY EXPLOSION - close, big SCHOEPS MK41.wav | misosound | CC0 1.0 | impact_1, impact_2 |
| 255648 | dev | Wine Glass Hit D6 | spectral9 | CC0 1.0 | star_glint_1, star_glint_2 |
| 255651 | dev | Wine Glass Hit A5 | spectral9 | CC0 1.0 | star_glint_1, star_glint_2 |
| 260122 | dev | Indoor adult murmur, medium group.wav | SpliceSound | CC0 1.0 | market_night |
| 267250 | dev | BerlinGameScene.com Crowd Mumble 2 | BerlinGameScene | CC0 1.0 | market_night |
| 267251 | dev | BerlinGameScene.com Crowd Mumble 1 | BerlinGameScene | CC0 1.0 | market_night |
| 272028 | dev | Ripping Paper | aldenroth2 | CC0 1.0 | kite_rush_1, kite_rush_2 |
| 274085 | dev | rusty creak 1.wav | sforsman | CC0 1.0 | telescope_turn |
| 339682 | dev | 3Wheeler Starts | azdipu | CC0 1.0 | market_night |
| 340577 | dev | Ratchet_Triple_Click_Slow.wav | mickyman5000 | CC0 1.0 | telescope_turn |
| 341855 | dev | Cricketsample 1.wav | nervousneal | CC0 1.0 | dusk_terrace |
| 344573 | eval | City_Ambience_Cars_Night.wav | kmyers1316 | CC0 1.0 | dusk_terrace |
| 348024 | eval | Rain on Canvas 01.wav | mikala_oidua | CC0 1.0 | rain_cloth |
| 351416 | dev | SWITCH SWISH(FS).mp3 | tubbers | CC0 1.0 | swoosh_1, swoosh_4 |
| 360702 | dev | Large_crowd_far_away_stereo.wav | eguobyte | CC0 1.0 | dusk_terrace, market_night |
| 364694 | eval | Water Waves | alegemaate | CC0 1.0 | waterfall_lake, palace_water |
| 369494 | dev | Rain Hitting Puddle | blewis20 | CC0 1.0 | rain_street |
| 371719 | dev | F8_wind leaves.mp3 | Iamgiorgio | CC0 1.0 | dusk_terrace, pass_forest, engine_off, dawn_hills and 2 more |
| 372862 | dev | Cello Section - tremolo - E#3 (trem_F2_v2_1.wav) | Samulis | CC0 1.0 | riser_short, riser_long |
| 375519 | dev | Cymbals (susp_hit_softmall_roll2_cresc.wav) | Samulis | CC0 1.0 | riser_short, riser_long |
| 375626 | dev | Windchimes (windchimes_asc1.wav) | Samulis | CC0 1.0 | star_glint_1, star_glint_2 |
| 382582 | eval | Heavy rain close up | macdaddyno1 | CC0 1.0 | rain_street |
| 382654 | dev | Paper Fluttering.wav | bbrocer | CC0 1.0 | kite_rush_1, kite_rush_2 |
| 383732 | eval | Huge Waterfall | deleted_user_7146007 | CC0 1.0 | waterfall_lake, palace_water |
| 386404 | dev | Tool-case - Big Tool-case close | ldezem | CC0 1.0 | lamps_on, big_lamp_2, big_lamp_4, big_lamp_6 and 2 more |
| 389170 | eval | Fabric Flap.wav | akennedybrewer | CC0 1.0 | kite_rush_1, kite_rush_2, swoosh_2 |
| 390287 | eval | 060516 lake biwa.mp3 | pflanigan | CC0 1.0 | waterfall_lake |
| 392635 | dev | birds.wav | romabelenya | CC0 1.0 | dawn_hills |
| 395042 | dev | Turn crank_Old_Metal_Machine_Loop.wav | AslakHostaker | CC0 1.0 | telescope_turn |
| 396488 | eval | Cars driving on a wet road (3).MP3 | macdaddyno1 | CC0 1.0 | pull_away, slide_bend, pass_wet_1, pass_wet_2, pass_forest |
| 397952 | eval | Thunder Clap And Rumble | Kinoton | CC0 1.0 | thunder_far, sub_drop_1, sub_drop_2 |
| 400866 | dev | metallic thumps.wav | eardeer | CC0 1.0 | big_lamp_1, big_lamp_4, big_lamp_6, big_lamp_9 |
| 400997 | dev | Deep Thumps.wav | eardeer | CC0 1.0 | big_lamp_2, big_lamp_8 |
| 405705 | dev | found matress hit.wav | apinasaundi | CC0 1.0 | sub_drop_1, sub_drop_2, impact_1, impact_2 |
| 405756 | dev | sizzle1-water-into-hot-pan.wav | davidh4976 | CC0 1.0 | market_night |
| 406065 | dev | Waterfall (Whangarei Falls, New Zealand).mp3 | laughatlantic | CC0 1.0 | waterfall_lake, palace_water |
| 406197 | dev | door metal big heavy close kinda slam thud echo offmic.wav | kyles | CC0 1.0 | big_lamp_3, impact_1 |
| 406273 | dev | hit - wooden 01.wav | Anthousai | CC0 1.0 | bat_and_cheer |
| 406717 | dev | Tea Cups Clinking_medium.wav | tlcolbe | CC0 1.0 | market_night |
| 406718 | dev | Tea Cups Clinking_loud.wav | tlcolbe | CC0 1.0 | market_night |
| 417913 | eval | Roasting_frying_meat_cooking_sizzling.wav | Dawnton | CC0 1.0 | market_night |
| 427085 | dev | Forest Birds singing | Maxyspb | CC0 1.0 | dawn_hills |
| 433584 | eval | Car Starting and Accelerating | jacklmurr27 | CC0 1.0 | engine_start |
| 434024 | eval | Bird, Robin Isolated | JohnsonBrandEditing | CC0 1.0 | dawn_hills |
