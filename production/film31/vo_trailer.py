"""Trailer narration: the promo voice tool with a cinema-trailer direction. usage: GEMINI_KEY_FILE=... python3 vo_trailer.py vo31.json out"""
import os, runpy, sys
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'promo', 'vo.py'); src = open(P).read()
a = src.index('STYLE = ('); b = src.index('SR = 24000')
src = src[:a] + '''STYLE = ("Read this as {desc}, voicing a big cinema film trailer. Very deep, low, close to the microphone, slow and full of "
  "gravity; quiet power, never shouting. Let every word land. Take long pauses. The last two lines turn warm and hopeful. Leave a clear "
  "two-second silence between lines. Read the lines exactly as written and nothing else.\\n\\n")\n''' + src[b:]
exec(compile(src, P, 'exec'))
