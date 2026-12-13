import {calendarFile} from './calendar.js';
import {events, translations} from './data.js';
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
let stored; try { stored = localStorage.getItem('vajrakula-language'); } catch {}
let lang = [params.get('lang'),stored,navigator.language.split('-')[0],'en'].find(l=>Object.hasOwn(translations,l));
let selected = Math.max(0, events.findIndex(e=>e.id===params.get('event')));
let month = Number(events[selected].date.slice(5,7))-1;
let view = 'mandala';
const date = value => new Date(`${value}T12:00:00`);
const format = (value,options={day:'numeric',month:'long',year:'numeric'}) => new Intl.DateTimeFormat(translations[lang].locale,options).format(date(value));
function syncURL(){const url=new URL(location.href);url.searchParams.set('lang',lang);url.searchParams.set('event',events[selected].id);history.replaceState(null,'',url);}
function selectEvent(index){selected=(index+events.length)%events.length;month=Number(events[selected].date.slice(5,7))-1;render();}
function render(){
 const t=translations[lang], e=events[selected];document.documentElement.lang=lang;$('language').value=lang;
 const fields={eyebrow:'eyebrow',title:'title',subtitle:'subtitle',yearName:'yearName',mandalaTab:'mandala',monthTab:'month',centerText:'center',hint:'hint',panelLabel:'panel',listTitle:'list',sourceTitle:'sources',sourceNote:'note',footer:'footer'};
 for(const [id,key] of Object.entries(fields))$(id).textContent=t[key];
 $('previousEvent').ariaLabel=t.previousEvent;$('nextEvent').ariaLabel=t.nextEvent;$('prev').ariaLabel=t.prev;$('next').ariaLabel=t.next;
 $('detail').innerHTML=`<div class="sigil" aria-hidden="true">${e.symbol}</div><div class="tag">${selected===0?t.newYear:t.great}</div><h2>${e.name}</h2><h3>${t.names[selected]}</h3><time datetime="${e.date}">${format(e.date)}</time><div class="lunar">${t.lunar(...e.lunar)}</div><p>${t.descriptions[selected]}</p><button id="download">${t.download}</button>`;
 $('download').onclick=download;$('position').textContent=`0${selected+1} / 05`;
 $('events').replaceChildren();$('orbit').replaceChildren();
 events.forEach((event,i)=>{
  const card=document.createElement('button');card.className='eventCard';card.setAttribute('aria-pressed',String(i===selected));card.innerHTML=`<small>0${i+1} · ${format(event.date,{month:'short',day:'numeric'})}</small><strong>${event.name}</strong>`;card.onclick=()=>selectEvent(i);$('events').append(card);
  const angle=(-90+i*72)*Math.PI/180,node=document.createElement('button');node.className=`node ${i===selected?'active':''}`;node.textContent=String(i+1).padStart(2,'0');node.style.left=`${50+42*Math.cos(angle)}%`;node.style.top=`${50+42*Math.sin(angle)}%`;node.ariaLabel=`${event.name}: ${t.names[i]}, ${format(event.date)}`;node.setAttribute('aria-pressed',String(i===selected));node.onclick=()=>selectEvent(i);$('orbit').append(node);
 });
 $('mandala').hidden=view!=='mandala';$('monthly').hidden=view!=='month';$('hint').hidden=view!=='mandala';$('mandalaTab').setAttribute('aria-pressed',String(view==='mandala'));$('monthTab').setAttribute('aria-pressed',String(view==='month'));
 renderMonth();syncURL();
}
function renderMonth(){
 const t=translations[lang];$('monthTitle').textContent=new Intl.DateTimeFormat(t.locale,{month:'long',year:'numeric'}).format(new Date(2026,month,1));
 $('prev').disabled=month===0;$('next').disabled=month===11;$('weekdays').replaceChildren();
 for(let i=0;i<7;i++){const el=document.createElement('span');el.textContent=new Intl.DateTimeFormat(t.locale,{weekday:'short'}).format(new Date(2026,0,5+i));$('weekdays').append(el);}
 $('grid').replaceChildren();const offset=(new Date(2026,month,1).getDay()+6)%7;
 for(let i=0;i<offset;i++)$('grid').append(document.createElement('div'));
 const now=new Date();
 for(let day=1;day<=new Date(2026,month+1,0).getDate();day++){
  const iso=`2026-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`,index=events.findIndex(e=>e.date===iso);
  const el=document.createElement(index>=0?'button':'div');el.className='day';el.textContent=day;
  if(index>=0){el.classList.add('event');el.innerHTML+=`<span>✦</span>`;el.ariaLabel=`${format(iso)}: ${events[index].name}`;el.setAttribute('aria-pressed',String(index===selected));el.onclick=()=>selectEvent(index);}
  if(now.getFullYear()===2026&&now.getMonth()===month&&now.getDate()===day){el.classList.add('today');el.setAttribute('aria-current','date');}
  $('grid').append(el);
 }
 $('monthEmpty').textContent=events.filter(e=>Number(e.date.slice(5,7))===month+1).map(e=>`${format(e.date,{day:'numeric',month:'short'})} · ${e.name}`).join(' / ')||t.empty;
}

function download(){const e=events[selected],t=translations[lang];const url=URL.createObjectURL(new Blob([calendarFile(e,`${e.name} · ${t.names[selected]}`,t.descriptions[selected])],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`vajrakula-${e.id}-2026.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function draw(){
 let svg='';const colors=['#5555ff','#55ffff','#aa00aa','#ffff55'];
 for(let ring=0;ring<5;ring++){const r=275-ring*28;let points=[];for(let i=0;i<64;i++){const a=i*Math.PI/32;points.push(`${Math.round(320+Math.cos(a)*r)},${Math.round(320+Math.sin(a)*r)}`);}svg+=`<polygon points="${points.join(' ')}" fill="none" stroke="${colors[ring%4]}" stroke-width="${ring===0?3:1}"/>`;}
 for(let i=0;i<16;i++){const a=i*Math.PI/8;const x=320+Math.cos(a)*221,y=320+Math.sin(a)*221;svg+=`<rect x="${x-9}" y="${y-9}" width="18" height="18" fill="#00002b" stroke="#ff55ff" transform="rotate(${i*22.5+45} ${x} ${y})"/>`;}
 svg+='<g fill="none" stroke-width="3"><path d="M175 175H285V148H355V175H465V285H492V355H465V465H355V492H285V465H175V355H148V285H175Z" stroke="#55ffff"/><rect x="191" y="191" width="258" height="258" stroke="#5555ff"/><rect x="217" y="217" width="206" height="206" stroke="#ffff55" transform="rotate(45 320 320)"/><rect x="240" y="240" width="160" height="160" stroke="#ff55ff"/></g>';
 for(let i=0;i<8;i++){svg+=`<path d="M320 238 Q270 188 320 170 Q370 188 320 238" fill="#0000aa" stroke="#55ffff" transform="rotate(${i*45} 320 320)"/>`;}
 $('art').innerHTML=svg;
}
$('language').onchange=e=>{lang=e.target.value;try{localStorage.setItem('vajrakula-language',lang);}catch{}render();};
$('mandalaTab').onclick=()=>{view='mandala';render();};$('monthTab').onclick=()=>{view='month';render();};
$('prev').onclick=()=>{if(month>0){month--;renderMonth();}};$('next').onclick=()=>{if(month<11){month++;renderMonth();}};
$('previousEvent').onclick=()=>selectEvent(selected-1);$('nextEvent').onclick=()=>selectEvent(selected+1);
draw();render();
