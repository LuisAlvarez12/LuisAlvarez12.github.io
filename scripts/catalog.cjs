const fs = require('node:fs')
const assert = require('node:assert/strict')
const read = file => JSON.parse(fs.readFileSync(file,'utf8'))
const devices = {iphone:'iPhone',ipad:'iPad',mac:'Mac',vision:'Apple Vision Pro'}
const ids = new Set()
const slugs = JSON.parse(fs.readFileSync('js/apps-registry.js','utf8').match(/const APPS = (\[[^;]+\]);/)[1])
assert.equal(new Set(slugs).size,slugs.length)
const apps = slugs.map(slug=>{
  assert.match(slug,/^[a-z0-9-]+$/)
  const a = read(`apps/${slug}/config.json`)
  a.kind ??= 'app'
  assert(['app','game'].includes(a.kind),slug+' invalid product kind')
  const preview = a.inDevelopment === true
  if (preview) assert(!a.appStoreUrl, slug+' preview cannot offer download')
  else {
    const id = a.appStoreUrl?.match(/^https:\/\/apps\.apple\.com\/(?:[a-z]{2}\/)?app\/(?:[^/]+\/)?id(\d+)$/)?.[1]
    assert(id && !ids.has(id),slug+' needs a unique verified Apple ID')
    ids.add(id)
    a.appleID = id
  }
  for (const field of ['name','headline','seoTitle','metaDescription','category','subtitle','access','collection','coverImage','icon']) {
    assert(a[field]?.trim(),slug+' missing '+field)
  }
  for (const field of ['platforms','screenshots','features']) {
    assert(Array.isArray(a[field]) && a[field].length,slug+' missing '+field)
  }
  for (const p of a.platforms) assert(Object.hasOwn(devices,p),slug+' invalid device '+p)
  const sets = a.screenshotSets || [{platform:a.platforms[0],images:a.screenshots}]
  assert.equal(new Set(sets.map(s=>s.platform)).size,sets.length,slug+' duplicate gallery device')
  assert(a.screenshots.every(src=>sets.some(s=>s.images.includes(src))),slug+' screenshot outside galleries')
  for (const set of sets) {
    assert(a.platforms.includes(set.platform) && set.images.length)
    for (const src of set.images) assert(a.captions?.[src],slug+' missing caption for '+src)
  }
  return {...a,slug,sets,preview,url:`/apps/${slug}/`}
})
module.exports = {apps,devices,read}
