# ---- the film, shot by shot (24 frames a second; one beat = 16 frames, one bar = 64). f = frame inside the shot, t = seconds inside the shot
Tk = geo.T0; END = geo.T_END + 2.3
FRONT = tuple(range(9, 20))            # dominoes that would stand between the lens and the last shilling
@shot(0, 96, 'shilling')
def _(f, t, D):
    k = f / 96; D('table', 'table', frame([1, 0, 0], [0, 1, 0], [0, 0, 1], V(0, 0, 0))); D('hero', 'gold', last_coin(.35)); motes(t, D)
    n = V(cos(.35), 0, sin(.35)); s = np.cross(UP, n); e = COIN + n * mix(1.02, .80, ss(k)) + s * mix(-.42, -.18, k) + UP * mix(.02, .10, k) + hand(t, .002)
    sw = mix(-1.6, 1.5, ss(prog(f, 6, 88))); L = [(0, COIN + n * 1.1 + s * sw + UP * .85, COIN, V(1., .78, .50) * 5.5 * ss(prog(f, 2, 30)), .16, .9, 1., 0, 0), (0, COIN - n * 1.6 + s * 1.2 + UP * 1.3, COIN, COOL * 7, .9, .4, 1., 0, 0)]
    return dict(eye=e, at=COIN + UP * .03, fov=33, lens=.022, focus=COIN + n * .02, lights=L, env=.8 * ss(prog(f, 0, 40)) + .02, rot=150, fog=0., vig=.3)
@shot(96, 208, 'reveal')
def _(f, t, D):
    k = s5(f / 112) * .6 + f / 112 * .4; base(D, 0); D('hero', 'gold', last_coin()); motes(t, D); a = radians(mix(12, 74, k)); r = mix(.80, 8.3, k ** 1.7); c = mix(COIN, CENTER + V(0, .1, .1), ss(k)); e = c + V(cos(a) * r, mix(.16, 9.0, k ** 1.1), sin(a) * r) + hand(t, .006)
    return dict(eye=e, at=c + UP * mix(.05, .1, k), fov=mix(36, 46, k), lens=mix(.024, .05, k), focus=mix(COIN, CENTER + V(.6, .5, .9), k), lights=lights(1.1, 1., 1.), rot=205, fog=.022)
@shot(208, 240, 'card31')
def _(f, t, D):
    k = f / 32; z0 = 0
    for key, y, sc in (('31', .62, 2.15), ('days', -.72, 1.18)): D('t_' + key, 'metal', frame([1, 0, 0], [0, 1, 0], [0, 0, 1], V(0, y, 0), sc))
    x = mix(-2.6, 2.2, ss(prog(f, 0, 30))); return dict(eye=V(.0, -2.3, mix(4.6, 4.25, k)), at=V(0, 0, 0), fov=45, lens=.012, lights=[(0, V(x, .9, 2.6), V(x * .3, 0, 0), WARM * 46, .3, 2.4, 1., 0, 0), (0, V(-1.9, -2.6, 2.2), V(0, -.5, 0), COOL * 34, .4, 2.2, 1., 0, 0), (0, V(0, 2.6, -1.6), V(0, 0, 0), COOL * 40, 3., .5, 1., 0, 0)], env=.25, rot=90, fog=0., stock=1, vig=.3)
PAY = POS[0]; PT = DIR[0]; PS = np.cross(UP, PT)
def roller(d, axis=PS): x = -(d); c = PAY - PT * (geo.D / 2 + geo.COIN_R + d) + UP * geo.COIN_R; a = -d / geo.COIN_R; y = UP * cos(a) - PT * sin(a) * -1; y = UP * cos(a) + PT * sin(a) * -1; return frame(np.cross(y, axis), y, axis, c)
@shot(240, 320, 'payday')
def _(f, t, D):
    k = f / 80; base(D, 0); d = 2.9 * (1 - prog(f, 0, 70)) ** 1.25 if f < 70 else .22 * ss((f - 70) / 14); D('hero', 'gold', roller(d)); motes(t, D, PAY - CENTER)
    e = PAY - PT * mix(2.55, 2.0, ss(k)) + PS * mix(.62, .50, k) + UP * mix(.34, .44, k) + hand(t, .004); return dict(eye=e, at=PAY + UP * .47 - PS * -.05, fov=34, lens=.034, focus=PAY - PT * .08 + UP * .5, lights=lights(1.0, 1., 1.) + [(0, PAY - PT * 2.2 - PS * 1.8 + UP * 2.0, PAY + UP * .5, WARM * 24, .5, .9, 1., 0, 0)], rot=20, fog=.016)
