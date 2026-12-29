"""Integra os dois lotes do Velho Oeste no catálogo usado pelo editor e pela loja."""
import copy, hashlib, json

# Peças do lote que saíram do passe e são vendidas na loja (preço em Grana Verde).
LOJA={'jademaia':4}
# Vêm junto com a roupa comprada, sem cobrança própria.
CONJUNTO={'jademaiacab':'jademaia','vonoite':'jademaia'}

def install(site,body,cat,db):
    rewards={}
    paths={}
    def asset(file):
        contents=file.read_bytes()
        path='assets/'+hashlib.sha256(contents).hexdigest()[:24]+'.webp'
        (site/path).write_bytes(contents)
        return path
    for batch in ['velho-oeste-2027','premium']:
        root=body.parent/'reservados'/batch
        rigs=json.loads((root/'rigs.json').read_text())['rigs']
        for it in json.loads((root/'colecao.json').read_text())['items']:
            key,category=it['id'],it['category']
            assert it['rewardOnly'] and it['hidden'] and not it['purchasable']
            it.update(price=0,season='velho-oeste-2027',unlockId=it.get('requiresOutfit',key))
            if key in LOJA:
                it.update(rewardOnly=False,hidden=False,locked=False,purchasable=True,currency='miniGrana',price=LOJA[key])
                del it['unlockId']
            elif key in CONJUNTO:
                it.update(unlockId=CONJUNTO[key],bundle=CONJUNTO[key])
            elif not it.get('requiresOutfit'):
                assert key not in rewards
                rewards[key]=dict(type='roupa',id=key,name=it['name'])
            if category=='clothes':
                rig=rigs[key]
                db['rigs'][key]=rig
                rig['scaleX']=it.get('scaleX',1)
                for view in rig['views'].values():
                    paths['body/'+view['file']]=root/'body'/view['file']
                thumb=asset(root/'thumbs'/(key+'.webp') if batch=='premium' else body/(key+'.webp'))
                it['views']={'front':dict(src=thumb,name=it['name'])}
                it['src']=thumb
                # A pose de referência nunca substitui a prancha articulada.
                for pose,v in it['animations'].items():
                    if not (site/v['src']).is_file():
                        v['src']=cat['characters']['homem']['poses'][pose]['body']['src']
                    rig['sources'][pose]=v['src']
            else:
                for side,v in it['views'].items():
                    file=root/v['src']
                    if 'blink' in v:
                        file=body/'pegrande-blink.webp'
                        del v['blink']
                    v['src']=asset(file)
                    it['individualLayouts'][side]['z']=300 if category=='hair' else 400
                it['src']=it['views']['front']['src']
            for gender,c in cat['characters'].items():
                if it['audience'] not in [gender,'ambos']:continue
                arr=c['items'][category]
                prior=next((old for old in arr if old['id']==key),None)
                if prior:
                    if prior.get('individualLayouts'):it2=dict(it,individualLayouts=prior['individualLayouts'])
                    else:it2=it
                    arr[arr.index(prior)]=copy.deepcopy(it2)
                else:arr.append(copy.deepcopy(it))
    assert len(rewards)==17
    (site/'velho-oeste.json').write_text(json.dumps(list(rewards.values()),ensure_ascii=False,indent=2))
    return paths

