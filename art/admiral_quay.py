"""Admiral Yselle Quay, hero of the Orrery Houses: an old star-sailor on a flying brass chair.   python3 art/admiral_quay.py
Front is -Y in Blender, which becomes the game's forward direction. One unit is one game unit."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bpy
reset(); sin, cos, pi = math.sin, math.cos, math.pi
mat('brass', '#d59a3c', .85, .32); mat('darkbrass', '#7d4f22', .8, .45); mat('coat', '#1c6a64', 0, .78); mat('coatdark', '#0f3f40', 0, .85); mat('team', '#ffb52e', .1, .55)
mat('skin', '#7a4a30', 0, .6); mat('hair', '#f1ede4', 0, .55); mat('boot', '#2a1d18', .1, .45); mat('ivory', '#efe3c8', 0, .5); mat('ink', '#140f10', 0, .25); mat('lamp', '#ffe08a', 0, .4, 2.2)

# ---- the chair: fluted bowl, lantern below, upholstered back, scroll arms
add(lathe([(.07, -.62), (.2, -.56), (.36, -.42), (.56, -.2), (.68, 0), (.71, .05)], 48, 12, .035), 'brass', 'chair')
add(lathe([(.71, .05), (.755, .07), (.755, .15), (.71, .17)], 40), 'team', 'chair'); add(torus(.745, .032, 40, 6), 'brass', 'chair', (0, 0, .05)); add(torus(.745, .032, 40, 6), 'brass', 'chair', (0, 0, .17))
add(lathe([(.7, .165), (.45, .2), (.0005, .2)], 32), 'coatdark', 'chair')
for i in range(12):
    a = TAU * i / 12; add(ball(8, 5), 'brass', 'chair', (.765 * cos(a), .765 * sin(a), .11), scale=.035)
add(ball(16, 10), 'lamp', 'chair', (0, 0, -.76), scale=(.15, .15, .17))
for i in range(6):
    a = TAU * i / 6; add(tube(curve([(.1 * cos(a), .1 * sin(a), -.6), (.2 * cos(a), .2 * sin(a), -.74), (.12 * cos(a), .12 * sin(a), -.9), (.02 * cos(a), .02 * sin(a), -.96)], 8), .017, 5), 'darkbrass', 'chair')
add(lathe([(.0005, -1.04), (.035, -1), (.05, -.95), (.0005, -.9)], 10), 'brass', 'chair')
for i in range(3):
    a = TAU * i / 3 + pi / 2; p = (.6 * cos(a), .6 * sin(a), -.33); add(lathe([(.05, -.12), (.1, -.1), (.085, .04), (.03, .12)], 12), 'darkbrass', 'chair', p); add(ball(10, 6), 'lamp', 'chair', (p[0], p[1], p[2] - .11), scale=(.07, .07, .035))
back = [[(w * cos(a) * 1.0, .33 + y + (.055 if sin(a) > 0 else -.055) * abs(sin(a)) ** .4, z) for a in (TAU * i / 20 for i in range(20))] for w, y, z in ((.3, 0, .22), (.37, .02, .42), (.42, .05, .64), (.4, .09, .84), (.27, .12, .98), (.1, .13, 1.03))]
add(skin(back), 'coatdark', 'chair')
add(tube(curve([(-.3, .33, .2), (-.39, .35, .42), (-.45, .38, .64), (-.42, .42, .85), (-.28, .45, 1.01), (0, .46, 1.08), (.28, .45, 1.01), (.42, .42, .85), (.45, .38, .64), (.39, .35, .42), (.3, .33, .2)], 34), .035, 7), 'brass', 'chair')
for x, z in ((-.3, .82), (.3, .82), (-.33, .62), (.33, .62)): add(ball(8, 5), 'brass', 'chair', (x, .305 if z < .8 else .335, z), scale=(.026, .018, .026))
for s in (-1, 1):
    add(tube(curve([(s * .42, .34, .62), (s * .5, .1, .66), (s * .52, -.16, .66), (s * .5, -.34, .6), (s * .5, -.38, .49), (s * .5, -.3, .46), (s * .5, -.27, .52)], 20), [.045] * 15 + [.042, .04, .036, .032, .028, .022], 8), 'brass', 'chair')
    add(tube([(s * .52, -.14, .64), (s * .56, -.14, .4), (s * .58, -.12, .16)], .03, 7), 'darkbrass', 'chair'); add(block(.1, .34, .05), 'coat', 'chair', (s * .52, -.06, .705))

# ---- the orrery behind her: two turning rings with planets
C = (0, .6, 1.3)
def ring(R, r, bone, tilt):
    add(torus(R, r, 56, 6, 1.5), 'brass', bone, C, tilt); m = Euler(tilt).to_matrix()
    return lambda a, rad=R: tuple(Vector(C) + m @ Vector((rad * cos(a), rad * sin(a), 0)))
T1, T2 = (pi / 2 - .12, 0, 0), (pi / 2 - .12, .5, .35)
at = ring(.98, .034, 'ringA', T1); m = Euler(T1).to_matrix()
for i in range(24): a = TAU * i / 24; add(block(.03, .025, .09 if i % 6 else .16, .2), 'darkbrass', 'ringA', at(a, 1.0 if i % 6 else 1.03), (m @ Matrix.Rotation(a, 3, 'Z') @ Matrix.Rotation(pi / 2, 3, 'Y')).to_euler())
for a, r, c in ((.4, .1, 'team'), (2.3, .075, 'ivory'), (3.9, .12, 'coat'), (5.3, .065, 'lamp')): add(ball(14, 9), c, 'ringA', at(a), scale=r); add(torus(r * 1.35, .012, 18, 5), 'brass', 'ringA', at(a), (.5, .3, 0))
at = ring(.74, .026, 'ringB', T2)
for a, r, c in ((1.2, .07, 'lamp'), (3.4, .09, 'ivory'), (5, .055, 'team')): add(ball(12, 8), c, 'ringB', at(a), scale=r)
add(tube(curve([(0, .4, .5), (0, .62, .6), (0, .66, .9), (0, .6, 1.2)], 10), .04, 8), 'darkbrass', 'chair'); add(lathe([(.05, -.06), (.11, -.02), (.11, .03), (.04, .07)], 16), 'brass', 'chair', (0, .6, 1.24), (pi / 2, 0, 0))

# ---- the long telescope-gun on her right
G = (-.72, .12, .72)
add(tube([(G[0], .42, .74), (G[0], .2, .74), (G[0], .19, .74), (G[0], -.3, .74), (G[0], -.31, .74), (G[0], -.72, .74), (G[0], -.73, .74), (G[0], -.8, .74)], [.075, .08, .066, .066, .052, .052, .078, .085], 14), 'brass', 'gun')
for y in (.19, -.3, -.72): add(torus(.07 if y < 0 else .084, .016, 18, 6), 'darkbrass', 'gun', (G[0], y, .74), (pi / 2, 0, 0))
add(ball(12, 7), 'lamp', 'gun', (G[0], -.79, .74), scale=(.066, .03, .066)); add(lathe([(.03, -.02), (.055, 0), (.03, .02)], 10), 'ivory', 'gun', (G[0], .44, .74), (pi / 2, 0, 0))
add(tube([(G[0], .05, .68), (G[0] + .03, .04, .45), (-.6, .03, .16)], [.04, .03, .045], 8), 'darkbrass', 'chair')

# ---- the admiral. Coat first: hips, chest and shoulders
chest = ((.25, .19, .02, .2), (.27, .2, .03, .34), (.225, .165, .04, .52), (.235, .165, .045, .66), (.285, .175, .05, .8), (.3, .16, .06, .9), (.2, .125, .065, .98), (.1, .085, .05, 1.03))
def body(c): w = max(0, min(1, (c.z - .3) / .25)); return {'torso': w, 'chair': 1 - w}
add(skin([[(w * cos(a), y + d * sin(a), z) for a in (TAU * i / 24 for i in range(24))] for w, d, y, z in chest]), 'coat', None, weights=body)
add(tube(curve([(-.24, -.02, .88), (-.12, -.15, .75), (.03, -.165, .6), (.17, -.11, .45), (.245, .0, .36)], 16), .05, 6, .35), 'team', None, weights=body)
add(torus(.245, .032, 28, 6, 1.5), 'darkbrass', 'chair', (0, .035, .42), scale=(1, .76, 1)); add(block(.1, .03, .085), 'brass', 'chair', (0, -.155, .42))
for i in range(3):
    for s in (-1, 1): add(ball(7, 5), 'brass', 'torso', (s * .07 - .015, -.128 - .006 * i, .84 - i * .1), scale=(.019, .012, .019))
for s in (-1, 1): add(skin([[(s * x, y, z), (s * (x + w), y + .035, z), (s * (x + w), y + .065, z), (s * x, y + .03, z)] for x, w, y, z in ((.03, .03, -.165, .62), (.035, .09, -.155, .78), (.05, .12, -.105, .93), (.07, .07, -.03, 1.01))]), 'coatdark', 'torso')
add(skin([[(r * cos(a), .045 + r * .9 * sin(a), z + (.05 * sin(a) if k else 0)) for a in (TAU * i / 20 for i in range(20))] for k, (r, z) in enumerate(((.105, .99), (.125, 1.06), (.14, 1.13), (.125, 1.125), (.1, 1.05)))], cap0=False, cap1=False), 'team', 'torso')
for s in (-1, 1):
    add(ball(14, 8), 'team', 'torso', (s * .305, .055, .91), (0, s * .35, 0), (.115, .12, .06)); add(torus(.11, .018, 20, 6), 'brass', 'torso', (s * .31, .055, .9), (0, s * .35, 0))
    for i in range(9): a = -pi / 2 + pi * i / 8; add(tube([(s * (.3 + .105 * cos(a)), .055 + .115 * sin(a), .885 - .035 * cos(a)), (s * (.31 + .115 * cos(a)), .055 + .12 * sin(a), .82 - .035 * cos(a))], [.012, .015], 5), 'brass', 'torso')

# the long skirt of the coat, over her knees and past the rim of the chair
path = [(.02, .36, .25, .17), (-.14, .4, .28, .16), (-.34, .39, .3, .15), (-.52, .33, .32, .15), (-.64, .2, .335, .145), (-.7, .03, .35, .14), (-.73, -.14, .375, .14), (-.755, -.3, .41, .145)]
rings = []
for k, (y, z, w, d) in enumerate(path):
    p0, p1 = path[max(k - 1, 0)], path[min(k + 1, 7)]; ty, tz = p1[0] - p0[0], p1[1] - p0[1]; l = math.hypot(ty, tz); ny, nz = -tz / l, ty / l; f = .03 * k / 7
    rings.append([(w * cos(a) * (1 + f * 2 * sin(9 * a)), y + ny * d * sin(a) * (1 + f * 5 * sin(9 * a + 1)), z + nz * d * sin(a) * (1 + f * 5 * sin(9 * a + 1))) for a in (TAU * i / 54 for i in range(54))])
def sk(c): w = max(0, min(1, (.3 - c.z) / .5)) if c.y < -.45 else 0; return {'skirt': w, 'chair': 1 - w}
add(skin(rings), 'coat', None, weights=sk, sharp=60)
hem = rings[-1] + [rings[-1][0]]; add(tube(hem, .022, 5), 'brass', 'skirt'); hem = [Vector(a) * .5 + Vector(b) * .5 for a, b in zip(rings[-1], rings[-2])]; add(tube(hem + [hem[0]], .014, 5), 'team', None, weights=sk)
for s in (-1, 1): add(skin([[(s * .14 + w * cos(a), y + d * sin(a), z) for a in (TAU * i / 12 for i in range(12))] for w, d, y, z in ((.06, .14, -.84, -.47), (.07, .15, -.84, -.44), (.066, .13, -.82, -.38), (.055, .07, -.77, -.3), (.055, .06, -.76, -.2))]), 'boot', 'skirt')

# head: jaw, nose, brow, eyes, a brass eyeglass and swept-up white hair
def head(a, t):  # a around, t from chin (0) to crown (1)
    z = -cos(pi * t); r = sin(pi * t); jaw = max(0, .45 - t) / .45; w = .128 * r ** .8 * (1 - .22 * jaw); d = .148 * r ** .8 * (1 - .1 * jaw)
    return (w * cos(a), .03 - .02 * jaw + d * sin(a) - .018 * jaw * (sin(a) < 0), 1.265 + .17 * z)
add(skin([[head(TAU * i / 22, max(.012, min(.988, k / 14))) for i in range(22)] for k in range(15)]), 'skin', 'head'); add(tube([(0, .05, .98), (0, .045, 1.14)], [.07, .062], 12), 'skin', 'head')
add(skin([[(s * w, y, z) for s, y in ((-1, yb), (-.35, yf), (.35, yf), (1, yb))] for w, yf, yb, z in ((.011, -.118, -.1, 1.315), (.018, -.142, -.112, 1.27), (.028, -.162, -.112, 1.228), (.02, -.135, -.11, 1.212))]), 'skin', 'head')
for s in (-1, 1):
    add(ball(10, 7), 'ivory', 'head', (s * .05, -.098, 1.288), scale=(.024, .014, .014)); add(ball(8, 6), 'ink', 'head', (s * .05, -.109, 1.288), scale=(.0115, .007, .0125)); add(ball(8, 6), 'skin', 'head', (s * .126, .035, 1.27), scale=(.014, .028, .04))
    add(tube(curve([(s * .018, -.119, 1.325), (s * .055, -.116, 1.34), (s * .095, -.082, 1.322)], 6), [.007, .01, .011, .011, .01, .008, .005], 6), 'hair', 'head')
add(tube(curve([(-.036, -.108, 1.172), (0, -.121, 1.168), (.038, -.106, 1.178)], 6), [.004, .008, .009, .009, .009, .008, .004], 6, .6), 'boot', 'head')
add(torus(.033, .006, 18, 5), 'brass', 'head', (-.05, -.122, 1.288), (pi / 2, 0, 0)); add(tube(curve([(-.083, -.118, 1.28), (-.12, -.06, 1.2), (-.11, -.05, 1.06), (-.07, -.1, .95)], 12), .0045, 4), 'brass', 'head')
def scalp(a, k):  # k from the hairline (0) to the crown (1). The hairline is high in front and low at the nape
    f = max(0, min(1, (.35 - sin(a)) / 1.2)); f = f * f * (3 - 2 * f); t0 = .34 + .42 * f; t = t0 + (.985 - t0) * max(0, k); p = head(a, t); g = (.97 if k < 0 else 1.09 + .025 * sin(13 * a + 2 * k))
    return (p[0] * g, .03 + (p[1] - .03) * g + .004, 1.265 + (p[2] - 1.265) * (1.07 if k >= 0 else 1) + .004)
add(skin([[scalp(TAU * i / 48, k) for i in range(48)] for k in (-1, 0, .1, .22, .36, .5, .64, .78, .9, 1)]), 'hair', 'head', sharp=70)
add(skin([[(.105 * r * cos(a) * (1 + .05 * sin(7 * a + z * 40)), .075 + .1 * r * sin(a), 1.455 + z) for a in (TAU * i / 28 for i in range(28))] for r, z in ((.55, -.05), (.95, -.02), (1, .03), (.8, .08), (.4, .11), (.05, .118))]), 'hair', 'head', sharp=70)
add(torus(.07, .014, 24, 6), 'brass', 'head', (0, .07, 1.435), (.15, 0, 0))
for i in range(7): a = -.9 + 1.8 * i / 6; add(tube([(.06 * sin(a), .135, 1.45 + .05 * cos(a)), (.15 * sin(a), .175, 1.45 + .16 * cos(a) + .02)], [.011, .006], 5), 'brass', 'head'); add(ball(7, 5), 'lamp' if i == 3 else 'team', 'head', (.16 * sin(a), .18, 1.47 + .17 * cos(a)), scale=.016)

# arms: right points the way, left rests on a glowing star-globe
def arm(bone, s, el, wr, tip):
    sh = (s * .29, .055, .87); q = curve([sh, el, wr], 12); add(tube(q, [.088, .09, .088, .085, .081, .078, .076, .073, .071, .07, .071, .074, .08], 12), 'coat', bone)
    w = Vector(wr); d = (w - Vector(el)).normalized(); add(tube([w - d * .09, w - d * .07, w + d * .0, w + d * .015], [.082, .092, .1, .088], 14), 'team', bone); add(tube([w - d * .095, w - d * .075], .094, 14), 'brass', bone)
    add(tube([w, w + d * .05, w + d * .1], [.05, .042, .046], 10), 'ivory', bone); u = d.cross(Vector((0, 0, 1))).normalized(); v = u.cross(d); h = w + d * .13
    add(ball(10, 7), 'skin', bone, h, d.to_track_quat('Y', 'Z').to_euler(), (.05, .058, .032))
    for i, (o, l, c) in enumerate(tip): b = h + d * .035 + u * o; add(tube([b, b + d * l * .55 - v * l * c * .3, b + d * l * (1 - c) - v * l * c], [.0145, .0135, .01], 6), 'skin', bone)
    b = h + u * (-s * .045); add(tube([b - d * .01, b + d * .03 - v * .02 - u * s * .02, b + d * .06 - v * .025 - u * s * .015], [.016, .014, .01], 6), 'skin', bone)
arm('armR', -1, (-.45, -.05, .68), (-.38, -.36, .76), ((.03, .1, .05), (.01, .07, .7), (-.011, .065, .75), (-.031, .055, .75)))
arm('armL', 1, (.5, .06, .74), (.5, -.16, .8), ((.03, .075, .45), (.01, .08, .45), (-.011, .078, .45), (-.031, .065, .45)))
add(ball(16, 10), 'lamp', 'chair', (.51, -.335, .8), scale=.07)
for r in ((0, 0, 0), (pi / 2, .4, 0), (pi / 2, -.9, .3)): add(torus(.098, .009, 28, 5), 'brass', 'chair', (.51, -.335, .8), r)
add(tube([(.505, -.34, .7), (.505, -.34, .62)], [.045, .03], 10), 'brass', 'chair')

A = rig({'root': ((0, 0, 0), (0, 0, .2), None), 'chair': ((0, 0, 0), (0, 0, .5), 'root'), 'ringA': (C, (0, .6, 1.8), 'chair'), 'ringB': (C, (0, .6, 1.7), 'chair'), 'torso': ((0, .04, .4), (0, .04, .95), 'chair'), 'head': ((0, .05, 1.03), (0, .05, 1.45), 'torso'),
    'armR': ((-.29, .055, .87), (-.4, -.3, .76), 'torso'), 'armL': ((.29, .055, .87), (.5, -.16, .8), 'torso'), 'gun': ((G[0], .05, .74), (G[0], -.5, .74), 'chair'), 'skirt': ((0, -.6, .28), (0, -.72, -.2), 'chair')})
o = join('AdmiralQuay', A); print('TRIANGLES', sum(len(p.vertices) - 2 for p in o.data.polygons), 'VERTS', len(o.data.vertices))
n1 = Euler(T1).to_matrix() @ Vector((0, 0, 1)); n2 = Euler(T2).to_matrix() @ Vector((0, 0, 1))
def spin(put, bone, axis, angle): put(bone, tuple(Matrix.Rotation(angle, 3, axis).to_euler()))
def idle(t, put):
    w = TAU * t; put('chair', (.015 * sin(w), .018 * sin(w + 1), 0), (0, 0, .05 * sin(w))); spin(put, 'ringA', n1, w); spin(put, 'ringB', n2, -w)
    put('torso', (.02 * sin(w * 2), 0, 0)); put('head', (.03 * sin(w * 2 + 1), 0, .28 * sin(w))); put('armL', (.03 * sin(w), 0, 0)); put('armR', (.32 + .03 * sin(w * 2), 0, .1)); put('skirt', (.05 * sin(w + .6), 0, 0))
def move(t, put):
    w = TAU * t; put('chair', (.2, .03 * sin(w), 0), (0, 0, .04 * sin(w * 2))); spin(put, 'ringA', n1, w); spin(put, 'ringB', n2, -w); put('torso', (.04 + .02 * sin(w * 2), 0, 0)); put('head', (-.2, 0, .05 * sin(w)))
    put('armR', (.1, 0, .1)); put('skirt', (-.38 + .08 * sin(w * 2), .03 * sin(w), 0))
def ease(t, a, b): x = max(0, min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x)
def attack(t, put):
    up, kick = ease(t, 0, .22) * (1 - ease(t, .65, 1)), ease(t, .2, .28) * (1 - ease(t, .3, .75))
    put('chair', (-.1 * kick, 0, 0), (0, .07 * kick, .02 * kick)); spin(put, 'ringA', n1, TAU / 4 * ease(t, .1, .9)); spin(put, 'ringB', n2, -TAU / 4 * ease(t, .1, .9)); put('gun', (-.12 * kick, 0, 0), (0, .2 * kick, 0))
    put('torso', (.1 * up - .1 * kick, 0, .12 * up)); put('head', (.04 * up, 0, -.1 * up)); put('armR', (.32 * (1 - up) - .22 * up, 0, .1 - .18 * up)); put('skirt', (.1 * kick, 0, 0))
def cast(t, put):
    up = ease(t, 0, .3) * (1 - ease(t, .75, 1)); put('chair', (-.08 * up, 0, 0), (0, 0, .28 * up)); spin(put, 'ringA', n1, TAU * 2 * ease(t, 0, 1)); spin(put, 'ringB', n2, -TAU * 3 * ease(t, 0, 1))
    put('torso', (-.12 * up, 0, 0)); put('head', (-.3 * up, 0, 0)); put('armR', (.32 - 1.75 * up, 0, .1)); put('armL', (-.9 * up, 0, 0)); put('skirt', (.2 * up, 0, 0))
def fall(t, put):
    d = t * t; put('chair', (-.5 * ease(t, .1, 1), .75 * ease(t, 0, 1), .3 * t), (0, .1 * t, .1 * sin(pi * min(1, t * 3)) - 1.9 * d)); spin(put, 'ringA', n1, 3 * t); spin(put, 'ringB', n2, -4 * t); put('torso', (.35 * ease(t, .1, .7), 0, 0)); put('head', (.4 * ease(t, .1, .6), 0, 0)); put('armR', (.5 * t, 0, 0)); put('skirt', (-.4 * t, 0, 0))
clip(A, 'Idle', 6, idle, 6); clip(A, 'Move', 2, move, 3); clip(A, 'Attack', .9, attack, 1); clip(A, 'Cast', 1.5, cast, 2); clip(A, 'Fall', 1.3, fall, 3)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models', 'admiral-quay.glb'); export(os.path.abspath(out)); print('SIZE', os.path.getsize(out) // 1024, 'KB')
