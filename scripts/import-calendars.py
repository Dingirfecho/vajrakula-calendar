"""Import factual daily records; fetch public exports with --fetch, otherwise use /tmp snapshots."""
import collections, datetime, hashlib, html, json, pathlib, re, subprocess, sys, xml.etree.ElementTree as ET
ROOT=pathlib.Path(__file__).resolve().parents[1]
CACHE=pathlib.Path('/tmp')
def download(url,path,extra=()):
    subprocess.run(['curl','--fail','--location','--silent','--show-error','--max-time','90','-A','Mozilla/5.0',*extra,url,'-o',str(path)],check=True)
if '--fetch' in sys.argv:
    for year in (2026,2027):download(f'https://zangli.org/data/{year}.json',CACHE/f'zangli-{year}.json')
    for year in (2025,2026,2027):
        cookie=str(CACHE/f'tibastro-{year}.cookies')
        download('https://tibastro.be/calendar/NewXML',CACHE/f'tibastro-{year}-response',('-c',cookie,'-b',cookie,'--data',f'year={year}&tradition=1'))
        download(f'https://tibastro.be/calendar/YearCalendarXML/{year}',CACHE/f'tibastro-{year}.html',('-b',cookie))
        page=(CACHE/f'tibastro-{year}.html').read_text()
        fragment=re.search(r'id="inputTextToSave"[^>]*>(.*?)</div>',page,re.S).group(1)
        (CACHE/f'tibastro-{year}.xml').write_text(html.unescape(re.sub(r'<br\s*/?>','',fragment)))
element_days={}
for year in (2025,2026,2027):
    tree=ET.parse(CACHE/f'tibastro-{year}.xml')
    assert tree.find('Year').get('YearCount')==str(year),'Wrong year returned by source'
    for month in tree.findall('.//Month'):
        for node in month.findall('Day'):
            a=node.attrib
            if a['DayType']=='O':continue # Omitted lunar days have no civil date.
            raw=a['DayDate'];date=f'{raw[:4]}-{raw[4:6]}-{raw[6:]}'
            assert date not in element_days,'Duplicate civil date in elemental source'
            pair=[a['CombWeekday'].lower(),a['CombLunarMansion'].lower()]
            assert all(e in ('earth','water','fire','wind') for e in pair)
            expected=['water','fire','water','wind','earth','earth','fire'][datetime.date.fromisoformat(date).weekday()]
            assert pair[0]==expected,(date,pair)
            element_days[date]={'elements':pair,'mansion':a['LunarMansion'],'sourceYear':year,'lunar':{'month':abs(int(month.get('MonthCount'))),'day':int(a['DayCount']),'intercalaryMonth':month.get('MonthType')=='I'}}
for year in (2026,2027):
    raw=json.loads((CACHE/f'zangli-{year}.json').read_text());assert raw['year']==year
    rows=[];leap_differences=[]
    for day in raw['days']:
        date=day['date'];t=day['tibetan'];e=element_days[date]
        assert (t['month'],t['day'])==(e['lunar']['month'],e['lunar']['day']),(date,t,e['lunar'])
        if t['leapMonth']!=e['lunar']['intercalaryMonth']:leap_differences.append(date)
        rows.append({'date':date,'lunar':{'month':t['month'],'day':t['day'],'year':t['year'],'intercalaryMonth':t['leapMonth'],'repeatedDay':t.get('repeatedDay',False),'skippedBefore':t.get('skippedBefore',[])},'elements':e['elements'],'mansion':e['mansion'],'elementSourceYear':e['sourceYear'],'elementSourceLunar':e['lunar'],'intercalaryConventionDiffers':date in leap_differences,'observances':day.get('observances',[]),'observedEarly':day.get('observedEarly',[]),'haircut':day.get('haircut',False),'noPrayerFlags':day.get('noPrayerFlags',False),'eclipse':day.get('eclipse'), 'source':{'title':'Zangli · CC BY 4.0','url':f'https://zangli.org/en/date/{date}'},'elementSource':{'title':'Tibastro · Phugpa','url':f'https://tibastro.be/calendar/YearCalendarXML/{e["sourceYear"]}'}})
    assert len(rows)==365 and len({d['date'] for d in rows})==365
    payload={'schemaVersion':1,'year':year,'attribution':'Dates and observances: zangli.org (百年藏曆), CC BY 4.0. Elemental pairs: Tibastro, Karma Deleg Tondrup, Phugpa XML calendar. Adapted and translated for Vajrakula.','dateDataLicense':'https://creativecommons.org/licenses/by/4.0/','zangliVersion':raw['version'],'sourceFiles':[{'url':f'https://zangli.org/data/{year}.json','sha256':hashlib.sha256((CACHE/f'zangli-{year}.json').read_bytes()).hexdigest()}], 'elementSourceFiles':[{'url':f'https://tibastro.be/calendar/YearCalendarXML/{y}','sha256':hashlib.sha256((CACHE/f'tibastro-{y}.xml').read_bytes()).hexdigest()} for y in (year-1,year)],'intercalaryConventionDifferences':leap_differences,'days':rows}
    (ROOT/f'public/data/calendar-{year}.json').write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':'))+'\n')
    print(year,len(rows),'daily readings;',len(leap_differences),'intercalary convention differences')
