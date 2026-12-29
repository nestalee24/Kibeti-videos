> **Standing rule: fetch the latest app first.** Before any video work, run
> `bash production/tools/fetch_latest_app.sh`. It pulls the live build from
> https://mwalimubiashara.com/kibeti/ into `src/kibeti.html`, which the recorder uses.

# Kibeti walkthrough video: production pipeline (v3)

A 10:00 explainer of the Kibeti app (`src/kibeti.html`), narrated by two Kenyan presenters (male and female, news-desk style) and built
from the real app interface, delivered in **4K UHD (3840×2160, 30 fps)**.

## What changed in v3

| Area | v2 | v3 |
|---|---|---|
| Voice | Charon alone, read like a product pitch | **Two presenters**: Charon (M) and **Sulafat** (F), from one Gemini **multi-speaker** request per take, so hand-overs are natural |
| Tone | Upbeat walkthrough | **Calm teacher**: even energy, no hype, ~147 words a minute |
| Script | One narrator | Each line is marked `**M:**` or `**F:**`. They take turns by topic (2–3 lines each, ~50/50) with short links ("Let's take Wanjiru…", "Which brings us to…"). Same 52 paragraphs and sync words |
| Hand-overs | n/a | Picked up 0.35–0.5 s after the other presenter (0.55–0.85 s within one presenter); both voices level-matched |
| Voice QA | Whisper + QA agent | Plus a **speaker check** with a speaker-verification encoder (Resemblyzer): every line confirmed in the right voice |
| Music | −25 LUFS under the voice, crossfaded | **−34.5 LUFS** under the voice (measured over all speech), **5 s of quiet between songs**, 1.5 s fade-ins, 3 s fade-outs, song 1 reprised to close |

## What changed in v2

| Area | v1 | v2 |
|---|---|---|
| Voice | Microsoft en-KE Asilia (female) | **Google Gemini TTS, voice "Charon"**, style prompt *"Natural well spoken urban Kenyan man with a rich, urban well spoken Kenyan accent"* |
| Script | Formal reading | Rewritten to flow as natural speech (same facts, same 52 paragraphs and sync words) |
| Narration QA | none | **Whisper** (openai-whisper skill) transcribes the voice; a separate **QA agent** checks it against the script |
| Music | Generated Afro-acoustic bed | The client's **three lofi / jazz-hop tracks**, played back to back with **5 s of quiet between songs** and smooth fades; **≈ −34.5 LUFS under the voice**, rising to ≈ −28 LUFS in the gaps |
| App capture | 390×800 (the capture silently ignored device scale) | **975×2000** (2.5× density, at a smooth 30 fps) |
| Look | Bokeh background, rings, pill captions | **papercut** + **anidoodle** layer: kraft-paper backdrop, mid-action paper hook on frame 0, taped banners, torn caption tags, marker doodles that draw on, paper-tear scene wipes |
| Output | 1920×1080 | **3840×2160** (plus a smaller web copy) |

## Pipeline

| Step | File | What it does |
|---|---|---|
| Script | `../script/kibeti-10min-script.md` | Narration lines start with `> `; scene 1 voice line is the client's own. |
| Narration | `build_vo_gemini.py` | Gemini multi-speaker TTS (Charon + Sulafat, each with a style prompt; teacher-tone direction). `SAMPLE=a-b` renders a short excerpt for approval. Scenes are grouped into 4 long takes (the free tier allows 10 requests per model per day), each read in one continuous take, then split into paragraphs at the pauses found by Whisper. Music-only holds are solved so the track is exactly 600 s. Light mastering only. |
| Word timing + QA data | `align_words.py` | Whisper (`small.en`, word timestamps) → word times for the edit and `whisper_qa.json` (script vs heard, per paragraph). |
| Music + mix | `build_mix_lofi.py` | Loudness-matches `music/lofi_1-3.mp3` to −16 LUFS, plays 1→2→3 with 5 s of quiet between songs (1.5 s fade-in, 3 s fade-out) and a 25 s reprise of song 1 to close, rides the bed (−34.5 LUFS measured under speech; about 7 dB higher in gaps; +7 dB lift under the hook), fast 0.5 s fall / slow 0.8 s rise, voice at −15 LUFS, peak-limited. |
| Screen capture | `rec/recorder.js`, `rec/shots.js`, `rec/common.js` | Drives the real app in Chromium with `--force-device-scale-factor` so CDP screencast frames are full resolution; logs every tap, swipe, drag and UI rectangle. Profile snapshots chain the sample data scene by scene. |
| Composition | `comp/index.html`, `comp/comp.js`, `comp/paper.js`, `comp/edit.js` | Phone mock-up, camera moves, illustrated hand following recorded taps, papercut/doodle layer (`paper.js`), and the edit that syncs each shot to paragraph starts and spoken words. |
| Render | `comp/render.js`, `comp/render_all.sh` | Native 3840×2160 viewport with the 1920×1080 stage CSS-scaled ×2 (crisp vector/text, fast capture), parallel segments, joined and muxed with the mix. |

