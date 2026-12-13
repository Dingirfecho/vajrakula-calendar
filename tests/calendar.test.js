import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calendarFile} from '../calendar.js';
import {events,translations} from '../data.js';
test('all six languages cover every curated event',()=>{
 assert.deepEqual(Object.keys(translations).sort(),['en','es','fr','hi','pt','zh']);
 for(const t of Object.values(translations)){assert.equal(t.names.length,events.length);assert.equal(t.descriptions.length,events.length);for(const key of Object.keys(translations.en))assert.ok(t[key],key);}
});
test('all-day exports preserve dates across month boundaries',()=>{
 const ics=calendarFile(events[2],'Saga Dawa','Compassion');assert.match(ics,/DTSTART;VALUE=DATE:20260531/);assert.match(ics,/DTEND;VALUE=DATE:20260601/);assert.match(ics,/UID:saga-2026@vajrakula-calendar/);
});
test('ICS escapes content and folds multibyte translations losslessly',()=>{
 const title='中文 हिन्दी é'.repeat(30)+',;\n';const ics=calendarFile(events[0],title,'a\\b');
 for(const line of ics.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75);
 const unfolded=ics.replace(/\r\n /g,'');assert.ok(unfolded.includes('SUMMARY:'+title.replace(/,/g,'\\,').replace(/;/g,'\\;').replace(/\n/g,'\\n')));assert.ok(unfolded.includes('DESCRIPTION:a\\\\b'));
});