def edit_admin(html):
    if 'mfSeasonCode' in html:return html
    html=html.replace('<h2>Pequenos detalhes</h2>', '''<h2>Pequenos detalhes</h2>
<details class="slot" id="passe-oeste"><summary>Velho Oeste · 17 códigos do passe</summary>
<p>Use o ID da peça na recompensa do tipo roupa. O código pegrande libera o conjunto inteiro.</p>
<a href="velho-oeste.json" download>Baixar todos os códigos em JSON</a>
<div id="mf-codes"></div></details>
<style>.purchase-form select,.item select{min-width:0;max-width:100%}#mf-codes{display:grid;gap:5px;margin-top:12px;max-height:320px;overflow:auto}#mf-codes div{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px;border-bottom:1px solid var(--line)}#mf-codes button{padding:6px 9px;font-size:12px}#mf-codes code{user-select:all}</style>''')
    html=html.replace("function renderItems(cat){",  """function mfCodes(){
 const list=document.getElementById('mf-codes');
 if(!list)return;
 const seen=new Set();list.replaceChildren();
 for(const c of Object.values(state.characters))for(const items of Object.values(c.items))for(const it of items){
  if(!it.season||it.requiresOutfit||it.bundle||!it.rewardOnly||seen.has(it.id))continue;
  seen.add(it.id);
  const row=document.createElement('div'),name=document.createElement('span'),id=document.createElement('code'),copy=document.createElement('button');
  name.textContent=it.name;id.textContent=it.unlockId;name.append(document.createElement('br'),id);
  const json=JSON.stringify({type:'roupa',id:it.unlockId,name:it.name});
  copy.type='button';copy.textContent='Copiar JSON';copy.onclick=async()=>{try{await navigator.clipboard.writeText(json);copy.textContent='Copiado ✓'}catch{prompt('Recompensa',json)}};
  row.append(name,copy);list.append(row);
 }
}
function mfSeasonCode(it,card){
 if(!it.season||!it.rewardOnly)return;
 const id=it.unlockId||it.id;
 const row=document.createElement('button');
 row.type='button';row.className='secondary';row.textContent='Copiar ID do passe';
 row.onclick=async()=>{try{await navigator.clipboard.writeText(id);row.textContent='Copiado ✓'}catch{prompt('ID do passe',id)}};
 card.append(row);
}
function renderItems(cat){""")
    html=html.replace("mfPurchaseEditor(cat,it,card);","mfPurchaseEditor(cat,it,card);mfSeasonCode(it,card);")
    html=html.replace("it.unlockId=it.id;","it.unlockId=it.bundle||it.requiresOutfit||it.id;")
    html=html.replace("char().selected.clothes=id;","char().selected.clothes=id;MFBody.pair(char().selected,'clothes');")
    html=html.replace("char().selected[cat]=it.id;await persist();renderItems(cat);","char().selected[cat]=it.id;MFBody.pair(char().selected,cat);await persist();refresh();")
    html=html.replace("char().selected[cat]=null;await persist();renderItems(cat);","char().selected[cat]=null;MFBody.pair(char().selected,cat);await persist();refresh();")
    html=html.replace("function sourceForLayer(k){","function sourceForLayer(k){if(MFBody.covered(char().selected,k))return null;")
    html=html.replace("facial=window.MFFaceEditor?.preview", "facial=original&&window.MFFaceEditor?.preview")
    html=html.replace("target=facial?null:layerColor","target=facial||c.selected.hair==='pegrandecab'?null:layerColor")
    html=html.replace("im.src=itemForPose(cat,it,pose)||","im.src=it.season&&cat==='clothes'?it.src:itemForPose(cat,it,pose)||")
    html=html.replace("function refresh(){document.querySelectorAll('[data-gender]')","function refresh(){mfCodes();MFBody.pair(char().selected,'clothes');document.querySelectorAll('[data-gender]')")
    return html

def edit_shop(html):
    if 'MFBody.visibleReward' in html:return html
    html=html.replace("(a.items[k]||[]).map(it=>'<button data-k=", "(a.items[k]||[]).filter(it=>MFBody.visibleReward(it)).map(it=>'<button data-k=")
    html=html.replace('sel[b.dataset.k]=b.dataset.id;ui()', 'sel[b.dataset.k]=b.dataset.id;MFBody.pair(sel,b.dataset.k);ui()')
    html=html.replace('sel[b.dataset.k]=null;ui()', 'sel[b.dataset.k]=null;MFBody.pair(sel,b.dataset.k);ui()')
    html=html.replace("layer(src,posePosition(k),","layer(MFBody.covered(sel,k)?null:src,posePosition(k),")
    html=html.replace("const target=layerColor(key,a,", "const target=sel.hair==='pegrandecab'?null:layerColor(key,a,")
    html=html.replace('function ui(){document.querySelector', "function ui(){MFBody.pair(sel,'clothes');document.querySelector")
    html=html.replace("load:v=>{if(!v||!S.characters[v.gender])return;", "load:v=>{if(!v||!S.characters[v.gender]){ui();return;}")
    assert 'MFBody.visibleReward' in html and 'MFBody.covered(sel,k)' in html
    return html
