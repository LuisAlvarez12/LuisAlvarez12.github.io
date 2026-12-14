// Generate web encodings from the original artwork. Never overwrite store masters.
const fs = require('node:fs')
const sharp = require('sharp')
const path = require('node:path')
const {createHash} = require('node:crypto')
const files = new Map()
const key = (slug,src) => `apps/${slug}/${src}`

async function render(slug,src,icon=false) {
  const file = key(slug,src)
  const original = fs.readFileSync(file)
  const {width,height} = await sharp(original).metadata()
  const hash = createHash('sha256').update(original).digest('hex').slice(0,10)
  const name = path.parse(src).name
  const sizes = icon ? [96,192] : width > height ? [640,1200] : [320,640]
  const variants = []
  for (const size of sizes) {
    const w = Math.min(size,width)
    if (variants.at(-1)?.w === w) continue
    const url = `/assets/${slug}/${name}-${hash}-${w}.webp`
    if (!fs.existsSync(url.slice(1))) {
      await sharp(original).resize({width:w}).webp({quality:icon?90:82}).toFile(url.slice(1))
    }
    variants.push({w,url})
  }
  files.set(file,{width,height,variants})
}

async function prepare(app) {
  fs.mkdirSync(`assets/${app.slug}`,{recursive:true})
  const images = new Set([app.coverImage,...app.sets.flatMap(s=>s.images),...(app.highlights||[]).map(h=>h.image)])
  await render(app.slug,app.icon,true)
  for (const src of images) await render(app.slug,src)
}
function attr(slug,src,sizes) {
  const {width,height,variants} = files.get(key(slug,src))
  const srcset = variants.map(v=>`${v.url} ${v.w}w`).join(', ')
  return `width="${width}" height="${height}" src="${variants[0].url}" srcset="${srcset}" sizes="${sizes}"`
}
function small(slug,src) {return files.get(key(slug,src)).variants[0].url}
module.exports = {prepare,attr,small}
