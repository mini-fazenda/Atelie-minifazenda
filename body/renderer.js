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
 if(!view?.parts?.chest||!view?.file||!view.hash||!view.unit)return;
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
  const hip=parts[thigh].pivot,knee=parts[shin].pivot,ankle=parts[shoe].pivot;
  const factor=parts.skirt ? .55 : 1,dx=v[index]*m*factor,lift=v[index+1]*m*factor;
  const bend=lift*(rear ? .72 : -.85);
  // As duas rotações se encontram no joelho. A projeção encurta no
  // recolhimento. O sapato herda a posição, mas tem ângulo próprio.
  const shift=dx*.17;
  const a=-Math.atan2(dx*.43+bend,Math.max(14,knee[1]-hip[1]));
  const b=-Math.atan2(dx*.40-bend,Math.max(14,ankle[1]-knee[1]));
  const ky=knee[1]-lift*.38, kx=knee[0]+dx*.6+bend;
  // Proteger a parte interna do joelho e do tornozelo nas flexões.
  function joint(name,xx,yy,angle,anchor,tip){
   g.save();g.translate(xx,yy);turn(name,angle);
   if(m>.01&&!parts.skirt&&ref.id!=='mwp1cdppv1t9m04udye'){
    const x=anchor[0],y=anchor[1],h=tip[1]-y;
    g.beginPath();if(g.roundRect)g.roundRect(x-18,y-7,36,h+11,8);else g.rect(x-18,y-7,36,h+11);g.clip();
   }
   draw(name);g.restore();
  }
  joint(thigh,shift,0,a,hip,knee);
  joint(shin,kx-knee[0],ky-knee[1],b,knee,ankle);
  g.save();g.translate(dx,-lift);turn(shoe,v[index+2]*m);draw(shoe);g.restore();
 }
 function chestSpace(){
  g.translate(0,drop*.4-air*.7);turn('chest',sway*.7);
 }
 function arm(side,index){
  const angle=v[index]*m;
  g.save();chestSpace();
  // O topo da manga permanece sob o ombro ao cruzar a cintura.
  const shoulder=parts['upper'+side].pivot;
  g.save();g.beginPath();g.ellipse(shoulder[0]+(side==='L'?-4:4),shoulder[1]-3,13,9,0,0,Math.PI*2);g.clip();
  draw('upper'+side);g.restore();
  g.translate(-sway*6,(1-m)*Math.sin(breath-.32)*.8);
  turn('upper'+side,angle*.76);
  g.save();g.beginPath();g.rect(0,shoulder[1]-4,200,200);g.clip();
  draw('upper'+side);g.restore();
  turn('sleeve'+side,angle*.38);draw('sleeve'+side);
  turn('hand'+side,-angle*.36+.025*Math.sin(breath-.48)*(1-m));draw('hand'+side);
  g.restore();
 }
 if(rear){leg('R',3);leg('L',0)}else{leg('L',0);leg('R',3)}
 g.save();if(m&&!parts.skirt){g.beginPath();g.ellipse(parts.hip.pivot[0],parts.hip.pivot[1]-9,32,14,0,0,Math.PI*2);g.clip()}draw('hip');g.restore();
 arm('L',6);
 if(rear)arm('R',7);
 g.save();chestSpace();
 if(m&&!parts.skirt){
  // A manga cobre essa lateral em repouso. Arredondar a área oculta
  // que fica à mostra quando o cotovelo se afasta da cintura.
  const waist=parts.chest.pivot[1];
  g.beginPath();g.moveTo(0,0);g.lineTo(200,0);g.lineTo(200,54);
  g.lineTo(137,59);g.quadraticCurveTo(148,waist+8,119,waist+8);
  g.lineTo(0,waist+8);g.closePath();g.clip();
 }
 draw('chest');g.restore();
 if(parts.skirt){g.save();turn('skirt',.038*m*Math.sin(s.phase*2*Math.PI-.45)+.007*(1-m)*Math.sin(breath-.52));draw('skirt');g.restore()}
 if(!rear)arm('R',7);
}
function layout(ref,pos){
 const [x,y,w]=ref.layout;
 // Compensação do enquadramento antigo, mantendo os deltas do editor.
 const W=(pos.baseWidth||260)*.72*(pos.w||w)/w;
 return {x:2.108921+(pos.x??x)-x,y:72.304298+(pos.y??y)-y,w:W,h:W*height/width};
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
window.MFBody={resolve,sample,layout,preview,curves};
})();
