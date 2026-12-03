# Cách chạy (Python + fontTools, numpy, Pillow, opencv; Brotli lấy từ Node qua scripts/fonts/brotli.py):
#   PYTHONPATH=scripts/fonts python -X utf8 scripts/fonts/va-font-tap-viet.py <thư mục woff2 GỐC> public/fonts/tap-viet hp4hn,hp4hb,hp5hn,hp5hb,hp30n,hp30b public/fonts/tap-viet
# Bản gốc: các file woff2 trước commit vá (git show db26990~1:public/fonts/tap-viet/<id>.woff2). Không chạy lại trên bản đã vá.
#  5. cặp chữ còn hở (b-, c-m, r-m…): thêm kerning GPOS cho chạm nét nối
# Vá font tập viết theo mẫu chữ chuẩn (học từ phiếu "Cây Dừa" — font nghiêng kieu5 trùng mẫu):
#  1. s: nét hất bắt đầu từ đường kẻ 1 (lấy chữ s của HP001 4 hàng cùng tác giả)
#  2. v: bản nét thường bị lẫn chữ v nét đậm → làm mảnh nét chữ v về độ dày nét thường (giữ dáng 4H)
#  3. o ô ơ (mọi dấu thanh): chạm liền chữ đứng sau (râu ơ nằm phía trên, như mẫu)
#  4. e ê (mọi dấu thanh): nối liền với chữ đứng trước
# Chạy trên bản GỐC: python va-font-tap-viet.py <thư mục gốc> <thư mục ra> <id,...> <thư mục có hp4n/hp4b>
import sys, copy
import numpy as np
from PIL import Image, ImageDraw
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
src, out, ids, donor_dir = sys.argv[1], sys.argv[2], sys.argv[3].split(','), sys.argv[4]
S = 0.2  # px / đơn vị font khi đo khe hở (1 px = 5 đơn vị)
class Poly(BasePen):
    def __init__(s, gs): super().__init__(gs); s.c = []; s.cur = None
    def _moveTo(s, p): s.cur = [p]; s.c.append(s.cur)
    def _lineTo(s, p): s.cur.append(p)
    def _curveToOne(s, a, b, p):
        x0, y0 = s.cur[-1]
        for i in range(1, 11):
            t = i / 10; m = 1 - t
            s.cur.append((m**3*x0 + 3*m*m*t*a[0] + 3*m*t*t*b[0] + t**3*p[0], m**3*y0 + 3*m*m*t*a[1] + 3*m*t*t*b[1] + t**3*p[1]))
    def _qCurveToOne(s, a, p):
        x0, y0 = s.cur[-1]
        for i in range(1, 9):
            t = i / 8; m = 1 - t
            s.cur.append((m*m*x0 + 2*m*t*a[0] + t*t*p[0], m*m*y0 + 2*m*t*a[1] + t*t*p[1]))
W, H, OX, OY = int(3600*S), int(2600*S), int(700*S), int(1700*S)
def mask(f, ch, dx):
    gs = f.getGlyphSet(); p = Poly(gs); gs[f.getBestCmap()[ord(ch)]].draw(p); acc = np.zeros((H, W), bool)
    for c in p.c:
        if len(c) < 3: continue
        im = Image.new('1', (W, H), 0); ImageDraw.Draw(im).polygon([(OX + (x + dx)*S, OY - y*S) for x, y in c], fill=1); acc ^= np.array(im)
    return acc
def grow(m):
    o = m.copy(); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; return o
def gap(f, a, b):
    """khe hở (đơn vị font) giữa chữ a và chữ b đặt liền sau; 0 = đã chạm"""
    ma = mask(f, a, 0); mb = mask(f, b, f['hmtx'][f.getBestCmap()[ord(a)]][0])
    k = 0
    while not (ma & mb).any() and k < 80: ma = grow(ma); k += 1
    return k / S
import unicodedata
VI = 'aàáảãạăằắẳẵặâầấẩẫậbcdđeèéẻẽẹêềếểễệghiìíỉĩịklmnoòóỏõọôồốổỗộơờớởỡợpqrstuùúủũụưừứửữựvxyỳýỷỹỵ'
FAMILY = {}
for c in VI: FAMILY.setdefault(unicodedata.normalize('NFD', c)[0].replace('đ', 'd'), []).append(c)
FAMILY['d'] = FAMILY.get('d', []) + ['đ']
# cặp mẫu chuẩn cũng không viết liền (q kéo xuống dưới; trước x, k, s nhấc bút)
NO_JOIN = {('q', r) for r in 'abcdeghilmnopqrtuvy'}
O_FAM = 'oòóỏõọôồốổỗộơờớởỡợ'
E_FAM = 'eèéẻẽẹêềếểễệ'
def shift_glyph(f, n, dx):
    g = f['glyf'][n]
    if g.isComposite():
        for c in g.components: c.x += dx
    elif g.numberOfContours > 0:
        g.coordinates.translate((dx, 0))
    g.recalcBounds(f['glyf'])