@shot(320, 368, 'tip')
def _(f, t, D):
    tau = mix(0., .74, (f / 48) ** 1.15); base(D, tau); D('hero', 'gold', roller(.22 + .10 * ss(f / 48))); motes(t, D, PAY - CENTER); e = PAY + PT * .62 - PS * 2.35 + UP * mix(.62, .74, f / 48) + hand(t, .004)
    return dict(eye=e, at=PAY + PT * .28 + UP * .74, fov=41, lens=.030, focus=PAY + UP * .8, roll=mix(0, -3, f / 48), lights=lights(1.1, 1.3, 1., r_at=tuple(PAY + PT * 2.5 + PS * 3.4 + UP * 2.2), aim=PAY), rot=300, fog=.016)
def at_wave(tau, back=0.):
    k = float(np.interp(tau, Tk, np.arange(N))) - back; i = np.clip(k, 0, N - 1); j = int(min(i, N - 2)); u = i - j; return POS[j] * (1 - u) + POS[j + 1] * u, unit(DIR[j] * (1 - u) + DIR[j + 1] * u)
@shot(368, 432, 'track')
def _(f, t, D):
    tau = mix(Tk[1] + .02, Tk[9], f / 64); base(D, tau); p, T = at_wave(tau, .2); sd = np.cross(UP, T); q, Q = at_wave(tau + .25); motes(t, D); e = q - sd * -1.95 + Q * .85 + UP * .42 + hand(t, .008); return dict(eye=e, at=p + UP * .56 + T * .28, fov=44, lens=.026, focus=p + T * .35 + UP * .5, lights=lights(1.1, 1.2, 1.), rot=130, fog=.016, roll=2.5)
@shot(432, 480, 'headon')
def _(f, t, D):
    tau = mix(Tk[10] + .05, Tk[14] + .30, f / 48); base(D, tau, hide=(15, 16, 17, 18, 19), chide=(15, 16, 17, 18, 19)); p, T = POS[14], DIR[14]; sd = np.cross(UP, T); motes(t, D); e = p + T * mix(1.9, 1.5, f / 48) + UP * mix(1.55, 1.30, f / 48) + sd * .55 + hand(t, .007)
    return dict(eye=e, at=p + UP * .50 - T * .75, fov=47, lens=.022, focus=mix(POS[12], POS[14], ss(f / 40)) + UP * .7, lights=lights(1., 1.3, 1.1) + [(0, p + T * 2.6 + UP * 2.4 + sd * 1.5, p + UP * .5, WARM * 10, .8, .8, 1., 0, 0)], rot=250, fog=.014)
@shot(480, 528, 'coinair')
def _(f, t, D):
    i = 14; tau = mix(Tk[i] + .03, Tk[i] + .56, f / 48); base(D, tau); motes(t, D); c = coin_pose(i, tau)[3]; T = DIR[i]; sd = np.cross(UP, T); e = POS[i] + T * mix(1.45, 1.75, f / 48) + sd * -1.6 + UP * 1.0 + hand(t, .004)
    return dict(eye=e, at=c * V(1, .8, 1) + UP * .24, fov=33, lens=.032, focus=c, lights=lights(1.2, 1.5, 1.2) + [(0, e + UP * .9 + sd * .5, c, V(1., .8, .58) * 9, .9, .7, 1., 0, 0), (0, e - UP * .7 - sd * .6, c, COOL * 3, .9, .5, 1., 0, 0)], rot=70, fog=.012)
@shot(528, 576, 'chase')
def _(f, t, D):
    tau = mix(Tk[17], Tk[24], f / 48); base(D, tau); motes(t, D); p, T = at_wave(tau, 4.0); q, Q = at_wave(tau, -.6); e = p - T * .3 + UP * 1.12 - np.cross(UP, T) * .25 + hand(t, .010); return dict(eye=e, at=q + UP * .55, fov=52, lens=.022, focus=at_wave(tau, -.3)[0] + UP * .6, roll=-4, lights=lights(1.1, 1.2, 1.), rot=0, fog=.016)
