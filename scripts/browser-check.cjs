const {chromium}=require('playwright')
const {apps,devices}=require('./catalog.cjs')
const assert=require('node:assert/strict')
const base=process.env.REVIEW_URL || 'http://127.0.0.1:8274'
const diagnostics=[]
const shots=process.env.REVIEW_DIR
async function main() {
  const browser=await chromium.launch({channel:'chrome'})
  try {
    for (const width of [320,390,1366]) {
      for(const slug of ['',...apps.map(a=>a.slug),'guides/mica/extract-color-palette/','guides/mica/mcp-connect/','guides/lathe/play-local-music/','support.html']) {
        const a=apps.find(app=>app.slug===slug)
        const mobile=width<500
        const p=await browser.newPage({viewport:{width,height:mobile?844:930},isMobile:mobile,deviceScaleFactor:mobile?2:1,reducedMotion:'reduce'})
        await p.addInitScript(()=>addEventListener('portfolio:metric',e=>{
          if(e.detail.event==='view') window.viewedApp=e.detail.app
        }))
        p.on('pageerror',err=>diagnostics.push(err.message))
        p.on('response',r=>{if(r.status()>=400) diagnostics.push(r.url())})
        await p.goto(base+(a?a.url:'/'+slug),{waitUntil:'networkidle'})
        if(a||!slug) assert.equal(await p.evaluate(()=>window.viewedApp),slug)
        const v=await p.evaluate(()=>[document.documentElement.scrollWidth,performance.getEntriesByType('resource').reduce((s,r)=>s+r.encodedBodySize,0),document.querySelectorAll('h1').length,document.querySelectorAll('a.download').length])
        console.log(width,slug||'home',...v)
        if(v[0]>width+1||v[1]>2e6||v[2]!==1) diagnostics.push([width,slug,v])
        if(shots) await p.screenshot({path:shots+'/'+width+'-'+(slug.replaceAll('/','_')||'home')+'.jpg',scale:'css',quality:84})
        if(a) {
          assert.equal(v[3],a.preview?0:2)
          if (!a.preview) {
            const events=await p.evaluate(()=>{
              const events=[]
              addEventListener('portfolio:metric',e=>events.push(e.detail))
              const btn=document.querySelector('.download')
              btn.onclick=e=>e.preventDefault()
              btn.click()
              return events
            })
            assert.equal(events[0].app,slug)
          }
          if(a.sets.length>1) for(const {platform} of a.sets) {
            await p.locator('[aria-controls="gallery-'+platform+'"]').click()
            assert(await p.locator('#gallery-'+platform).isVisible())
          }
        } else if(!slug) {
          assert.equal(await p.locator('.browse-links, [href="/apps/hordes-of-chaos/"]').count(),0)
          assert(!/Try a project|Apps in development|Hordes of Chaos/i.test(await p.locator('body').textContent()))
          const appTab = p.getByRole('tab', {name:'Apps',exact:true})
          const gameTab = p.getByRole('tab', {name:'Games',exact:true})
          assert.equal(await appTab.getAttribute('aria-selected'),'true')
          assert.equal(await p.locator('#apps-panel .tile:visible').count(),apps.filter(a=>a.kind==='app'&&!a.preview).length)
          const stickerTab = p.getByRole('tab',{name:'Stickers',exact:true})
          await stickerTab.click()
          assert.equal(await p.locator('#stickers article:visible').count(),2)
          assert.equal(new URL(p.url()).hash,'#stickers')
          await p.locator('.wufii-play').click()
          await p.locator('[data-animation]').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
          await p.locator('.wufii-play').click()
          await gameTab.click()
          assert.equal(await gameTab.getAttribute('aria-selected'),'true')
          assert.equal(new URL(p.url()).hash,'#games')
          assert.equal(await p.locator('#apps-panel .tile:visible').count(),0)
          const games = apps.filter(a=>a.kind==='game'&&!a.unlisted)
          assert.deepEqual((await p.locator('#games .tile:visible h3').allTextContents()).sort(), games.map(a=>a.name).sort())
          assert.equal(await p.locator('#games .download:visible').count(),games.filter(a=>!a.preview).length)
          await p.locator('.catalog-tabs').evaluate(e=>e.scrollIntoView({behavior:'instant'}))
          await p.locator('#games .art img').evaluateAll(images=>Promise.all(images.map(img=>{
            img.loading='eager'
            return img.decode()
          })))
          assert(await p.locator('#games .game-cover img').evaluateAll(images=>images.every(img=>
            Math.abs(img.width/img.height-img.naturalWidth/img.naturalHeight)<0.03)))
          if(shots) await p.screenshot({path:shots+'/'+width+'-games.jpg',scale:'css',quality:90})
          await p.keyboard.press('ArrowLeft')
          assert.equal(await appTab.getAttribute('aria-selected'),'true')
          await p.goBack()
          await p.locator('#games .tile').first().waitFor({state:'visible'})
          await p.reload({waitUntil:'networkidle'})
          assert.equal(await gameTab.getAttribute('aria-selected'),'true')
          assert(await p.locator('#games .tile').first().isVisible())
          await appTab.click()
          await p.locator('#device').selectOption('vision')
          assert.equal(await p.locator('#apps .tile:visible').count(),apps.filter(a=>a.kind==='app'&&!a.preview&&a.platforms.includes('vision')).length)
          await p.locator('#group').selectOption({label:'Reading'})
          assert.equal(await p.locator('#apps .tile:visible h3').innerText(),'Uncover')
          await p.locator('summary').first().click()
          await p.keyboard.press('Escape')
        }
        await p.close()
      }
    }
    const p=await browser.newPage()
    for(const [old,path] of [
      ['/app.html?id=lathe&utm_source=old#screens','/apps/lathe/?utm_source=old#screens'],
      ['/privacy.html?id=trashcam','/privacy/trashcam/'],
      ['/terms.html?id=butterfry','/terms/butterfry/'],
      ['/privacy.html?id=hordes-of-chaos','/privacy/hordes-of-chaos/'],
      ['/terms.html?id=hordes-of-chaos','/terms/hordes-of-chaos/'],
      ['/app.html?id=hordes-of-chaos','/apps/hordes-of-chaos/'],
      ['/docs.html?id=mica&lang=ja#palettes','/guides/mica/ja/extract-color-palette/'],
      ['/docs.html?id=mica&lang=ko#mcp-connect','/guides/mica/mcp-connect/'],
      ['/features','/apps/cabinit/']
    ]) {
      await p.goto(base+old)
      await p.waitForURL(base+path,{timeout:5000})
    }
    await p.goto(base+'/guides/mica/')
    await p.fill('#topic-search','palette')
    assert(await p.locator('.topic-group a:visible').count())
    await p.goto(base+'/#games',{waitUntil:'networkidle'})
    assert.equal(await p.getByRole('tab',{name:'Games'}).getAttribute('aria-selected'),'true')
    assert.equal(await p.locator('#games a[href="/apps/hordes-of-chaos/"]').count(),0)
    await p.goto(base+'/support.html')
    assert.equal(await p.locator('#hordes-of-chaos:visible, a[href="#hordes-of-chaos"]').count(),0)
    await p.goto(base+'/apps/hordes-of-chaos/')
    await p.getByRole('link',{name:'Privacy',exact:true}).click()
    await p.waitForURL(base+'/privacy/hordes-of-chaos/')
    await p.getByRole('link',{name:'Contact support',exact:true}).click()
    await p.waitForURL(base+'/support.html#hordes-of-chaos')
    assert(await p.locator('#hordes-of-chaos:visible h3').count()>=3)
    const bad=await p.goto(base+'/apps/not-a-product/')
    assert.equal(bad.status(),404)
    const staticPage=await browser.newPage({javaScriptEnabled:false})
    await staticPage.goto(base)
    assert.equal(await staticPage.locator('#apps .tile:visible').count(),apps.filter(a=>a.kind==='app'&&!a.preview).length)
    assert.equal(await staticPage.locator('#games .tile:visible').count(),apps.filter(a=>a.kind==='game'&&!a.unlisted).length)
    for (const app of apps) {
      await staticPage.goto(base+app.url)
      assert.equal(await staticPage.locator('.download:visible').count(),app.preview?0:2)
      assert.equal(await staticPage.locator('.reel img').count(),app.sets.flatMap(s=>s.images).length)
    }
    assert.deepEqual(diagnostics,[])
    console.log('Browser checks passed')
  } finally { await browser.close() }
}
main().catch(e=>{console.error(e);process.exitCode=1})
