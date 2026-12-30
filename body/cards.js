// Miniaturas planas da vitrine. O avatar usa as pranchas articuladas.
const garmentNames={"default":"Padrão","mvystnj6z4g2fqoclxe":"Fazendeiro","mvyt4j8br67s772tuv9":"Unigótico","mxge3gsrv1vp08ozif":"Largadex","mwp0vdtjjheiszpt00i":"Cosplay de rena","mwp1cdppv1t9m04udye":"Bobo de natal","mw1lr40tfqn9pkzw6gp":"Playboy","mvyt6xiqgxrml7f79an":"Dona de casa","mxge5qxdg198orn81vw":"Dondoca","mwp1521uvao5i7y55tn":"Elfa","mwmg4yca6lpt6lv3eg3":"Natalina"};
const garmentCache=new Map();
function garment(name){
 const farm=name==='Fazendeiro', dark=name==='Unigótico', navy=name==='Largadex',
 coat=name==='Playboy', pink=name==='Dona de casa', deer=name==='Cosplay de rena',
 clown=name==='Bobo de natal', elf=name==='Elfa', santa=name==='Natalina', lady=name==='Dondoca';
 const dress=elf||santa||lady;
 const base=farm?'#ef4630':dark?'#473d4b':navy?'#384e85':coat?'#ffdb9b':pink?'#c950c0':deer?'#df843b':elf?'#40ac51':lady?'#fff0da':clown||santa?'#df301e':'#bf4536';
 const ink='#391a12',gold='#ffc729',snow='#fff8e9';
 const path=(d,f='none',w=3.2,c=ink)=>'<path d="'+d+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'"/>';
 const dot=(x,y,r,f,w=1.6)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+ink+'" stroke-width="'+w+'"/>';
 const mirror=t=>t+'<g transform="translate(160 0) scale(-1 1)">'+t+'</g>';
 const row=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const clip=(id,d,art)=>'<clipPath id="'+id+'">'+path(d,'white',0)+'</clipPath><g clip-path="url(#'+id+')">'+art+'</g>';
 const plaid=farm||lady, full=farm||deer||clown, color=clown?'#e53420':deer?'#d97432':'#e0ae75';
 const legs='M46 78H114L122 144Q108 153 89 147L80 100 71 147Q53 152 38 144Z';
 const top='M59 14Q80 24 101 14Q114 14 125 26L151 58Q147 71 127 76L112 56 115 91Q80 101 45 91L48 56 33 76Q13 71 9 58L35 26Q46 14 59 14Z';
 const skirt='M48 76Q80 81 112 76L144 136Q89 160 16 136Z';
 let art=full?path(legs,color,4)+mirror(path('M41 129Q57 135 73 131L71 147Q53 152 38 144Z',clown?snow:color)+path('M49 90Q52 103 65 104M47 107L45 124','none',2,'#55241783')):'';
 if(dress)art+=path(skirt,lady?'#8c492c':base,4)+clip('skirt',skirt,mirror(path('M60 86L39 148 52 148Z','#47171747',0))+path(skirt,'url(#glaze)',0)+path('M9 129Q78 156 150 129','none',santa?13:5,santa?snow:gold));
 art+=path(top,base,4)+clip('shirt',top,
  (plaid?row(11,i=>path('M'+(6+i*15)+' 0v103M0 '+(5+i*15)+'h160','none',7.5,lady?'#da312582':'#58001288')):'')+
  (pink||coat?row(5,i=>path('M0 '+(16+i*17)+'q80 19 160 0','none',pink?8:2,pink?'#ffb2e9':'#ba864e')):'')+
  (clown?row(6,i=>path('M'+(20+i*24)+' 36l10 15 -10 15 -10 -15Z',snow,1.6)):'')+
  mirror(path('M46 33Q45 48 25 72L51 91Z','#34161a40',0))+path(top,'url(#glaze)',0))+
  path(top,'none',4)+mirror(path('M14 50Q23 62 38 65L32 76Q15 71 9 58Z',santa?snow:base,3)+path('M44 24L31 40','none',3,'#ffffff65'));
 if(farm||coat){
  art+=coat?path('M63 18L72 42 69 95H91L88 42 97 18Z',snow,2.5)+mirror(path('M51 79L58 66 62 68 55 82Z','#ffeac8',2)):path('M78 33V94')+row(4,i=>dot(84,46+i*13,2.6,'#753621'));
  art+=mirror(path('M45 20L57 9Q62 19 80 33L64 31 55 39Z',base,3))+path('M57 9Q80 18 103 9L80 33Z','#703a29',2.8);
 }else art+=path('M56 14Q80 22 104 14Q99 36 80 35Q61 36 56 14Z',santa?snow:base,3)+path('M59 14Q80 22 101 14Q80 42 59 14','#512114aa',1.8);
 if(dress||clown)art+=path('M46 77Q80 83 114 77V90Q80 97 46 90Z','#552f26',3)+path('M70 79H90V95H70Z',gold,2)+path('M75 84H85V90H75Z',ink,1);
 if(santa||elf||lady||clown)art+=mirror(path('M56 13Q60 28 80 30Q65 55 44 23Z',clown?base:snow,2.6))+row(3,i=>dot(80,46+i*11,3,gold));
 if(deer)art+=path('M80 39C57 39 45 106 80 106S103 39 80 39','#ffe5b9',2.4);
 if(navy)art+=path('M46 81Q80 89 114 81V93Q80 101 46 93Z','#293357',3)+row(11,i=>path('M'+(50+i*6)+' 87v6','none',1.6,'#637196'));
 if(dark)art+=path('M74 47Q90 28 100 55Q110 69 91 78L72 76 77 65Q51 69 70 52Z','#fb91c8',3,'white')+path('M70 53L64 38 78 49Q90 36 86 48Q100 56 86 67L87 77H73L78 64Q55 69 70 53Z','white',2.2)+path('M65 39L71 51 76 48Z',gold,1.5)+path('M76 54q3 5 6 0','none',2);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 160 160" stroke-linejoin="round" stroke-linecap="round"><defs><linearGradient id="glaze" x2=".3" y2="1"><stop stop-color="white" stop-opacity=".33"/><stop offset=".45" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#49101b" stop-opacity=".24"/></linearGradient></defs><g transform="'+(full||dress?'':'translate(-6 23) scale(1.075)')+'">'+art+'</g></svg>';
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);return img;
}
let outfitCards=[],lastOutfitFrame=-Infinity;
function bindOutfitCards(character){
 outfitCards=[];lastOutfitFrame=-Infinity;
 for(const canvas of document.querySelectorAll('#options canvas[data-outfit]')){
  const id=canvas.closest('button').dataset.id;
  const name=garmentNames[id||'default'];
  if(!name){
   const item=character.items.clothes.find(it=>it.id===id);
   const image=document.createElement('img');
   image.alt=item.name;
   image.src=assetSource(item.views?.front)||assetSource(item.animations?.idleFront)||item.src||'';
   // As peças do catálogo também usam a animação da vitrine.
   canvas.setAttribute('aria-label',item.name);
   outfitCards.push({img:image,ctx:canvas.getContext('2d')});
   continue;
  }
  if(!garmentCache.has(name))garmentCache.set(name,garment(name));
  outfitCards.push({img:garmentCache.get(name),ctx:canvas.getContext('2d')});
 }
}
function drawOutfitCards(now){
 if(!outfitCards.length||now-lastOutfitFrame<75)return;
 lastOutfitFrame=now;
 for(const {img,ctx} of outfitCards){
  if(!img.naturalWidth||ctx.canvas.closest('button').hidden)continue;
  const t=now/480;
  ctx.clearRect(0,0,304,304);ctx.save();ctx.scale(2,2);ctx.translate(76,76+2*Math.sin(t));ctx.rotate(.021*Math.cos(t));
  const scale=152/Math.max(img.naturalWidth,img.naturalHeight);
  const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();
 }
}