@shot(576, 640, 'above')
def _(f, t, D):
    k = f / 64; tau = mix(.75, Tk[30], k ** .92); base(D, tau); D('hero', 'gold', last_coin()); e = CENTER + V(.5, mix(13.0, 11.6, ss(k)), .9); return dict(eye=e, at=CENTER + V(0, 0, 0), fov=45, lens=.03, focus=CENTER + UP * .4, roll=mix(-14, 16, k), lights=lights(1.5, 1.1, .8) + [(0, CENTER + V(0, 14, 0), CENTER, V(.8, .9, 1.) * 260, 9, 9, 1., 0, 0)], rot=0, fog=.008)
def quick(i, a, b, sg=1., dist=1.5):
    def fn(f, t, D):
        tau = mix(Tk[i] + a, Tk[i] + b, f / 16); base(D, tau, hide=(i + 1, i + 2, i + 3), chide=(i + 1, i + 2, i + 3, i + 4)); p, T = POS[i], DIR[i]; sd = np.cross(UP, T); e = p + T * dist + sd * .28 * sg + UP * .52 + hand(t, .010); return dict(eye=e, at=p + UP * .50, fov=37, lens=.03, focus=p + T * .1 + UP * .4, roll=3 * sg, lights=lights(0, 1.2, 0) + [(0, p + T * 1.7 - sd * 1.3 * sg + UP * 1.9, p + UP * .5, V(1., .80, .58) * 27, .5, .9, 1., 0, 0)], rot=40 + 70 * i, fog=.014)
    return fn
shot(640, 656, 'rent')(quick(1, -.12, .17)); shot(656, 672, 'fees')(quick(8, -.11, .16, -1.)); shot(672, 688, 'loan')(quick(26, -.10, .14))
@shot(688, 720, 'tremble')
def _(f, t, D):
    tau = mix(Tk[25], Tk[30], f / 32); base(D, tau, hide=FRONT, chide=FRONT); q = f / 32; D('hero', 'gold', last_coin(.35, .05 * q * sin(f * 1.9), .006 * q * abs(sin(f * 1.4)))); motes(t, D); e = COIN + V(1.55, mix(.10, .16, q), .42) + hand(t, .010 * q + .003) ; return dict(eye=e, at=COIN + UP * .16 - V(.3, 0, 0), fov=40, lens=.028, focus=COIN + V(.05, 0, 0), lights=lights(1., 1.3, 1.) + [(0, COIN + V(1.3, 1.2, 1.1), COIN, WARM * 5, .3, .7, 1., 0, 0)], rot=180, fog=.014)
@shot(720, 832, 'broke')
def _(f, t, D):
    k = f / 112; a = radians(mix(.6, 15.5, k ** 1.7)); base(D, geo.T_END + mix(-.45, -.3, k), last=a, hide=FRONT, chide=FRONT); D('hero', 'gold', last_coin(mix(.02, -.10, k))); motes(t * .5, D); e = V(mix(2.75, 2.35, ss(k)), mix(.30, .20, ss(k)), mix(-1.05, -.80, k)) + hand(t, .003); return dict(eye=e, at=V(.52, mix(.47, .50, k), .02), fov=36, lens=.034, focus=mix(V(.1, .6, 0), COIN - V(.12, 0, 0), ss(prog(f, 62, 96))), lights=lights(.75, 1.3, .6, r_at=(-1.6, 2.6, -4.2)) + [(0, V(2.2, 2.0, .9), V(.4, .4, 0), WARM * 9, .4, .9, 1., 0, 0), (0, V(3.6, 1.3, .5), COIN, V(1., .74, .46) * 13, 1.0, 1.0, 1., 0, 0)], rot=95, fog=.018, stock=1, vig=.32)
