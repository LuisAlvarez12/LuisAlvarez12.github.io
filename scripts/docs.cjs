const fs=require('node:fs')
const markdown=require('./markdown.cjs')
const slugs={palettes:'extract-color-palette','beside-work':'reference-beside-drawing',prototypes:'clickable-prototype'}
const route=id=>slugs[id]||id
const languages={en:'English',ja:'日本語','zh-Hans':'简体中文',ko:'한국어'}
const paletteAccess={
  ja:'カラーパレットの生成には Mica Pro が必要です。',
  'zh-Hans':'生成调色板需要 Mica Pro。',
  ko:'색상 팔레트를 생성하려면 Mica Pro가 필요합니다.'
}
const url=(lang,id)=>'/guides/mica/'+(lang==='en'?'':lang+'/')+(id?route(id)+'/':'')
function build({page,a,link,read,img,store,e}) {
  const data='apps/mica/docs/'
  const manifest=read(data+'screenshots/manifest.json').files
  const routes={}
  for(const [lang,name] of Object.entries(languages)) {
    const {groups,ui}=read(data+'content/'+lang+'.json')
    const topics=groups.flatMap(g=>g.features).filter(f=>!f.lang||f.lang===lang)
    const target=f=>url(f.lang||lang,f.id)
    function variants(id) {
      return Object.fromEntries(Object.keys(languages).map(l=>[l,url(l,id)]))
    }
    function picker(alts) {
      return `<div class="languages">${Object.entries(alts).map(([l,p])=>`<a lang="${l}" hreflang="${l}" href="${p}" ${l===lang?'aria-current="page"':''}>${languages[l]}</a>`).join('')}</div>`
    }
    const header=`<div class="crumbs">${link(a.url,ui.backToApp)} ${link(url(lang),ui.docsTitle)}</div>`
    const search=`<label class="search" hidden>${e(ui.searchPlaceholder)} <input type="search" id="topic-search" autocomplete="off"></label>`
    const index=groups.map(g=>`<section class="topic-group"><h2>${e(g.title)}</h2>
      ${g.features.map(f=>`<a href="${target(f)}" lang="${f.lang||lang}">${e(f.title)}${f.lang&&lang!==f.lang?' · English':''}<small>${e(f.summary)}</small></a>`).join('\n')}</section>`).join('')
    const alts=variants('')
    page(url(lang),ui.docsTitle+' | Mica · '+name,ui.docsTagline,
      `<article class="prose wrap">${header}${picker(alts)}<h1>${e(ui.docsTitle)}</h1><p>${e(ui.docsTagline)}</p>${search}
      <p id="no-match" hidden>${e(ui.noResults.replace('{query}','…'))}</p>${index}
      ${store(a,'docs',ui.download)}</article>`,{a,lang,alternates:alts})
    for(const [i,f] of topics.entries()) {
      const md=f.kind==='markdown'
      const alternates=md?{en:target(f)}:variants(f.id)
      if(lang==='en') routes[f.id]=route(f.id)
      const group=groups.find(g=>g.features.includes(f))
      const lede=f.summary||group.title+' · '+f.title+' in the Mica Model Context Protocol reference for Mac.'
      const hero=f.hero && lang==='en'?img(a,f.hero.src,f.hero.alt||f.title):''
      const list=(heading,items)=>items?.length?`<h2>${e(heading)}</h2><ul>${items.map(x=>`<li>${e(x)}</li>`).join('')}</ul>`:''
      function steps() {
        return `<h2>${e(ui.steps)}</h2><ol>${f.steps.map((s,n)=>{
          const step=f.id+'/step-'+(n+1)
          const file=manifest.find(x=>x.startsWith(step+'.'+lang+'.'))||manifest.find(x=>x.match(new RegExp('^'+step+'[.](png|jpg|jpeg|webp)$')))
          return `<li>${e(s)}${file?`<img src="/apps/mica/docs/screenshots/${e(file)}" alt="${e(s)}" loading="lazy">`:''}</li>`
        }).join('')}</ol>`
      }
      const extra=f.extrasLang&&f.extrasLang!==lang?'':`
          ${f.why?`<p>${e(f.why)}</p>`:''}${list(ui.uses,f.uses)}
          ${f.details?.length?`<h2>${e(ui.details)}</h2>${f.details.map(d=>`<p><strong>${e(d.term)}</strong> · ${e(d.text)}</p>`).join('')}`:''}
          ${list(ui.tips,f.tips)}`
      const body=md?`<div class="md-body">${markdown(fs.readFileSync(data+f.src,'utf8'),e).html}</div>`:
        `${steps()}${extra}<h2>${e(ui.faq)}</h2>${f.faq.map(x=>`<details><summary>${e(x.q)}</summary><p>${e(x.a)}</p></details>`).join('')}`
      const pager=[topics[i-1],topics[i+1]].map((v,j)=>v?link(target(v),(j?'':'← ')+v.title+(j?' →':'')):'').join('')
      page(target(f),f.title+' | '+ui.docsTitle,lede,
        `<article class="prose wrap">${header}${picker(alternates)}
        <p class="kicker">${e(group.title)}</p><h1>${e(f.title)}</h1>
        ${md?'':`<p class="lede">${e(lede)}</p>`}${hero}
        ${f.id==='palettes'&&paletteAccess[lang]?'<p>'+paletteAccess[lang]+'</p>':''}${body}
        <div class="actions">${store(a,'guide',ui.download)}${link(a.url,ui.backToApp)}
        <button data-copy hidden>${e(ui.copyLink)}</button></div>
        <nav class="pager">${pager}</nav></article>`,
        {a,lang,alternates,meta:md?'<link rel="stylesheet" href="/css/docs.css?v=2">':''})
    }
  }
  return routes
}
module.exports={route,build}
