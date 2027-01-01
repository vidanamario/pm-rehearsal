'use strict';

// Render an exercise once at the chosen tempo. Playback rate always remains 1.
// Every string starts at the nearest sample to its pick contact.
function practiceBuffer(score,speed,hz=24000) {
  const buffer=new Float32Array(Math.round(score.duration*hz/speed));
  const samples=new Map();
  for(const {t,until,midi,s,dir} of score.attacks) {
    const start=Math.round(t*hz/speed), length=Math.round(until*hz/speed)-start;
    const key=midi+'-'+length;
    if(!samples.has(key)){
      const wave=new Float32Array(length);
      const omega=2*Math.PI*440*2**((midi-69)/12);
      for(let j=0;j<length;j++){
        const x=j/hz, a=x*omega;
        const env=Math.min(1,x*500,(length-1-j)/(hz*.045))*Math.exp(-x*2.6);
        const edge=Math.exp(-x*7)*(.41*Math.sin(2*a)+.19*Math.sin(3*a)+.12*Math.sin(5*a));
        wave[j]=.089*env*(Math.sin(a)+edge);
      }
      samples.set(key,wave);
    }
    const wave=samples.get(key),gain=(dir>0?1:.76)*(1-.035*s);
    for(let j=0;j<length;j++) buffer[start+j]+=gain*wave[j];
  }
  return buffer;
}
if(typeof module!=='undefined') module.exports=practiceBuffer;
