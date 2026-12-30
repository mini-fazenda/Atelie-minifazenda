const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try {
    const page = await browser.newPage({viewport:{width:1400,height:860}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(7000);
    const site = process.argv[2] || 'http://localhost:8145/site/';
    await page.goto(site);
    await page.waitForSelector('#mf-collection-codes code',{state:'attached'});
    assert.equal(await page.locator('#mf-codes code').count(),17);
    const ids = await page.locator('#mf-collection-codes code').allTextContents();
    assert.deepEqual(ids.sort(),['oeste10-noite','oeste10-procurado','oeste10-rosa']);
    const codes = await (await page.request.get(new URL('colecao-oeste10.json',site).href)).json();
    assert.deepEqual(codes.appearanceOwned,['oeste10-noite','oeste10-rosa']);
    assert.equal(codes.profileCard,'oeste10-procurado');
    for (const [gender,name,id] of [['homem','Corvo da Noite','noite'],['mulher','Rosa da Serra','rosa']]) {
      await page.locator('[data-gender="'+gender+'"]').first().evaluate(b=>b.click());
      for (const [category,title] of [['clothes',name],['profileCard','Procurado']]) {
        const row = page.locator('#items-'+category+' .item').filter({hasText:title});
        await row.getByText('Usar',{exact:true}).evaluate(b=>b.click());
        await row.getByText('Selecionado',{exact:true}).waitFor({state:'attached'});
        assert.equal(await row.count(),1);
        assert.ok(await row.locator('img').first().evaluate(img=>img.naturalWidth>0));
        assert.ok((await row.textContent()).includes('oeste10-'+(category==='clothes'?id:'procurado')));
        assert.ok((await page.locator('#items-accessories .item.selected').textContent()).includes(name));
      }
    }
    await page.goto(new URL('menu.html',site).href);
    await page.locator('[data-tab="clothes"]').first().click();
    assert.equal(await page.locator('#options [data-id^="oeste10-"]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Coleção 1.0 • ambos os trajes, chapéus, card, códigos e vitrine fechada');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
