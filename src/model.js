// Civil dates are navigation coordinates. Lunar/elemental readings must come from a source.
export const YEAR = 2027;
export const YEARS = [2026,2027];
export const ELEMENTS = ['earth','water','fire','wind'];
export function isoDate(year, month, day) {
  return `${year}-${String(month + 1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}
export function monthDays(year, month) {
  return Array.from({length:new Date(Date.UTC(year,month+1,0)).getUTCDate()},(_,i)=>isoDate(year,month,i+1));
}
export function validDate(value) {
  return typeof value==='string' && /^202[67]-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
}
export function adjacentDate(value, direction) {
  const d=new Date(value+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+direction);
  const result=d.toISOString().slice(0,10);return validDate(result)?result:value;
}
export function roomLayout(year,month) {
  // Eight chambers per side, aligned with four cardinal gates. Width 6, depth 7.
  return monthDays(year,month).map((date,index)=>{
    const side=Math.floor(index/8), slot=index%8;
    const offset=-24.5+slot*7;
    const positions=[[offset,-36],[36,offset],[-offset,36],[-36,-offset]];
    const [x,z]=positions[side];const angle=[0,-Math.PI/2,Math.PI,Math.PI/2][side];
    return {date,day:index+1,index,side,x,z,angle};
  });
}
export function insideRoom(player,room) {
  const dx=player.x-room.x,dz=player.z-room.z,c=Math.cos(room.angle),s=Math.sin(room.angle);
  const localX=c*dx-s*dz,localZ=s*dx+c*dz;
  return Math.abs(localX)<2.7 && localZ>-3.1 && localZ<3.3;
}
export function roomEntrance(room,distance=6) {
  return {x:room.x+Math.sin(room.angle)*distance,z:room.z+Math.cos(room.angle)*distance,yaw:room.angle};
}
export function canOccupy(x,z,colliders,radius=.32) {
  return !colliders.some(b=>x+radius>b.minX&&x-radius<b.maxX&&z+radius>b.minZ&&z-radius<b.maxZ);
}
export function validateReadings(payload) {
  if(payload?.schemaVersion!==1 || !YEARS.includes(payload?.year) || !Array.isArray(payload.days)) throw new Error('Invalid dataset header');
  const result=new Map();
  for(const day of payload.days){
    if(!validDate(day.date)||Number(day.date.slice(0,4))!==payload.year||result.has(day.date))throw new Error('Invalid or duplicate date');
    if(!Array.isArray(day.elements)||day.elements.length!==2||day.elements.some(x=>!ELEMENTS.includes(x)))throw new Error('Invalid elements');
    if(!day.source?.url || !day.source?.title || !/^https:\/\//.test(day.source.url))throw new Error('Missing source');
    if(!Number.isInteger(day.lunar?.month)||day.lunar.month<1||day.lunar.month>12||!Number.isInteger(day.lunar?.day)||day.lunar.day<1||day.lunar.day>30)throw new Error('Invalid lunar date');
    if(!day.elementSource?.url || !/^https:\/\//.test(day.elementSource.url))throw new Error('Missing elemental source');
    result.set(day.date,day);
  }
  return result;
}
