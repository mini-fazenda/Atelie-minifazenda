const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>readFileSync(path.resolve(__dirname,'..',file));
const env={window:{}};
vm.runInNewContext(String(read('body/rigs.js')),env);
const db=env.window.MFBodyRigs;
const rows=JSON.parse(read('body/matrix.json'));
test('quatro poses por combinação, com fonte original e vista correta',()=>{
 const groups=new Map();
 for(const {id,gender,src,pose,frames,format} of rows){
  const rig=db.rigs[id],key=gender+'/'+id;
  assert.equal(src,rig.sources[pose]);
  assert.ok(rig.layouts[gender][pose][2]>0);
  assert.ok(frames.length&&['PNG','GIF','WEBP'].includes(format));
  if(!groups.has(key))groups.set(key,new Set());
  groups.get(key).add(pose);
 }
 assert.ok(groups.size>=17);
 for(const poses of groups.values())assert.deepEqual([...poses].sort(),['idleBack','idleFront','walkBack','walkFront']);
});
test('integridade, pivôs e hierarquia das duas vistas',()=>{
 for(const rig of Object.values(db.rigs))for(const dir of ['Front','Back']){
  const {parts,file,hash}=rig.views[dir];
  const data=read('body/'+file);
  assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(require('node:crypto').createHash('sha256').update(data).digest('hex'),hash);
  for(const [name,p] of Object.entries(parts)){
   const seen=new Set([name]);
   for(let n=p.parent;n;n=parts[n].parent){assert.ok(parts[n]&&!seen.has(n));seen.add(n)}
   assert.ok(p.pivot.every(Number.isFinite)&&p.rect.every(x=>x>0)&&seen.has('hip'));
  }
  for(const side of ['L','R'])for(const part of ['thigh','shin','shoe','upper','sleeve','hand'])assert.ok(parts[part+side]);
 }
});
test('exportador mantém hashes e bloqueia substituição silenciosa de uma fonte',async()=>{
 const html=String(read('index.html'));
 const code=html.slice(html.indexOf('async function mfBodyFiles'),html.indexOf('async function mfPrepareForPages'));
 const bundle=new Function('window','location','fetch','mfHash',code+';return mfBodyFiles')(env.window,{href:'http://localhost/'},async u=>({ok:true,arrayBuffer:()=>read(u.pathname.slice(1))}),b=>require('node:crypto').createHash('sha256').update(b).digest('hex'));
 const project={characters:{}},files=new Map();
 for(const row of rows){
  const c=project.characters[row.gender]??={poses:{},items:{clothes:[]}};
  if(row.id==='default')c.poses[row.pose]={body:{src:row.src}};
  else{
   let it=c.items.clothes.find(v=>v.id===row.id);
   if(!it)c.items.clothes.push(it={id:row.id,animations:{}});
   it.animations[row.pose]={src:row.src};
  }
 }
 await bundle(project,files);
 assert.equal(files.size,2+Object.keys(db.rigs).length*2);
 project.characters.homem.items.clothes[0].animations.walkFront.src='outra.gif';
 await assert.rejects(bundle(project,files),/desatualizados/);
});
