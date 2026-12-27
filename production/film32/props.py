"""PAYDAY: what comes and goes: the three drains and their bills, the big phone, the towers' names, the last coin, the title."""
import numpy as np, math, bpy, sim
class Props: pass
def build(g):
    mat, text, tube, add, lamp, Quads, neon, shade = (g[k] for k in ('mat', 'text', 'tube', 'add', 'lamp', 'Quads', 'neon', 'shade')); D = bpy.data; p = Props(); p.moving = []; p.all = []
    def keep(o, mv=False): p.all.append(o); (p.moving.append(o) if mv else None); return o
    # ---- drains: the road falls away into three pits that glow from below
    nx, ny = 64, 250; X, Y = np.meshgrid(np.linspace(-10.8, 10.8, nx), np.linspace(196, 280, ny)); r = np.min([np.hypot(X, Y - h) for h in sim.HOLES], 0); Z = sim.funnel(r) + np.where(np.abs(X) > 7.2, .14 * np.clip((r - sim.RH) / 1.5, 0, 1), 0); me = D.meshes.new('drain'); me.from_pydata(np.stack([X, Y, Z], -1).reshape(-1, 3).tolist(), [], [(i * nx + j, i * nx + j + 1, (i + 1) * nx + j + 1, (i + 1) * nx + j) for i in range(ny - 1) for j in range(nx - 1)])
    vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); uv = np.stack([(X + 7.2) / 14.4, (Y - 196) / 28], -1).reshape(-1, 2)[vi]; me.uv_layers.new().data.foreach_set('uv', uv.astype(np.float32).ravel()); a = me.attributes.new('glow', 'FLOAT', 'POINT'); a.data.foreach_set('value', (np.clip(-Z / 9, 0, 1) ** 1.4).astype(np.float32).ravel()); m = mat('pit', ctex='road_c', rtex='road_r', htex='road_h', bump=.012, spec=.6); n, l = m.node_tree.nodes, m.node_tree.links; at = n.new('ShaderNodeAttribute'); at.attribute_name = 'glow'; ml = n.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = 3.5; l.new(at.outputs['Fac'], ml.inputs[0]); l.new(ml.outputs[0], n['Principled BSDF'].inputs['Emission Strength']); me.materials.append(m); p.drain = keep(shade(add('drain', me)))
    bill = mat('bill', (.02, 0, 0), .3, emit=(1, .03, .02), k=5.); side = mat('billside', (.006, .002, .002), .6); p.bill = bill
    def tint(c, k=3.4): b = bill.node_tree.nodes['Principled BSDF'].inputs; b['Emission Color'].default_value = (*c, 1); b['Emission Strength'].default_value = k * 1.5; m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (*c, 1); [setattr(L.data, 'color', c) for L in p.pits]
    p.tint = tint; p.pits = [keep(lamp('POINT', (0, h, -3.5), (1, .05, .03), 4500, 2.)) for h in sim.HOLES]; p.rings = [keep(tube([(6.75 * math.cos(q), h + 6.75 * math.sin(q), .22) for q in np.linspace(0, 6.2832, 72, endpoint=False)], .13, bill, 'ring', None, True)) for h in sim.HOLES]
    def sign(t, size, mt, sd, ex=.42, font='BigShoulders-Bold'):
        o = text(t, font, size, ex, .05, sd, 'w_' + t); f = text(t, font, size, .02, .07, mt, 'f_' + t); f.parent = o; f.rotation_euler = (0, 0, 0); f.location = (0, 0, ex + .06); o.rotation_mode = 'QUATERNION'; keep(o, True); keep(f); o['face'] = f.name; return o
    p.words = {t: sign(t, z, bill, side) for t, z in (('RENT', 10.5), ('FEES', 10.5), ('LOAN', 10.5))}
    grn = mat('grn', (0, .02, .01), .3, emit=(.03, 1., .28), k=3.); gs = mat('grnside', (.002, .010, .004), .6); p.tags = {}
    for (cx, cy, h, rg), t in zip(sim.TOW, ('RENT ', 'FEES ', 'FOOD ', 'SAVINGS')): p.tags[t.strip()] = sign(t, 4.3 if t != 'SAVINGS' else 5.2, grn, gs, .25)
    au = mat('titlegold', (0, 0, 0), .5, emit=(1., .93, .80), k=2.6); ged = mat('titleedge', (0, .02, .01), .3, emit=(.02, .9, .24), k=2.4); p.title = sign('KIBETI', 5.4, au, ged, .7, 'BigShoulders-Bold')
    # ---- the big phone, standing in the street like a door
    w, h = 4.5, 9.74; Q = Quads(); blk = mat('phoneblk', (.01, .01, .012), .12, .9, coat=1.); Q.box((0, .3, 0), (w + .28, .28, h + .28), blk, bottom=True); p.phone = keep(Q.make('phone'), True); bv = p.phone.modifiers.new('b', 'BEVEL'); bv.width = .25; bv.segments = 4; p.scr = {}
    for k, s in (('logo', 2.6), ('app', 1.15)):
        q = Quads(); q.q([(-w, 0, -h), (w, 0, -h), (w, 0, h), (-w, 0, h)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat('scr' + k, (0, 0, 0), 1., etex='scr_' + k, k=s, spec=0.)); o = q.make('scr' + k); o.parent = p.phone; p.scr[k] = keep(o)
    p.plight = keep(lamp('AREA', (0, -1, 0), (.08, 1., .32), 24000, 9., (0, -20, -6), None)); p.plight.parent = p.phone
    # ---- the last coin
    p.coin = keep(add('lastcoin', D.objects['coin'].data), True)
    def reset(): [setattr(o, 'hide_render', True) for o in p.all]; D.objects['gmid'].hide_render = False
    def show(*os):
        for o in os: o.hide_render = False; (setattr(D.objects[o['face']], 'hide_render', False) if 'face' in o else None)
    def pits(on=True): D.objects['gmid'].hide_render = on; (show(p.drain, *p.pits, *p.rings) if on else None)
    def place(o, f, loc, k=1., rx=0., rz=0., ry=0.): M, V = p.Matrix, p.Vector; up = M.Rotation(math.pi / 2, 4, 'X') if 'face' in o else M.Identity(4); p.put(o, f, M.Translation(V(loc)) @ M.Rotation(rz, 4, 'Z') @ M.Rotation(rx, 4, 'X') @ M.Rotation(ry, 4, 'Y') @ up @ M.Scale(max(k, 1e-3), 4))
    p.reset, p.show, p.pits_on, p.place = reset, show, pits, place; return p
