# Barkada HS animation: instructions for Claude Code

Short, funny Filipino high school stories for the Facebook page **Barkada HS**. 9:16, about 60 to 75 seconds, Taglish. Read `engine/BARKADA_GUIDE.md` before writing a scene.

First time on a computer: run `setup.ps1`, or `node engine/tools/doctor.js` to see what is missing.

## Steps for a new story

1. **Script first.** Write the story as a short list of beats and show it to the user. Do not record or animate until they approve it.
2. `node engine/studio.js new <slug>`, then fill `story.json`: `narration` is what the captions show, `say` is how the voice should read it (with `[whispering]` style tags for ElevenLabs v3).
3. `node engine/studio.js voice <story>`. Check the length. `maxPause` and `tempo` (in `voice` or on a beat) tighten the saved takes without paying for new ones. ElevenLabs takes are saved in `audio/eleven`: changing the words, the voice or its settings costs credits again.
4. Write `clips/scene.html`. One file for the whole story, every clip points at it. `stories/pinoy/exchange-gift/clips/scene.html` is the most complete example.
5. `node engine/tools/contact.js <story>` and look at the picture. Fix, then look again. Check moments in the middle of a move too.
6. `node engine/studio.js mix <story>`, then `node engine/tools/levels.js <story>`.
7. `node engine/studio.js clip <story> all`, then `master <story>`. Run long renders in the background. Look at the strip in `qa/`.
8. Thumbnail 1080x1920 with two big lines of text: see `stories/pinoy/exchange-gift/clips/thumb.html` and `engine/tools/thumb.js`.
9. Give the user the video, the thumbnail and a short caption with about 3 hashtags. The user posts it themselves.

## Style the user chose

- **Characters:** round white heads, solid black oval eyes, no nose or ears, thin stick limbs, detailed clothes and hair. The cast is Mikey, Carlo, Bea, Pres, Jun and Ma'am Santos. Never redesign them between stories. Ask before adding a new recurring character; one-time extras are fine.
- **Places:** rich 3D sets that look like a real Philippine public high school (`public_school.js`). Use 2 or 3 places per story.
- **Opening:** start on a character saying a line every student knows. No narration first, no teaser. Let the last line lead back to the first.
- **Language:** everyday Taglish with easy words, not pure Tagalog and not pure English.
- **Voice names:** Bea is spoken "Beya", Ma'am is spoken "Mam" (`voice.pronounce`). Captions keep the normal spelling.
- **Camera:** always moving, slow creep and then fast flights in and out.
- **Sound:** only for things that happen in the story. Never on zooms or other camera moves.
- **Dancing:** every character has their own funny dance (`barkada_dances.js`), on the beat.
- **Captions:** the engine burns them in, so scenes must not draw them. Keep faces and important action above about 68% of the height.

## Rules

- A scene is a pure function of time. Never use `Math.random` or `Date.now`; use `hash(n)`. Time everything from `say('word')`, never typed seconds.
- No em-dashes in narration, captions or post captions.
- ElevenLabs costs money. Use it only when the user wants it; `fil-PH-BlessicaNeural` and `fil-PH-AngeloNeural` are free (`"engine": "edge"`).
- Never print, copy or commit `engine/.env`.
- Stories, characters and scripts must be original. No real brand logos.
- The engine sends frames straight to ffmpeg. Do not write folders full of frames.
- Use simple words with the user.
