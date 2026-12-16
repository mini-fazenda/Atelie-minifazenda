/* Animação facial visual, sem timers por jogador ou tráfego de rede. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.MFFaceAnimation=api;
})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const frames=['closed','falando1','falando2','falando3'];
 const files={closed:'olhos-fechados.png',falando1:'falando1.png',falando2:'falando2.png',falando3:'falando3.png'};
 const clamp=(n,min,max,fallback)=>typeof n==='number'&&Number.isFinite(n)?Math.min(max,Math.max(min,n)):fallback;
 function normalize(raw){
  const result={version:1,genders:{}};
  for(const gender of ['homem','mulher']){
   const set=result.genders[gender]={};
   for(const frame of frames){
    const v=raw?.genders?.[gender]?.[frame];
    set[frame]={x:clamp(v?.x,-200,200,0),y:clamp(v?.y,-200,200,0),scale:clamp(v?.scale,10,300,frame==='closed'?72:100)};
   }
  }
  return result;
 }
 function create(random=Math.random){
  const states=new WeakMap();
  const delay=()=>8000+random()*32000;
  const gap=()=>110+random()*65;
  return function sample(actor,now,{sleeping=false,speaking=false}={}){
   let s=states.get(actor);
   if(!s){s={blink:0,next:now+delay(),sleeping:false,mouth:0,nextMouth:0,speaking:false,closed:false};states.set(actor,s);}
   if(sleeping){s.closed=true;s.blink=0;}
   else if(s.sleeping){s.closed=false;s.blink=0;s.next=now+delay();}
   else if(now>=s.next){
    if(s.blink===0){s.closed=true;s.blink=random()<.24?1:3;s.next=now+gap();}
    else if(s.blink===1){s.closed=false;s.blink=2;s.next=now+gap();}
    else if(s.blink===2){s.closed=true;s.blink=3;s.next=now+gap();}
    else {s.closed=false;s.blink=0;s.next=now+delay();}
   }
   s.sleeping=sleeping;
   if(!speaking){s.mouth=0;s.speaking=false;s.nextMouth=0;}
   else if(!s.speaking){s.mouth=1;s.speaking=true;s.nextMouth=now+95+random()*40;}
   else if(now>=s.nextMouth){s.mouth=(s.mouth+1)%6;s.nextMouth=now+95+random()*40;}
   return {eyes:s.closed?'closed':null,mouth:s.mouth%2?frames[(s.mouth+1)/2]:null};
  };
 }
 return {frames,files,normalize,create};
});
