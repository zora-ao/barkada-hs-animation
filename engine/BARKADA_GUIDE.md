# How to animate in the RicksClips way with the barkada rig

What makes that style work, and how to do each part here.

| What they do | How to do it here |
| :-- | :-- |
| Simple flat characters, very rich 3D places | `barkada_rig.js` characters inside `classroom_set.js` |
| Heads turn, they never just face front | `turn: -1..1` on every pose. Point it at whoever matters in the shot |
| Attitude is in the eyelids and brows | `deadpan`, `smug`, `suspicious`, `scheming` are half-lidded. Save `shock` and `scream` for the punch. All faces: neutral, happy, deadpan, smug, worry, angry, shock, scream, sparkle, suspicious, scheming, sleepy, pain, crying, proud, soul |
| Faces change in one frame, bodies ease | `poseAt(keys, t)` does this: numbers ease, `expr` and props snap |
| Everyone holds or does something | `propL` / `propR`: quarter, sheet, folded, wonky, pad, padThin, pen, stick, fan |
| Camera never stops | every shot has a start and an end position, with slow-in and slow-out |
| A new shot every 2.5 to 4 seconds | one line per shot in the `SHOTS` list, timed to a spoken word |
| A sound on every story event, never on a camera move | `sfx` in `story.json`, tied to words |

## Make a new story

1. `node engine/studio.js new <slug>`, write the beats in `story.json`, then run `voice`.
2. `new` gives you one starter `clips/scene.html`. Every clip in `story.json` points at that one file: it runs on global time, so the clips always join. For a richer start, copy the scene of a finished story.
3. Rewrite `SHOTS`. Time everything to words with `say('paper')`, or `say('one', 2)` for the second "one". Never type seconds.
4. `stills`, look, fix. Then `clip`, `mix`, `master`.

```js
// SHOTS: who is where and doing what, from this moment on
{ at: say('paper') + .4, mood: .2,                    // mood 0 = sunny, 1 = dark
  lines: 1, shake: [say('paper') + .5, .05],          // speed lines, impact shake
  run(t) { crowd('shock', t, say('paper') + .5); } }

// CAM: one camera flight per line: time, position, look at, fov, flight seconds, creep, slide
[say('paper') + .45, [0, 1.42, -5.0], [0, 1.02, 0], 54, .45, .05]
```

Room directions: the blackboard is at z = -5, the class sits at z = -1 to 3. A camera near z = -5 looking at +z sees the class, and screen right is then **-x**. Looking back at the board, screen right is +x.

## Rules learned while making the first one

- Hands are targets: `handR: [x, y]`, origin at the hips, y is up when negative. The elbow finds itself. Chest is about -110, chin -220, above the head -420.
- Keep a close-up camera at least 1.6 m from the face. The heads are big, so closer than that fills the whole frame.
- A two-shot needs the camera about 2.6 m away and the characters 0.65 to 0.75 m apart.
- `faceCamera` turns cards to the camera's direction, not its position. Do not change that, or neighbours cut through each other.
- Ponytails and spiky hair block over-the-shoulder shots. Leave the middle seat empty.
- Background classmates are redrawn every second frame ("on twos"). It looks hand-made and renders much faster.

Character sheets: `node engine/tools/sheet.js` writes `engine/style-lab/barkada/cast.png`, `faces.png` and `poses.png`.

## Places, dances and sound (decided 2026-12-19)

- **School look = a real Philippine public high school:** `createPublicRoom()` and `createPublicHallway()` from `engine/lib/public_school.js` (cream walls, yellow posts, green jalousies and doors, cement floor, steel-frame armchairs). Use these for new stories.
- **Dancing is never generic arm waving.** Everybody has a signature dance in `engine/lib/barkada_dances.js`: Mikey budots, Bea floss with a straight face, Pres robot, Carlo chicken. Feed it the beat of the song so steps land on the music.
- **No sound effect on camera moves** (zooms, whip pans, fly-ins). Sounds belong to things that happen in the story.
- Ma'am is spoken "Mam", one syllable: `voice.pronounce` handles it, in capitals too.

## Christmas party parts (Exchange Gift, 2026-12-19)

- `engine/lib/christmas_world.js`: decorations, buffet table, gift boxes, mug, mug heap, mug stall, mug cabinet, bubble wrap.
- `engine/lib/christmas_props.js`: hats (`HATS.on`), mug, courier parcel, plastic bags of food, long program paper, lights wrapped around a sleeper.
- A shot can have `dof: z`: everything behind that depth is blurred, everything in front stays sharp. Keep party light beams weak in close shots, they draw hard edges on white faces.
- `story.json` beats or the whole story can have `maxPause` (seconds) and `tempo`: they shorten pauses and speed up the saved voice takes, without paying for new ones.
- Held mugs need the handle on the body side and the print on the outside, or the hand covers the words.
