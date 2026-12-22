"""python body/prepare.py site — site contém os ZIPs já extraídos e verificados."""
from pathlib import Path
import sys,json,hashlib,math
import cv2 as cv
import numpy as np
from PIL import Image
from cuts import CUTS,FABRIC
root=Path(sys.argv[1])
dest=Path(__file__).parent
data=json.loads((root/'catalog.json').read_text())
# Origem local no eixo do traje. A margem acomoda mãos e sapatos abertos.
S=2
Y,X=np.mgrid[:230*S,:260*S]/S
X-=30
def polygon(coords):
    pts=np.asarray(coords,dtype=float).reshape(-1,2)
    mask=np.zeros(X.shape,np.uint8)
    cv.fillPoly(mask,[np.rint((pts+[30,0])*S).astype(np.int32)],1)
    return mask.astype(bool)

def normalized(im,index):
    im.seek(index)
    frame=im.convert('RGBA')
    frame=frame.crop(frame.getbbox())
    w=round(frame.width*S*190/frame.height)
    rgba=np.zeros((*X.shape,4),np.uint8)
    x=(260*S-w)//2
    rgba[10*S:200*S,x:x+w]=np.asarray(frame.resize((w,190*S),Image.Resampling.LANCZOS))
    return rgba

def compact(mask):
    a=mask.astype('uint8')
    n,labels,stats,_=cv.connectedComponentsWithStats(a)
    assert n>1
    return labels==1+np.argmax(stats[1:,4])

