import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {monthDays,roomLayout,roomEntrance,insideRoom,canOccupy,validDate,adjacentDate,validateReadings} from '../src/model.js';
import {messages} from '../src/i18n.js';
test('365 unique chambers cover every civil date without invalid February dates',()=>{
 const days=Array.from({length:12},(_,m)=>monthDays(2026,m)).flat();assert.equal(days.length,365);assert.equal(new Set(days).size,365);assert.equal(monthDays(2026,1).length,28);assert.equal(days[0],'2026-01-01');assert.equal(days.at(-1),'2026-12-31');assert.ok(days.every(validDate));assert.equal(validDate('2026-02-30'),false);
});
test('date traversal handles month and year boundaries',()=>{assert.equal(adjacentDate('2026-02-28',1),'2026-03-01');assert.equal(adjacentDate('2026-01-01',-1),'2026-01-01');assert.equal(adjacentDate('2026-12-31',1),'2027-01-01');assert.equal(adjacentDate('2027-12-31',1),'2027-12-31');});
test('chamber entrances and occupied spaces agree on all four rotated sides',()=>{
 for(const r of roomLayout(2026,0)){assert.ok(insideRoom(roomEntrance(r,1.6),r));assert.equal(insideRoom(roomEntrance(r,6),r),false);assert.equal(insideRoom({x:0,z:0},r),false);}
});
test('collision radius blocks walls and allows open doorways',()=>{const walls=[{minX:3,maxX:4,minZ:-2,maxZ:2}];assert.equal(canOccupy(2.9,0,walls),false);assert.equal(canOccupy(2,0,walls),true);assert.equal(canOccupy(3,3,walls),true);});
test('empty input stays empty and 730 published rows have complete provenance',()=>{
 assert.equal(validateReadings({schemaVersion:1,year:2026,days:[]}).size,0);
 for(const year of [2026,2027]){const payload=JSON.parse(readFileSync(new URL(`../public/data/calendar-${year}.json`,import.meta.url)));const days=validateReadings(payload);assert.equal(days.size,365);for(const day of days.values()){assert.ok(day.source.url.startsWith('https://zangli.org/'));assert.ok(day.elementSource.url.startsWith('https://arxiv.org/abs/1401.6285'));assert.ok(day.mansion);}}
});
test('verified daily rows require a source, lunar date and supported elements',()=>{
 const row={date:'2026-12-13',elements:['fire','water'],lunar:{month:11,day:4},source:{url:'https://example.org/source',title:'TEST FIXTURE — not a real reading'},elementSource:{url:'https://example.org/elements'}};
 assert.equal(validateReadings({schemaVersion:1,year:2026,days:[row]}).size,1);
 assert.throws(()=>validateReadings({schemaVersion:1,year:2026,days:[row,row]}),/duplicate/);
 assert.throws(()=>validateReadings({schemaVersion:1,year:2026,days:[{...row,elements:['wood','water']}]}),/Invalid elements/);
});
test('six languages cover every world navigation label',()=>{for(const lang of ['en','es','pt','fr','hi','zh'])assert.deepEqual(Object.keys(messages[lang]),Object.keys(messages.en));});

test('source fixtures preserve Losar, leap month, repeated days and shifted observances',()=>{
 const rows=validateReadings(JSON.parse(readFileSync(new URL('../public/data/calendar-2027.json',import.meta.url))));
 assert.deepEqual(rows.get('2027-01-01').elements,['earth','wind']);
 assert.deepEqual(rows.get('2027-02-07').observances,['losar']);
 assert.equal(rows.get('2027-02-07').lunar.month,1);
 assert.equal(rows.get('2027-04-07').lunar.intercalaryMonth,true);
 assert.equal(rows.get('2027-04-07').intercalaryConventionDiffers,true);
 assert.equal(rows.get('2027-01-31').lunar.repeatedDay,true);
 assert.deepEqual(rows.get('2027-06-13').observedEarly,['guru-rinpoche']);
 assert.deepEqual(rows.get('2027-06-14').lunar.skippedBefore,[10]);
});
test('weekday element is consistent across every dated source row',()=>{
 const expected=['fire','water','fire','water','wind','earth','earth'];
 for(const year of [2026,2027]){const payload=JSON.parse(readFileSync(new URL(`../public/data/calendar-${year}.json`,import.meta.url)));for(const row of payload.days)assert.equal(row.elements[0],expected[new Date(row.date+'T12:00:00Z').getUTCDay()]);}
});

test('daily sectors distinguish civil dates and preserve the dawn boundary',()=>{
 const rows=validateReadings(JSON.parse(readFileSync(new URL('../public/data/calendar-2027.json',import.meta.url))));
 assert.equal(new Set([...rows.values()].map(row=>row.mansion)).size,27);
 assert.equal(rows.get('2027-10-08').mansion,'snrubs');
 assert.deepEqual(rows.get('2027-10-08').elements,['earth','water']);
 assert.equal([...rows.values()].filter(row=>row.intercalaryConventionDiffers).length,59);
});
