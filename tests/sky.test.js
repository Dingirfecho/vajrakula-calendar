import {test} from 'node:test';
import assert from 'node:assert/strict';
import {midnight,skyForDate,mansions} from '../src/sky.js';
test('Bodhgaya midnight crosses UTC day, month and year correctly',()=>{
 assert.equal(midnight('2027-01-01').toISOString(),'2026-12-31T18:30:00.000Z');
 assert.equal(midnight('2027-03-01').toISOString(),'2027-02-28T18:30:00.000Z');
});
test('all 28 reference stars have distinct catalogue identities and valid sky positions',()=>{
 assert.equal(mansions.length,28);assert.equal(new Set(mansions.map(m=>m.hyg)).size,28);
 for(const date of ['2026-01-01','2027-01-01','2027-06-21','2027-12-31']){const sky=skyForDate(date);assert.ok(sky.moon.fraction>=0&&sky.moon.fraction<=1);for(const body of [sky.moon,...sky.stars]){assert.ok(body.altitude>=-90&&body.altitude<=90);assert.ok(body.azimuth>=0&&body.azimuth<360);}}
});
test('Moon changes phase and star positions change across dates',()=>{
 const a=skyForDate('2027-01-01'),b=skyForDate('2027-01-15');assert.ok(Math.abs(a.moon.phase-b.moon.phase)>100);assert.ok(Math.abs(a.stars[0].azimuth-b.stars[0].azimuth)>1);
});
