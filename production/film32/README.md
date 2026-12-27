# PAYDAY (film 32)

A 28-second looping 3D film. Salary lands as a wave of gold coins, a matatu surfs it through the city at night, RENT, FEES and LOAN drain it, one coin is left. Kibeti turns the last coin into a plan: towers of RENT, FEES, FOOD and SAVINGS, sunrise, title, and back into the wave.

Everything is made here: no stock footage, no AI footage, no licensed music. App screens are real captures from `src/kibeti.html`.

| File | Job |
|---|---|
| `tex.py` | paints building fronts, signs, road, matatu, coin |
| `world.py`, `props.py` | the city, matatu, gold, signs, phone, title (Blender as a Python module, Cycles) |
| `sim.py` | 26,000 coins, all plain functions of time |
| `shots.py` | the shot list: 680 frames, 24 fps, 144 beats a minute (10 frames a beat) |
| `render.py` / `final.sh` | renders frames; can be stopped and restarted |
| `grade.py` / `post.py` | colour, bloom, lettering, grain, encode |
| `score.py` | the music and every sound |
| `look.sh` | quick look at chosen frames |

```bash
python3 score.py <workdir>
bash final.sh <workdir>
python3 post.py <workdir>/full <workdir>/mix.wav out.mp4 1080 17
```
