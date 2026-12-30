/* Corpos articulados v1. O espaço de montagem tem a mesma proporção do
   corpo padrão (639 × 569). O adaptador continua dono da câmera e do z. */
(()=>{
'use strict';
const db=window.MFBodyRigs;
if(db?.version!==1)return;
const base=new URL('.',document.currentScript.src),textures=new Map(),actors=new WeakMap();
const previewActor={},width=320,height=285;

// Marcas da referência, esquerda/direita da tela. Cada amostra descreve
// tornozelos (dx, elevação, ângulo), ombros, torção e compressão do peito.
// Frente: 0,3,6,9,12,15,18,21. Costas: 6,8,11,13,16,18,1,3.
const front=[
 [ -2,11,-.47,  4,0,-.03,-.06, .04,-.02,0],
 [-12, 3,-.05, 11,1,-.12,-.18, .26, .04,3],
 [-26, 0, .17, 25,4,-.29,-.56, .54, .09,5],
 [-10, 1, .06, 10,9,-.47,-.22, .31, .06,2],
 [  3, 1,-.03, -8,9,-.39, .03, .00, .01,0],
 [ 12, 4,-.08,-18,0, .06, .30,-.21,-.04,3],
 [ 24, 7,-.20,-21,0, .25, .55,-.35,-.06,5],
 [ 10, 9,-.40,-11,0, .12, .29,-.23,-.04,2]
];
const back=[
 [  4,0,.02, -7,9,.40, .07,-.07, .01,1],
 [ -4,1,.08,  5,5,.27,-.04, .06, .02,3],
 [-16,4,.24, 22,0,-.15,-.22,.21, .06,4],
 [ -9,8,.37, 13,0,-.05,-.09,.10, .03,2],
 [ -1,9,.40,  1,1,.07, .08,-.08,-.01,0],
 [ 11,5,.21,-10,0,.18, .22,-.26,-.04,2],
 [ 25,0,.25,-18,7,.49, .37,-.40,-.04,4],
 [ 16,0,.12,-15,9,.45, .25,-.25,-.02,2]
];
function curves(keys,phase,target){
 const u=phase*8,i=Math.floor(u),t=u-i;
 const a=keys[(i+7)%8],b=keys[i%8],c=keys[(i+1)%8],d=keys[(i+2)%8];
 for(let j=0;j<b.length;j++){
  target[j]=b[j]+.5*t*(c[j]-a[j]+t*(2*a[j]-5*b[j]+4*c[j]-d[j]+t*(3*(b[j]-c[j])+d[j]-a[j])));
 }
}
function resolve(src,gender,pose,id){
 const rig=db.rigs[id||'default'],layout=rig?.layouts[gender]?.[pose];
 if(!layout||!src)return;
 const original=rig.sources[pose],name=src.split(/[?#]/)[0].split('/').pop();
 if(!original||!(original.endsWith('/'+name)||(!id&&name==='spr-'+original.slice(7,23)+'.gif')))return;
 const rear=pose.endsWith('Back'),view=rig.views[rear?'Back':'Front'];
 if(!view?.parts?.shoeR?.radius||!view?.parts?.chest||!view?.file||!view.hash||!view.unit)return;
 for(const part of ['hip','chest','upperL','upperR','sleeveL','sleeveR','handL','handR','thighL','thighR','shinL','shinR','shoeL','shoeR']){
  const r=view.parts[part];
  if(!r||r.rect?.length!==4||r.pivot?.length!==2||r.offset?.length!==2)return;
 }
 let texture=textures.get(view);
 if(!texture){
  const image=new Image();
  texture={image,ready:false,failed:false};textures.set(view,texture);
  const finish=ok=>{texture.ready=ok;texture.failed=!ok;window.requestRedraw?.()};
  image.onload=()=>finish(Object.values(view.parts).every(({rect:[x,y,w,h]})=>x>=0&&y>=0&&w>0&&h>0&&x+w<=image.naturalWidth&&y+h<=image.naturalHeight));
  image.onerror=()=>finish(false);
  image.src=new URL(view.file+'?v='+view.hash.slice(0,12),base).href;
 }
 return {texture,view,rear,layout,walking:pose.startsWith('walk'),id:id||'default'};
}
function create(){
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;canvas.dataset.mfBody='1';
 const state={canvas,ctx:canvas.getContext('2d'),phase:0,mix:0,at:null,last:-Infinity,values:new Float64Array(10)};
 canvas.mfTick=t=>paint(state,t);
 return state;
}
function sample(ref,actor,now=performance.now(),preview=false){
 if(!ref?.texture.ready)return;
 const owner=actor.faceActor||actor;
 let state=actors.get(owner);
 if(!state){state=create();actors.set(owner,state)}
 const dt=state.at===null?0:Math.max(0,now-state.at);
 const distance=preview?dt*.138:Math.hypot(actor.x-state.x,actor.y-state.y);
 if(ref.walking&&Number.isFinite(distance)&&distance<Math.max(60,dt*.7)){
  state.phase=(state.phase+distance/138)%1;
 }
 state.x=actor.x;state.y=actor.y;state.at=now;
 if(state.ref?.view!==ref.view||state.ref.walking!==ref.walking)state.last=-Infinity;
 if(state.ref&&state.ref.walking!==ref.walking)state.drawn=now;
 state.ref=ref;
 paint(state,now);
 return state.canvas;
}
function paint(s,now){
 const {ref,canvas,ctx:g,values:v}=s;
 if(!ref||canvas.width===width&&now-s.last<(ref.walking||s.mix?15:40))return;
 const dt=Math.max(0,now-(s.drawn??now));s.last=s.drawn=now;
 s.mix=Math.max(0,Math.min(1,s.mix+(ref.walking?dt:-dt)/115));
 const {view,rear,texture}=ref,parts=view.parts,m=s.mix*s.mix*(3-2*s.mix),breath=now*Math.PI/1500;
 curves(rear?back:front,s.phase,v);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,width,height);
 const unit=(rear?199:209)/190;
 g.translate(rear?155:150,rear?246:245);g.scale(unit,unit);g.translate(-100,-200);
 const sway=m*v[8],drop=m*v[9],air=(1-m)*Math.sin(breath);
 function draw(name){
  const p=parts[name],r=p.rect;
  g.drawImage(texture.image,r[0],r[1],r[2],r[3],p.offset[0],p.offset[1],r[2]/view.unit,r[3]/view.unit);
 }
 function turn(name,angle){
  const p=parts[name].pivot;g.translate(p[0],p[1]);g.rotate(angle);g.translate(-p[0],-p[1]);
 }
 function leg(side,index){
  const thigh='thigh'+side,shin='shin'+side,shoe='shoe'+side;
  const boot=parts[shoe],radius=boot.radius;
  const factor=parts.skirt&&radius<16 ? .57 : 1;
  const dx=v[index]*m*factor,lift=Math.max(0,v[index+1])*m*factor;
  const hipX=boot.x+dx*.04,hipY=parts.hip.pivot[1]-18;
  const ankleX=boot.x+dx,ankleY=200-boot.depth-lift;
  const kneeX=hipX+dx*.4+lift*(rear ? .72 : -.85),kneeY=(hipY+ankleY)/2;
  const angle=v[index+2]*m;
  const footX=boot.pivot[0],footY=boot.pivot[1];

  // A curva contínua cobre os dois segmentos sem uma emenda no joelho.
  function outline(){
   const r=radius;
   g.beginPath();
   g.moveTo(hipX-r,hipY);
   g.quadraticCurveTo(kneeX-r,kneeY,ankleX-r+3,ankleY+2);
   g.lineTo(ankleX+r-3,ankleY+2);
   g.quadraticCurveTo(kneeX+r,kneeY,hipX+r,hipY);
   g.closePath();
  }
  // Pernas de fantasia com contorno próprio, sem o recorte de calça.
  if(boot.furSprite){
   g.save();
   g.translate(hipX,hipY);
   g.rotate(-Math.atan2(ankleX-hipX,ankleY-hipY));
   g.scale(1,Math.hypot(ankleX-hipX,ankleY-hipY)/58);
   g.translate(-parts[shin].pivot[0],-parts[shin].pivot[1]);
   draw(shin);
   g.restore();
  }else{
  g.save();outline();g.fillStyle=boot.color;g.fill();g.clip();
  function fabric(name,x,y,radians){
   const part=parts[name];
   g.save();g.translate(x,y);g.rotate(radians+part.rest);
   g.translate(-part.pivot[0],-part.pivot[1]);draw(name);g.restore();
  }
  fabric(thigh,hipX,hipY+11,-Math.atan2(kneeX-hipX,kneeY-hipY));
  fabric(shin,kneeX,kneeY,-Math.atan2(ankleX-kneeX,ankleY-kneeY));
  g.restore();
  outline();g.lineWidth=3.2;g.lineJoin='round';g.strokeStyle='#211912';g.stroke();
  }
  g.save();g.translate(ankleX,ankleY);g.rotate(angle+boot.rest);g.translate(-footX,-footY);
  draw(shoe);g.restore();
 }
 function chestSpace(){
  g.translate(0,drop*.4);
  // Expande o tronco a partir da cintura, sem deslocar os pés.
  if(air){
   g.translate(98,120);
   g.scale(1+.018*air,1+.041*air);
   g.translate(-98,-120);
  }
  turn('chest',sway*.7);
 }
 function arm(side,index,near){
  const angle=v[index]*m+(side==='L'?1:-1)*.033*(1-m)*Math.sin(breath-.38);
  const upper='upper'+side,sleeve='sleeve'+side,hand='hand'+side;
  g.save();chestSpace();
  const rest=parts[upper].rest;
  turn(upper,rest+angle*.70);
  if(!near)draw(upper);
  else if(rear){
   // O ombro continua unido à gola. A manga cobre o flanco até o punho.
   g.save();g.beginPath();
   g.moveTo(120,36);g.quadraticCurveTo(132,51,174,44);
   g.lineTo(174,110);g.lineTo(127,110);g.closePath();
   g.clip();draw(upper);g.restore();
  }
  else if(parts.fold&&angle>0){g.save();g.globalAlpha=Math.min(1,angle*5);draw('fold');g.restore()}
  turn(sleeve,angle*.25);
  const foreground=near||side==='L';
  if((rear?foreground:!near)&&!parts[sleeve].cuff)draw(sleeve);
  turn(hand,-rest*.68-angle*.25+.018*Math.sin(breath-.48)*(1-m));
  if(foreground){draw(hand);if(parts[sleeve].cuff)draw(sleeve)}
  g.restore();
 }
 arm('L',6,false);
 arm('R',7,false);
 // O jogo espelha o corpo inteiro ao caminhar para a esquerda.
 // A perna e o braço R passam juntos para a esquerda da tela.
 leg('L',0);leg('R',3);
 if(!parts.skirt)draw('hip');
 g.save();chestSpace();draw('chest');g.restore();
 if(parts.skirt){g.save();turn('skirt',.038*m*Math.sin(s.phase*2*Math.PI-.45)+.007*(1-m)*Math.sin(breath-.52));draw('skirt');g.restore()}
 arm('R',7,true);

}
function layout(ref,pos){
 const [x,y,w]=ref.layout;
 // Compensação do enquadramento antigo, mantendo os deltas do editor.
 const W=(pos.baseWidth||260)*.72*(pos.w||w)/w;
 return {x:2.108921+(pos.x??x)-x,y:72.304298+(pos.y??y)-y,w:W*(db.rigs[ref.id]?.scaleX||1),h:W*height/width};
}
let current;
function preview(src,gender,pose,id,pos,now){
 if(!current||current.src!==src||current.gender!==gender||current.pose!==pose||current.id!==id){
  current={src,gender,pose,id,ref:resolve(src,gender,pose,id)};
 }
 if(current.ref&&!current.ref.texture.ready&&!current.ref.texture.failed)return {pending:true};
 const canvas=sample(current.ref,previewActor,now,true);
 if(!canvas)return;
 const box=layout(current.ref,pos);
 return {canvas,...box};
}
// A pelagem é uma parte vinculada. As duas peças usam o mesmo recibo.
function pair(sel,key){
 const suits=['oeste10-noite','oeste10-rosa'];
 const withHat=suits.find(id=>sel.accessories===id+'-aba');
 if(key==='accessories'&&withHat)sel.clothes=withHat;
 if(suits.includes(sel.clothes))sel.accessories=sel.clothes+'-aba';
 else if(withHat)sel.accessories=null;
 if(key==='hair'&&sel.hair==='pegrandecab')sel.clothes='pegrande';
 if(sel.clothes==='pegrande'){sel.hair='pegrandecab';sel.accessories=null}
 else if(sel.hair==='pegrandecab')sel.hair=null;
}
function covered(sel,key){
 return sel.clothes==='pegrande'&&['head','eyes','eyebrows','mouths','accessories'].includes(key);
}
function visibleReward(item){
 return !item.hidden||!!window.mfUnlocked?.has(item.unlockId||item.id);
}
window.MFBody={pair,covered,visibleReward,resolve,sample,layout,preview,curves};
})();
