import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {skyForDate} from '../src/sky.js'
const {days,labels}=JSON.parse(fs.readFileSync('ios/App/Watch/Almanac.json'))
test('Offline Watch readings follow both years, including shifted practices and lunar phases',()=>{
 assert.equal(Object.keys(days).length,730)
 for(const year of [2026,2027]) for(const row of JSON.parse(fs.readFileSync('public/data/calendar-'+year+'.json')).days){
  const d=days[row.date]
  assert.deepEqual(d.elements,row.elements)
  assert.deepEqual(d.events,row.observances)
  assert.deepEqual(d.early,row.observedEarly)
  assert.equal(d.day,row.lunar.day)
  assert.equal(d.month,row.lunar.month)
  assert.equal(d.phase,skyForDate(row.date).moon.phase)
  for(const l of ['es','en','fr','pt','hi','zh'])for(const k of [...d.events,...d.elements,'today','lunar','early','previous','next'])assert.ok(labels[l][k],l+' '+k)
 }
})
