# The Shilling Machine
A 24-second, endlessly looping 3D toy marble run (1080 x 1920, 30 fps). Sound effects only: no voice, no music, no words needed.
A gold shilling drops into the Kibeti phone, loses a bite to the TAX hippo, is split by the Kibeti machine into rent, food, transport and
light, does a loop-the-loop into the savings jar, grows a money tree, and the next shilling falls into the next phone.

Everything (shapes, light, movement, sound) is made in code; nothing is downloaded or generated except the Kibeti logo and an open font.
The method follows the craft rules of github.com/0xCodez/astra-3d-studio (one clock for motion and sound, big forms first, check at phone size,
matching start and end); none of its code or assets are used.

- `kit.py` materials, rounded shapes, easing, animation baker; `tower.py` the toys, the timing and the sound cues; `render.py` stills, frames, cues; `sound.py` the sound effects.
- Needs `pip install bpy==5.3.1 scipy` and `FONT=` a Bricolage Grotesque 800 .ttf.
- `python render.py stills out 324 8 0 5 12` | `python render.py frames out 1080 5 0 720` | `python render.py cues cues.json && python sound.py cues.json mix.wav`
