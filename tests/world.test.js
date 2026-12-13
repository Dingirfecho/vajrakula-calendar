import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {monthDays,roomLayout,roomEntrance,insideRoom,canOccupy,validDate,adjacentDate,validateReadings} from '../src/model.js';
import {messages} from '../src/i18n.js';
test('365 unique chambers cover every civil date without invalid February dates',()=>{
 const days=Array.from({length:12},(_,m)=>monthDays(2026,m)).flat();assert.equal(days.length,365);assert.equal(new Set(days).size,365);assert.equal(monthDays(2026,1).length,28);assert.equal(days[0],'2026-01-01');assert.equal(days.at(-1),'2026-12-31');assert.ok(days.every(validDate));assert.equal(validDate('2026-02-30'),false);
});
test('date traversal handles month and year boundaries',()=>{assert.equal(adjacentDate('2026-02-28',1),'2026-03-01');assert.equal(adjacentDate('2026-01-01',-1),'2026-01-01');assert.equal(adjacentDate('2026-12-31',1),'2026-12-31');});
test('chamber entrances and occupied spaces agree on all four rotated sides',()=>{
 for(const r of roomLayout(2026,0)){assert.ok(insideRoom(roomEntrance(r,1.6),r));assert.equal(insideRoom(roomEntrance(r,6),r),false);assert.equal(insideRoom({x:0,z:0},r),false);}
});
test('collision radius blocks walls and allows open doorways',()=>{const walls=[{minX:3,maxX:4,minZ:-2,maxZ:2}];assert.equal(canOccupy(2.9,0,walls),false);assert.equal(canOccupy(2,0,walls),true);assert.equal(canOccupy(3,3,walls),true);});
test('a missing Drukpa dataset never manufactures daily elements',()=>{
 const payload=JSON.parse(readFileSync(new URL('../public/data/drukpa-2026.json',import.meta.url)));assert.equal(validateReadings(payload).size,0);
 assert.throws(()=>validateReadings({...payload,days:[{date:'2026-12-13',elements:['fire','water']}]}),/Missing source/);
});
test('verified daily rows require a source, lunar date and supported elements',()=>{
 const row={date:'2026-12-13',elements:['fire','water'],lunar:{month:11,day:4},source:{url:'https://example.org/source',title:'TEST FIXTURE — not a real reading'}};
 assert.equal(validateReadings({schemaVersion:1,year:2026,days:[row]}).size,1);
 assert.throws(()=>validateReadings({schemaVersion:1,year:2026,days:[row,row]}),/duplicate/);
 assert.throws(()=>validateReadings({schemaVersion:1,year:2026,days:[{...row,elements:['wood','water']}]}),/Invalid elements/);
});
test('six languages cover every world navigation label',()=>{for(const lang of ['en','es','pt','fr','hi','zh'])assert.deepEqual(Object.keys(messages[lang]),Object.keys(messages.en));});
