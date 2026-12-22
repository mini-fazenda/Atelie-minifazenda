// Inserido na ponte pelo publicador. O catálogo continua responsável pela seleção.
const style=document.createElement('style');
style.textContent=/*STYLE*/null;
document.querySelectorAll('style').forEach(s=>s.disabled=true);
document.head.append(style);
const $=s=>document.querySelector(s);
const box=$('.box'),stage=$('.preview'),tabs=$('#categoryTabs'),options=$('#options');
function svg(body,view='0 0 100 80'){
 return '<svg aria-hidden="true" viewBox="'+view+'" fill="none" stroke="#491e08" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
}
const path=(d,f,w=4,c='#491e08')=>'<path d="'+d+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'"/>';
const group=(t,s)=>'<g transform="'+t+'">'+s+'</g>';
const flip=s=>s+group('translate(100 0) scale(-1 1)',s);
const leaf=path('M72 62Q23 77 12 22Q58 15 72 62M72 62Q49 27 80 5Q100 33 72 62','#85bd04',5)+path('M21 29Q52 31 62 52Q42 38 21 29M78 14Q69 29 72 44Z','#e8ff68',0)+path('M79 70L55 45','none',6,'#506a00');
const wood=path('M12 95 Q6 34 60 33C294 35 263 3 768 6S1258 30 1474 33Q1523 33 1523 85L1517 112Q768 98 26 113Z','url(#oak)',6)+
 path('M25 68Q33 40 65 40C257 40 345 10 765 12S1280 35 1469 41','none',6,'#ffdb77')+
 path('M24 86C317 71 287 82 570 78M940 84Q1274 62 1490 81M103 50Q227 53 359 35M1279 49Q1324 59 1436 56','none',4,'#ab5d2296')+
 path('M21 88Q20 108 80 100Q752 84 1517 99L1516 110Q770 97 28 110Z','#824314',0)+
 '<circle cx="57" cy="69" r="12" fill="#b46922"/><circle cx="55" cy="66" r="9" stroke="#ffc065" fill="#e8a348"/>';
const h=$('h1');h.textContent='';
h.innerHTML=svg('<defs><linearGradient id="oak" x2="0" y2="1"><stop stop-color="#ffbf56"/><stop offset=".65" stop-color="#d48b35"/><stop offset="1" stop-color="#ae6521"/></linearGradient><linearGradient id="title" x2="0" y2="1"><stop stop-color="#fffab0"/><stop offset="1" stop-color="#ffb20a"/></linearGradient><path id="arc" d="M314 84 Q768 52 1222 84"/></defs>'+wood+
 group('translate(213 17)',leaf)+group('translate(1323 17) scale(-1 1)',leaf)+
 [ [22,'#672e06',6],[17,'#492000',0],[1.6,'#fff4a6',0] ].map(([w,c,y])=>'<text font-size="76" fill="url(#title)" stroke="'+c+'" stroke-width="'+w+'" transform="translate(0 '+y+')"><textPath href="#arc" startOffset="50%" text-anchor="middle" textLength="885" lengthAdjust="spacingAndGlyphs">Personalize seu personagem</textPath></text>').join(''),'0 0 1536 118');