## Skills used

- **papercut-explainer** (0xs4n4tg): hook rules (frame 0 mid-action, title on frame 0, motion carried out of the hook) and the paper style DNA (paper grain, cut edges, drop shadows, taped heavy-caps banners, torn serif caption tags, paper boil on twos).
- **anidoodle** (alexgreensh): marker doodles drawn on stroke by stroke, "no dead air" (something moves every second), one-world camera feel.
- **openai-whisper**: transcription for timing and QA.
- *mg-styles-15 was skipped at the client's request (not found on GitHub).*

## Re-running

```bash
# narration (needs a Gemini key: a network secret for generativelanguage.googleapis.com, header x-goog-api-key,
# or GEMINI_KEY_FILE pointing at a file outside the repo)
TTS_MODEL=gemini-3.1-flash-tts-preview python3 build_vo_gemini.py <work>/vo
python3 align_words.py <work>/vo small.en
# speaker check: every line in the right voice (pip install resemblyzer)
python3 build_mix_lofi.py <work>
# shots (each restores its profile snapshot), then the edit and the 4K render
rec/rec_all.sh s1_splash s1_tour ...
node comp/edit.js <work> <work>/edit.json <work>/captions.srt
comp/render_all.sh <work>/edit.json <work>/mix.wav <work>/render/kibeti_4k.mp4 0 600 3
```

Sample user: **Wanjiru Kamau**, salaried (KES 80,000 gross) with a side hustle, *Wanjiru's Bakes & Catering*.
Every figure on screen is calculated by the app itself from these inputs. The video is filmed with the Growth
Plan (premium) switched on, via the app's own `activatePremium()`, off camera.

## Final delivery (v4: captions + chapters)

- Burned-in word-by-word captions: white text on a dark bar, the spoken word on a Kibeti-green box (`#caps` in comp; `NOCAPS=1` renders the clean copy).
- 15 chapters: built into every MP4, `video/Kibeti_YouTube_chapters.txt` for the YouTube description, small on-screen labels where a chapter starts mid-scene, and one short clip per chapter for WhatsApp.
- Delivered directly: `Kibeti_Walkthrough_4K_captions.mp4`, `Kibeti_Walkthrough_4K_clean.mp4` (+ `.srt` for YouTube captions), 15 chapter clips.
- Fixed: end-card logo was off-centre in 4K (stage now pinned to 1920×1080 before the ×2 scale).

## Final delivery (v3)

- Two co-hosts (Charon male, Sulafat female) taking turns by topic in a calm teacher tone. Speaker check 52/52 lines correct.
- `Kibeti_Walkthrough_4K.mp4`: 3840×2160, 10:00, about 4.8 Mb/s (357 MB, delivered directly).
- `video/Kibeti_Walkthrough_1080p_web.mp4` (95 MB) and `video/Kibeti_Walkthrough_captions.srt` updated to v3.
- Mix: voice -15 LUFS, music under the voice -34.5 LUFS, 5 s of quiet between songs, peak -2.2 dBFS.

## Final delivery (v2)

- `Kibeti_Walkthrough_4K.mp4`: 3840×2160, 30 fps, 10:00, H.264 (delivered directly, too large for the repo).
- `video/Kibeti_Walkthrough_1080p_web.mp4`: 1920×1080 web copy (two-pass, about 1.1 Mb/s), plus `video/Kibeti_Walkthrough_captions.srt`.
- Audio: −15.5 LUFS integrated, peak about −2.3 dBFS; music −34.5 LUFS under the voice. Narration QA'd with Whisper and a separate QA agent; one splice fixed a
  pause inside "fifteen thousand" (scene 3).

## Where finished videos go in Drive

- `Final/Marketing videos` and `Final/Explainer videos`: finished videos only. Each has `With voice` and `No voice`.
- `Drafts`: rough, unfinished or replaced versions, also split into `With voice` and `No voice`.
- Names: `Kbt_<number>_<Topic>.mp4`, for example `Kbt_01_Savings.mp4`. Add `_No_Voice` when there is no voice-over, and `_Draft` (plus `_v2`, `_v3`) for anything in Drafts.
- Numbers so far: 01 Savings, 02 Take Home Pay, 03 Paste SMS, 04 Auto Budget, 05 Bills (on hold), 06 Shopping List, 07 Shilling Machine, 08 Payday. Next is 09. Explainers: 01 Budget Setup, 02 App Walkthrough.
