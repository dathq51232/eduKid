# Cách chạy (cần Python + fontTools, Brotli lấy từ Node qua scripts/fonts/brotli.py):
#   PYTHONPATH=scripts/fonts python scripts/fonts/va-font-tap-viet.py <thư mục woff2 gốc> public/fonts/tap-viet hp4hn,hp4hb,hp5hn,hp5hb,hp30n,hp30b 200
# Chỉ chạy một lần trên bản gốc (chạy lại trên bản đã vá sẽ cộng thêm khoảng sau ơ).
# Vá font tập viết: (1) chữ s có nét hất từ đường kẻ 1 (lấy chữ s của bản HP001 4 hàng cùng tác giả),
# (2) nới khoảng sau ơ ờ ớ ở ỡ ợ để móc râu không chạm chữ đứng sau.
import sys, copy, math
from fontTools.ttLib import TTFont
src_dir, out_dir, ids = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
GAP = int(sys.argv[4]) if len(sys.argv) > 4 else 200   # khoảng hở tối thiểu râu ơ → chữ sau (đơn vị font, 2048/em)
donor = {'n': TTFont(f'{src_dir}/hp4n.woff2'), 'b': TTFont(f'{src_dir}/hp4b.woff2')}
def contours(f, n):
    g = f['glyf'][n]; co, ends, _ = g.getCoordinates(f['glyf']); out = []; st = 0
    for e in ends: out.append([tuple(p) for p in co[st:e+1]]); st = e + 1
    return out
for id in ids:
    f = TTFont(f'{src_dir}/{id}.woff2'); cm = f.getBestCmap(); glyf = f['glyf']; hmtx = f['hmtx']
    d = donor['b' if id.endswith('b') else 'n']; dcm = d.getBestCmap()
    # (1) chữ s
    sn, dn = cm[ord('s')], dcm[ord('s')]
    glyf[sn] = copy.deepcopy(d['glyf'][dn]); glyf[sn].recalcBounds(glyf)
    hmtx[sn] = (d['hmtx'][dn][0], glyf[sn].xMin)
    # (2) râu ơ: khoảng hở tới các chữ thường hay đứng sau
    followers = [cm[ord(c)] for c in 'cnoaăâdđqgeêuưimtpy']
    extra = 0
    for v in 'ơờớởỡợ':
        n = cm[ord(v)]; adv = hmtx[n][0]; cs = contours(f, n)
        X = max(p[0] for c in cs for p in c); horn = [c for c in cs if max(p[0] for p in c) == X][0]
        for fn in followers:
            B = [(x + adv, y) for c in contours(f, fn) for x, y in c]
            dist = min(math.dist(a, b) for a in horn for b in B)
            extra = max(extra, GAP - dist)
    extra = int(math.ceil(max(0, extra)))
    for v in 'ơờớởỡợ':
        n = cm[ord(v)]; hmtx[n] = (hmtx[n][0] + extra, hmtx[n][1])
    f['hhea'].advanceWidthMax = max(hmtx[g][0] for g in f.getGlyphOrder())
    f.flavor = 'woff2'
    f.save(f'{out_dir}/{id}.woff2')
    print(id, 's adv', hmtx[sn][0], 'ơ +', extra)