def atlas(source,ident,back,walk):
    bbox=Image.open(root/source).convert('RGBA').getbbox()
    spread,stride,left,right,wrist,hem,feet,hip=CUTS[ident][back]
    gif=Image.open(root/walk)
    upper=normalized(gif,spread)
    lower=normalized(gif,stride)
    cx,join,radius=hip
    skirt=ident in ('mxge5qxdg198orn81vw','mwp1521uvao5i7y55tn','mwmg4yca6lpt6lv3eg3')
    jester=ident=='mwp1cdppv1t9m04udye'
    reindeer=ident=='mwp0vdtjjheiszpt00i'
    parts={}
    def cut(name,src,mask,pivot,parent,z,**meta):
        a=compact(mask&(src[:,:,3]>80))
        a=cv.morphologyEx(a.astype('uint8'),cv.MORPH_OPEN,cv.getStructuringElement(cv.MORPH_ELLIPSE,(5,5)))
        if name in ('chest','skirt','handL','handR'):
            a=cv.morphologyEx(a,cv.MORPH_OPEN,cv.getStructuringElement(cv.MORPH_ELLIPSE,(11,11)))
        buf=np.where(a[:,:,None],src,0)
        if name.startswith('hand'):
            # Fechar a área que a saia ocultava, usando a cor interna da luva.
            if back and ident in ('mwmg4yca6lpt6lv3eg3','mwp1521uvao5i7y55tn','mwp1cdppv1t9m04udye'):
                pads={
                  'mwmg4yca6lpt6lv3eg3':[(40,101,17,22),(156,105,19,24)],
                  'mwp1521uvao5i7y55tn':[(41,100,16,17),(157,105,19,23)],
                  'mwp1cdppv1t9m04udye':[(42,96,16,14),(155,106,14,18)]}
                mx,my,rx,ry=pads[ident][int(name=='handR')]
                missing=(((X-mx)/rx)**2+((Y-my)/ry)**2<1)&(a==0)
                buf[missing]=[219,179,129,255]
                a[missing]=1
            # Contorno nas partes antes cobertas pela roupa.
            rim=(a>cv.erode(a,cv.getStructuringElement(cv.MORPH_ELLIPSE,(11,11))))&(Y>pivot[1]+9)
            buf[rim,:3]=np.minimum(buf[rim,:3],[41,24,14])
        if name=='chest':
            # Refazer contorno nas laterais e barra, sem risco transversal no pescoço.
            inner=cv.erode(a,cv.getStructuringElement(cv.MORPH_ELLIPSE,(11,11)))
            rim=(a>inner)&(Y>55)&(Y<edge-3 if reindeer or skirt else True)
            buf[rim,:3]=np.minimum(buf[rim,:3],[43,24,14])
        x,y,w,h=cv.boundingRect(buf[:,:,3])
        assert w and h,(ident,name)
        parts[name]=dict(pivot=pivot,parent=parent,z=z,offset=[x/S-30,y/S],bitmap=buf[y:y+h,x:x+w],**meta)
    core=np.ones(X.shape,bool)
    for i,(side,line) in enumerate([('L',left),('R',right)]):
        pts=list(map(int,line.split()))
        edge=230 if i else -30
        direction=1 if i else -1
        sx,sy=pts[0]+direction*8,pts[1]-5
        wx,wy=wrist[i*2:i*2+2]
        ax,ay=pts[0],pts[1]
        arm=polygon([edge,0,ax+direction*8,ay-16]+pts+[edge,pts[-1]])
        # Manter a cabeça arredondada da manga sob a gola. A interseção
        # pertence às duas peças e não expõe um corte ao girar.
        cap=((X-sx)/13)**2+((Y-sy)/13)**2<1
        core&=(~arm|cap|(Y<sy-12))
        root_cap=((X-sx)/15)**2+((Y-sy)/15)**2<1
        arm=root_cap|(arm&((Y-sy)+(X-sx)*direction>1))
        if jester:
            arm&=Y>28
            core|=Y<31
        if ident=='mwmg4yca6lpt6lv3eg3':
            core|=Y<48
            arm&=Y>34
        if ident=='mwmg4yca6lpt6lv3eg3':
            arm&=Y<139
        if ident=='mwp0vdtjjheiszpt00i' and not i:
            arm|=(Y>101)&(Y<139)&(X<48)
        if not jester and not skirt:
            core&=~((Y>60)&(Y<hem[0]-3)&(abs(X-cx)>49))
        if back and ident=='mwp1521uvao5i7y55tn' and not i:arm&=Y<119
        ex,ey=(sx+wx)/2,(sy+wy)/2
        # O eixo do recorte segue a manga, inclusive com o cotovelo aberto.
        ux,uy=wx-sx,wy-sy
        length=math.hypot(ux,uy)
        along=((X-sx)*ux+(Y-sy)*uy)/length
        angle=math.atan2(-ux,uy)
        rest=direction*(-.28 if not skirt else -.41)
        cut('upper'+side,upper,arm&(along<=length*.5+5),[sx,sy],'chest',1,rest=rest-angle)
        cut('sleeve'+side,upper,arm&(along>=length*.5-5)&(along<=length+6),[ex,ey],'upper'+side,2)
        cut('hand'+side,upper,arm&(along>=length-6),[wx,wy],'sleeve'+side,8,rest=angle-rest)
    # Encontrar a linha escura da barra na vizinhança da curva marcada.
    edge,middle=hem
    half=53 if skirt else 44
    line=middle-(middle-edge)*((X-cx)/half)**2
    if reindeer:
        line=middle-2+X*0
    if not reindeer and not jester:
        dark=(upper[:,:,:3].max(axis=2)<65)&(upper[:,:,3]>100)&core
        contour=np.where(dark&(abs(Y-line)<6),Y,-1).max(axis=0)
        line=np.where(contour>=0,contour+.25,line)
    # A partir da axila só o intervalo contínuo central é tecido do tronco.
    # Remove tiras soltas da manga que tocam a silhueta no ombro.
    opaque=(upper[:,:,3]>80)&core
    for row in range(61*S,151*S):
        xs=np.flatnonzero(~opaque[row])
        origin=(cx+30)*S
        l=xs[xs<origin][-1];r=xs[xs>origin][0]
        core[row,:l]=False
        core[row,r:]=False
    if jester:
        line=140-((X-cx)/40)**2*16 if not back else 141-((X-cx)/40)**2*18
        core&=~((X>124)&(Y>124)&(back==1))
    if reindeer:line=129-((X-cx)/41)**2*13
    if ident=='mwmg4yca6lpt6lv3eg3':
        # Barrado branco separado dos sapatos, inclusive atrás da luva.
        line=161-((X-100)/60)**2*10
        for col in range(130,400):
            rows=np.where((upper[280:328,col,3]>100)&(upper[280:328,col,:3].min(axis=1)>160))[0]
            if len(rows):line[:,col]=(280+rows[-1])/S+2
    # Suavizar somente rebarbas menores que a espessura da costura.
    line=np.broadcast_to(cv.medianBlur(np.uint8(np.clip(line[0],0,220))[None,:],11),Y.shape)
    top=core&(Y<=line)
    top=cv.morphologyEx(top.astype('uint8'),cv.MORPH_OPEN,cv.getStructuringElement(cv.MORPH_ELLIPSE,(15,15)))>0
    if not skirt and not jester:
        # No fim da barra o contorno é contínuo; descartar fragmentos da calça.
        top&=Y<=middle+1
    if ident=='default' and not back:
        top&=~((Y>118)&(X<71))
    if ident=='mxge5qxdg198orn81vw':
        top&=(Y<149)|((upper[:,:,0]>80)&(Y<159))
    belt=80 if skirt else join
    cut('chest',upper,top&(Y<=belt+6),[cx,belt],'hip',5)
    if skirt:cut('skirt',upper,top&(Y>=belt-3),[cx,belt],'hip',6)
    # Um quadril sem cortes retos entre as coxas.
    pelvis=upper.copy()
    pelvis[:,:,:3]=list(bytes.fromhex(FABRIC[ident]))
    pelvis[:,:,3]=255
    cut('hip',pelvis,((X-cx)/(radius*1.86))**2+((Y-join+10)/13)**2<1,[cx,join],None,4)
    for i,side in enumerate(['L','R']):
        xx,yy,deg=feet[i*3:i*3+3]
        sign=1 if i else -1
        theta=math.radians(deg)
        c,s=math.cos(theta),math.sin(theta)
        across=(X-xx)*c+(Y-yy)*s
        height=(X-xx)*s-(Y-yy)*c
        half=(X-(feet[0]+feet[3])/2)*sign>0
        # Deixar o pompom inteiro, inclusive na parte alta do bico.
        shoe=half&(height<4)&(Y>yy-24)
        if skirt and radius<16:shoe&=Y>=max(164,yy-7)
        shoeArt=lower
        if jester:
            # Usar as duas botas intactas do repouso, inclusive o guizo.
            shoeArt=normalized(Image.open(root/source),0)
            xx,yy=([(80,168),(112,169)],[(72,163),(101,172)])[back][i]
            theta=0
            split=86 if back else 96
            shoe=((X-split)*sign>=0)&(Y>=yy-5)
            shoe|=((X-xx)*sign>17)&(Y>=yy-15)
            if back and not i:
                # No repouso de costas a ponta da bota esquerda fica atrás
                # do outro pé. Recuperar o mesmo modelo da bota visível.
                shoeArt=shoeArt[:,::-1].copy()
                xx,yy=98.5,172
                shoe=(X<113)&((Y>=167)|((X<82)&(Y>=157)))
                half=X<113
                split=113
            height=yy-Y
            if not back:
                shoe&=~((across*sign<-11)&(Y<yy-1))
        cut('shoe'+side,shoeArt,shoe,[xx,yy],'shin'+side,3,rest=-theta)
        # Cores e textura da perna vêm da mesma peça, entre barra e bota.
        if jester:
            lower=shoeArt
            across=X-xx
            half=(X-split)*sign>=0
            c,s=1,0
        leg=half&(abs(across)<radius+2)&(height>=0)&(height<=max(17,yy-join))
        # Não levar traços da outra perna ou da luva para o interior da dobra.
        fabric=lower.copy()
        rgb=np.array(list(bytes.fromhex(FABRIC[ident])))
        dist=np.linalg.norm(fabric[:,:,:3].astype(float)-rgb,axis=2)
        bad=(dist>25)|(abs(across)>radius-4)
        if jester or ident=='mwp1521uvao5i7y55tn':
            bad=(abs(across)>radius-2)&(fabric[:,:,:3].max(axis=2)<58)
        elif ident=='mvyt4j8br67s772tuv9' and not i:
            bad=bad&((height>28)|(abs(across)>radius-4))
        fabric[bad,:3]=rgb
        fabric[leg,3]=255
        if jester:
            fabric[:,:,:3]=np.where(((height%10)<4)[:,:,None],[250,226,199],rgb)
        knee=round((yy-join)*.48)
        for name,h0,h1,pivot,parent,z in [
            ('thigh',max(4,knee-6),max(knee+7,yy-join),yy-join,'hip',1),
            ('shin',0,knee+5,knee,'thigh'+side,2)]:
            cut(name+side,fabric,leg&(height>=h0)&(height<h1),[round(xx+s*pivot,2),round(yy-c*pivot,2)],parent,z,rest=-theta)
        sole=parts['shoe'+side]
        sole['depth']=round(float(-height[shoe&(shoeArt[:,:,3]>100)].min()),2)
        sole['x']=cx+sign*(radius+2)
        if skirt and radius<16:sole['x']=cx+sign*16
        if jester:sole['x']=cx+sign*16
        sole['radius']=radius
        sole['color']='#'+FABRIC[ident]
    split=cx
    a=np.zeros((1500,640,4),np.uint8)
    x=y=h=2
    for name,part in parts.items():
        pixels=part.pop('bitmap');ph,pw=pixels.shape[:2]
        if x+pw>638:y+=h+4;x=2;h=0
        a[y:y+ph,x:x+pw]=pixels
        part['rect']=[x,y,pw,ph];x+=pw+4;h=max(h,ph)
    file=dest/(ident+('-back' if back else '-front')+'.webp')
    Image.fromarray(a[:y+h+2]).save(file,lossless=True,method=5)
    return dict(file=file.name,hash=hashlib.sha256(file.read_bytes()).hexdigest(),bounds=bbox,parts=parts,origin=[split,200],unit=S)
