# Corrections Murtaza approved on 20 Dec 2026 (see TTWH-Playbook/workbook.html, decisions log).
# Run after making source.json from Heidi's doc: python3 workbooks/baby-witch/corrections.py
import json, os
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'source.json')
d = json.load(open(p, encoding='utf8'))
FIX = [  # (old, new) applied to all text; Canadian spelling: -ize, practise (verb), centre, colour
    ('realise', 'realize'), ('recognise', 'recognize'), ('organising', 'organizing'),
    ('Afterward, make a note', 'Afterwards, make a note'),
    ('You may hear me describe about three days in my own practice.', 'In my own practice, you may hear me say this takes about three days.'),
]
APD5 = '**Advanced Psychic Development 5.**'
done = {o: 0 for o, _ in FIX}
def fix(s):
    for o, n in FIX:
        if o in s: done[o] += s.count(o); s = s.replace(o, n)
    return s
for u in d['units']:
    for l in u['lessons']:
        for b in l['blocks']:
            if 'x' in b: b['x'] = fix(b['x'])
            if 'items' in b:
                b['items'] = [fix(x) for x in b['items']]
                if any(x.startswith('**Advanced Psychic Development 4.**') for x in b['items']) and not any(x.startswith(APD5) for x in b['items']):
                    b['items'].append(APD5); done['APD5'] = 1
json.dump(d, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(done)
