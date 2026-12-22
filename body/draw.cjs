// Arte original em coordenadas do esqueleto. Não lê os pixels do catálogo.
const fs=require('node:fs'), crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const db=JSON.parse(fs.readFileSync(__dirname+'/rigs.js','utf8').split('=')[1].trim().replace(/;$/,''));
const names=new Map(require('./matrix.json').map(r=>[r.id,r.name]));
const ink='#21110b', white='#fffaf4';
function path(d,f='none',w=0,c=ink,opacity=1){
 return '<path d="'+d+'" fill="'+f+'" stroke="'+(w?c:'none')+'" stroke-width="'+w+'" opacity="'+opacity+'"/>';
}
const line=(d,w=2,c=ink,o=1)=>path(d,'none',w,c,o);
const dot=(x,y,r,f,w=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+ink+'" stroke-width="'+w+'"/>';
const group=(transform,body)=>'<g transform="'+transform+'">'+body+'</g>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const shade=d=>path(d,ink,0,ink,.21);
function unicorn(){
 const d='M91 47 L84 36 95 45 Q101 38 104 44 Q114 44 115 54 C129 68 107 73 108 78 Q105 82 101 78 Q83 82 91 65 C81 69 76 61 82 55 L87 50 Q81 44 91 47Z';
 return path(d,'#fff',6,'white')+path(d,'#fff',2,'#231d27')
 +path('M99 47 Q114 40 114 54 Q124 57 119 67 C116 73 104 71 108 79 Q98 78 100 68 C101 60 110 60 99 47Z','#b479bf',2)
 +path('M101 74 C101 66 116 64 114 54 Q113 43 102 45 Q95 41 90 47 L85 46 Q87 53 95 48 Q101 45 104 53 Q106 58 101 64 Q98 68 101 74','#ff9cbb',2)
 +path('M91 50 L84 36 97 47Z','#ffcb30',1.8)+line('M89 45 L92 42',1.3)
 +path('M96 48 Q103 35 104 50 L102 53','#fff',1.8)+line('M91 59 Q94 63 97 59 M94 61V62 M96 61L97 62',1.5,'#33455a')+dot(85,61,1,'#33455a')+line('M91 65 Q95 66 98 64',1.5);
}
function drawing(name,back){
 const farm=name==='Fazendeiro',uni=name==='Unigótico',stripe=name==='Dona de casa',
 puffer=name==='Playboy',navy=name==='Largadex',deer=name==='Cosplay de rena',
 clown=name==='Bobo de natal',lady=name==='Dondoca',elf=name==='Elfa',santa=name==='Natalina';
 const dress=elf||santa||lady,boots=farm||puffer;
 const shirt=farm?'#d53732':uni?'#41393d':stripe?'#b94ab4':puffer?'#efc994':navy?'#344367':deer?'#ce7136':elf?'#389350':lady?'#feeee4':clown||santa?'#d53621':'#ac3b35';
 const pants=boots?'#d8b184':stripe||navy?'#39343b':deer?'#c86b34':dress||clown?'#fff5ea':'#47658c';
 const leather=navy?'#ebeced':uni?'#e4b88b':'#d5b183';
 const shoe=boots||deer?'#84421e':clown||elf?'#cc2b18':uni||stripe?'#65595d':'#494548';
 let defs='',serial=0;
 function gradient(id,a,b){
  defs+='<linearGradient id="'+id+'" x2=".36" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
  return 'url(#'+id+')';
 }
 const glove=gradient('leather',leather,navy?'#c4c7cd':'#be9d76');
 const light=gradient('light','#ffffff0b','#270d0915');
 function clip(d,body){
  const key='mask'+serial++;
  defs+='<clipPath id="'+key+'">'+path(d,'black')+'</clipPath>';
  return '<g clip-path="url(#'+key+')">'+body+'</g>';
 }
 function pattern(arm){
  if(farm||lady){
   const h=arm?0:6;
   return group(arm?'rotate(-22 146 65)':'',repeat(12,i=>group('translate(0 '+(i*23-70)+')',line('M-20 0 Q100 '+h+' 220 0',11.6,lady?'#da3929':'#370004',.49)))+
    repeat(14,i=>line('M'+(i*23-45)+' -50v260',11.6,lady?'#da3929':'#370004',.49)));
  }
  if(stripe||puffer)return repeat(6,i=>group('translate(0 '+(i*(stripe?26:20)+(stripe?27:23))+')',
    line('M10 0 Q99 32 188 0',stripe?13:1.8,stripe?'#edabe8':'#84502f',stripe?.84:.62)));
  if(clown)return repeat(5,i=>group('translate('+(36+i*24)+' 40)',path('M0 0L10 16 0 32 -10 16Z',white,1.3)+dot(0,16,3,shirt)));
  return '';
 }
 const parts={},layers=[];
 function add(key,parent,pivot,bounds,art,extra={}){
  const [x,y,w,h]=bounds;
  parts[key]={parent,pivot,offset:[x,y],rest:0,...extra};
  layers.push({key,x,y,w,h,art});
 }
 for(const side of ['L','R']){
  const left=side==='L',x=left?81:116,r=dress?11:clown?12:18;
  const sock=elf||clown;
  const patch=uni?path('M-9 1L-7 3 -9 5 -6 7 -8 10 -2 10 0 12 2 10 9 10 7 7 10 5 7 3 9 1Q0 0 -9 1Z','#97785a',1.3,'#232130'):'';
  const leg=path('M-35 -35H35V65H-35Z',pants)+path('M-35 -35H35V65H-35Z',light)
   +shade('M10 -35H35V65H8Q15 4 10 -35')+(sock?repeat(9,i=>line('M-26 '+(i*11-30)+'q26 6 52 0',5.5,'#d42b19')):'');
  add('thigh'+side,'hip',[x,124],[x-30,106,60,47],group('translate('+x+' 124)',leg));
  add('shin'+side,'thigh'+side,[x,143],[x-30,122,60,63],group('translate('+x+' 143)',leg+patch));
  const toe=back?'scale(-1 1)':'scale(1)';
  const foot=clown||elf?'M-10 -7 L-11 7 Q-23 14 -25 1 C-36 16 -22 31 10 24 Q17 21 10 -7Z':
   boots?'M-15 -10H15L15 5 Q24 25 6 26 Q-23 30 -26 20 Q-29 9 -14 4Z':
   'M-14 -3 Q-31 8 -24 19 C-18 30 14 26 16 18 Q19 7 14 -3 Q0 2 -14 -3Z';
  const art=path(foot,shoe,4)+clip(foot,shade('M-32 16 Q10 24 6 -8 H25V32H-32Z')+
   line('M-22 12Q-20 6 -12 4',2.5,'white',.12)+
   (boots||navy||stripe||uni?line('M-30 13 Q-9 23 18 15',navy?5:2.6,navy?'#f8eada':ink,.7):'')+
   (navy?line('M-13 1l7 6M-8 0l7 6',2,white):''))+
   path(foot,'none',4)+(boots?line('M-14 -2Q0 3 14 -2',3.5):'')+(clown||elf?dot(-25,1,4,'#ffcc59',2):'');
  add('shoe'+side,'shin'+side,[x,173],[x-37,156,74,49],group('translate('+x+' 173) '+toe+(dress?' scale(.78 1)':''),art),
   {x,depth:left?29:26,radius:r,color:pants});
  // Os dois ombros giram nos mesmos pontos em todas as roupas.
  const mirror=left?'translate(196 0) scale(-1 1)':'scale(1)';
  const shoulder=left?70:126;
  const sleeve=puffer?'M119 16 Q137 16 145 37 Q154 42 155 54 Q163 61 163 71 Q175 86 164 99 L132 102 L113 44Z':
    'M119 16 C135 17 156 48 164 87 L132 100 Q120 70 112 44Z';
  const cuff=farm||navy||lady||santa||elf||clown;
  const wrist=cuff?'M128 91 Q141 82 163 84 Q170 84 168 100 Q145 98 131 106 Q126 102 128 91Z':'M130 94Q150 85 165 88L164 97L133 103Z';
  const cuffColor=santa?white:navy?'#243251':farm?'#b92826':shirt;
  add('upper'+side,'chest',[shoulder,32],[left?18:100,6,79,104],group(mirror,path(sleeve,shirt,4)+clip(sleeve,pattern(true)+path(sleeve,light)+shade('M116 33 Q129 74 150 99 H108Z'))));
  add('sleeve'+side,'upper'+side,[left?52:144,68],[left?20:120,74,56,40],group(mirror,path(wrist,cuffColor,cuff?3.8:0)+
    (cuff?line('M132 93 Q148 85 164 87',1.6,'white',.16):'')),{cuff});
  if(!left&&!back){
   // Prolongamento da manga sobre a camisa no balanço para a frente.
   const overlap='M120 37 Q136 34 149 57 L166 89 L132 100 Q119 65 120 37Z';
   add('fold','upperR',[144,68],[109,24,70,86],clip(sleeve,path(overlap,shirt)+clip(overlap,pattern(true)+path(overlap,light)+shade('M116 33 Q129 74 150 99 H108Z'))+path('M120 37 Q119 65 130 100 L134 100 Q123 64 120 37',ink)));
  }
  const thumb=!back&&!left;
  const mitt=thumb?'M129 108 Q125 96 129 92 Q142 84 161 85 Q171 86 167 102 C181 152 139 168 130 141 Q128 137 132 131 C122 148 113 135 129 108Z':
   'M130 94 Q143 90 162 84 Q171 84 167 102 C182 149 137 167 130 138 Q126 123 131 108 Q126 98 130 94Z';
  const watch=puffer&&left===back;
  add('hand'+side,'sleeve'+side,[left?48:148,94],[left?10:108,77,78,86],group(mirror+(left?' translate(-2 4) scale(1 .94)':''),path(mitt,glove,4)+clip(mitt,
   shade('M166 96 C177 138 136 153 134 131 Q122 144 117 128 L119 160 H181V95Z')+
   line('M128 96 Q149 86 168 89',2.4,'white',.27))+path(mitt,'none',4)+
   (watch?path('M129 100Q147 94 167 95L168 104Q148 101 128 109Z','#c1b5ae',2)+repeat(8,i=>line('M'+(132+i*4.5)+' '+(101-i*.56)+'l1 5',1.7,white,.5))+
    (back?'':dot(151,100,9,'#cfc5c1',2)+dot(151,100,6.7,'#183971',1.2)+line('M148 97L151 100 155 97',1,'white')):'')));
 }
 const hip='M78 114 H118 L113 133 Q98 140 82 134Z';
 add('hip',null,[98,131],[44,94,110,55],path(hip,pants)+clip(hip,shade('M50 95H145V121Q97 142 50 119Z'))+path('M81 134Q90 136 99 136L99 139Q89 139 81 134',ink));
 const trunk=stripe&&back?'M74 16 Q96 25 118 12 Q128 14 134 25 L121 38 L124 63 C124 78 140 96 133 108 Q98 134 52 106 C47 96 68 71 63 60 L67 35 L60 26Z':stripe?'M74 16 Q96 25 118 12 Q128 14 134 25 L121 38 Q133 52 124 63 C124 78 140 96 133 108 Q98 124 52 106 C47 96 68 71 63 60 Q54 54 68 35 L60 26Z':
  'M74 16 Q96 25 118 12 Q132 16 136 31 L121 37 Q133 76 137 108 C141 130 53 133 51 108 Q53 75 67 37 L59 28 Q66 19 74 16Z';
 const seams=stripe&&back?'M67 35 Q57 53 61 65 L65 65 Q63 49 67 35 M121 38 Q129 55 126 65 L122 65 Q124 52 121 38':stripe?'M68 34 C48 53 62 70 82 63 C61 63 56 51 68 34 M120 34 C140 53 126 70 102 63 C123 64 131 51 120 34':
  'M67 36 Q55 62 49 107L53 109Q57 74 67 36 M120 36Q131 58 139 109L135 109Q130 72 120 36';
 let decor='';
 if(uni)decor=back?group('translate(71 49)',repeat(2,i=>line('M'+(i*40)+' 0v14h7',6,'white'))+repeat(2,i=>'<ellipse cx="'+(15+i*14)+'" cy="7" rx="5" ry="7" fill="none" stroke="white" stroke-width="5"/>')):unicorn();
 if(deer)decor=back?dot(98,112,11,white,3):path('M85 26 Q43 117 96 119 Q142 115 110 26Z','#ffe6bf',2,'#914724');
 if(navy)decor=path('M48 106 Q94 122 139 106 L138 123 H47Z','#283752',2);
 if(farm&&!back)decor=line('M91 36Q84 76 86 126',3.4)+repeat(3,i=>dot(94-i*.6,52+i*24,3,'#513021',1.8));
 if(puffer&&!back)decor=path('M79 17 Q88 32 84 55 L81 125 H106 Q99 47 103 36 L115 14Z',white,3)+
 line('M82 39L78 121M106 37L109 122',1.6)+path('M59 103l7 -16 4 2 -7 16Z M120 88l4 -2 8 16 -4 2Z','#e7be8f',1.5);
 if(clown||dress)decor=path('M50 84 Q95 94 139 84 V98 Q93 106 50 98Z','#422823',2)+
 (back?'':path('M87 88h16v13H87Z','#ffd060',2)+path('M91 91h8v7h-8Z',ink)+repeat(3,i=>dot(95,42+i*15,3,white,1.5)));
 let collar=path('M70 17 Q94 26 121 13 Q115 28 96 29 Q76 30 70 17',ink,0,ink,.24);
 if(farm||puffer)collar+=back?path('M61 24Q65 10 71 12Q93 17 118 12Q124 12 128 24Q94 36 61 24Z',shirt,3.6):
   path('M75 16 Q68 17 66 22 L70 42 80 36 92 41 Q76 27 75 16Z M118 12 Q113 24 92 41 L104 36 115 44 128 19Q122 12 118 12Z',shirt,3.3);
 if(santa||lady||elf||clown)collar=path('M61 23 Q69 10 76 16 Q95 24 118 12 Q126 12 134 26 Q131 41 115 37 Q105 46 96 34 Q79 45 73 37 Q59 39 61 23Z',clown?'#ee4329':white,3);
 add('chest','hip',[97,83],[37,3,119,131],path(trunk,shirt)+clip(trunk,pattern(false)+path(trunk,light)+
 shade('M48 98 C62 120 134 132 124 66 L148 115 L140 136H44Z')+decor)+path(seams,ink)+
 line(stripe&&back?'M63 61C64 77 45 97 52 106 Q98 134 133 108 C140 96 124 78 124 63':stripe?'M63 61C64 77 45 97 52 106 Q98 124 133 108 C140 96 124 78 124 63':'M51 106 C48 132 143 132 137 106',4)+collar+
 line('M65 21 Q72 14 75 16 Q96 25 118 12 Q122 12 128 17',4));
 if(dress||clown){
  const skirt=clown?'M60 96 Q45 126 70 140 Q91 146 97 130 Q105 145 126 139 Q148 128 132 96 Q95 106 60 96Z':
   'M60 95 Q94 104 132 95 L153 146 Q104 168 39 146Z';
  add('skirt','hip',[96,96],[26,89,145,85],path(skirt,lady?'#77472e':shirt,4)+clip(skirt,shade('M66 96L51 146Q100 160 130 129L125 96L160 157L35 170Z')+
    (clown?'':line('M35 139Q95 160 157 139',3,'#ffd671')))+(santa?repeat(13,i=>dot(40+i*9.5,146+9*Math.sin(i*Math.PI/12),6,white,1)):''));
 }
 // Margens transparentes evitam vazamento entre células na interpolação.
 const unit=2;
 let x=2,y=2,h=0,content='';
 for(const cell of layers){
  if(x+cell.w>460){x=2;y+=h+4;h=0}
  parts[cell.key].rect=[x,y,cell.w,cell.h].map(n=>n*unit);
  content+=group('translate('+(x-cell.x)+' '+(y-cell.y)+')',clip('M'+cell.x+' '+cell.y+'h'+cell.w+'v'+cell.h+'h-'+cell.w+'Z',cell.art));
  x+=cell.w+4;h=Math.max(h,cell.h);
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+460*unit+'" height="'+(y+h+2)*unit+'" viewBox="0 0 460 '+(y+h+2)+'"><defs>'+defs+'</defs><g stroke-linejoin="round" stroke-linecap="round">'+content+'</g></svg>';
 return {svg,parts,unit};
}
async function build(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage();
  for(const [id,rig] of Object.entries(db.rigs))for(const dir of ['Front','Back']){
   const {svg,parts,unit}=drawing(names.get(id),dir==='Back');
   const png=await page.evaluate(async src=>{
    const image=new Image();
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src);
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=image.width;canvas.height=image.height;
    canvas.getContext('2d').drawImage(image,0,0);
    return canvas.toDataURL().split(',')[1];
   },svg);
   const file=id+'-'+dir.toLowerCase()+'.webp';
   const data=execFileSync('convert',['png:-','-define','webp:lossless=true','webp:-'],{input:Buffer.from(png,'base64')});
   fs.writeFileSync(__dirname+'/'+file,data);
   const hash=crypto.createHash('sha256').update(data).digest('hex');
   rig.views[dir]={file,hash,unit,parts};
  }
  fs.writeFileSync(__dirname+'/rigs.js','window.MFBodyRigs='+JSON.stringify(db)+';\n');
 }finally{await browser.close()}
}
build().catch(e=>{console.error(e);process.exitCode=1});

