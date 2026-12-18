import {bindPad,touchGuide} from './touch.js';
import './style.css';
import {skyForDate,paintMoon} from './sky.js';
import {skyMessages} from './sky-i18n.js';
import {Drone} from './music.js';
import {MandalaWorld} from './world.js';
import {YEAR,YEARS,monthDays,validDate,adjacentDate,roomLayout,validateReadings,ELEMENTS} from './model.js';
import {messages,locales,elementNames} from './i18n.js';
import {readingMessages,observanceNames,yearNames,eclipseNames,ELEMENT_COLORS,ELEMENT_GLYPHS} from './readings-i18n.js';
for(const l of Object.keys(messages))Object.assign(messages[l],readingMessages[l],skyMessages[l]);
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const storage={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
const systemLanguage=()=>[...(navigator.languages||[]),navigator.language,'en'].map(code=>code.toLowerCase().split('-')[0]).find(l=>Object.hasOwn(messages,l));
const explicit=[params.get('lang'),storage.get('vajrakula-language')].find(l=>Object.hasOwn(messages,l));
let automatic=!explicit,lang=explicit||systemLanguage();
const autoOption=new Option('◎ Auto','auto');
$('language').prepend(autoOption);
window.addEventListener('languagechange',()=>{if(automatic){lang=systemLanguage();renderLanguage();}});
const localToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
let selected=validDate(params.get('date'))?params.get('date'):(validDate(localToday())?localToday():'2027-01-01');
let year=Number(selected.slice(0,4)),month=Number(selected.slice(5,7))-1,atlasYear=year,atlasMonth=month;
const drone=new Drone();
let skyCache;
let entered=false,world,room=null,readings=new Map(),position={x:0,z:19,yaw:0},loadFailed=false;
let saved=[];try{saved=JSON.parse(storage.get('vajrakula-visited')||'[]');}catch{}
const visited=new Set(Array.isArray(saved)?saved.filter(validDate):[]);
const fmt=(date,options={day:'numeric',month:'long',year:'numeric'})=>new Intl.DateTimeFormat(locales[lang],options).format(new Date(date+'T12:00:00'));
const monthName=m=>fmt(`2027-${String(m+1).padStart(2,'0')}-01`,{month:'long'});
const t=()=>messages[lang];
const iso=(y,m,d=1)=>`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const elementName=e=>elementNames[lang][ELEMENTS.indexOf(e)];
function syncURL(){const url=new URL(location.href);if(automatic)url.searchParams.delete('lang');else url.searchParams.set('lang',lang);url.searchParams.set('date',selected);url.searchParams.delete('event');history.replaceState(null,'',url);}
function markVisited(date){visited.add(date);storage.set('vajrakula-visited',JSON.stringify([...visited]));$('visitedCount').textContent=`${visited.size} / 730 ${t().visited}`;}
function onRoom(value){room=value;$('readPrompt').hidden=!room||!entered;if(room){selected=room.date;markVisited(selected);syncURL();}$('roomNumber').textContent=room?String(room.day).padStart(2,'0'):'';renderHUD();}
function renderHUD(){
 $('touchRead').classList.toggle('inRoom',!!room);
 $('touchRead').textContent=t().reading+(room?' · '+String(room.day).padStart(2,'0'):'');
 renderSky();
 $('currentDate').textContent=fmt(selected);$('placeName').textContent=room?`${t().room} ${String(room.day).padStart(2,'0')}`:`${t().hall} · ${monthName(month)}`;
 $('miniMapLabel').textContent=`${monthName(month)} · ${year}`;$('visitedCount').textContent=`${visited.size} / 730 ${t().visited}`;
 $('previousDay').disabled=selected==='2026-01-01';$('nextDay').disabled=selected==='2027-12-31';
 $('previousDay').ariaLabel=t().previous;$('nextDay').ariaLabel=t().next;$('helpButton').ariaLabel=t().help;$('miniMapButton').ariaLabel=t().map;
 const data=readings.get(selected);document.querySelectorAll('[data-status]').forEach(el=>el.textContent=data?data.elements.map(elementName).join(' · '):loadFailed?t().pendingDetail:t().pending);
}
function renderLanguage(){
 document.documentElement.lang=lang;autoOption.textContent='◎ Auto · '+$('language').querySelector('[value="'+lang+'"]').textContent;$('language').value=automatic?'auto':lang;
 document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t()[el.dataset.i18n]);
 if(matchMedia('(pointer: coarse)').matches){
  const [walk,look,read]=touchGuide[lang];
  const labels={walk,look,helpText:[walk,look,read.replace('{reading}',t().reading)].join(' · ')};
  for(const [key,label] of Object.entries(labels))document.querySelectorAll('[data-i18n="'+key+'"]').forEach(el=>el.textContent=label);
 }
 document.querySelectorAll('[data-close]').forEach(el=>el.ariaLabel=t().close);
 $('musicButton').textContent=drone.playing?t().mute:t().music;
 $('world').ariaLabel=`Vajrakula · ${t().title}`;renderHUD();renderAtlas();renderReading();syncURL();
}
function drawMap(canvas,viewYear,viewMonth,player=false){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,s=w/96,c=w/2;ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#5555ff';ctx.lineWidth=1;ctx.strokeRect(c-41*s,c-41*s,82*s,82*s);
 for(let r=6;r<=30;r+=6){ctx.beginPath();ctx.arc(c,c,r*s,0,Math.PI*2);ctx.strokeStyle=r%12?'#00aaaa':'#555555';ctx.stroke();}
 ctx.fillStyle='#0000aa';ctx.fillRect(c-2*s,c-40*s,4*s,80*s);ctx.fillRect(c-40*s,c-2*s,80*s,4*s);
 for(const r of roomLayout(viewYear,viewMonth)){
  const data=readings.get(r.date);ctx.save();ctx.translate(c+r.x*s,c+r.z*s);ctx.rotate(-r.angle);
  for(let i=0;i<2;i++){ctx.fillStyle=data?ELEMENT_COLORS[data.elements[i]]:'#0000aa';ctx.fillRect((-2.8+i*2.8)*s,-3.2*s,2.8*s,6.4*s);}
  ctx.strokeStyle=r.date===selected?'#fff':visited.has(r.date)?'#55ffff':'#5555ff';ctx.lineWidth=r.date===selected?3:1;ctx.strokeRect(-3*s,-3.4*s,6*s,6.8*s);
  if(w>200){ctx.fillStyle=data?'#000':'#fff';ctx.font=`bold ${Math.round(s*2.2)}px monospace`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(r.day,0,0);}ctx.restore();
 }
 ctx.save();ctx.translate(c,c);ctx.rotate(Math.PI/4);ctx.fillStyle='#ff55ff';ctx.fillRect(-2*s,-2*s,4*s,4*s);ctx.restore();
 if(player&&viewMonth===month&&viewYear===year){ctx.save();ctx.translate(c+position.x*s,c+position.z*s);ctx.rotate(-position.yaw);ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(-4,4);ctx.lineTo(4,4);ctx.closePath();ctx.fillStyle='#55ffff';ctx.fill();ctx.restore();}
}
function renderAtlas(){
 $('yearSelect').value=atlasYear;$('monthChoices').replaceChildren();for(let i=0;i<12;i++){const b=document.createElement('button');b.textContent=monthName(i);b.setAttribute('aria-pressed',String(i===atlasMonth));b.onclick=()=>{atlasMonth=i;renderAtlas();};$('monthChoices').append(b);}
 $('monthName').textContent=monthName(atlasMonth);$('atlasMonth').textContent=`${monthName(atlasMonth)} · ${atlasYear}`;drawMap($('largeMap'),atlasYear,atlasMonth,true);
 $('previousMonth').disabled=atlasMonth===0;$('nextMonth').disabled=atlasMonth===11;$('previousMonth').ariaLabel=t().previousMonth;$('nextMonth').ariaLabel=t().nextMonth;
 $('weekdays').replaceChildren();for(let i=0;i<7;i++){const s=document.createElement('span');s.textContent=new Intl.DateTimeFormat(locales[lang],{weekday:'short'}).format(new Date(2026,0,5+i));$('weekdays').append(s);}
 $('days').replaceChildren();const offset=(new Date(atlasYear,atlasMonth,1).getDay()+6)%7;for(let i=0;i<offset;i++)$('days').append(document.createElement('span'));
 for(const date of monthDays(atlasYear,atlasMonth)){
  const data=readings.get(date),b=document.createElement('button');b.textContent=Number(date.slice(8));b.dataset.date=date;
  b.ariaLabel=`${t().visit}: ${fmt(date)}${data?' · '+data.elements.map(elementName).join(' · '):''}`;b.setAttribute('aria-pressed',String(date===selected));
  if(data){const mini=document.createElement('span');mini.className='elementMini';mini.setAttribute('aria-hidden','true');data.elements.forEach(e=>{const glyph=document.createElement('span');glyph.textContent=ELEMENT_GLYPHS[e];glyph.style.color=ELEMENT_COLORS[e];mini.append(glyph);});b.append(mini);if(data.observances.length||data.eclipse)b.classList.add('hasObservance');}
  if(date===localToday())b.setAttribute('aria-current','date');if(visited.has(date))b.classList.add('visited');b.onclick=()=>travel(date);$('days').append(b);
 }
 $('dateInput').value=selected;
}
function renderReading(){
 $('readingTitle').textContent=fmt(selected);$('readingRoom').textContent=`${t().room} ${Number(selected.slice(8))} / ${monthName(Number(selected.slice(5,7))-1)}`;
 const data=readings.get(selected);
 $('elementReading').textContent=data?data.elements.map(elementName).join(' · '):t().pendingDetail;
 for(const [i,id] of ['elementOne','elementTwo'].entries()){
  const e=data?.elements[i];$(id).textContent=e?ELEMENT_GLYPHS[e]:'?';$(id).style.color=e?ELEMENT_COLORS[e]:'#aaa';$(id+'Name').textContent=e?elementName(e):'';
  $(id).parentElement.title=i?t().mansionElement:t().weekdayElement;
 }
 $('lunarReading').textContent=data?`${t().month} ${data.lunar.month} · ${t().day} ${data.lunar.day}${data.lunar.intercalaryMonth?' · '+t().leap:''}`:t().pending;
 const notes=[];if(data?.lunar.repeatedDay)notes.push(t().repeated);if(data?.lunar.skippedBefore?.length)notes.push(`${t().skipped}: ${data.lunar.skippedBefore.join(', ')}`);
 if(data)notes.unshift(`${t().lunarYear}: ${yearNames[lang][data.lunar.year]||data.lunar.year}`);$('dateNotes').textContent=notes.join(' · ');
 $('mansionReading').textContent=data?`${t().mansion}: ${data.mansion}`:'';
 $('observanceReading').replaceChildren();
 if(data?.observances?.length){for(const id of data.observances){const p=document.createElement('p');p.textContent=observanceNames[lang][id]||id;if(data.observedEarly.includes(id))p.textContent+=` · ${t().early}`;$('observanceReading').append(p);}}
 else $('observanceReading').textContent=data?t().noObservances:t().pending;
 $('practiceNotes').textContent=data?[data.haircut?t().haircut:'',data.noPrayerFlags?t().flags:''].filter(Boolean).join(' · '):'';
 $('eclipseReading').textContent=data?.eclipse?`${eclipseNames[lang][data.eclipse.kind]} · ${t().eclipseNote} ${data.eclipse.maximumUTC.replace('T',' ').replace('Z','')}`:'';
 $('conventionNote').hidden=!data?.intercalaryConventionDiffers;$('conventionNote').textContent=t().convention;
 $('readingSourceLink').href=data?.source.url||`https://zangli.org/en/${year}/`;$('readingSourceLink').textContent='Zangli · CC BY 4.0 ↗';
 $('elementSourceLink').href=data?.elementSource.url||'https://arxiv.org/abs/1401.6285';$('elementSourceLink').textContent=t().elementSource+' · Vajrakula ↗';
}
function renderSky(){
 if(!skyCache||skyCache.date!==selected){skyCache=skyForDate(selected);world?.setSky(skyCache);}
 const sky=skyCache,m=sky.moon,deg=n=>`${n.toFixed(1)}°`;
 $('skyDate').textContent=fmt(selected);paintMoon($('moonDisc'),m.phase);
 $('moonStats').textContent=`${t().illumination}: ${(m.fraction*100).toFixed(1)}% · ${t().altitude}: ${deg(m.altitude)} · ${t().azimuth}: ${deg(m.azimuth)} · ${m.altitude>=0?t().above:t().below}`;
 const data=readings.get(selected);$('skyElements').textContent=data?data.elements.map((e,i)=>`${i?t().mansionElement:t().weekdayElement}: ${ELEMENT_GLYPHS[e]} ${elementName(e)}`).join(' · '):t().pending;
 $('skyMansion').textContent=data?`${t().mansion}: ${data.mansion}`:'';
 const c=$('skyChart'),ctx=c.getContext('2d'),w=c.width,h=c.height;
 c.ariaLabel=`${t().sky}: ${fmt(selected)} · Bodhgaya 00:00 IST. ${t().altitude} −90° / +90°, ${t().azimuth} 0° / 360°`;
 ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);ctx.fillStyle='#000055';ctx.fillRect(0,h/2,w,h/2);ctx.font='12px monospace';
 for(let i=0;i<=4;i++){const x=i*w/4;ctx.strokeStyle='#555';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();ctx.fillStyle='#aaa';ctx.fillText(['N 0°','E 90°','S 180°','W 270°',''][i],x+3,14);}
 ctx.strokeStyle='#55ffff';ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();ctx.fillStyle='#55ffff';ctx.fillText('0°',3,h/2-4);
 for(const star of sky.stars){const x=star.azimuth/360*w,y=(90-star.altitude)/180*h;ctx.fillStyle=star.altitude>=0?'#ffff55':'#aaa';ctx.fillRect(x-2,y-2,4,4);ctx.fillText(star.number,Math.min(w-18,x+5),Math.max(26,y-4));}
 const x=m.azimuth/360*w,y=(90-m.altitude)/180*h;ctx.drawImage($('moonDisc'),x-9,y-9,18,18);ctx.strokeStyle='#ff55ff';ctx.strokeRect(x-10,y-10,20,20);
 $('starList').replaceChildren();for(const star of sky.stars){const row=document.createElement('div');row.className='starRow';const name=document.createElement('strong');name.textContent=`${star.number}. ${star.name}`;const info=document.createElement('span');info.textContent=`${star.wylie} · ${star.star} (${star.designation.trim()})`;const coordinates=document.createElement('small');coordinates.textContent=`${t().altitude} ${deg(star.altitude)} · ${t().azimuth} ${deg(star.azimuth)} · ${star.altitude>=0?t().above:t().below}`;row.append(name,info,coordinates);$('starList').append(row);}
}
$('skyButton').onclick=()=>{renderSky();openDialog('skyDialog');};
$('musicButton').onclick=async()=>{try{await drone.toggle();$('musicButton').textContent=drone.playing?t().mute:t().music;$('musicButton').setAttribute('aria-pressed',String(drone.playing));$('audioStatus').textContent='';}catch{$('audioStatus').textContent=t().audioError;openDialog('helpDialog');}};
$('musicVolume').oninput=e=>drone.setVolume(Number(e.target.value)/100);
function openDialog(id){resetPad();world?.pause();if(!$(id).open)$(id).showModal();}
function resume(){if(entered&&!document.querySelector('dialog[open]'))world?.play();}
function start(){entered=true;$('welcome').hidden=true;for(const id of ['dateHud','navigation','bottomHint','crosshair','touchControls'])$(id).hidden=false;$('readPrompt').hidden=!room;world?.play();}
function travel(date){if(!validDate(date))return;selected=date;year=Number(date.slice(0,4));month=Number(date.slice(5,7))-1;atlasYear=year;atlasMonth=month;document.querySelectorAll('dialog[open]').forEach(d=>d.close());start();world?.teleport(date);syncURL();renderHUD();renderAtlas();if(!world)openReading();}
function openReading(){renderReading();openDialog('readingDialog');}
function changeMonth(delta){const d=new Date(year,month+delta,1);if(!YEARS.includes(d.getFullYear()))return;year=d.getFullYear();month=d.getMonth();selected=iso(year,month);atlasYear=year;atlasMonth=month;world?.build(month,year);renderHUD();syncURL();}
$('enter').onclick=start;$('language').onchange=e=>{automatic=e.target.value==='auto';lang=automatic?systemLanguage():e.target.value;storage.set('vajrakula-language',automatic?'':lang);renderLanguage();};
for(const id of ['mapButton','miniMapButton'])$(id).onclick=()=>{atlasYear=year;atlasMonth=month;renderAtlas();openDialog('atlas');};
for(const id of ['helpButton','sourceButton'])$(id).onclick=()=>openDialog('helpDialog');
for(const id of ['readPrompt','touchRead'])$(id).onclick=openReading;
$('previousDay').onclick=()=>travel(adjacentDate(selected,-1));$('nextDay').onclick=()=>travel(adjacentDate(selected,1));
$('today').onclick=()=>{const d=localToday();if(validDate(d))travel(d);else{atlasYear=year;atlasMonth=month;renderAtlas();openDialog('atlas');}};
$('yearSelect').onchange=e=>{atlasYear=Number(e.target.value);renderAtlas();};
$('previousMonth').onclick=()=>{if(atlasMonth>0){atlasMonth--;renderAtlas();}};$('nextMonth').onclick=()=>{if(atlasMonth<11){atlasMonth++;renderAtlas();}};
$('travelForm').onsubmit=e=>{e.preventDefault();if(validDate($('dateInput').value))travel($('dateInput').value);};
$('center').onclick=()=>{year=atlasYear;month=atlasMonth;selected=iso(year,month);if(world?.month!==month||world?.year!==year)world?.build(month,year);world?.center();$('atlas').close();start();renderHUD();syncURL();};
$('quality').onchange=e=>{if(world){world.quality=e.target.value;world.resize();}};
for(const d of document.querySelectorAll('dialog')){d.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>d.close());d.addEventListener('close',resume);d.addEventListener('click',e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close();}});}
window.addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea,button')||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;if(e.code==='KeyM'){e.preventDefault();atlasYear=year;atlasMonth=month;renderAtlas();openDialog('atlas');}if(e.code==='KeyE'&&entered&&room){e.preventDefault();openReading();}});
for (const event of ['contextmenu','selectstart']) {
 document.addEventListener(event, e=>{
  if (entered && e.target instanceof Element && !e.target.closest('dialog,input,select,textarea,a')) e.preventDefault();
 },true);
}
const resetPad=bindPad(document.querySelector('.dpad'), state=>{if(world)world.touch=state;});
function webglError(){resetPad();$('errorBanner').textContent=t().unsupported;$('errorBanner').hidden=false;}
renderLanguage();
try{world=new MandalaWorld($('world'),{onRoom,onPosition:p=>{position=p;drawMap($('minimap'),year,month,true);},onGate:changeMonth,onError:webglError,onRestored:()=>{$("errorBanner").hidden=true;resume();}});world.build(month,year);world.setSky(skyCache);}catch(error){console.error('WebGL initialization failed',error);webglError();}
Promise.all(YEARS.map(async y=>{const r=await fetch(`${import.meta.env.BASE_URL}data/calendar-${y}.json`);if(!r.ok)throw new Error('Dataset unavailable');return validateReadings(await r.json());})).then(maps=>{
 readings=new Map(maps.flatMap(m=>[...m]));world?.setReadings(readings);renderHUD();renderAtlas();renderReading();
}).catch(error=>{loadFailed=true;renderHUD();console.warn('Daily data unavailable:',error.message);});
Object.defineProperty(window,'vajrakulaState',{get:()=>({date:selected,year,month,room:room?.date||null,position:{...position},entered,visited:visited.size,readings:readings.size,webgl:!!world})});