SLAM = 8
@shot(832, 896, 'slam')
def _(f, t, D):
    y = 3.4 * (1 - (f / SLAM) ** 2) if f < SLAM else .035 * exp(-.5 * (f - SLAM)) * abs(sin((f - SLAM) * .9)); a = radians(mix(15.5, 16.3, f / SLAM)) if f < SLAM else mix(radians(16.3), geo.STOP, cl((f - SLAM) / 7) ** 1.6) - (.03 * exp(-.35 * (f - SLAM - 7)) * abs(sin((f - SLAM - 7) * .8)) if f > SLAM + 7 else 0)
    base(D, geo.T_END - .02, last=a, hide=(19, 20, 21, 22, 23), chide=(18, 19, 20, 21, 22, 23)); j = f - SLAM; hop = .05 * exp(-.22 * j) * abs(sin(j * .55)) if j > 0 else 0; D('hero', 'gold', last_coin(-1.22, .10 * exp(-.09 * j) * sin(j * .9) if j > 0 else 0, hop)); put_phone(D, 'off', 0., y); motes(t, D)
    for i in range(70):
        r = np.random.default_rng(100 + i); an = r.uniform(0, 2 * pi); v = r.uniform(.5, 2.6); u = max(0, j) / FPS; dr = (1 - exp(-2.6 * u)) / 2.6 * v; h = max(0, r.uniform(.2, 1.5) * (1 - exp(-3 * u)) / 3 * (1.4) - .06 * u * u); s = V(cos(an) * .12, 0, sin(an) * .72); D('ball', 'dust', frame([1, 0, 0], [0, 1, 0], [0, 0, 1], PHONE + s + V(cos(an), 0, sin(an) * .5) * dr + UP * (h if j > 0 else -.1), r.uniform(.003, .009)))
    sh = .05 * exp(-.20 * j) * V(sin(j * 2.3), cos(j * 2.9), sin(j * 1.7)) if j > 0 else V(0, 0, 0); q = ss(f / 64); e = V(.95, .22, mix(-2.75, -3.0, q)) + sh * .8; return dict(eye=e, at=V(.60, 1.12, 0) + sh, fov=63, lens=.016, focus=V(.45, .8, 0), roll=60 * sh[0] * .6, lights=lights(.95, 1.4, 1., r_at=(4.2, 2.6, 3.8)) + [(0, V(2.9, 1.05, -1.6), COIN, WARM * 12, .9, 1.1, 1., 0, 0)], rot=95, fog=.012, stock=1, vig=.3)
@shot(896, 992, 'light')
def _(f, t, D):
    k = f / 96; on = ss(prog(f, 14, 18)) * (1 - .75 * ss(prog(f, 18, 21))) + .75 * ss(prog(f, 24, 40)) if f > 14 else 0.; on = cl(on); base(D, geo.T_END - .02, last=geo.STOP, hide=FRONT, chide=FRONT); D('hero', 'gold', last_coin(-.5)); put_phone(D, 'logo', 1.7 * on); motes(t, D); e = V(mix(4.9, 3.9, ss(k)), mix(.42, .62, k), mix(1.0, .55, k)) + hand(t, .005)
    return dict(eye=e, at=V(.6, mix(1.18, 1.30, k), 0), fov=48, lens=.026, focus=COIN + UP * .1, lights=lights(mix(.7, .35, on), .8, .6, green=26 * on) + [(0, COIN + V(.75, .55, -1.9), COIN, V(1., .80, .52) * mix(3, 11, on), 1.2, 1.1, 1., 0, 0)], rot=275, fog=.026, stock=0, vig=.3)
def risen(tau, w=.35): return np.array([ss((Tk[i] + .10 - tau) / w + .0) for i in range(N)])
@shot(992, 1040, 'saved')
def _(f, t, D):
    k = f / 48; a = geo.STOP * (1 - s5(prog(f, 3, 22))); fl = exp(-((f - 25) / 4.5) ** 2) * 6 + .8 * ss(prog(f, 25, 31)); g = np.zeros(N); g[30] = fl; tau = geo.T_END - .02 if f < 22 else geo.T0[30] - (f - 22) / 26 * .45
    if f >= 22: g[:30] = risen(tau)[:30] * 1.4
    base(D, tau if f >= 22 else geo.T_END - .02, last=a, glow=g, saved=f >= 25, hide=tuple(range(22, 30)), chide=tuple(range(20, 30))); put_phone(D, 'logo', 1.7); D('hero', 'gold', last_coin()); motes(t, D); e = V(mix(-1.62, -1.42, ss(k)), .62, mix(-.52, -.32, k)) + hand(t, .004); return dict(eye=e, at=V(.0, .56, 0), fov=44, lens=.026, focus=V(-.06, .5, 0), lights=lights(.7, 1., .8, green=30) + [(0, V(-1.7, 1.7, .9), V(0, .5, 0), mix(WARM, V(.8, 1., .8), k) * 8, .5, .9, 1., 0, 0)], rot=60, fog=.018)
