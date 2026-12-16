import fs from 'node:fs'
import {skyForDate} from '../src/sky.js'
import {messages,elementNames} from '../src/i18n.js'
import {readingMessages,observanceNames} from '../src/readings-i18n.js'
const days={}
for(const year of [2026,2027]){
 for(const d of JSON.parse(fs.readFileSync('public/data/calendar-'+year+'.json')).days){
 const {month,day,intercalaryMonth,repeatedDay}=d.lunar
 const {phase,fraction}=skyForDate(d.date).moon
 days[d.date]={month,day,intercalaryMonth,repeatedDay,phase,percent:Math.round(fraction*100),elements:d.elements,mansion:d.mansion,events:d.observances,early:d.observedEarly}
 }}
const labels={}
for(const l of Object.keys(messages)){
 const m={...messages[l],...readingMessages[l]}
 labels[l]={...observanceNames[l],...Object.fromEntries(['today','month','day','leap','repeated','early','previous','next','mansion','lunar','noObservances','weekdayElement','mansionElement'].map(k=>[k,m[k]])),...Object.fromEntries(['earth','water','fire','wind'].map((e,i)=>[e,elementNames[l][i]]))}
}
if(Object.keys(days).length!==730)throw Error('Missing watch dates')
fs.writeFileSync('ios/App/Watch/Almanac.json',JSON.stringify({days,labels}))
