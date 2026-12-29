"""Old engine vs new engine on FedCycleData (1,665 real cycles, 159 people; public research data from Marquette University).

    python research/compare_engines.py path/to/FedCycleData.csv path/to/old/analyze.py

The old engine is python/analyze.py from commit 3b8c9c0. The dataset is not redistributed here.
Part 1 uses real cycles. Part 2 uses SIMULATED temperatures, because the dataset has none.
"""
import collections, csv, importlib.util, os, random, statistics as S, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'python'))
import analyze as new
import blend_ref as B
spec = importlib.util.spec_from_file_location('old_analyze', sys.argv[2]); old = importlib.util.module_from_spec(spec); spec.loader.exec_module(old)

PRIORS = ((18, 32, 6.1), (25, 30.3, 5.1), (30, 29.9, 4.7), (35, 29.2, 4.3), (40, 28.2, 3.8), (45, 27.4, 4.0), (50, 28, 5.4), (999, 30, 8))  # keep in sync with src/profile.ts
prior = lambda age: (29, 4) if age is None else next((m, s) for hi, m, s in PRIORS if age < hi)

users, age = collections.OrderedDict(), {}
for r in csv.DictReader(open(sys.argv[1], encoding='utf-8-sig')):
    users.setdefault(r['ClientID'], []).append(int(r['LengthofCycle']))
    if r['Age'].strip(): age[r['ClientID']] = int(r['Age'])

OLD_CFG = dict(B.CFG, hw_window=8)
def old_hw(nat, errs):
    e = errs[-8:]
    return nat if not e else max(1, (3 * nat + len(e) * B.quantile(e, .8)) / (3 + len(e)))

def late(center, hw, d):
    sc = max(1, hw) / 1.533
    w = [(1 + ((x - center) / sc) ** 2 / 4) ** -2.5 for x in range(d, d + 120)]
    t, s = sum(w), 0
    for i, x in enumerate(w):
        s += x / t
        if s >= .5: return d + i

rows, lates = collections.defaultdict(list), collections.defaultdict(list)
for u, ls in users.items():
    if len(ls) < 4: continue
    sd = S.stdev(ls); group = '1 regular (sd < 2.5)' if sd < 2.5 else '2 middle' if sd < 4.5 else '3 irregular (sd >= 4.5)'
    st = [0]
    for x in ls: st.append(st[-1] + x)
    eo, en = [], []
    for i in range(1, len(ls)):
        a, o, n = ls[i], old.analyze(st[:i+1]), new.analyze(st[:i+1], prior=prior(age.get(u)))
        ho, hn = max(1, old.jsround(old_hw(o['len_hw'], eo))), max(1, new.jsround(B.half_width(n['len_hw'], en)))
        d1, d2 = abs(o['len_pred'] - a), abs(n['len_pred'] - a)
        for g in (group, 'all'): rows[g].append((d1, d1 <= ho, ho, d2, d2 <= hn, hn))
        eo.append(d1); en.append(d2)
        for k in (1, 3, 5, 8):
            d = n['len_pred'] + k
            if a >= d: lates[k].append((abs(o['len_pred'] - a), abs(late(n['len_pred'], hn, d) - a)))
print('Part 1: real cycles. Error in days | how often the true date was inside the range (target 80%) | range +/- days')
for g, v in sorted(rows.items()):
    m = [S.mean(x[i] for x in v) for i in range(6)]
    print(f'  {g:24} n={len(v):4}  old {m[0]:.2f} | {m[1]:.0%} | {m[2]:.1f}    new {m[3]:.2f} | {m[4]:.0%} | {m[5]:.1f}')
print('Late periods: average error of the date on screen')
for k, v in lates.items(): print(f'  {k} days late  n={len(v):3}  old {S.mean(x[0] for x in v):.1f}  new {S.mean(x[1] for x in v):.1f}')

print('Part 2: simulated temperatures, 2000 cycles each')
rng = random.Random(3)
for name, noise, miss, fever in (('clean', .05, .05, 0), ('noisy', .10, .15, 0), ('many gaps', .07, .45, 0), ('fever before ovulation', .05, .05, 1)):
    res = {'old': [], 'new': []}
    for _ in range(2000):
        ov = rng.randint(12, 20); T = {}
        f0 = rng.randint(6, ov - 4) if fever and ov >= 11 else None
        for d in range(1, ov + 10):
            if rng.random() < miss: continue
            T[d] = 36.4 + rng.gauss(0, noise) + (.33 if d > ov else 0)
            if f0 is not None and f0 <= d < f0 + 3: T[d] = 38.2 + rng.gauss(0, .2)
        for k, e in (('old', old), ('new', new)): res[k].append((e.analyze([0], temps=T, today=ov + 9)['curOv'], ov))
    out = []
    for k, v in res.items():
        hit = [abs(o - t) for o, t in v if o is not None]
        out.append(f"{k}: found {len(hit)/len(v):.0%}, wrong by 3+ days {sum(x >= 3 for x in hit)/max(1,len(hit)):.0%} of those")
    print(f'  {name:24}', ' | '.join(out))