@shot(1040, 1072, 'back')
def _(f, t, D):
    i = 20; tau = mix(Tk[i] + .62, Tk[i] - .30, s5(f / 32) * .6 + f / 32 * .4); base(D, tau, glow=risen(tau) * 1.8 + 3 * np.array([exp(-((tau - Tk[j] + .02) / .10) ** 2) for j in range(N)]), saved=True); motes(t, D); p, T = POS[i], DIR[i]; sd = np.cross(UP, T); e = p + T * mix(1.5, 1.25, f / 32) + sd * -1.35 + UP * mix(.75, 1.0, f / 32) + hand(t, .006); return dict(eye=e, at=p + UP * .72, fov=47, lens=.026, focus=p + UP * .8, lights=lights(1.0, 1.2, 1.), rot=70, fog=.014)
@shot(1072, 1136, 'rise')
def _(f, t, D):
    k = f / 64; tau = mix(Tk[29], -.5, k ** .95); base(D, tau, glow=risen(tau, .5) * 1.5 + 3.5 * np.array([exp(-((tau - Tk[j]) / .16) ** 2) for j in range(N)]), saved=True); D('hero', 'gold', last_coin()); put_phone(D, 'logo', 1.6); motes(t, D); a = radians(mix(60, 25, ss(k))); r = mix(4.6, 5.6, k); e = CENTER + V(cos(a) * r, mix(5.6, 3.9, ss(k)), sin(a) * r); return dict(eye=e, at=CENTER + V(.15, mix(.3, .75, k), .1), fov=mix(50, 52, k), lens=.03, focus=CENTER + V(.7, .6, .7), lights=lights(1.2, 1.1, 1., green=20), rot=205, fog=.022)
@shot(1136, 1232, 'plan')
def _(f, t, D):
    k = f / 96; h = FRONT; fl = exp(-((f - 26) / 4) ** 2); base(D, 0., glow=np.full(N, .9), saved=True, hide=h, chide=h); D('hero', 'gold', last_coin(mix(-.25, .30, ss(k)))); put_phone(D, 'app' if f >= 26 else 'logo', (1.25 if f >= 26 else 1.7) + 1.5 * fl); motes(t, D); e = V(mix(4.4, 3.75, s5(k)), mix(1.05, 1.35, k), mix(-1.25, -.45, ss(k))) + hand(t, .004); return dict(eye=e, at=V(.6, mix(1.28, 1.31, k), 0), fov=55, lens=.020, focus=mix(COIN + UP * .1, PHONE + V(.07, 1.4, 0), .35 + .65 * ss(prog(f, 20, 50))), lights=lights(1.5, 1., 1., green=9, k_at=(3.6, 5.0, 3.6), aim=V(.8, .4, 0)) , rot=275, fog=.016, stock=2, vig=.2)
@shot(1232, 1344, 'title')
def _(f, t, D):
    k = f / 112; D('t_kibeti', 'goldtext', frame([1, 0, 0], [0, 1, 0], [0, 0, 1], V(0, .42, 0), 1.24)); an = -1.15 * (1 - s5(prog(f, 0, 30))); D('hero', 'gold', frame([cos(an), 0, -sin(an)], [0, 1, 0], [sin(an), 0, cos(an)], V(0, 1.45, .1), 1.75)); x = mix(-2.8, 2.6, ss(prog(f, 4, 80))); fade = 1 - ss(prog(f, 98, 111)); on = (.45 + .55 * ss(prog(f, 0, 12))) * fade
    return dict(eye=V(0, .35, mix(5.35, 4.95, ss(k))), at=V(0, .35, 0), fov=46, lens=.010, focus=V(0, .4, .1), lights=[(0, V(x, 1.9, 2.6), V(x * .3, .6, 0), V(1., .82, .55) * 46 * on, .35, 2.6, 1., 0, 0), (0, V(-2.4, -1.4, 1.6), V(0, .4, 0), V(.10, 1., .42) * 15 * on, .4, 2.4, 1., 0, 0), (0, V(0, 3.2, -1.4), V(0, .6, 0), V(1., .85, .6) * 34 * on, 3., .5, 1., 0, 0), (0, V(.6, 1.9, 6.5), V(0, .7, 0), V(1., .80, .55) * 60 * on, 5., 1.6, 1., 0, 0)], env=.28 * on + .001, rot=100, fog=0., stock=2, vig=.25)
