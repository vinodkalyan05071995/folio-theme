# Deep-merges .parts/*.json fragments into locales; reports conflicting keys.
import json, glob, sys, os
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
def merge(a, b, path=''):
    for k, v in b.items():
        if k in a and isinstance(a[k], dict) and isinstance(v, dict):
            merge(a[k], v, f'{path}.{k}')
        elif k in a and a[k] != v:
            print(f'CONFLICT {path}.{k}: keeping {a[k]!r}, fragment had {v!r}', file=sys.stderr)
        else:
            a[k] = v
for target, schema in [('locales/en.default.json', False), ('locales/en.default.schema.json', True)]:
    data = json.load(open(target))
    files = sorted(f for f in glob.glob('.parts/*.json') if f.endswith('.schema.json') == schema)
    for f in files:
        merge(data, json.load(open(f)))
        print('merged', f)
    json.dump(data, open(target, 'w'), indent=2, ensure_ascii=False)
    open(target, 'a').write('\n')
