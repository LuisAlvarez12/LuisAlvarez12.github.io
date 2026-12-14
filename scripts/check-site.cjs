const {apps}=require('./catalog.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sharp=require('sharp')
const origin='https://rezonating.app'
const pages=new Map()
const errors=[]
const read=file=>fs.readFileSync(file,'utf8')
const paths=new Set([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname))
const files=['index.html','support.html','app.html','privacy.html','terms.html','docs.html','404.html']
for(const dir of ['apps','guides','terms','privacy','features','privacy-policy','uncover-privacy','uncover-terms'])
  for(const item of fs.readdirSync(dir,{recursive:true})) if(item.endsWith('.html')) files.push(dir+'/'+item)
for(const file of files) pages.set('/'+file.replace(/index\.html$/,''),read(file))
const titles=new Map(), images=new Set(), links=new Map()
for (const url of paths) assert(pages.has(url),'Not generated: '+url)
for(const [url,html] of pages) {
  const test=(pass,msg)=>{if(!pass) errors.push(url+' '+msg)}
  const targets=new Set()
  links.set(url,targets)
  for(const [,attr,val] of html.matchAll(/ (src|href|srcset|content)="([^"]*)"/g)) {
    if(attr==='content'&&!val.startsWith(origin)) continue
    for(const part of attr==='srcset'?val.split(', ').map(s=>s.split(' ')[0]):[val]) {
      if(!part||part==='#')continue
      const target=new URL(part.replaceAll('&amp;','&'),origin+url)
      if(target.origin!==origin)continue
      const dst=target.pathname.replace(/index\.html$/,'')
      if(attr==='href'&&part.startsWith('/')&&pages.has(dst))targets.add(dst)
      test(pages.has(dst)||fs.existsSync(dst.slice(1)), 'missing '+part)
      if(target.hash && pages.has(dst) && !target.search)
        test(pages.get(dst).includes('id="'+target.hash.slice(1)+'"'),'fragment '+target.hash)
      if(attr==='srcset'||/\.(png|webp|jpg)$/.test(dst))images.add(dst.slice(1))
    }
  }
  if(!paths.has(url))continue
  test(!html.includes('[object Object]')&&!html.includes('>undefined<'),'unresolved content')
  test(html.includes('property="og:image"')&&html.includes('name="twitter:card"'),'missing social preview')
  test(!html.includes('content="noindex'),'noindex in sitemap')
  test(html.includes('rel="canonical" href="'+origin+url+'"'),'canonical')
  test([...html.matchAll(/<h1[> ]/g)].length===1,'expected one heading')
  const title=html.match(/<title>(.*?)<\/title>/)?.[1]
  test(title&&!titles.has(title),'duplicate or missing title '+title+' '+titles.get(title))
  titles.set(title,url)
  test(/<meta name="description" content="[^"]+">/.test(html),'missing description')
  for(const [,other] of html.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)"/g)){
    const page=pages.get(new URL(other).pathname)
    test(page?.includes('href="'+origin+url+'"'),'nonreciprocal alternate '+other)
  }
  for (const [,src] of html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g))JSON.parse(src)
}
const reached=new Set(['/'])
for(const current of reached) for(const next of links.get(current)||[])reached.add(next)
for(const url of paths) if(!reached.has(url))errors.push('orphan: '+url)
for(const a of apps) {
  assert.equal(paths.has(a.url),!a.preview)
  assert.equal(pages.get(a.url).includes('apps.apple.com/'),!a.preview)
  if(a.preview) assert(pages.get(a.url).includes('content="noindex,follow"'))
  else {
    const structured = JSON.parse(pages.get(a.url).match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
    assert.equal(structured.downloadUrl,a.appStoreUrl)
    assert.equal(structured.name,a.name)
    for(const [url,html] of pages) {
      if(!url.startsWith('/guides/'+a.slug+'/') && url!==a.url) continue
      const urls=[...html.matchAll(/href="(https:\/\/apps\.apple\.com\/[^"]+)"/g)]
      assert(urls.length && urls.every(m=>m[1].split('?')[0]===a.appStoreUrl),'wrong Apple link on '+url)
    }
  }
  if(!a.preview)for (const url of ['/',a.url])assert(pages.get(url).includes('id'+a.appleID))
  assert(pages.get('/privacy/'+a.slug+'/').includes('team@rezonating.app'))
  assert.equal(new Set(a.sets.flatMap(s=>s.images)).size,a.sets.flatMap(s=>s.images).length)
}
assert(!errors.length,errors.slice(0,25).join('\n'))
Promise.all([...images].map(async file=>{
  const meta=await sharp(file).metadata()
  assert(meta.width&&meta.height,file)
})).then(()=>console.log(pages.size+' HTML pages checked, '+paths.size+' reachable sitemap URLs, '+images.size+' images.'))
