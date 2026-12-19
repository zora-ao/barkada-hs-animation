# Barkada HS animation kit

Everything needed to make the Barkada HS story videos: white-head 2D characters inside detailed 3D places, Taglish voice, word-by-word captions, music and sounds. It renders a finished 1080x1920 video for Facebook, on your own computer.

## Set up a new computer (Windows)

1. Install these, then open a **new** terminal:

   ```powershell
   winget install OpenJS.NodeJS.LTS
   winget install Gyan.FFmpeg
   winget install Git.Git
   ```

   You also need Google Chrome or Microsoft Edge.

2. Clone this repo and go inside it.

3. Run the setup. It installs the packages and checks that everything works:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\setup.ps1
   ```

4. Only if you want **new** ElevenLabs voices: open `engine\.env` and paste your key after `ELEVENLABS_API_KEY=`. This file never goes to GitHub, so do this on every computer. The finished stories here already have their voices saved, so they render without a key.

On Mac or Linux: install Node.js 22+, ffmpeg and Chrome, then run `npm ci --prefix engine` and `node engine/tools/doctor.js`. This has not been tested there.

## Make a finished story again

```powershell
node engine/studio.js run stories/pinoy/exchange-gift
```

The video appears in `stories/pinoy/exchange-gift/output/`. A one-minute story takes a while: every frame is drawn one by one, and a good graphics card helps a lot.

| Story | What happens |
| :-- | :-- |
| `exchange-gift` | Christmas party, everybody gets the same mug |
| `wala-si-maam` | No teacher, the classroom becomes a party |
| `group-project` | One member does everything |
| `recitation-roulette` | Who gets called next |

## Make a new story

The easy way: open this folder in **Claude Code** and say what you want, for example *"Make a new story about Intramurals. Show me the script first."* `CLAUDE.md` already tells Claude the style, the steps and the rules.

By hand:

```powershell
node engine/studio.js new my-story                     # makes a small working example
node engine/studio.js voice stories/pinoy/my-story     # the voice, and the time of every word
node engine/tools/contact.js stories/pinoy/my-story    # pictures of every shot, in qa/contact.jpg
node engine/studio.js run stories/pinoy/my-story       # the whole video
```

Then change two files: `story.json` (the words, sounds and music) and `clips/scene.html` (who does what, and the camera). `engine/BARKADA_GUIDE.md` explains the characters, poses, camera and places.

## What is inside

| Folder | What it is |
| :-- | :-- |
| `engine/studio.js` | The main tool: new, voice, mix, stills, clip, master, run |
| `engine/lib/barkada_*.js` | The characters, faces, props and dances |
| `engine/lib/public_school.js` and the other sets | The classroom, hallway, party, Christmas, night school and beach |
| `engine/tools/` | Contact sheets, thumbnails, loudness, the computer check |
| `engine/templates/` | The starter story |
| `stories/pinoy/` | The finished stories, ready to render again |

## How it works

1. **Voice** turns the script into sound and writes down when every word is spoken (`timeline.json`).
2. **Scene** draws any frame from its time alone. Actions are tied to words, so when the voice changes, the animation follows.
3. **Render** opens the scene in a hidden Chrome, takes each frame and sends it straight to ffmpeg.
4. **Master** joins the clips, adds the sound and burns in the captions.

## If something goes wrong

- Run `node engine/tools/doctor.js`. It says what is missing.
- `ffmpeg` not found right after installing it: open a new terminal.
- Chrome is in an unusual place: set `CHROME_PATH` to its full path.
- `word not found: ...`: the scene waits for a word that is no longer in the script. Change that `say('...')` in `scene.html`.
- This repo is public. Never put your ElevenLabs key or other private files in it. The key belongs only in `engine\.env`, which Git ignores.
