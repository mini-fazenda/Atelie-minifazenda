"""Instala sobre o site dos ZIPs validados. Não modifica os arquivos históricos."""
import season
import base64,gzip,hashlib,json,re,sys
from pathlib import Path

def digest(b):
    return hashlib.sha256(b).hexdigest()

def encode(obj):
    return json.dumps(obj,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c')

def shop_cards(html, script):
    # O menu publicado e o modelo de exportação do editor usam a mesma loja.
    html=html.replace("let activeCategory='hair'","let activeCategory='clothes'").replace("p=S.initialPose||'idleFront'","p='idleFront'")
    start='// MF_SHOP_CARDS_START'
    script=start+'\n'+script+'\n// MF_SHOP_CARDS_END\n'
    if 'function bindOutfitCards(' in html:
        marker=start if start in html else '// Compartilha as texturas com o personagem'
        left=html.index(marker)
        right=html.index('function ui(){',left)
        return (html[:left]+script+html[right:]).replace('data-outfit width="152" height="152"','data-outfit width="304" height="304"')
    image = """<img src="'+(assetSource(it.views?.front)||it.src||assetSource(it.views?.back)||'')+'" alt="">"""
    canvas = '<canvas data-outfit width="304" height="304" aria-hidden="true"></canvas>'
    anchor = 'function ui(){'
    frame = 'requestAnimationFrame(draw);if(t-last<35)return;last=t;'
    bind = "document.querySelector('#msg').textContent='Itens pagos selecionados: '"
    for token in (image,anchor,frame,bind):
        assert html.count(token)==1, token
    return (html
            .replace(image, "'+(k==='clothes'?'"+canvas+"':'"+image+"')+'")
            .replace(anchor,script+'\n'+anchor)
            .replace(bind,'bindOutfitCards(a,g);'+bind)
            .replace(frame,frame+'drawOutfitCards(t);')
            .replace('.opts img{','.opts :is(img,canvas[data-outfit]){'))

def publish(site):
    body=Path(__file__).parent
    cat=json.loads((site/'catalog.json').read_text())
    menu=(site/'menu.html').read_text()
    editor=(body.parent/'index.html').read_text()
    packed=re.search(r'(<script type="application/json" id="data">)(.*?)(</script>)',menu,re.S)
    pack=json.loads(packed[2])
    old=cat['catalogVersion']
    assert pack['project']['catalogVersion']==old
    db=json.loads((body/'rigs.js').read_text().split('=',1)[1].strip().rstrip(';'))
    assert db['version']==1
    files={'body/rigs.js':None,'body/renderer.js':None}
    paths=season.install(site,body,cat,db)
    count=0
    for gender,c in cat['characters'].items():
        for it in [None,*c['items']['clothes']]:
            ident=it['id'] if it else 'default'
            rig=db['rigs'][ident]
            assert gender in rig['layouts']
            for pose in ['idleFront','idleBack','walkFront','walkBack']:
                path=(it['animations'][pose] if it else c['poses'][pose]['body'])['src']
                assert path==rig['sources'][pose] and (site/path).is_file(),(gender,ident,pose)
                count+=1
            (it or c)['bodyRig']={'version':1,'id':ident}
            for v in rig['views'].values():
                assert re.fullmatch('[a-z0-9]+-(front|back).webp',v['file'])
                files['body/'+v['file']]=v['hash']
                for part in v['parts'].values():
                    assert len(part['pivot'])==2 and (not part['parent'] or part['parent'] in v['parts'])
    (site/'body').mkdir(exist_ok=True)
    for path,expected in files.items():
        raw=paths.get(path,body.parent/path).read_bytes()
        if path=='body/rigs.js':raw=('window.MFBodyRigs='+encode(db)+';').encode()
        assert not expected or digest(raw)==expected,path
        (site/path).write_bytes(raw)
        files[path]=digest(raw)
    cards=(body/'cards.js').read_text()
    editor=season.edit_admin(season.edit_shop(shop_cards(editor,cards)))
    # O exportador incorpora a ponte pronta, inclusive os recursos visuais.
    css=(body/'boutique.css').read_text()
    for token, path in [('FIELD', 'grama.webp'),('LILITA','Lilita.ttf')]:
        css=css.replace('@@'+token+'@@',base64.b64encode((body/path).read_bytes()).decode())
    js=(body/'boutique.js').read_text().replace('/*STYLE*/null',json.dumps(css))
    bridge=site/'menu-bridge.js'
    source=bridge.read_text()
    assert source.count('// MF_BOUTIQUE')==1
    source=source.replace('if(original)api()?.load?.(original);refresh();', 'window.mfUnlocked=unlocked;api()?.load?.(original);refresh();')
    assert 'window.mfUnlocked' in source
    bridge.write_text(source.replace('// MF_BOUTIQUE',js))
    (site/'Lilita-OFL.txt').write_bytes((body/'Lilita-OFL.txt').read_bytes())
    metadata={'version':1,'season':digest((site/'velho-oeste.json').read_bytes()),'hashes':files,'cards':digest(cards.encode()),'menu':digest(bridge.read_bytes())}
    if cat.get('bodyArt')!=metadata:
        cat['bodyArt']=metadata
        cat['catalogVersion']=digest(encode(cat).encode())[:16]
    version=cat['catalogVersion']
    pack['project'].update(cat)
    menu=menu[:packed.start(2)]+encode(pack)+menu[packed.end(2):]
    menu=shop_cards(menu,cards)
    if 'MF_BODY_PREVIEW_BEGIN' not in menu:
        block=re.search('  // MF_BODY_PREVIEW_BEGIN.*?// MF_BODY_PREVIEW_END',editor,re.S)[0]
        anchor="  if(!i){i=document.createElement('img');i.alt=key;"
        assert menu.count(anchor)==1
        menu=menu.replace(anchor,block+'\n'+anchor)
        menu=menu.replace('<main class="box">','<script src="body/rigs.js?v=1"></script><script src="body/renderer.js?v=1"></script><main class="box">')
    menu=season.edit_shop(menu)
    assert 'body/renderer.js' in menu
    menu=menu.replace('menu-bridge.js?v='+old,'menu-bridge.js?v='+version)
    project=base64.b64encode(gzip.compress(encode(cat).encode(),mtime=0)).decode()
    editor,n=re.subn('name="mf-project-gzip" content="[^"]+"','name="mf-project-gzip" content="'+project+'"',editor)
    assert n==1
    for path,content in [('index.html',editor),('menu.html',menu)]:
        for key in ['rigs','renderer']:
            content=re.sub(r'body/'+key+r'\.js\?v=[a-z0-9]+','body/'+key+'.js?v='+version,content)
        (site/path).write_text(content)
    (site/'catalog.json').write_text(encode(cat))
    release=json.loads((site/'release.json').read_text())
    release['version']=version
    (site/'release.json').write_text(encode(release))
    manifest=json.loads((site/'manifest.json').read_text())
    manifest['version']=version
    manifest['files']=[dict(name=f.relative_to(site).as_posix(),size=f.stat().st_size,sha256=digest(f.read_bytes()))
                       for f in sorted(site.rglob('*')) if f.is_file() and f.name!='manifest.json']
    (site/'manifest.json').write_text(encode(manifest))
    print(version,count,'poses',len(files)-2,'pranchas')
    # Prévia avulsa, sem alterar a vitrine ou o manifesto consumido pelo jogo.
    reserved=body.parent/'reservados'/'velho-oeste-2027'
    items=json.loads((reserved/'colecao.json').read_text())['items']
    rigs=json.loads((reserved/'rigs.json').read_text())
    heads=json.loads((body/'preview-heads.json').read_text())
    assert len(items)==8 and all(i['hidden'] and i['locked'] and not i['purchasable'] for i in items)
    dest=site/'preview-oeste'
    (dest/'acessorios').mkdir(parents=True,exist_ok=True)
    for folder, pattern, target in [(reserved/'body','*.webp',dest),(reserved/'acessorios','*.webp',dest/'acessorios'),(body,'vo*.webp',dest),(body,'Lilita.ttf',dest),(body,'renderer.js',dest)]:
        for src in folder.glob(pattern):
            (target/src.name).write_bytes(src.read_bytes())
    (dest/'data.js').write_text('window.MFBodyRigs='+encode(rigs)+';const pieces='+encode(items)+',heads='+encode(heads)+';')
    (site/'menu-preview.html').write_bytes((body/'menu-preview.html').read_bytes())
    # Provador premium isolado, sem incluir recompensas no catálogo ativo.
    premium=body.parent/'reservados'/'premium'
    pieces=json.loads((premium/'colecao.json').read_text())['items']
    assert len(pieces)==13 and all(x['hidden'] and x['locked'] and not x['purchasable'] for x in pieces)
    dest=site/'preview-premium'
    (dest/'acessorios').mkdir(parents=True,exist_ok=True)
    for folder in ('body','thumbs','acessorios','cabelos'):
        if folder=='cabelos': (dest/folder).mkdir(exist_ok=True)
        for src in (premium/folder).glob('*.webp'):
            target=dest/folder if folder in ('acessorios','cabelos') else dest
            (target/src.name).write_bytes(src.read_bytes())
    for name in ('Lilita.ttf','renderer.js'):
        (dest/name).write_bytes((body/name).read_bytes())
    db=json.loads((premium/'rigs.json').read_text())
    (dest/'data.js').write_text('window.MFBodyRigs='+encode(db)+';const pieces='+encode(pieces)+',heads='+encode(heads)+';')
    (site/'menu-premium.html').write_bytes((body/'menu-premium.html').read_bytes())
if __name__=='__main__':publish(Path(sys.argv[1]))
