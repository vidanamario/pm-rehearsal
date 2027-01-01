// Optional browser QA. Sample skinned geometry in instrument coordinates.
// The study does not load this file during playback.
function inspectStudy() {
  const full=Guitar.study(), summary={poses:0,contacts:[],open:[],neck:0,minSpacing:Infinity,pickError:0,picks:0,stretch:0,pip:0,dip:0};
  const curl=lesson.curl;
  const digits=[];
  lesson.curl=(base,tip,lengths)=>{
    const [p,d]=curl(base,tip,lengths);
    const a=p.clone().sub(base),b=d.clone().sub(p),c=tip.clone().sub(d);
    const error=[a,b,c].map((v,i)=>Math.abs(v.length()-lengths[i])*100);
    summary.stretch=Math.max(summary.stretch,...error);
    summary.pip=Math.max(summary.pip,b.angleTo(a)*180/Math.PI);
    summary.dip=Math.max(summary.dip,c.angleTo(b)*180/Math.PI);
    // Coarse self-collision screen, not a substitute for swept mesh tests.
    const joints=[base,p,d,tip];
    const samples=joints.slice(1).flatMap((end,i)=>
      Array.from({length:8},(_,j)=>joints[i].clone().lerp(end,(j+1)/8)));
    for(const other of digits) for(const a of samples) for(const b of other)
      summary.minSpacing=Math.min(summary.minSpacing,a.distanceTo(b)*100);
    digits.push(samples);
    if(digits.length===4)digits.length=0;
    return [p,d];
  };
  let check=false;
  let expected=null;
  lesson.measure=(points,faces,tips,pick)=>{
    if(expected){
      summary.pickError=Math.max(summary.pickError,Math.hypot(pick.y-(2.5-expected.s)*.08424,pick.z)*100);
      summary.picks++;
      return;
    }
    summary.poses++;
    const inside=points.filter(v=>v.x>3 && v.x<Instruments.scale("rh")/100-1.24 && Math.abs(v.y)<.255 &&
      ((v.z<-.042 && v.z>-.16) || (v.y/.255)**2+((v.z+.16)/.09792)**2<1));
    summary.neck+=inside.length;
    if(!check)return;
    const g=full.grips[Guitar.pose(full,pos).i];
    for(const {n,s,f} of g.strings){
      // Intersect mesh edges with the string's y plane. Smallest z is the
      // first pad surface looking outwards from the fingerboard.
      let z=Infinity,x=NaN,bone=0;
      const y=(2.5-s)*.08424;
      for(let i=0;i<faces.length;i+=3){
        for(let j=0;j<3;j++){
          const a=points[faces[i+j]],b=points[faces[i+(j+1)%3]];
          if((a.y>y)===(b.y>y)) continue;
          const t=(y-a.y)/(b.y-a.y),depth=lerp(a.z,b.z,t);
          if(depth<-.042||depth>=z)continue;
          z=depth;x=lerp(a.x,b.x,t);bone=t<.5?a.bone:b.bone;
        }
      }
      const clearance=(z-(.0078-.00088*s))*100;
      if(n)summary.contacts.push({chord:g.name,finger:n,bone,clearance,
        along:Instruments.scale("rh")-(1.24+x)*100-Guitar.fretMm(f,Instruments.scale("rh")),deltaX:(x-tips[n-1].x)*100});
      else if(f===0)summary.open.push(clearance);
    }
  };
  try {
    for(let i=0;i<4;i++){
      check=true;
      pos=i*Guitar.bar;draw();
      check=false;
      for(let j=0;j<=16;j++){
        pos=(i+1)*Guitar.bar-.045-Guitar.shift*j/16;
        draw();
      }
    }
    for(const event of full.attacks){
      expected=event;
      pos=event.t;draw();
    }
    return summary;
  } finally {
    delete lesson.measure;
    lesson.curl=curl;
    pos=0;draw();
  }
}
