"""python body/prepare.py site — site contém os ZIPs já extraídos e verificados."""
from pathlib import Path
import sys,json,hashlib,math
import cv2 as cv
import numpy as np
from PIL import Image
from cuts import CUTS
root=Path(sys.argv[1])
dest=Path(__file__).parent
data=json.loads((root/'catalog.json').read_text())
S=2
Y,X=np.mgrid[:220*S,:200*S]/S
def polygon(coords):
    mask=np.zeros(X.shape,np.uint8)
    cv.fillPoly(mask,[np.rint(np.array(coords).reshape(-1,2)*S).astype(np.int32)],1)
    return mask.astype(bool)
def atlas(source,ident,back):
    im=Image.open(root/source).convert('RGBA')
    bbox=im.getbbox()
    im=im.crop(bbox)
    w=round(im.width*S*190/im.height)
    rgba=np.zeros((*X.shape,4),np.uint8)
    x=(200*S-w)//2
    rgba[10*S:200*S,x:x+w]=np.asarray(im.resize((w,190*S),Image.Resampling.LANCZOS))
    valid=rgba[:,:,3]>8
    left,right,wl,wr,hem,crotch,al,ar,xl,xr,skirt=CUTS[ident][back]
    parts={}
    def cut(name,mask,pivot,parent,z,extra=None):
        a=mask&valid
        # Remover pontas de contorno que pertencem à camada vizinha.
        radius=3 if name.startswith(('thigh','shin','hip')) else 5
        opened=cv.morphologyEx(a.astype('uint8'),cv.MORPH_OPEN,cv.getStructuringElement(cv.MORPH_ELLIPSE,(radius*2+1,)*2))
        n,labels,stats,_=cv.connectedComponentsWithStats(opened)
        if n>1:
            a=(stats[:,4][labels]>max(stats[1:,4])*.09)&(labels>0)
        buf=np.where(a[:,:,None],rgba,0)
        # Completar o interior da articulação com a cor da própria peça.
        if extra is not None:
            inside=cv.erode(a.astype('uint8'),np.ones((9,9),np.uint8))>0
            if not inside.any(): inside=a
            assert inside.any(),(ident,name)
            _,idx=cv.distanceTransformWithLabels((~inside).astype('uint8'),cv.DIST_L2,5,labelType=cv.DIST_LABEL_PIXEL)
            patch=extra&~a
            buf[patch]=rgba[inside][idx[patch]-1]
            if name=='skirt':
                # Estender o tecido horizontalmente atrás da mão.
                yy,xx=np.where(patch)
                buf[yy,xx]=rgba[yy,np.clip((xx*.55+S*45).astype(int),0,rgba.shape[1]-1)]
            if name.startswith('hand'):
                colors=rgba[inside]
                light=colors[colors[:,0]>100]
                if light.size:buf[patch]=np.median(light,axis=0)
        # Contorno interno nas bordas que ficam visíveis durante a passada.
        solid=(buf[:,:,3]>80).astype('uint8')
        border=(solid-cv.erode(solid,cv.getStructuringElement(cv.MORPH_ELLIPSE,(9,9))))>0
        if name=='skirt':border&=(Y>hem+7)&(Y<line-7)
        elif name.startswith('hand'):border&=Y>pivot[1]+6
        elif name.startswith('shoe'):border&=Y>pivot[1]+3
        elif name.startswith('upper'):border&=(Y>pivot[1]+5)&(Y<elbow-2)
        elif name.startswith('sleeve'):border&=(Y>elbow+2)&(Y<wrist-2)
        elif name.startswith('shin'):border&=(Y>pivot[1]+2)&(Y<ank-2)
        elif name.startswith('thigh'):border&=(Y>pivot[1]+7)&(Y<knee-2)
        elif name=='chest':border&=(Y>48)&(Y<waist-6)
        else:border[:]=False
        buf[border,:3]=np.minimum(buf[border,:3],[42,30,24])
        x,y,w,h=cv.boundingRect(buf[:,:,3])
        assert w and h
        parts[name]=dict(pivot=pivot,parent=parent,z=z,offset=[x/S,y/S],bitmap=buf[y:y+h,x:x+w])
    core=np.ones(X.shape,bool)
    for side,line,wrist in [('L',left,wl),('R',right,wr)]:
        pts=list(map(int,line.split()))
        edge=0 if side=='L' else 200
        sx=pts[0]+(-5 if edge==0 else 5)
        arm=polygon([edge,18,pts[0],pts[1]-6]+pts+[edge,pts[-1]])
        arm&=Y<pts[-1]-2
        core&=~arm
        elbow=round((wrist+36)*.5)
        def middle(y):
            xs=X[(Y==y)&arm&valid]
            return round((xs.min()+xs.max())/2) if xs.size else sx
        ex=middle(elbow);wx=middle(wrist)
        cap=((X-sx)/13)**2+((Y-pts[1]-6)/14)**2<1
        cut('upper'+side,arm&(Y<=elbow+4),[sx,pts[1]],'chest',6,cap)
        cut('sleeve'+side,arm&(Y>=elbow-3)&(Y<=wrist+3),[ex,elbow],'upper'+side,7)
        hand=arm&(Y>=wrist-3)
        far=side=='L'
        mid=wx+(-2 if far else 1)
        end=min(pts[-1]-3,float(Y[hand&valid].max()))
        reach=(end-wrist)*.47
        mitten=((X-mid)/(16 if far else 17))**2+((Y-wrist-reach)/reach)**2<1
        cut('hand'+side,hand&(abs(X-mid)<25),[wx,wrist],'sleeve'+side,8,mitten)
    waist=hem+7-0.004*(X-100)**2
    if skirt: waist=hem+1-0.002*(X-100)**2
    torso=core&(Y<=waist)
    cut('chest',torso,[99,hem],'hip',4, (Y>=24)&(Y<waist-2)&(abs(X-99)<np.minimum(41,32+(Y-24)*.22)))
    lower=core&~torso
    if not skirt:
        lower&=(Y>=hem+3)&((abs(X-(xl+xr)/2)<39)|(Y>min(al,ar)-5))
    else:
        lower&=Y>hem-4
    if skirt:
        line=skirt+5-.003*(X-100)**2
        halfWidth=30+(.36 if skirt>140 else .25)*(Y-hem)
        cut('skirt',lower&(Y<=line+1),[99,hem],'hip',5,(Y>=hem)&(Y<=line-6)&(abs(X-99)<halfWidth))
        lower&=(Y>line)&(abs(X-(xl+xr)/2)<39)
    split=(xl+xr)/2
    join=max(skirt+6,min(crotch-4,min(al,ar)-6))
    cut('hip',lower&(Y<=join+3)&(abs(X-split)<34),[split,join],None,3,(abs(X-split)<31)&(Y>=join-17)&(Y<=join))
    for side,xx,ank,half in [('L',xl,al,X<split),('R',xr,ar,X>=split)]:
        hx=round(xx*.74+split*.26)
        knee=round((join+ank)/2)
        leg=lower&half&((abs(X-xx)<20)|(Y>=ank-3))
        if ident=='mwp1cdppv1t9m04udye':
            leg|=core&half&(Y>ank-12)&(abs(X-xx)>16)
            ank-=8
        radius=min(15,max(10,abs(xx-split)*.92))
        def joint(y,r):
            return ((X-xx)/r)**2+((Y-y)/min(9,r))**2<=1
        cut('thigh'+side,leg&(Y>=join-7)&(Y<=knee+4),[hx,join-4],'hip',2,joint(join,radius))
        cut('shin'+side,leg&(Y>=knee-6)&(Y<=ank+4),[xx,knee],'thigh'+side,1,joint(knee,radius))
        cut('shoe'+side,leg&(Y>=ank-2),[xx,ank],'shin'+side,0,joint(ank,radius)|(((X-xx)/14)**2+((Y-ank-9)/10)**2<1))
    a=np.zeros((1024,640,4),np.uint8)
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
                rigs[id]=dict(sources=paths,layouts={},views={s:atlas(paths['idle'+s],id,i) for i,s in enumerate(['Front','Back'])})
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
