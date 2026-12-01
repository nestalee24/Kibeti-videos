"""Contact sheet of a recorded shot: frames sampled evenly, tap events annotated."""
import json, sys
from PIL import Image, ImageDraw
S, shot, out = sys.argv[1], sys.argv[2], sys.argv[3]
n = int(sys.argv[4]) if len(sys.argv) > 4 else 10
d = f"{S}/shots_rec/{shot}"; m = json.load(open(d + "/meta.json"))
end = [e for e in m["events"] if e.get("name") == "end"][0]["t"]
fr = m["frames"]; W, H = 234, 480
ts = [end * (k + 0.5) / n for k in range(n)]
c = Image.new("RGB", (n * (W + 6), H + 22), "white"); dr = ImageDraw.Draw(c)
for k, t in enumerate(ts):
    f = max([x for x in fr if x["t"] <= t] or fr[:1], key=lambda x: x["t"])
    c.paste(Image.open(d + "/" + f["f"]).resize((W, H)), (k * (W + 6), 22))
    dr.text((k * (W + 6) + 4, 4), f"{t:.1f}s", fill="black")
    for e in m["events"]:
        if e["k"] == "tap" and abs(e["t"] - t) < end / n / 2:
            x, y = k * (W + 6) + e["x"] * W / 390, 22 + e["y"] * H / 800
            dr.ellipse([x - 7, y - 7, x + 7, y + 7], outline="red", width=3)
c.save(out)
