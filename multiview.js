'use strict';

// One performance sample, three cameras, one WebGL context. CSS pixels here,
// Three applies the renderer pixel ratio to both the viewport and scissor.
const MultiView = (() => {
  function panels(w,h){
    if(w<570 || w/h<1.22){
      const y=Math.round(.57*h),x=Math.round(w/2);
      return [[0,0,w,y-2],[0,y+2,x-2,h-y-2],[x+2,y+2,w-x-2,h-y-2]];
    }
    const x=Math.round(w*.59),y=Math.round(h/2);
    return [[0,0,x-2,h],[x+2,0,w-x-2,y-2],[x+2,y+2,w-x-2,h-y-2]];
  }
  function hit(w,h,x,y){
    const i=panels(w,h).findIndex(([l,t,a,b])=>x>=l&&y>=t&&x<l+a&&y<t+b);
    return ['player','fret','pick'][i];
  }

  function render(renderer,scene,camera,hud,active,state,w,h,markers,motion,lesson){
    const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
    const axe=active.axe,rotation=axe.getWorldQuaternion(new THREE.Quaternion());
    const world=p=>axe.localToWorld(p.clone());
    const close=camera.clone();
    const boxes=panels(w,h);
    hud.clearRect(0,0,w,h);
    hud.fillStyle='#fff';
    hud.fillRect(0,0,w,h);
    renderer.setScissorTest(true);
    try{
      boxes.forEach(([l,t,width,height],i)=>{
        const c=i?close:camera;
        c.aspect=width/height;
        c.updateProjectionMatrix();
        if(i){
          const pos=i===1?state.fret.clone():V(-.78,0,.19);
          const target=world(pos);
          const span=i===1?Math.max(2.1/c.aspect,1.16):Math.max(2.68/c.aspect,1.62);
          const distance=span/(2*Math.tan(c.fov*Math.PI/360));
          const direction=i===1?V(-.19,.27,1):V(.48,-.43,1);
          c.position.copy(target).addScaledVector(direction.normalize().applyQuaternion(rotation),distance);
          c.up.set(0,1,0).applyQuaternion(rotation);
          c.lookAt(target);
        }
        const rect=[l,h-t-height,width,height];
        renderer.setViewport(...rect);
        renderer.setScissor(...rect);
        renderer.render(scene,c);
        hud.save();
        hud.beginPath();hud.rect(l,t,width,height);hud.clip();hud.clearRect(l,t,width,height);
        const project=p=>{
          const a=world(p).project(c);
          return [l+(1+a.x)*width/2,t+(1-a.y)*height/2];
        };
        function dot(p,r,text){
          const [x,y]=project(p);
          hud.beginPath();hud.arc(x,y,r,0,Math.PI*2);
          hud.fillStyle='#1b1b1b';hud.fill();
          hud.strokeStyle='#fff';hud.lineWidth=1.3;hud.stroke();
          if(text){
            hud.font='600 '+(r+2)+'px Segoe UI';hud.textAlign='center';
            hud.textBaseline='middle';hud.fillStyle='white';hud.fillText(text,x,y);
          }
        }
        if(motion){
          const sides=i===0?[0,1]:[i-1];
          for(const side of sides){
            const {arm,chains}=state.joints[side];
            const paths=i?chains:[arm];
            for(const path of paths){
              hud.beginPath();
              path.map(project).forEach(([x,y],n)=>n?hud.lineTo(x,y):hud.moveTo(x,y));
              hud.strokeStyle='#0009';hud.lineWidth=3;hud.stroke();
              hud.strokeStyle='#fff';hud.lineWidth=1.3;hud.stroke();
              for(const p of path)dot(p,i?2.2:3.5);
            }
          }
        }
        if(markers && i===1){
          state.tips.forEach((p,j)=>{
            if(state.h.pts[j+1].contact>.65) dot(p,width<230?6:8,'IMRP'[j]);
          });
        }
        if(markers && i===2)dot(state.pickTip,5);
        if(i||lesson){
          const text=['Player','Fretting','Picking'][i];
          hud.font='600 11px Segoe UI';hud.textAlign='left';hud.textBaseline='middle';
          hud.fillStyle='#ffffffed';
          hud.fillRect(l+7,t+7,hud.measureText(text).width+14,21);
          hud.fillStyle='#222';hud.fillText(text,l+14,t+17);
        }
        hud.restore();
      });
    }finally{
      renderer.setScissorTest(false);
      renderer.setViewport(0,0,w,h);
    }
  }
  return {panels,hit,render};
})();
