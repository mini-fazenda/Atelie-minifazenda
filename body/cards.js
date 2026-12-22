// Compartilha as texturas com o personagem, mantendo um ator por miniatura.
let outfitCards=[],lastOutfitFrame=-Infinity;
function bindOutfitCards(character,gender){
 outfitCards=[];
 lastOutfitFrame=-Infinity;
 for(const canvas of document.querySelectorAll('#options canvas[data-outfit]')){
  const id=canvas.closest('button').dataset.id;
  const item=character.items.clothes.find(it=>it.id===id);
  const src=assetSource(item?.animations?.idleFront);
  const ref=window.MFBody?.resolve(src,gender,'idleFront',id);
  if(!ref){
   // Uma peça nova do editor pode ainda não ter prancha articulada.
   const fallback=document.createElement('img');
   fallback.alt=item?.name||'';
   if(src)fallback.src=src;
   canvas.replaceWith(fallback);
   continue;
  }
  outfitCards.push({ref,actor:{x:0,y:0},ctx:canvas.getContext('2d')});
 }
}
function drawOutfitCards(now){
 if(!outfitCards.length||now-lastOutfitFrame<75)return;
 lastOutfitFrame=now;
 for(const {ref,actor,ctx} of outfitCards){
  const img=window.MFBody.sample(ref,actor,now);
  if(!img)continue;
  ctx.clearRect(0,0,152,152);
  ctx.drawImage(img,37,22,226,226,0,0,152,152);
 }
}
