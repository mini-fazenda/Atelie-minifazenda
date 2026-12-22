/* Mini Fazenda / menu exportado. A compra é decidida pelo jogo, nunca por este iframe. */
(()=>{'use strict';
 const api=()=>window.__mfEditorInternal;
 const categories=['hair','clothes','eyes','eyebrows','mouths','accessories','profileCard'];
 const footer=document.querySelector('.export-footer');
 const originalButtons=footer?.querySelectorAll('button')||[];
 originalButtons.forEach(b=>b.remove());
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Desfazer alterações';cancel.id='mf-discard';
 const total=document.createElement('div');total.id='mf-cost';total.setAttribute('aria-live','polite');total.setAttribute('aria-label','Total da personalização');
 const save=document.createElement('button');save.type='button';save.id='mf-save';save.textContent='Salvar';
 const summary=document.createElement('div');summary.className='mf-price-summary';summary.innerHTML='<div class="mf-price-title">Total</div>';summary.append(total);const counter=document.createElement('div');counter.id='mf-items-count';summary.append(counter);footer?.append(cancel,summary,save);
 let parentOrigin=null,owned=new Set(),unlocked=new Set(),balance=0,miniBalance=0,original=null,busy=false;
 const msg=document.getElementById('msg');
 const state=()=>api()?.get?.();
 const money=v=>Math.max(0,Math.floor(Number(v)||0)).toLocaleString('pt-BR');
 function quote(){
  const v=state(),totals={coins:0,miniGrana:0},items=[],seen=new Set();
  if(!v)return {totals,items,valid:true};
  const c=api()?.catalog?.characters?.[v.gender];
  for(const cat of categories){
   const it=c?.items?.[cat]?.find(x=>x.id===v.selected?.[cat]);
   if(it&&(it.rewardOnly===true||it.unlockable===true)){if(!unlocked.has(it.unlockId||it.id))return {totals,items:[],valid:false,locked:true};continue;}
   if(!it||!it.purchasable||owned.has(it.id)||seen.has(it.id))continue;
   const n=Number(it.price),currency=it.currency===undefined?'coins':it.currency;
   if(!Number.isSafeInteger(n)||n<1||n>1e9||!['coins','miniGrana'].includes(currency))return {totals,items:[],valid:false};
   totals[currency]+=n;if(!Number.isSafeInteger(totals[currency])||totals[currency]>1e9)return {totals,items:[],valid:false};
   items.push({id:it.id,name:it.name,price:n,currency});seen.add(it.id);
  }
  return {totals,items,valid:true};
 }
 function decoratePrices(){
 const characterOption=document.querySelector('#options button[data-k="profileCard"][data-none]');
 if(characterOption&&characterOption.textContent.trim()!=='🧑‍🌾 Personagem')characterOption.textContent='🧑‍🌾 Personagem';
 const c=api()?.catalog?.characters?.[state()?.gender];
 document.querySelectorAll('#options button[data-id]').forEach(b=>{
 const rewardItem=c?.items?.[b.dataset.k]?.find(x=>x.id===b.dataset.id);
 if(rewardItem&&(rewardItem.rewardOnly===true||rewardItem.unlockable===true)){const allowed=unlocked.has(rewardItem.unlockId||rewardItem.id);b.disabled=!allowed;b.title=allowed?'Recompensa conquistada':'Conquiste esta recompensa para desbloquear';let label=b.querySelector('.mf-reward-label');if(!label){label=document.createElement('span');label.className='mf-reward-label';b.append(label);}label.textContent=allowed?'✓ Conquistado':'🔒 Recompensa';b.querySelector('.purchase-price')?.remove();return;}
 const badge=b.querySelector('.purchase-price');if(!badge||badge.dataset.fixed)return;
 const it=c?.items?.[b.dataset.k]?.find(x=>x.id===b.dataset.id);
 if(owned.has(it?.id)){badge.remove();return;}
 if(!it||!it.purchasable||!Number.isSafeInteger(Number(it.price)))return;
 const mini=it.currency==='miniGrana',icon=document.createElement('span'),amount=document.createElement('span');
 icon.className='mf-item-money-icon '+(mini?'mf-icon-mini':'mf-icon-coin');icon.textContent=mini?'MG':'$';
 amount.textContent=money(it.price);amount.className='mf-item-price-value';
 badge.replaceChildren(icon,amount);badge.dataset.fixed='1';
 badge.setAttribute('aria-label',money(it.price)+(mini?' Mini Granas':' moedas'));
 });
 }
 function refresh(){
  msg?.removeAttribute?.('role');
  decoratePrices();
  const q=quote(),enough=q.valid&&q.totals.coins<=balance&&q.totals.miniGrana<=miniBalance;
  total.replaceChildren();
  for(const [icon,amount,label] of [['🪙',q.totals.coins,'moedas'],['💵',q.totals.miniGrana,'Mini Granas']]){
   const line=document.createElement('div');line.className='mf-price-line';
   const ico=document.createElement('span');ico.className='mf-price-icon';ico.textContent=icon;
   const val=document.createElement('strong');val.textContent=money(amount);
   const unit=document.createElement('span');unit.textContent=label;
   line.append(ico,val,unit);total.append(line);
  }
  counter.textContent=q.items.length+' '+(q.items.length===1?'item pago selecionado':'itens pagos selecionados');
  save.disabled=busy||!parentOrigin||!enough;
  save.title=q.locked?'Esta peça precisa ser conquistada':!q.valid?'Preço inválido':!enough?'Saldo insuficiente':q.items.length+' item(ns) novo(s)';
  if(msg)msg.textContent=q.locked?'Esta peça precisa ser conquistada para salvar.':!q.valid?'Preço inválido no catálogo.':!enough?'Saldo insuficiente para uma das moedas.':'Saldo: '+money(balance)+' moedas · '+money(miniBalance)+' Mini Grana.';
 }
 document.getElementById('options')?.addEventListener('click',event=>{const button=event.target.closest?.('button[data-id]'),v=state(),it=api()?.catalog?.characters?.[v?.gender]?.items?.[button?.dataset.k]?.find(x=>x.id===button?.dataset.id);if(it&&(it.rewardOnly===true||it.unlockable===true)&&!unlocked.has(it.unlockId||it.id)){event.preventDefault();event.stopImmediatePropagation();}},true);
 const observer=new MutationObserver(()=>queueMicrotask(refresh));
 if(document.getElementById('options'))observer.observe(document.getElementById('options'),{childList:true,subtree:false});
 if(document.getElementById('genders'))observer.observe(document.getElementById('genders'),{childList:true});
 if(document.getElementById('exportPalettes'))observer.observe(document.getElementById('exportPalettes'),{childList:true});
 const tell=data=>{if(parentOrigin)window.parent.postMessage(data,parentOrigin)};
 cancel.onclick=()=>tell({type:'mf-character-cancel'});
 save.onclick=()=>{const v=state(),q=quote();if(!v||busy||!q.valid||q.totals.coins>balance||q.totals.miniGrana>miniBalance)return;busy=true;refresh();tell({type:'mf-character-save',appearance:v});};
 window.addEventListener('message',event=>{
  if(event.source!==window.parent||!event.data||typeof event.data.type!=='string')return;
  const m=event.data;
  if(m.type==='mf-character-init'){
   if(parentOrigin&&event.origin!==parentOrigin)return;
   parentOrigin=event.origin;unlocked=new Set(Array.isArray(m.unlocked)?m.unlocked.filter(x=>typeof x==='string'):[]);owned=new Set(Array.isArray(m.owned)?m.owned.filter(x=>typeof x==='string'):[]);balance=Math.max(0,Number(m.balance)||0);miniBalance=Math.max(0,Number(m.miniGrana)||0);original=m.appearance||null;
   if(original)api()?.load?.(original);refresh();window.mfCaptureLook?.();
  }else if(event.origin===parentOrigin&&m.type==='mf-character-result'){
   busy=false;if(m.ok){if(msg)msg.textContent='Personagem salvo.';balance=Math.max(0,Number(m.balance)||balance);miniBalance=Math.max(0,Number(m.miniGrana)||0);for(const id of m.owned||[])owned.add(id);refresh();}
   else{refresh();if(msg){msg.textContent=String(m.reason||'Não foi possível salvar.');msg.setAttribute('role','alert');}}
  }
 });
 // MF_BOUTIQUE
 const version=api()?.catalog?.catalogVersion||null;
 window.parent.postMessage({type:'mf-character-ready',catalogVersion:version,boutique:!!window.mfCaptureLook},'*');
 refresh();
})();
