# Kibeti walkthrough video — production pipeline

A 10:00 explainer of the Kibeti app (`src/kibeti.html`), narrated in Kenyan English and
built entirely from the real app interface.

| Step | Tool | What it does |
|---|---|---|
| Script | `script/kibeti-10min-script.md` | Approved script; narration lines start with `> ` |
| Narration | `build_vo.py` | Microsoft neural voice **en-KE-AsiliaNeural**, one call per sentence, varied rate/pitch, synthetic soft breaths, natural pauses, demo holds solved so the track is exactly 600 s. Writes word-level timings (`vo_timeline.json`). |
| Music | `build_music.py` | Original Afro-acoustic bed (96 BPM, D major, 240 bars = 600 s): marimba, nylon guitar, bass, shaker, congas, kalimba, pad — rendered with FluidSynth + FluidR3 GM. |
| Mix | `build_mix.py` | Timeline-driven ducking (−16 dB under speech), fades, two-pass linear loudness normalisation to −14 LUFS / −1.5 dBTP. |
| Screen capture | `rec/recorder.js`, `rec/shots.js` | Drives the real app in Chromium (390×800 @3×, Nairobi time zone) and records CDP screencast frames plus a log of every tap, swipe and drag. Shots chain browser-profile snapshots so sample data builds up scene by scene. |
| Composition | `comp/index.html`, `comp/comp.js`, `comp/edit.js` | Phone mock-up with live status bar, 3-D camera moves, illustrated hand that follows the recorded taps, highlight rings, title cards and callouts. `edit.js` syncs each shot to the narration (paragraph starts and individual spoken words). |
| Render | `comp/render.js`, `comp/render_all.sh` | Frame-exact rendering (30 fps, 1920×1080) in parallel segments, joined and muxed with the mix. |

Sample user: **Wanjiru Kamau** — salaried (KES 80,000 gross), side hustle *Wanjiru's Bakes & Catering*
(~KES 15,000/month). All figures shown on screen are produced by the app itself from these inputs.

Notes
- The video is filmed with the Growth Plan (premium) switched on, so premium-only screens
  (multiple goals, projections) appear. The app's own `activatePremium()` was used off-camera.
- The app's developer-only "Testing" links are hidden during recording.
