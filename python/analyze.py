# Python reference for src/engine/analyze.ts. Keep the two identical; golden tests compare them.
import math, statistics

def jsround(x): return math.floor(x + 0.5)  # JS Math.round semantics (Python's round is banker's)
def avg(a): return sum(a) / len(a)

# Ovulation rule limits (see ov_of)
ILL_TEMP = 37.5      # basal readings at or above this are treated as illness and ignored
MAX_RISE = 0.8       # a bigger jump than this is illness, not ovulation
LUTEAL_DEFAULT = 13  # days from ovulation to the next period until the person's own value is known
LH_MIN_DAY = 5       # positive LH tests earlier than this in a cycle are ignored

def from_days(period_days):
    """Group logged period days (day numbers) into starts + lengths; gap <= 1 skipped day merges."""
    ks = sorted(period_days); st, pl = [], []
    for i, n in enumerate(ks):
        if i and n - ks[i-1] <= 2: pl[-1] = n - st[-1] + 1
        else: st.append(n); pl.append(1)
    return st, pl

def analyze(starts, plens=None, temps=None, today=None, lh=None, prior=(29.0, 4.0)):
    """starts: sorted period-start day numbers. temps: {day: basal temp C}. today: day number.
    lh: day numbers with a positive LH test. prior: (typical cycle length, typical sd) for this person's age."""
    temps = temps or {}; lh = set(lh or []); mu0, sd0 = prior
    A = dict(st=starts, cy=[], proj=[], plen=5, sd=sd0, mu=mu0, n=0, lut=LUTEAL_DEFAULT, lut_known=False)
    if not starts: return A
    cy = [dict(s=starts[i-1], e=starts[i], len=starts[i] - starts[i-1]) for i in range(1, len(starts))]
    A['cy'] = cy
    raw = [c['len'] for c in cy if 15 <= c['len'] <= 60]
    md = statistics.median(raw) if raw else mu0
    mad = 1.4826 * statistics.median([abs(x - md) for x in raw]) if raw else 0
    tol = max(3 * mad, 10)
    for c in cy: c['ok'] = 15 <= c['len'] <= 60 and abs(c['len'] - md) <= tol
    u = [c for c in cy if c['ok']][-12:]
    ws = [0.5 ** ((len(u) - 1 - i) / 4) for i in range(len(u))]
    W = sum(ws); W2 = sum(w * w for w in ws)
    mean = sum(w * c['len'] for w, c in zip(ws, u)) / W if W else 0
    V = sum(w * (c['len'] - mean) ** 2 for w, c in zip(ws, u)) / W if W else 0
    ne = W * W / W2 if W else 0; K = 3
    A['mu'] = (ne * mean + K * mu0) / (ne + K)
    KV = 1.5  # weaker pull than K, so irregular cycles are recognised sooner
    A['sd'] = max(1.5, math.sqrt((ne * V + KV * sd0 * sd0) / (max(ne - 1, 0) + KV)))
    A['n'] = len(u)

    def temp_ov(s, e):
        """Three raised readings after six low ones. Gaps, fevers and rises that vanish do not count."""
        l = [(n, temps[n]) for n in range(s, e) if n in temps and temps[n] < ILL_TEMP]
        for j in range(6, len(l) - 2):
            if l[j-1][0] - l[j-6][0] > 9 or l[j][0] - l[j-1][0] > 2 or l[j+2][0] - l[j][0] > 4: continue
            b = max(t for _, t in l[j-6:j]); hi = [t for _, t in l[j:j+3]]
            if not (hi[0] > b and hi[1] > b and hi[2] >= b + .2) or max(hi) > b + MAX_RISE: continue
            if j + 4 < len(l) and l[j+3][1] <= b and l[j+4][1] <= b: continue
            return l[j][0] - 1
        return None

    def ov_of(s, e):
        o = temp_ov(s, e)
        if o is not None: return o, 'temp'
        pos = [n for n in lh if s + LH_MIN_DAY <= n < e]
        return (max(pos) + 1, 'lh') if pos else (None, None)

    for c in cy:
        c['ov'], _ = ov_of(c['s'], c['e'])
        c['lut'] = c['e'] - c['ov'] if c['ov'] is not None else None
    ll = [c['lut'] for c in cy if c['lut'] is not None and 9 <= c['lut'] <= 17][-6:]
    if ll: A['lut'] = jsround(avg(ll)); A['lut_known'] = True
    last = starts[-1]; A['last'] = last
    A['plen'] = jsround(avg(plens[-6:])) if plens else 5
    A['curOv'], A['ov_source'] = ov_of(last, today + 1) if today is not None else (None, None)
    # Blend inputs (days since last start). Cycle-length path only, independent of confirmed ovulation.
    A['len_pred'] = jsround(A['mu'])
    A['len_hw'] = max(1, jsround(1.28 * A['sd'] * math.sqrt(1 + 1 / (ne + K))))
    A['ov_pred'] = (A['curOv'] + A['lut'] - last) if A['curOv'] is not None else None
    for k in range(1, 4):
        conf = False
        if k == 1 and A['curOv'] is not None:
            ov = A['curOv']; s = ov + A['lut']; w = 2 if A['lut_known'] else 3; conf = True
        else:
            s = last + jsround(A['mu'] * k)
            w = max(1, jsround(1.28 * A['sd'] * math.sqrt(k)))
            ov = s - A['lut']
        A['proj'].append(dict(s=s, w=w, ov=ov, conf=conf))
    return A

if __name__ == '__main__':
    starts = [0, 28, 58, 87, 114, 145, 174]
    A = analyze(starts, [5]*7, today=186)
    print({k: (round(v, 2) if isinstance(v, float) else v) for k, v in A.items() if k not in ('cy', 'st')})
