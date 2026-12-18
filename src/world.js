import * as THREE from 'three';
import {paintMoon} from './sky.js';
import {roomLayout,roomEntrance,insideRoom,canOccupy,YEAR} from './model.js';
const ELEMENT_COLOR={earth:0xffff55,water:0x55ffff,fire:0xff5555,wind:0x55ff55};
const GLYPH={earth:'□',water:'≋',fire:'△',wind:'◇'};
const C={black:0x000000,blue:0x0000aa,green:0x00aa00,cyan:0x00aaaa,red:0xaa0000,purple:0xaa00aa,brown:0xaa5500,gray:0xaaaaaa,dark:0x555555,azure:0x5555ff,lime:0x55ff55,ice:0x55ffff,rose:0xff5555,pink:0xff55ff,gold:0xffff55,white:0xffffff};
const SIDE=[C.azure,C.rose,C.gold,C.lime];
const boxGeometry=new THREE.BoxGeometry(1,1,1);
export class MandalaWorld {
 constructor(canvas,{onRoom,onPosition,onGate,onError,onRestored}){
  this.canvas=canvas;this.onRoom=onRoom;this.onPosition=onPosition;this.onGate=onGate;
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(1);this.renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x09091d);this.scene.fog=new THREE.Fog(0x09091d,65,180);
  this.camera=new THREE.PerspectiveCamera(73,1,.1,220);this.camera.rotation.order='YXZ';
  this.camera.position.set(0,1.75,25);this.yaw=0;this.pitch=0;this.keys=new Set();this.colliders=[];this.materials=new Map();this.textures=[];this.readings=new Map();this.active=false;this.drag=null;this.touch={forward:0,strafe:0};this.quality='low';
  this.scene.add(new THREE.HemisphereLight(0xaaaaff,0x333355,2.2));const light=new THREE.DirectionalLight(0xffffbb,2.5);light.position.set(30,70,35);this.scene.add(light);
  this.target=new THREE.WebGLRenderTarget(640,360,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  this.postScene=new THREE.Scene();this.postCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const palette=Object.values(C).map(c=>new THREE.Color(c));
  this.postMaterial=new THREE.ShaderMaterial({uniforms:{image:{value:this.target.texture},palette:{value:palette}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;uniform sampler2D image;uniform vec3 palette[16];varying vec2 vUv;
void main(){vec3 c=texture2D(image,vUv).rgb;c=pow(max(c,vec3(0.)),vec3(1./2.2));float d=mod(floor(gl_FragCoord.x)+2.*floor(gl_FragCoord.y),4.)/4.-.375;c+=d*.08;float best=100.;vec3 chosen=vec3(0.);for(int i=0;i<16;i++){vec3 p=pow(palette[i],vec3(1./2.2));float dist=dot(c-p,c-p);if(dist<best){best=dist;chosen=p;}}gl_FragColor=vec4(chosen,1.);}`});
  this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.postMaterial));
  this.listen();this.resize();this.build(11);this.last=performance.now();this.frame=0;this.animate=this.animate.bind(this);this.raf=requestAnimationFrame(this.animate);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.contextLost=true;this.drag=null;this.pause();onError();});
  canvas.addEventListener("webglcontextrestored",()=>{
   this.contextLost=false;this.resize();this.afterRestore=onRestored;
  });
 }
 material(color,unlit=false){const key=`${color}-${unlit}`;if(!this.materials.has(key))this.materials.set(key,unlit?new THREE.MeshBasicMaterial({color}):new THREE.MeshLambertMaterial({color,flatShading:true}));return this.materials.get(key);}
 box(group,x,y,z,w,h,d,color,solid=false){const mesh=new THREE.Mesh(boxGeometry,this.material(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh);if(solid){group.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(mesh);this.colliders.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z});}return mesh;}
 label(text,width=4,height=1){const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#0000aa';ctx.fillRect(0,0,256,64);ctx.strokeStyle='#ffff55';ctx.lineWidth=4;ctx.strokeRect(2,2,252,60);ctx.fillStyle='#ffff55';ctx.font='bold 42px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,34);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;this.textures.push(tex);const m=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));m.userData.disposeMaterial=true;return m;}
 build(month,year=this.year||YEAR){
  this.year=year;this.month=month;this.rooms=roomLayout(year,month);this.currentRoom=null;this.gateCooldown=performance.now()+2000;this.colliders=[];
  if(this.root){this.scene.remove(this.root);this.root.traverse(o=>{if(o.geometry&&o.geometry!==boxGeometry)o.geometry.dispose();if(o.userData.disposeMaterial)o.material.dispose();});this.textures.forEach(t=>t.dispose());this.textures=[];}
  this.root=new THREE.Group();this.scene.add(this.root);
  const g=this.root;this.roomMarkers=[];
  // A floating, stepped mandala palace: four walls, four open gates, concentric paths.
  this.box(g,0,-2,0,92,4,92,C.blue);this.box(g,0,-.15,0,84,.3,84,C.dark);
  for(let r=6;r<=30;r+=6){const geom=new THREE.RingGeometry(r-.13,r+.13,64);const ring=new THREE.Mesh(geom,this.material(r%12?C.cyan:C.gold,true));ring.rotation.x=-Math.PI/2;ring.position.y=.025;g.add(ring);}
  for(let axis=0;axis<2;axis++){const path=this.box(g,0,.012,0,5,.025,84,C.blue);path.rotation.y=axis*Math.PI/2;for(const sign of [-1,1]){const line=this.box(g,sign*2.7,.04,0,.1,.03,82,C.gold);line.rotation.y=0;if(axis){line.position.set(0,.04,sign*2.7);line.scale.set(82,.03,.1);}}}
  // Stone tile seams; geometry stays flat and unobtrusive for movement.
  for(let k=-40;k<=40;k+=4){this.box(g,k,.02,0,.035,.01,80,C.blue);this.box(g,0,.02,k,80,.01,.035,C.blue);}
  // Day chambers. Each has three solid walls and an open, numbered entrance.
  for(const room of this.rooms){
   const group=new THREE.Group();group.position.set(room.x,0,room.z);group.rotation.y=room.angle;g.add(group);const accent=SIDE[room.side];
   this.box(group,0,.04,0,6,.08,7,C.blue);
   this.box(group,0,2.5,-3.5,6.5,5,.4,C.blue,true);
   this.box(group,-3.15,2.5,0,.35,5,7,C.blue,true);this.box(group,3.15,2.5,0,.35,5,7,C.blue,true);
   for(const x of [-2.35,2.35]){this.box(group,x,2.1,3.2,.6,4.2,.65,accent,true);this.box(group,x,.3,3.2,.95,.6,.95,C.brown);this.box(group,x,4.1,3.2,.95,.4,.95,C.gold);}
   this.box(group,0,4.6,3.2,5.5,.6,.9,C.brown);this.box(group,0,5,0,7,.4,8,C.blue);this.box(group,0,5.35,0,7.6,.2,8.6,accent);this.box(group,0,5.55,0,6.4,.2,7.4,C.blue);
   const number=this.label(String(room.day).padStart(2,'0'),2,.5);number.position.set(0,4.65,3.7);group.add(number);
   const dateLabel=this.label(room.date.slice(5).replace('-',' / '),4,1);dateLabel.position.set(0,2.8,-3.25);group.add(dateLabel);
   this.box(group,0,.65,-1.6,2,1.3,1.2,C.dark,true);this.box(group,0,1.35,-1.6,2.4,.12,1.5,C.gold);
   const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.5),this.material(C.gray));crystal.position.set(0,2.05,-1.6);group.add(crystal);const markers=[];
   // Two color-neutral placeholders, never a fabricated daily elemental assignment.
   for(const x of [-1.6,1.6]){const mark=this.label('?',.7,.7);mark.position.set(x,2.2,-3.2);group.add(mark);markers.push(mark);}
   this.roomMarkers.push({date:room.date,group,crystal,markers});
  }
  // Four monumental gateways above the cardinal paths, with layered lintels and banners.
  for(let side=0;side<4;side++){
   const group=new THREE.Group();group.rotation.y=side*Math.PI/2;g.add(group);const accent=SIDE[side];
   for(const x of [-4.7,4.7]){this.box(group,x,4.5,23,1.2,9,1.4,accent,true);this.box(group,x,.5,23,2,1,2,C.brown);this.box(group,x,8.5,23,1.9,.5,2,C.gold);this.box(group,x,10,23,2.3,.35,2.5,C.blue);}
   this.box(group,0,9.2,23,12,1,2.8,C.blue);this.box(group,0,9.9,23,13,.35,3.5,C.gold);this.box(group,0,10.5,23,10,.7,2.9,C.red);this.box(group,0,11.1,23,14,.35,4,C.blue);this.box(group,0,11.5,23,9,.3,3,C.gold);
   for(const x of [-3.5,3.5]){this.box(group,x,6.8,23,.8,2.5,.12,C.purple);this.box(group,x,5.45,23,.8,.15,.16,C.gold);}
   const label=this.label(['S','E','N','W'][side],1.1,.65);label.position.set(0,9.2,24.45);group.add(label);
  }
  // Central lotus and spire, accessible by walking around its plinth.
  this.box(g,0,.3,0,8,.6,8,C.blue,true);this.box(g,0,.75,0,6.7,.3,6.7,C.gold);this.box(g,0,1,0,5.8,.2,5.8,C.purple);
  this.lotus=new THREE.Group();this.lotus.position.y=2;g.add(this.lotus);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const petal=new THREE.Mesh(new THREE.OctahedronGeometry(1.3),this.material(i%2?C.pink:C.cyan));petal.scale.set(.55,.3,1.4);petal.position.set(Math.sin(a)*2,0,Math.cos(a)*2);petal.rotation.y=a;this.lotus.add(petal);}
  const jewel=new THREE.Mesh(new THREE.OctahedronGeometry(1.25),this.material(C.ice));jewel.position.y=3.7;g.add(jewel);this.jewel=jewel;
  const spire=new THREE.Mesh(new THREE.ConeGeometry(.8,5,4),this.material(C.gold));spire.position.y=7;g.add(spire);
  // Boundary parapets prevent falling off the floating palace.
  for(const sign of [-1,1]){this.box(g,sign*41,1,0,.5,2,82,C.blue,true);this.box(g,0,1,sign*41,82,2,.5,C.blue,true);}
  // Translucence-free pixel stars and mountain silhouettes.
  const starPositions=[];for(let i=0;i<450;i++){const a=i*2.39996;const r=110+(i%7)*9;starPositions.push(Math.cos(a)*r,16+(i*37%90),Math.sin(a)*r);}
  const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));g.add(new THREE.Points(starGeo,new THREE.PointsMaterial({size:.3,color:C.gray,sizeAttenuation:true})));
  for(let i=0;i<32;i++){const a=i*Math.PI/16,r=115;const mountain=new THREE.Mesh(new THREE.ConeGeometry(13+(i%4)*3,22+(i%5)*7,4),this.material(i%2?C.blue:C.purple));mountain.position.set(Math.sin(a)*r,-8,Math.cos(a)*r);g.add(mountain);}
  // Month gates sit inside the courtyard. Walk into one to move through the year.
  this.gates=[{x:-17,z:0,delta:-1},{x:17,z:0,delta:1}];
  for(const gate of this.gates){const enabled=!(year===2026&&month===0&&gate.delta<0)&&!(year===2027&&month===11&&gate.delta>0);const color=enabled?C.cyan:C.dark;
   for(const z of [-1.8,1.8])this.box(g,gate.x,1.8,z,.6,3.6,.5,color,true);this.box(g,gate.x,3.8,0,.8,.4,4.2,color);
   const l=this.label(enabled?`${gate.delta<0?'<<':'>>'} ${String((month+gate.delta+12)%12+1).padStart(2,'0')}`:String(year),3,.75);l.position.set(gate.x,3.3,0);l.rotation.y=gate.delta<0?Math.PI/2:-Math.PI/2;g.add(l);
  }
  this.applyReadings();this.onRoom(null);this.center();
 }
 setSky(sky){
  if(this.skyGroup){this.scene.remove(this.skyGroup);this.skyGroup.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose();}});}
  const group=this.skyGroup=new THREE.Group();this.scene.add(group);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;paintMoon(canvas,sky.moon.phase);
  const tex=new THREE.CanvasTexture(canvas);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;
  const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,fog:false}));moon.position.set(0,14,0);moon.scale.set(5,5,1);group.add(moon);
  // Reference stars at true horizontal positions. Below-horizon points remain in the chart.
  for(const star of sky.stars){if(star.altitude<0)continue;const a=star.azimuth*Math.PI/180,h=star.altitude*Math.PI/180,r=100;const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.65),new THREE.MeshBasicMaterial({color:0xffff55,fog:false}));marker.position.set(r*Math.cos(h)*Math.sin(a),1.75+r*Math.sin(h),-r*Math.cos(h)*Math.cos(a));group.add(marker);}
 }
 setReadings(readings){this.readings=readings;this.applyReadings();}
 applyReadings(){for(const item of this.roomMarkers||[]){const row=this.readings.get(item.date);if(!row)continue;item.crystal.material=this.material(ELEMENT_COLOR[row.elements[0]]);item.markers.forEach((old,i)=>{const texture=old.material.map;const ctx=texture.image.getContext('2d');ctx.fillStyle='#0000aa';ctx.fillRect(0,0,256,64);ctx.strokeStyle='#'+ELEMENT_COLOR[row.elements[i]].toString(16).padStart(6,'0');ctx.lineWidth=4;ctx.strokeRect(2,2,252,60);ctx.fillStyle=ctx.strokeStyle;ctx.font='bold 48px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(GLYPH[row.elements[i]],128,34);texture.needsUpdate=true;});}}
 center(){this.camera.position.set(0,1.75,19);this.yaw=0;this.pitch=.2;this.currentRoom=null;this.onRoom(null);}
 teleport(date){const month=Number(date.slice(5,7))-1,year=Number(date.slice(0,4));if(this.month!==month||this.year!==year)this.build(month,year);const room=this.rooms.find(r=>r.date===date);if(!room)return;const p=roomEntrance(room,1.6);this.camera.position.set(p.x,1.75,p.z);this.yaw=p.yaw;this.pitch=0;this.currentRoom=room;this.onRoom(room);}
 pause(){this.active=false;this.drag=null;this.keys.clear();this.touch={forward:0,strafe:0};if(document.pointerLockElement===this.canvas)document.exitPointerLock();}
 play(){this.active=true;this.canvas.focus({preventScroll:true});}
 resize(){const w=innerWidth,h=innerHeight;const width=Math.min(w,this.quality==='high'?1280:720);const height=Math.round(width*h/w);this.renderer.setSize(width,height,false);this.target.setSize(width,height);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 listen(){
  window.addEventListener('resize',()=>this.resize());window.addEventListener('blur',()=>{this.drag=null;this.keys.clear();this.touch={forward:0,strafe:0};});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){this.drag=null;this.keys.clear();this.touch={forward:0,strafe:0};}});
  window.addEventListener('keydown',e=>{if(!this.active||e.target.matches('input,select,textarea,button')||e.metaKey||e.ctrlKey||e.altKey)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyR','ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();this.keys.add(e.code);}});
  window.addEventListener('keyup',e=>this.keys.delete(e.code));
  this.canvas.addEventListener('pointerdown',e=>{if(!this.active||this.drag)return;this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,type:e.pointerType};this.canvas.setPointerCapture(e.pointerId);});
  this.canvas.addEventListener('pointermove',e=>{if(!this.active||document.pointerLockElement===this.canvas||!this.drag||e.pointerId!==this.drag.id)return;const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;this.yaw-=dx*.004;this.pitch=Math.max(-1,Math.min(1,this.pitch-dy*.003));this.drag.moved ||=Math.abs(dx)+Math.abs(dy)>2;this.drag.x=e.clientX;this.drag.y=e.clientY;});
  this.canvas.addEventListener('pointerup',e=>{if(this.drag?.id!==e.pointerId)return;if(this.drag&&!this.drag.moved&&this.drag.type==='mouse'&&this.active&&this.canvas.requestPointerLock){try{this.canvas.requestPointerLock()?.catch(()=>{});}catch{}}this.drag=null;});
  for(const event of ['pointercancel','lostpointercapture'])this.canvas.addEventListener(event,e=>{if(this.drag?.id===e.pointerId)this.drag=null;});
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement===this.canvas&&this.active){this.yaw-=e.movementX*.0025;this.pitch=Math.max(-1,Math.min(1,this.pitch-e.movementY*.0025));}});
 }
 animate(now){
  this.raf=requestAnimationFrame(this.animate);const dt=Math.min((now-this.last)/1000,.05);this.last=now;if(document.hidden||this.contextLost)return;
  if(this.active){
   const k=this.keys;let forward=(k.has('KeyW')||k.has('ArrowUp')?1:0)-(k.has('KeyS')||k.has('ArrowDown')?1:0)+this.touch.forward;
   let strafe=(k.has('KeyD')||k.has('ArrowRight')?1:0)-(k.has('KeyA')||k.has('ArrowLeft')?1:0)+this.touch.strafe;
   this.yaw+=((k.has('KeyQ')?1:0)-(k.has('KeyR')?1:0))*dt*1.7;
   const norm=Math.max(1,Math.hypot(forward,strafe));forward/=norm;strafe/=norm;const speed=(k.has('ShiftLeft')||k.has('ShiftRight')?11:6.5)*dt;
   const dx=(-Math.sin(this.yaw)*forward+Math.cos(this.yaw)*strafe)*speed,dz=(-Math.cos(this.yaw)*forward-Math.sin(this.yaw)*strafe)*speed;
   // Split larger movement steps so the camera cannot tunnel through thin walls.
   const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16));for(let i=0;i<steps;i++){const p=this.camera.position;if(canOccupy(p.x+dx/steps,p.z,this.colliders))p.x+=dx/steps;if(canOccupy(p.x,p.z+dz/steps,this.colliders))p.z+=dz/steps;}
   const room=this.rooms.find(r=>insideRoom(this.camera.position,r))||null;
   if(room?.date!==this.currentRoom?.date){this.currentRoom=room;this.onRoom(room);}
   if(now>this.gateCooldown){for(const gate of this.gates)if(Math.hypot(this.camera.position.x-gate.x,this.camera.position.z)<1.2&&!(this.year===2026&&this.month===0&&gate.delta<0)&&!(this.year===2027&&this.month===11&&gate.delta>0)){this.gateCooldown=now+2000;this.onGate(gate.delta);break;}}
  }
  this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');
  // No compulsory camera bob, flashing, or continuous screen movement.
  if(this.jewel&&!matchMedia('(prefers-reduced-motion: reduce)').matches)this.jewel.rotation.y=now*.00015;
  if(this.frame++%6===0)this.onPosition({x:this.camera.position.x,z:this.camera.position.z,yaw:this.yaw});
  this.renderer.setRenderTarget(this.target);this.renderer.render(this.scene,this.camera);this.renderer.setRenderTarget(null);this.renderer.render(this.postScene,this.postCamera);
  if(this.afterRestore&&!this.renderer.getContext().isContextLost()){
   const notify=this.afterRestore;this.afterRestore=null;notify();
  }
 }
}
