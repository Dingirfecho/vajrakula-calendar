import './style.css';
import {MandalaWorld} from './world.js';
import {YEAR,monthDays,validDate,adjacentDate,roomLayout,validateReadings,ELEMENTS} from './model.js';
import {messages,locales,elementNames} from './i18n.js';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const storage={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
let lang=[params.get('lang'),storage.get('vajrakula-language'),navigator.language.split('-')[0],'en'].find(l=>Object.hasOwn(messages,l));
const localToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
let selected=validDate(params.get('date'))?params.get('date'):validDate(localToday())?localToday():'2026-01-01';
let month=Number(selected.slice(5,7))-1,atlasMonth=month,entered=false,world,room=null,readings=new Map(),position={x:0,z:19,yaw:0};
let saved=[];try{saved=JSON.parse(storage.get('vajrakula-visited')||'[]');}catch{}
const visited=new Set(Array.isArray(saved)?saved.filter(validDate):[]);
const fmt=(date,options={day:'numeric',month:'long',year:'numeric'})=>new Intl.DateTimeFormat(locales[lang],options).format(new Date(date+'T12:00:00'));
const monthName=m=>fmt(`2026-${String(m+1).padStart(2,'0')}-01`,{month:'long'});
const t=()=>messages[lang];
function syncURL(){const url=new URL(location.href);url.searchParams.set('lang',lang);url.searchParams.set('date',selected);url.searchParams.delete('event');history.replaceState(null,'',url);}
function markVisited(date){visited.add(date);storage.set('vajrakula-visited',JSON.stringify([...visited]));$('visitedCount').textContent=`${visited.size} / 365 ${t().visited}`;}
function onRoom(value){room=value;$('readPrompt').hidden=!room||!entered;if(room){selected=room.date;markVisited(selected);syncURL();}$('roomNumber').textContent=room?String(room.day).padStart(2,'0'):'';renderHUD();}
function renderHUD(){
 $('currentDate').textContent=fmt(selected);$('placeName').textContent=room?`${t().room} ${String(room.day).padStart(2,'0')}`:`${t().hall} · ${monthName(month)}`;
 $('miniMapLabel').textContent=`${String(month+1).padStart(2,'0')} / ${monthName(month)}`;
 $('visitedCount').textContent=`${visited.size} / 365 ${t().visited}`;
 $('previousDay').disabled=selected==='2026-01-01';$('nextDay').disabled=selected==='2026-12-31';
 $('previousDay').ariaLabel=t().previous;$('nextDay').ariaLabel=t().next;$('helpButton').ariaLabel=t().help;$('miniMapButton').ariaLabel=t().map;
}
function renderLanguage(){
 document.documentElement.lang=lang;$('language').value=lang;
 document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t()[el.dataset.i18n]);
 document.querySelectorAll('[data-close]').forEach(el=>el.ariaLabel=t().close);
 $('world').ariaLabel=`Vajrakula · ${t().title}`;renderHUD();renderAtlas();renderReading();syncURL();
}
function drawMap(canvas,viewMonth,player=false){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,s=w/96,c=w/2;ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#5555ff';ctx.lineWidth=1;ctx.strokeRect(c-41*s,c-41*s,82*s,82*s);
 for(let r=6;r<=30;r+=6){ctx.beginPath();ctx.arc(c,c,r*s,0,Math.PI*2);ctx.strokeStyle=r%12?'#00aaaa':'#555555';ctx.stroke();}
 ctx.fillStyle='#0000aa';ctx.fillRect(c-2*s,c-40*s,4*s,80*s);ctx.fillRect(c-40*s,c-2*s,80*s,4*s);
 for(const r of roomLayout(YEAR,viewMonth)){ctx.save();ctx.translate(c+r.x*s,c+r.z*s);ctx.rotate(-r.angle);ctx.fillStyle=r.date===selected?'#ffff55':visited.has(r.date)?'#00aaaa':'#0000aa';ctx.fillRect(-2.8*s,-3.2*s,5.6*s,6.4*s);ctx.strokeStyle='#5555ff';ctx.strokeRect(-3*s,-3.4*s,6*s,6.8*s);if(w>200){ctx.fillStyle=r.date===selected?'#000':'#fff';ctx.font=`${Math.round(s*2.2)}px monospace`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(r.day,0,0);}ctx.restore();}
 ctx.save();ctx.translate(c,c);ctx.rotate(Math.PI/4);ctx.fillStyle='#ff55ff';ctx.fillRect(-2*s,-2*s,4*s,4*s);ctx.restore();
 if(player&&viewMonth===month){ctx.save();ctx.translate(c+position.x*s,c+position.z*s);ctx.rotate(-position.yaw);ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(-4,4);ctx.lineTo(4,4);ctx.closePath();ctx.fillStyle='#55ffff';ctx.fill();ctx.restore();}
}
function renderAtlas(){
 $('monthChoices').replaceChildren();for(let i=0;i<12;i++){const b=document.createElement('button');b.textContent=monthName(i);b.setAttribute('aria-pressed',String(i===atlasMonth));b.onclick=()=>{atlasMonth=i;renderAtlas();};$('monthChoices').append(b);}
 $('monthName').textContent=monthName(atlasMonth);$('atlasMonth').textContent=`${monthName(atlasMonth)} · 2026`;drawMap($('largeMap'),atlasMonth,true);
 $('previousMonth').disabled=atlasMonth===0;$('nextMonth').disabled=atlasMonth===11;$('previousMonth').ariaLabel=t().previousMonth;$('nextMonth').ariaLabel=t().nextMonth;
 $('weekdays').replaceChildren();for(let i=0;i<7;i++){const s=document.createElement('span');s.textContent=new Intl.DateTimeFormat(locales[lang],{weekday:'short'}).format(new Date(2026,0,5+i));$('weekdays').append(s);}
 $('days').replaceChildren();const offset=(new Date(2026,atlasMonth,1).getDay()+6)%7;for(let i=0;i<offset;i++)$('days').append(document.createElement('span'));
 for(const date of monthDays(YEAR,atlasMonth)){const b=document.createElement('button');b.textContent=Number(date.slice(8));b.dataset.date=date;b.ariaLabel=`${t().visit}: ${fmt(date)}`;b.setAttribute('aria-pressed',String(date===selected));if(date===localToday())b.setAttribute('aria-current','date');if(visited.has(date))b.classList.add('visited');b.onclick=()=>travel(date);$('days').append(b);}
 $('dateInput').value=selected;
}
function renderReading(){
 $('readingTitle').textContent=fmt(selected);$('readingRoom').textContent=`${t().room} ${Number(selected.slice(8))} / ${monthName(Number(selected.slice(5,7))-1)}`;
 const data=readings.get(selected);
 $('elementReading').textContent=data?data.elements.map(e=>elementNames[lang][ELEMENTS.indexOf(e)]).join(' · '):t().pendingDetail;
 $('lunarReading').textContent=data?`${t().month} ${data.lunar.month} · ${t().day} ${data.lunar.day}`:t().pending;
 $('observanceReading').textContent=data?.observances?.[lang]?.join(' · ')||t().noObservances;
 $('readingSourceLink').href=data?.source.url||'https://apps.apple.com/app/drukpa-lunar-calendar/id973390275';$('readingSourceLink').textContent=(data?.source.title||'Drukpa Lunar Calendar')+' ↗';
}
function openDialog(id){world?.pause();if(!$(id).open)$(id).showModal();}
function resume(){if(entered&&!document.querySelector('dialog[open]'))world?.play();}
function start(){entered=true;$('welcome').hidden=true;for(const id of ['dateHud','navigation','bottomHint','crosshair','touchControls'])$(id).hidden=false;$('readPrompt').hidden=!room;world?.play();}
function travel(date){if(!validDate(date))return;selected=date;month=Number(date.slice(5,7))-1;atlasMonth=month;document.querySelectorAll('dialog[open]').forEach(d=>d.close());start();world?.teleport(date);syncURL();renderHUD();renderAtlas();if(!world)openReading();}
function openReading(){renderReading();openDialog('readingDialog');}
function changeMonth(delta){const m=month+delta;if(m<0||m>11)return;month=m;selected=`2026-${String(m+1).padStart(2,'0')}-01`;atlasMonth=m;world?.build(m);renderHUD();syncURL();}
$('enter').onclick=start;$('language').onchange=e=>{lang=e.target.value;storage.set('vajrakula-language',lang);renderLanguage();};
for(const id of ['mapButton','miniMapButton'])$(id).onclick=()=>{atlasMonth=month;renderAtlas();openDialog('atlas');};
for(const id of ['helpButton','sourceButton'])$(id).onclick=()=>openDialog('helpDialog');
for(const id of ['readPrompt','touchRead'])$(id).onclick=openReading;
$('previousDay').onclick=()=>travel(adjacentDate(selected,-1));$('nextDay').onclick=()=>travel(adjacentDate(selected,1));
$('today').onclick=()=>{const d=localToday();if(validDate(d))travel(d);else{atlasMonth=month;renderAtlas();openDialog('atlas');}};
$('previousMonth').onclick=()=>{if(atlasMonth>0){atlasMonth--;renderAtlas();}};$('nextMonth').onclick=()=>{if(atlasMonth<11){atlasMonth++;renderAtlas();}};
$('travelForm').onsubmit=e=>{e.preventDefault();if(validDate($('dateInput').value))travel($('dateInput').value);};
$('center').onclick=()=>{month=atlasMonth;selected=`2026-${String(month+1).padStart(2,'0')}-01`;if(world?.month!==month)world?.build(month);world?.center();$('atlas').close();start();renderHUD();syncURL();};
$('quality').onchange=e=>{if(world){world.quality=e.target.value;world.resize();}};
for(const d of document.querySelectorAll('dialog')){d.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>d.close());d.addEventListener('close',resume);d.addEventListener('click',e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close();}});}
window.addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea,button')||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;if(e.code==='KeyM'){e.preventDefault();atlasMonth=month;renderAtlas();openDialog('atlas');}if(e.code==='KeyE'&&entered&&room){e.preventDefault();openReading();}});
// Multi-touch movement buttons remain independent of right-side look gestures.
const heldMoves=new Set();const updateTouch=()=>{if(world)world.touch={forward:(heldMoves.has('forward')?1:0)-(heldMoves.has('back')?1:0),strafe:(heldMoves.has('right')?1:0)-(heldMoves.has('left')?1:0)};};
for(const b of document.querySelectorAll('[data-move]')){b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);heldMoves.add(b.dataset.move);updateTouch();});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>{heldMoves.delete(b.dataset.move);updateTouch();});}
function webglError(){$('errorBanner').textContent=t().unsupported;$('errorBanner').hidden=false;}
renderLanguage();
try{world=new MandalaWorld($('world'),{onRoom,onPosition:p=>{position=p;drawMap($('minimap'),month,true);},onGate:changeMonth,onError:webglError});world.build(month);}catch(error){console.error('WebGL initialization failed',error);webglError();}
fetch(`${import.meta.env.BASE_URL}data/drukpa-2026.json`).then(r=>{if(!r.ok)throw new Error('Dataset unavailable');return r.json();}).then(data=>{readings=validateReadings(data);renderReading();}).catch(error=>console.warn('No verified daily data loaded:',error.message));
// Read-only diagnostics help verify navigation, collisions and test real interactions.
Object.defineProperty(window,'vajrakulaState',{get:()=>({date:selected,month,room:room?.date||null,position:{...position},entered,visited:visited.size,readings:readings.size,webgl:!!world})});
