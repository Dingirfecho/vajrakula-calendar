// Original procedural score: soft pulse harmonics, slowly beating fifths and a filtered echo.
export class Drone {
 constructor(){this.playing=false;this.volume=.22;}
 async toggle(){
  if(!this.context){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw new Error('Web Audio unavailable');const c=this.context=new Audio();this.master=c.createGain();this.master.gain.value=0;this.master.connect(c.destination);
   const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=620;filter.Q.value=.4;filter.connect(this.master);
   const delay=c.createDelay(2);delay.delayTime.value=.71;const feedback=c.createGain();feedback.gain.value=.28;filter.connect(delay);delay.connect(feedback);feedback.connect(delay);delay.connect(this.master);
   [55,55.14,82.4069,110,164.8138,220].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.type=i<2?'triangle':'sine';o.frequency.value=f;g.gain.value=i<2?.12:.035;o.connect(g);g.connect(filter);o.start();const l=c.createOscillator(),depth=c.createGain();l.frequency.value=.025+i*.009;depth.gain.value=.012;l.connect(depth);depth.connect(g.gain);l.start();});
  }
  await this.context.resume();this.playing=!this.playing;this.apply();return this.playing;
 }
 setVolume(v){this.volume=Math.max(0,Math.min(1,v));this.apply();}
 apply(){if(this.context)this.master.gain.setTargetAtTime(this.playing?this.volume:0,this.context.currentTime,.25);}
}
