import json, sys
sys.path.insert(0,'D:/sites/_tools')
import importlib.util
spec=importlib.util.spec_from_file_location('tr','D:/sites/_tools/fiat-track.py'); tr=importlib.util.module_from_spec(spec); spec.loader.exec_module(tr)
SPEC=json.load(open('D:/sites/_tools/fiat-regions2.json'))
out={}
for m,regs in SPEC.items():
    out[m]={}
    for name,r in regs.items():
        res=tr.propagate(m,r['v'],'249',r['kf'],r['quad'],maxsteps=r.get('steps',8),min_inl=r.get('inl',12))
        out[m][name]={str(k):v for k,v in sorted(res.items())}
        print(m,name,sorted(res.keys()))
json.dump(out,open('D:/sites/_tools/fiat-raw/regions-tracked.json','w'))
