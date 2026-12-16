/* Painel administrativo; não faz parte do menu de compra de aparências. */
(function(root){
 'use strict';
 const core=root.MFFaceAnimation;
 if(!core)return;
 const key='mf-atelier-face-layout-v1';
 let config=core.normalize(),draft=false,ready=false,frame='closed',enabled=false,ctx=null,ui=null;
 try{const raw=localStorage.getItem(key);if(raw){config=core.normalize(JSON.parse(raw));draft=true;}}catch{}
 const imgs={};
 for(const id of core.frames){const im=new Image();im.src='face-animations/'+core.files[id];imgs[id]=im;}
 function save(){draft=true;try{localStorage.setItem(key,JSON.stringify(config));}catch{}}
 function current(){return config.genders[ctx.gender()][frame];}
 function sync(){
  if(!ui)return;
  ui.gender.textContent=ctx.gender()==='mulher'?'Mulher':'Homem';
  const v=current();for(const k of ['x','y','scale'])ui[k].value=v[k];
 }
 function preview(gender,pose,layer,source){
  if(!enabled||!source||pose.endsWith('Back')||!imgs[frame]?.naturalWidth)return null;
  if(layer!==(frame==='closed'?'eyes':'mouths'))return null;
  const value=config.genders[gender]?.[frame];if(!value)return null;
  return {...value,src:'face-animations/'+core.files[frame]};
 }
 function setup(options){
  ctx=options;
  const section=document.createElement('details');section.id='face-animation-settings';section.style.cssText='margin:12px 0;padding:12px;border:1px solid #d5e2c9;border-radius:12px;background:#f4f8ed';
  section.innerHTML='<summary style="cursor:pointer;font-weight:700;color:#345d2e">Animações faciais · <span data-face-gender></span></summary><p style="font-size:13px;margin:8px 0">Escolha a pose de frente. Ajustes independentes por personagem e quadro, em relação aos olhos ou à boca selecionados.</p><label>Quadro <select data-face-frame><option value="closed">Olhos fechados</option><option value="falando1">Falando 1</option><option value="falando2">Falando 2</option><option value="falando3">Falando 3</option></select></label> <label><input data-face-enabled type="checkbox"> Mostrar quadro</label><div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0"><label>X <input data-face-x type="number" min="-200" max="200" step="1" style="width:72px"></label><label>Y <input data-face-y type="number" min="-200" max="200" step="1" style="width:72px"></label><label>Escala (%) <input data-face-scale type="number" min="10" max="300" step="1" style="width:72px"></label></div><div class="row"><button type="button" class="secondary" data-face-reset>Restaurar quadro</button><button type="button" class="secondary" data-face-export>Baixar ajustes</button><button type="button" data-face-publish>Publicar ajustes faciais</button></div><p data-face-status aria-live="polite" style="font-size:13px;margin:6px 0"></p>';
  document.querySelector('.preview').insertAdjacentElement('afterend',section);
  ui=Object.fromEntries(['gender','frame','enabled','x','y','scale','reset','export','publish','status'].map(k=>[k,section.querySelector('[data-face-'+k+']')]));
  ui.frame.onchange=()=>{frame=ui.frame.value;enabled=ui.enabled.checked=true;sync();};
  ui.enabled.onchange=()=>{enabled=ui.enabled.checked;};
  for(const k of ['x','y','scale'])ui[k].oninput=()=>{if(!ready||ui[k].value==='')return;current()[k]=Math.min(k==='scale'?300:200,Math.max(k==='scale'?10:-200,Number(ui[k].value)));save();ui.status.textContent='Rascunho salvo neste navegador.';};
  for(const k of ['x','y','scale'])ui[k].onchange=sync;
  ui.reset.onclick=()=>{config.genders[ctx.gender()][frame]=core.normalize().genders[ctx.gender()][frame];save();sync();};
  ui.export.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='face-animations.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  ui.publish.onclick=async()=>{
   if(!ready)return;
   if(location.protocol!=='https:'||location.hostname!=='mini-fazenda.github.io'||!location.pathname.startsWith('/Atelie-minifazenda/')){ui.status.textContent='Abra o Ateliê oficial para publicar.';return;}
   if(!confirm('Publicar os ajustes faciais para todos os jogadores? As aparências salvas não serão alteradas.'))return;
   const token=prompt('Token temporário do GitHub (Atelie-minifazenda, Contents: Read and write). Não será armazenado.');
   if(!token?.trim())return;
   ui.publish.disabled=true;
   try{
    const api=(method,path,data)=>ctx.github(token.trim(),method,path,data);
    const ref=await api('GET','/git/ref/heads/main'),head=ref.object.sha;
    const base=await api('GET','/git/commits/'+head);
    const blob=await api('POST','/git/blobs',{content:JSON.stringify(config,null,2)+'\n',encoding:'utf-8'});
    const tree=await api('POST','/git/trees',{base_tree:base.tree.sha,tree:[{path:'face-animations.json',mode:'100644',type:'blob',sha:blob.sha}]});
    const commit=await api('POST','/git/commits',{message:'Ajustar animações faciais pelo Ateliê',tree:tree.sha,parents:[head]});
    await api('PATCH','/git/refs/heads/main',{sha:commit.sha,force:false});
    ui.status.textContent='Enviado! Aguarde o GitHub Pages publicar e o catálogo do jogo atualizar.';
    draft=false;try{localStorage.removeItem(key);}catch{}
   }catch(e){ui.status.textContent='Não publicado: '+e.message;}
   finally{ui.publish.disabled=false;}
  };
  document.querySelector('.gender').addEventListener('click',()=>queueMicrotask(sync));
  section.addEventListener('toggle',()=>{if(!section.open){enabled=false;ui.enabled.checked=false;}});
  ui.publish.disabled=true;sync();
  fetch('face-animations.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(v=>{if(!draft&&v?.version===1)config=core.normalize(v);}).catch(()=>{}).finally(()=>{ready=true;ui.publish.disabled=false;sync();ui.status.textContent=draft?'Rascunho local recuperado.':'Pronto para ajustar.';});
 }
 root.MFFaceEditor={setup,preview};
})(window);
