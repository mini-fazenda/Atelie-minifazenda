const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage({viewport:{width:1300,height:850}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.argv[2]||'http://localhost:8145/site/menu.html');
  for(const gender of ['homem','mulher']){
   await page.locator('[data-g="'+gender+'"]').click({timeout:3000});
   await page.locator('[data-tab="clothes"]').click({timeout:3000});
   const cards=page.locator("#options button:not([hidden]) canvas[data-outfit]");
   const count=await page.locator('#options button[data-id]').count();
   assert.ok(count>0);
   assert.equal(await page.locator("#options canvas[data-outfit]").count(),count);
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('#options button:not([hidden]) canvas[data-outfit]')).every(c=>c.getContext('2d').getImageData(152,152,1,1).data[3]>0),null,{timeout:6000});
   const frames=()=>cards.evaluateAll(cs=>cs.map(c=>c.toDataURL()));
   const first=await frames();
   await page.waitForTimeout(510);
   const next=await frames();
   assert.ok(first.every((img,i)=>img!==next[i]));
   assert.equal(await page.locator('#options img[src*=".gif"]').count(),0);
   const button=page.locator('#options button[data-id]:enabled').first();
   const id=await button.getAttribute('data-id');
   await button.click({timeout:3000});
   assert.equal(await page.locator('#options button.selected').getAttribute('data-id'),id);
   console.log(gender,count,'cards animados');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