import cv2
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.perimeterPen import PerimeterPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
def stroke_of(f, ch):
    gs = f.getGlyphSet(); n = f.getBestCmap()[ord(ch)]; a = AreaPen(gs); gs[n].draw(a); p = PerimeterPen(gs); gs[n].draw(p)
    return abs(a.value) / (p.value / 2)
def thin_glyph(f, n, target):
    """Làm mảnh nét một chữ: vẽ ra ảnh 4 px/đơn vị, ăn mòn đều hai bên, lấy lại đường viền"""
    gs = f.getGlyphSet(); cur = abs(AreaPen(gs).value) if False else None
    a = AreaPen(gs); gs[n].draw(a); p = PerimeterPen(gs); gs[n].draw(p); w = abs(a.value) / (p.value / 2)
    er = max(0.0, (w - target) / 2)
    K = 4; pl = Poly(gs); gs[n].draw(pl)
    xs = [x for c in pl.c for x, _ in c]; ys = [y for c in pl.c for _, y in c]
    x0, y0 = min(xs) - 20, min(ys) - 20; Wd, Hd = int((max(xs) - x0 + 20) * K), int((max(ys) - y0 + 20) * K)
    m = np.zeros((Hd, Wd), np.uint8)
    for c in pl.c:
        if len(c) < 3: continue
        im = np.zeros((Hd, Wd), np.uint8)
        cv2.fillPoly(im, [np.array([[(x - x0) * K, Hd - (y - y0) * K] for x, y in c], np.int32)], 1)
        m ^= im
    r = int(round(er * K))
    if r > 0: m = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
    cs, hier = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    pen = TTGlyphPen(None)
    for c in cs:
        c = cv2.approxPolyDP(c, 0.6 * K, True)[:, 0, :]
        if len(c) < 3: continue
        pts = [(round(x / K + x0), round((Hd - y) / K + y0)) for x, y in c]
        # TrueType: đường bao ngoài theo chiều kim đồng hồ (ảnh lật trục y nên đảo lại)
        pts = pts[::-1] if cv2.contourArea(c, oriented=True) < 0 else pts
        pen.moveTo(pts[0]); [pen.lineTo(q) for q in pts[1:]]; pen.closePath()
    g = pen.glyph(); f['glyf'][n] = g; g.recalcBounds(f['glyf'])
    f['hmtx'][n] = (f['hmtx'][n][0], g.xMin)
for id in ids:
    f = TTFont(f'{src}/{id}.woff2'); cm = f.getBestCmap(); glyf = f['glyf']; hmtx = f['hmtx']
    bold = id.endswith('b'); d = TTFont(f'{donor_dir}/{"hp4b" if bold else "hp4n"}.woff2'); dcm = d.getBestCmap()
    log = []
    # 1: chữ s
    for ch in ('s',):
        n, dn = cm[ord(ch)], dcm[ord(ch)]
        glyf[n] = copy.deepcopy(d['glyf'][dn]); glyf[n].recalcBounds(glyf); hmtx[n] = (d['hmtx'][dn][0], glyf[n].xMin); log.append(ch)
    # 2: chữ v bản nét thường dày bằng bản đậm → làm mảnh
    if not bold:
        thin_glyph(f, cm[ord('v')], target=stroke_of(f, 'n')); log.append('v-mảnh')
    # 3: o ô ơ chạm chữ sau
    g_o = max(gap(f, 'o', b) for b in 'ancium')
    if g_o > 0:
        red = int(g_o) + 8
        for ch in O_FAM:
            n = cm[ord(ch)]; hmtx[n] = (hmtx[n][0] - red, hmtx[n][1])
        log.append(f'o-{red}')
    # 4: e ê nối chữ trước
    g_e = max(gap(f, a, 'e') for a in 'anuichmt')
    if g_e > 0:
        sh = int(g_e) + 8
        for ch in E_FAM:
            n = cm[ord(ch)]; shift_glyph(f, n, -sh); hmtx[n] = (hmtx[n][0] - sh, glyf[n].xMin)
        log.append(f'e-{sh}')
    # 5: cặp chữ mẫu viết liền mà font còn hở → kerning cho cả họ chữ có dấu
    pairs = []
    for L in 'abcdeghiklmnoprtuvy':
        for R in 'abcdeghilmnopqrtuvy':
            if (L, R) in NO_JOIN: continue
            g = gap(f, L, R)
            if g > 0: pairs.append((L, R, int(g) + 8))
    if pairs:
        fam = lambda b: ' '.join(dict.fromkeys(cm[ord(c)] for c in FAMILY[b] if ord(c) in cm))
        rules = ' '.join(f'pos [{fam(L)}] [{fam(R)}] -{k};' for L, R, k in pairs)
        from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
        addOpenTypeFeaturesFromString(f, f'feature kern {{ {rules} }} kern;')
        log.append('kern ' + ','.join(f'{L}{R}-{k}' for L, R, k in pairs))
    f['hhea'].advanceWidthMax = max(hmtx[g][0] for g in f.getGlyphOrder())
    f.flavor = 'woff2'; f.save(f'{out}/{id}.woff2')
    print(id, ' '.join(log))
