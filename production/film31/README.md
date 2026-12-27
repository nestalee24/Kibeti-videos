# 31 Days — a film for Kibeti

A dark movie-trailer style film, 56 seconds, 1080×1920, 24 frames a second. One salary, 31 dominoes, one ending — and how to change it.

The picture is path traced with [Bloodshot](https://github.com/anomalyco/bloodshot) (MIT). The coins are a real physics bake. The score is written for this cut and played with orchestra samples, and every clack and coin sound is placed from the same simulation that moves the picture.

| File | What it does |
|---|---|
| `geo.py` | the 31 dominoes, the spiral, and how each one leans on the next |
| `tex.py` | domino faces, coin relief, table wood, city lights, phone screens (the real Payday plan screen) |
| `bake.py` | coins knocked into the air (Bullet physics) and the 3D letters |
| `shots.py` | every shot: camera, lens, light, timing |
| `world.py` | meshes, materials, and the frame data the renderer reads |
| `film31.blood` | the Bloodshot film that plays that data |
| `vo_trailer.py`, `vo31.json` | the narrator |
| `score.py` | orchestra, sound effects, narrator, mix |
| `steady.py` | removes shimmer by averaging neighbouring frames along the motion |
| `finish.py` | joins the pieces, adds lettering and sound |
| `engine/` | local changes made to Bloodshot (cleaner noise removal, soft haze) and the build and render scripts |

Order: `tex.py` → `bake.py` → `world.py` → `engine/build.sh` → `engine/full.sh` → `steady.py` → `score.py` → `finish.py`.
The baked data and textures (about 1 GB) are rebuilt by these scripts and are not stored here.
