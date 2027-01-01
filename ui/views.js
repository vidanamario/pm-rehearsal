'use strict';
// Same three cameras as multiview.js with the layout of the simplified interface:
// the player on the left, both hands on the right, rounded panels and no painted labels.
const MultiView=(()=>{
 const GAP=8,RADIUS=14;
 function panels(w,h){
  const x=Math.round((w-GAP)*.53),y=Math.round((h-GAP)/2),r=w-x-GAP;
  return [[0,0,x,h],[x+GAP,0,r,y],[x+GAP,y+GAP,r,h-y-GAP]];
 }
 function hit(w,h,x,y){
  return ['player','fret','pick'][panels(w,h).findIndex(([l,t,a,b])=>x>=l&&y>=t&&x<l+a&&y<t+b)];
 }
 function render(renderer,scene,camera,hud,active,state,w,h,markers,motion){
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  const axe=active.axe,rotation=axe.getWorldQuaternion(new THREE.Quaternion()),world=p=>axe.localToWorld(p.clone());
  const close=camera.clone();
  hud.clearRect(0,0,w,h);hud.fillStyle='#fff';hud.fillRect(0,0,w,h);
  renderer.setScissorTest(true);
  try{
   panels(w,h).forEach(([l,t,width,height],i)=>{
    const c=i?close:camera;
    c.aspect=width/height;c.updateProjectionMatrix();
    if(i){
     const target=world(i===1?state.fret.clone():V(-.78,0,.19));
     const span=i===1?Math.max(2.1/c.aspect,1.16):Math.max(2.68/c.aspect,1.62);
     const direction=i===1?V(-.19,.27,1):V(.48,-.43,1);
     c.position.copy(target).addScaledVector(direction.normalize().applyQuaternion(rotation),span/(2*Math.tan(c.fov*Math.PI/360)));
     c.up.set(0,1,0).applyQuaternion(rotation);c.lookAt(target);
    }
    const rect=[l,h-t-height,width,height];
    renderer.setViewport(...rect);renderer.setScissor(...rect);renderer.render(scene,c);
    hud.save();
    hud.beginPath();hud.roundRect(l,t,width,height,RADIUS);hud.clip();hud.clearRect(l,t,width,height);
    const project=p=>{const a=world(p).project(c);return [l+(1+a.x)*width/2,t+(1-a.y)*height/2]};
    function dot(p,r,text){
     const [x,y]=project(p);
     hud.beginPath();hud.arc(x,y,r,0,Math.PI*2);hud.fillStyle='#1b1b1b';hud.fill();
     hud.strokeStyle='#fff';hud.lineWidth=1.3;hud.stroke();
     if(text){hud.font='600 '+(r+2)+'px system-ui';hud.textAlign='center';hud.textBaseline='middle';hud.fillStyle='#fff';hud.fillText(text,x,y)}
    }
    if(motion)for(const side of i?[i-1]:[0,1]){
     const {arm,chains}=state.joints[side];
     for(const path of i?chains:[arm]){
      hud.beginPath();path.map(project).forEach(([x,y],n)=>n?hud.lineTo(x,y):hud.moveTo(x,y));
      hud.strokeStyle='#0009';hud.lineWidth=3;hud.stroke();hud.strokeStyle='#fff';hud.lineWidth=1.3;hud.stroke();
      for(const p of path)dot(p,i?2.2:3.5);
     }
    }
    if(markers&&i===1)state.tips.forEach((p,j)=>{if(state.h.pts[j+1].contact>.65)dot(p,width<160?7:9,String(j+1))});
    if(markers&&i===2)dot(state.pickTip,5);
    hud.restore();
   });
  }finally{renderer.setScissorTest(false);renderer.setViewport(0,0,w,h)}
 }
 return {panels,hit,render};
})();
