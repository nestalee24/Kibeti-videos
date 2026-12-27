"""31 Days: where the dominoes stand and how they fall (numbers only). One unit = one domino height. Y is up."""
import numpy as np
from math import asin, cos, sin, pi, radians
N = 31; H, W, D = 1., .5, .15; STEP = .6; GAP = STEP - D
COIN_R, COIN_T = .3, .052; TOP_R, TOP_T = .19, .034
UP = np.array([0., 1, 0])
def _spiral():
    a, b = 1.15, 1.5 / (2 * pi); ph = np.linspace(0, 4 * pi, 40001); r = a + b * ph
    x, z = r * np.cos(ph), r * np.sin(ph); s = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]
    at = lambda q: np.array([np.interp(q, s, x), 0, np.interp(q, s, z)])
    p = np.array([at(i * STEP) for i in range(N)])[::-1]                                  # first domino outermost
    t = np.array([at(max(i * STEP - .05, 0)) - at(max(i * STEP - .05, 0) + .1) for i in range(N)])[::-1]; t /= np.linalg.norm(t, axis=1)[:, None]
    c, q = t[-1][0], t[-1][2]; R = np.array([[c, 0, q], [0, 1, 0], [-q, 0, c]])             # turn everything so the last domino falls along +x
    return p @ R.T, t @ R.T
POS, DIR = _spiral()
o = POS[-1].copy(); POS -= o; X = np.array([1., 0, 0])
PHONE_GAP = .36                                       # the last domino's front face to the phone's back
PHONE = np.array([D / 2 + PHONE_GAP + .07, 0, 0.]); PH_W, PH_H, PH_D = 1.36, 2.86, .14
COIN = np.array([D / 2 + PHONE_GAP + PH_D + .62, COIN_R, .0])
CENTER = np.array([POS[:, 0].min() + POS[:, 0].max(), 0, POS[:, 2].min() + POS[:, 2].max()]) / 2
A = asin(GAP / H); STOP = asin(PHONE_GAP / H)
DUR = np.r_[.62, np.linspace(.2, .15, N - 2), .5]; T0 = np.r_[0, np.cumsum(DUR)[:-1]]; T_END = DUR.sum()
def lean(tau, last=None):
    """angle of every domino at physics time tau; `last` overrides the last domino's angle"""
    th = np.zeros(N)
    if tau <= 0: return th
    k = min(int(np.searchsorted(T0, tau, 'right')) - 1, N - 1); u = min(1, (tau - T0[k]) / DUR[k])
    top = STOP if k == N - 1 else A
    th[k] = top * (u ** 1.9 if k == 0 else .5 * u + .5 * u * u)
    if k == N - 1 and last is not None: th[k] = last
    for i in range(k - 1, -1, -1): th[i] = th[i + 1] + asin(min(1, (STEP * cos(th[i + 1]) - D) / H))
    return th
def domino_pose(i, a):
    T = DIR[i]; x = np.cross(UP, T); y = UP * cos(a) + T * sin(a); z = T * cos(a) - UP * sin(a)
    return np.array([x, y, z, POS[i] + T * D / 2 - z * D / 2])        # rows: x, y, z axes, origin (bottom centre)
if __name__ == '__main__':
    print('fall', T_END, 's, last hits', T0[-1]); print('extent', POS.min(0), POS.max(0), 'centre', CENTER, 'coin', COIN)
    d = np.linalg.norm(POS[:, None] - POS[None], axis=2); d[np.abs(np.subtract.outer(range(N), range(N))) < 3] = 9; print('closest lanes', d.min())
    print('coin to nearest domino', np.linalg.norm((POS - COIN) * [1, 0, 1], axis=1).round(2)); print(np.degrees(lean(T_END)).round(1))
