export type SoundEffect='plant'|'harvest'|'coin'|'build'|'order';
export class GardenAudio{
 private ctx?:AudioContext;private gain?:GainNode;private level=.4;private enabled=false;
 start(v:number){if(!this.ctx){this.ctx=new AudioContext();this.gain=this.ctx.createGain();const o=this.ctx.createOscillator();o.frequency.value=110;o.connect(this.gain);this.gain.connect(this.ctx.destination);o.start()}this.enabled=true;void this.ctx.resume();this.volume(v)}
 volume(v:number){this.level=v;if(this.ctx&&this.gain)this.gain.gain.setTargetAtTime(v*.012,this.ctx.currentTime,.3)}
 stop(){this.enabled=false;if(this.ctx&&this.gain)this.gain.gain.setTargetAtTime(0,this.ctx.currentTime,.05)}
 play(kind:SoundEffect){if(!this.enabled||!this.ctx)return;const ctx=this.ctx,t=ctx.currentTime;const notes:Record<SoundEffect,number[]>={plant:[520,660],harvest:[310,210],coin:[1000,1450],build:[150,110],order:[480,720,960]};notes[kind].forEach((frequency,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),at=t+i*.075;o.type=kind==='build'?'triangle':'sine';o.frequency.setValueAtTime(frequency,at);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,this.level*.08),at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+.14);o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+.15);o.onended=()=>{o.disconnect();g.disconnect()}})}
}
