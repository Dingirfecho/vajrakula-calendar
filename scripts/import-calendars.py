"""Generate almanacs using Zangli dates and local Phugpa arithmetic."""
import datetime
import hashlib
import json
import pathlib
import subprocess
import sys
from phugpa import reading

ROOT = pathlib.Path(__file__).resolve().parents[1]
METHOD = {'title': 'Vajrakula · Phugpa', 'url': 'https://arxiv.org/abs/1401.6285'}


def generate(year):
    url = f'https://zangli.org/data/{year}.json'
    cache = pathlib.Path(f'/tmp/zangli-{year}.json')
    if '--fetch' in sys.argv:
        subprocess.run(['curl', '-fsSL', '--max-time', '90', url, '-o', str(cache)], check=True)
    data = cache.read_bytes()
    raw = json.loads(data)
    assert raw['year'] == year and raw['license'] == 'https://creativecommons.org/licenses/by/4.0/'
    rows = []
    months = {}
    for i, item in enumerate(raw['days']):
        date = datetime.date(year, 1, 1) + datetime.timedelta(days=i)
        assert date.isoformat() == item['date']
        t = item['tibetan']
        day, mansion, elements = reading(date)
        assert day == t['day'], (date, day, t)
        lunar = dict(year=t['year'], month=t['month'], day=day, intercalaryMonth=t['leapMonth'],
                     repeatedDay=t.get('repeatedDay', False), skippedBefore=t.get('skippedBefore', []))
        row = dict(date=str(date), lunar=lunar, mansion=mansion, elements=elements,
                   source=dict(title='Zangli · CC BY 4.0', url=f'https://zangli.org/en/date/{date}'),
                   elementSource=METHOD, observances=item.get('observances', []),
                   observedEarly=item.get('observedEarly', []), haircut=item.get('haircut', False),
                   noPrayerFlags=item.get('noPrayerFlags', False), eclipse=item.get('eclipse'))
        rows.append(row)
        months.setdefault((t['year'], t['month']), []).append(row)
    assert len(rows) == 365
    # For a doubled month the traditional convention labels the first occurrence leap.
    for group in months.values():
        split = next((i for i in range(1, len(group))
                      if group[i]['lunar']['day'] < group[i-1]['lunar']['day']), 0)
        for i, row in enumerate(group):
            row['intercalaryConventionDiffers'] = bool(split and (i < split) != row['lunar']['intercalaryMonth'])
    return dict(schemaVersion=1, year=year, days=rows, dateDataLicense=raw['license'],
                attribution='Dates and observances adapted and translated from zangli.org (藏历 Zangli), CC BY 4.0. Elements calculated by Vajrakula.',
                zangliVersion=raw['version'], sourceFiles=[dict(url=url, sha256=hashlib.sha256(data).hexdigest())],
                intercalaryConventionDifferences=[r['date'] for r in rows if r['intercalaryConventionDiffers']])


for payload in [generate(2026), generate(2027)]:
    path = ROOT / 'public' / 'data' / ('calendar-%d.json' % payload['year'])
    path.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(path.name, len(payload['days']), len(payload['intercalaryConventionDifferences']))