def main():
    rigs={};matrix=[]
    for gender,c in data['characters'].items():
        for it in [None,*c['items']['clothes']]:
            id=it['id'] if it else 'default'
            poses=it['animations'] if it else {k:v['body'] for k,v in c['poses'].items()}
            paths={k:v['src'] for k,v in poses.items()}
            if id not in rigs:
                rigs[id]=dict(sources=paths,layouts={},views={s:atlas(paths['idle'+s],id,i,paths["walk"+s]) for i,s in enumerate(['Front','Back'])})
            assert rigs[id]['sources']==paths
            layouts=rigs[id]['layouts'][gender]={}
            for pose,src in paths.items():
                pos=(it or {}).get('individualLayouts',{})
                p=pos.get(pose) or pos.get('back' if pose.endswith('Back') else 'front') or c['individualParts'].get(pose+'_body') or c['positions']['body']
                layouts[pose]=[p['x'],p['y'],p['w']]
                im=Image.open(root/src)
                frames=[]
                for i in range(im.n_frames):
                    im.seek(i)
                    frames.append([im.info.get('duration',0),*im.convert('RGBA').getbbox()])
                matrix.append(dict(gender=gender,id=id,name=it['name'] if it else 'Padrão',pose=pose,src=src,format=im.format,frames=frames))
    (dest/'matrix.json').write_text(json.dumps(matrix,ensure_ascii=False,separators=(',',':')))
    (dest/'rigs.js').write_text('window.MFBodyRigs='+json.dumps(dict(version=1,catalog=data['catalogVersion'],rigs=rigs),separators=(',',':'))+';\n')
if __name__=='__main__':main()
