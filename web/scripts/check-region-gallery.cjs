// From web, with playwright-core available. Uses only the saved survey files.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
  const b=await chromium.launch({channel:'msedge'});
  try{
    const p=await b.newPage();
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(pathToFileURL('../qa/region/compare.html').href+'#market');
    assert.deepEqual(errors,[]);
    const ids=await p.locator('option').evaluateAll(items=>items.map(it=>it.value));
    assert.equal(new Set(ids).size,20);
    assert.equal(await p.locator('select').inputValue(),'market');
    for(const id of ids){
      await p.selectOption('#places',id);
      assert.ok(p.url().endsWith('#'+id));
      const frames=await p.locator('figure img').evaluateAll(imgs=>
        Promise.all(imgs.map(async img=>{
          await img.decode();
          return [img.getAttribute('src'),img.naturalWidth,img.naturalHeight];
        }))
      );
      assert.deepEqual(frames,['before','after'].map(dir=>[dir+'/'+id+'.jpg',1200,675]));
    }
    await p.click('#next');
    assert.equal(await p.locator('select').inputValue(),ids[0]);
    await p.click('#prev');
    assert.equal(await p.locator('select').inputValue(),ids.at(-1));
    await p.fill('#slider','33');
    assert.equal(await p.locator('#frame').evaluate(el=>el.style.getPropertyValue('--split')),'33%');
    await p.click('#mode');
    assert.ok(await p.locator('#slider').isHidden());
    await p.setViewportSize({width:375,height:740});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.click('#mode');
    const extras=await p.locator('nav a[href$=".jpg"]').evaluateAll(links=>
      Promise.all(links.map(async link=>{
        const img=new Image();
        img.src=link.href;
        await img.decode();
        return [img.naturalWidth,img.naturalHeight];
      }))
    );
    assert.deepEqual(extras,Array.from({length:3},()=>[1200,675]));
    assert.deepEqual(errors,[]);
    console.log('20 paired frames and three extra views, deep links, navigation, split slider and 375px layout passed');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