h.setAttribute('aria-label','Personalize seu personagem');
function button(parent,label,art,fn){
 const el=document.createElement('button');el.title=label;el.setAttribute('aria-label',label);el.innerHTML=art;el.onclick=fn;parent.append(el);return el;
}
const check=svg(path('M19 40L40 60 81 17','none',18,'#326000')+path('M19 40L40 60 81 17','none',11,'white'));
const cross=svg(path('M28 18L72 62M72 18L28 62','none',23,'#981612')+path('M28 18L72 62M72 18L28 62','none',15,'#fff'));
button(box,'Fechar',cross,()=>tell({type:'mf-character-cancel'})).id='close-shop';
document.addEventListener('keydown',e=>{if(e.key==='Escape')tell({type:'mf-character-cancel'})});
const turn=svg(path('M31 20C93 -2 99 78 34 64','none',13)+path('M37 3L12 29 44 32Z','#491e08'));
const panel=stage.parentElement;
tabs.before($("#exportPalettes"));
panel.id='scene';panel.append($('#genders'));
const clouds=path('M-25 144Q-4 90 29 107C39 62 88 65 94 111Q127 102 136 130Q177 149 -25 144M453 166Q460 144 487 145Q505 92 552 118V168Z','#ffffffbe',0);
const hills=path('M0 364Q151 308 333 369Q442 321 540 334V510H0Z','#b6d94e',0)+path('M0 386Q214 327 540 414V526H0Z','#91c63d',0);
const barn=group('translate(432 262) scale(.93)',path('M6 103V52L48 16 91 53V102Z','#bd4c31',3,'#95462a')+path('M0 53L14 23 48 4 83 23 99 54','none',9,'#fff4d8')+path('M31 100V63H68V100M31 63L68 100M68 63L31 100M42 32H56V46H42Z','none',4,'#fff4d8'));
const bushes=path('M-15 362Q-4 320 25 331Q30 293 60 307Q85 263 111 308Q146 300 142 343Q193 328 185 372L-10 405M365 405Q365 360 401 369Q424 341 454 385Q495 345 509 367Q519 335 550 345L551 445Z','#5ca038',0);
const fence=group('translate(-15 370)',path('M0 25L172 41V56L0 40ZM0 67L172 77V92L0 82Z','#d89546',3,'#a26122')+[22,92,160].map(x=>group('translate('+x+' 0)',path('M0 10L10 3 21 10V111H0Z','#eda855',3,'#a26122')+path('M4 15V103','none',4,'#ffce75'))).join(''));
panel.insertAdjacentHTML('afterbegin','<div class="vista">'+svg(clouds+hills+barn+bushes+fence,'0 0 540 510')+'</div>');
const poses=['idleFront','walkFront','idleBack','walkBack'];
function rotate(by){
 const current=poses.indexOf($('#poses .selected')?.dataset.p);
 $('#poses [data-p="'+poses[(current+by+4)%4]+'"]').click();
}
button(panel,'Pose anterior',turn,()=>rotate(-1)).className='rotate left';
button(panel,'Próxima pose',turn,()=>rotate(1)).className='rotate right';
save.innerHTML=check+'Salvar';cancel.innerHTML=turn+'Desfazer alterações';
let baseline;
window.mfCaptureLook=()=>{
 const capture={};
 for(const [gender,c] of Object.entries(api().catalog.characters)){
  capture[gender]={gender,selected:{...c.selected},tone:c.tone,colors:{...c.colors}};
 }
 const v=state();capture[v.gender]={...v,selected:{...v.selected},colors:{...v.colors}};
 baseline={gender:v.gender,capture};
};
window.mfCaptureLook();
cancel.onclick=()=>{
 for(const v of Object.values(baseline.capture))api().load(v);
 api().load(baseline.capture[baseline.gender]);refresh();
};
const icons={
 hair:path('M22 71Q4 52 16 32L10 33Q13 12 43 14L36 8Q71 -3 83 24Q99 47 79 69Q84 47 64 35L67 43Q53 40 48 29Q44 43 25 42Q16 47 22 71Z','#82411a')+path('M20 29Q35 10 64 17Q38 15 20 29M55 21Q73 25 80 41Q68 29 55 21','#c67d37',1,'#b56d31'),
 clothes:flip(path('M51 12L29 8 8 38 25 51 34 39V66H51Z','#d03920')+path('M15 30L32 42M29 11L20 29','none',4,'#7f1e16'))+path('M32 7L37 30H63L68 7 76 11 73 36 78 66Q50 74 22 66L27 36 24 11Z','#2862a0')+path('M38 39H62V49Q50 57 38 49Z','#4684bf',2)+flip('<circle cx="32" cy="28" r="5" fill="#ffce15" stroke-width="2"/>'),
 eyes:'<ellipse cx="50" cy="42" rx="33" ry="26" fill="white"/><circle cx="52" cy="40" r="19" fill="#884414"/><circle cx="52" cy="39" r="10" fill="#24120a"/><circle cx="45" cy="31" r="7" fill="white" stroke="none"/>'+path('M15 39Q44 -11 84 39Q43 7 15 39','#391a0c'),
 eyebrows:path('M7 53Q10 26 53 21Q80 20 94 46Q59 25 7 53Z','#814119')+path('M15 43Q37 17 74 31Q46 24 15 43','#bc783e',0),
 mouths:path('M15 18Q50 32 85 16Q81 61 52 64Q23 62 15 18Z','#851b12')+path('M29 46Q50 32 72 46Q54 75 29 46','#ff8066',0),
 accessories:group('rotate(-10 50 44)','<ellipse cx="50" cy="49" rx="45" ry="15" fill="#f7a811"/>'+path('M20 44Q23 9 52 9Q77 8 78 44Q53 56 20 44Z','#ffcf1f')+path('M21 34Q43 43 77 34L78 44Q49 55 20 44Z','#c92e10',3)+path('M31 25Q35 16 50 16','none',4,'#fff994')),
 profileCard:'<rect x="8" y="13" width="84" height="54" rx="9" fill="#fff4d8"/><circle cx="32" cy="34" r="9" fill="#8b5626"/>'+path('M17 56Q32 27 46 56Z','#8b5626',2)+path('M53 29H81M53 40H74M53 51H80','none',4,'#915728')
};
const labels={hair:'Cabelos',clothes:'Roupas',eyes:'Olhos',eyebrows:'Sobrancelhas',mouths:'Bocas',accessories:'Acessórios',profileCard:'Card de perfil'};
const pager=document.createElement('nav');pager.id='pager';pager.setAttribute('aria-label','Páginas');options.after(pager);
const arrow=svg(path('M26 14Q27 5 38 10L78 35Q84 40 77 46L37 70Q25 76 26 63Z','#ffbf24',6)+path('M33 48V19L57 34','none',5,'#fff494'));
let page=0,section='';
function paginate(){
 const list=[...options.querySelectorAll('button')];
 const count=Math.ceil(list.length/6);
 page=Math.min(Math.max(0,page),Math.max(0,count-1));
 list.forEach((el,i)=>el.hidden=Math.floor(i/6)!==page);
 pager.replaceChildren();
 if(count<2)return;
 function go(i){page=(i+count)%count;paginate()}
 button(pager,'Página anterior',arrow,()=>go(page-1)).className='prev';
 for(let i=0;i<count;i++){
  const dot=button(pager,'Página '+(i+1),'',()=>go(i));
  dot.className='dot';dot.setAttribute('aria-current',String(i===page));
 }
 button(pager,'Próxima página',arrow,()=>go(page+1));
}
function decorate(){
 const key=state().gender+tabs.querySelector('.active')?.dataset.tab;
 if(key!==section){page=0;section=key}
 for(const b of tabs.children){
  const k=b.dataset.tab;b.innerHTML=svg(icons[k])+'<span>'+labels[k]+'</span>';
  b.setAttribute('aria-pressed',String(b.classList.contains('active')));
 }
 const none=options.querySelector('[data-none]');
 if(none)none.parentNode.append(none);
 for(const b of options.querySelectorAll('button')){
  const name=b.querySelector('span')?.textContent||b.textContent;
  b.title=b.title||name;b.setAttribute('aria-label',name);
  b.setAttribute('aria-pressed',String(b.classList.contains('selected')));
  if(b.dataset.id)b.querySelector('span')?.classList.add('item-label');
  if(b.classList.contains('selected'))b.insertAdjacentHTML('beforeend','<i class="tick">'+check+'</i>');
 }
 for(const sw of document.querySelectorAll('.swatch.active'))sw.innerHTML='<i class="tick">'+check+'</i>';
 paginate();
}
new MutationObserver(decorate).observe(options,{childList:true});
decorate();

