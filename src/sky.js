import {Observer,Equator,Horizon,MoonPhase,Illumination,DefineStar,Body} from 'astronomy-engine';
import mansions from './constellations.json' with {type:'json'};
export {mansions};
// Fixed observing site near Mahabodhi Temple. IST has no seasonal offset.
export const BODHGAYA={latitude:24.696,longitude:84.991,height:110};
export function midnight(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error('Invalid date');return new Date(`${date}T00:00:00+05:30`);}
export function skyForDate(date){
 const time=midnight(date),observer=new Observer(BODHGAYA.latitude,BODHGAYA.longitude,BODHGAYA.height);
 const position=body=>{const eq=Equator(body,time,observer,true,true);const h=Horizon(time,observer,eq.ra,eq.dec);return {altitude:h.altitude,azimuth:h.azimuth};};
 const moon={...position(Body.Moon),phase:MoonPhase(time),fraction:Illumination(Body.Moon,time).phase_fraction};
 const stars=mansions.map(m=>{DefineStar(Body.Star1,m.ra,m.dec,m.distance);return {...m,...position(Body.Star1)};});
 return {date,utc:time.toISOString(),moon,stars};
}
// Schematic phase disc, north up; not the local parallactic orientation.
export function paintMoon(canvas,phase){
 const ctx=canvas.getContext('2d'),n=canvas.width;ctx.clearRect(0,0,n,n);const image=ctx.createImageData(n,n),a=phase*Math.PI/180;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const nx=(x+.5-n/2)/(n*.47),ny=(y+.5-n/2)/(n*.47),r=nx*nx+ny*ny;if(r>1)continue;const z=Math.sqrt(1-r),lit=nx*Math.sin(a)-z*Math.cos(a)>0;const v=lit?((x*13+y*7)%19<3?170:255):28;const i=(y*n+x)*4;image.data.set([v,v,lit?v:65,255],i);}
 ctx.putImageData(image,0,0);
}
