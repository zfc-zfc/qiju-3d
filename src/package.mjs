import {build} from 'esbuild'
import fs from 'node:fs'
import {fileURLToPath} from "node:url"
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const data=fs.readFileSync('docs/space.bin')
const built=await build({entryPoints:['src/display.js'],bundle:true,write:false,legalComments:'inline',minify:true,target:['safari15','chrome95'],format:'iife'})
const script=built.outputFiles[0].text.replaceAll(/<\/script/ig,'<\\/script')
const css=fs.readFileSync('src/ui.css','utf8')
let base=fs.readFileSync('src/viewer.html','utf8').replace('STYLES',()=>css).replace(/<form id="lock".*?<\/form>/,'')
base=base.replace('VIEWER_SCRIPT',()=>script)
const dir='docs/'
const notices=['three','fflate'].map(n=>fs.readFileSync('node_modules/'+n+'/LICENSE','utf8')).join('\n')
base=base.replace('</body>', '<!--\n'+notices+'\n-->\n</body>')
fs.writeFileSync(dir+'space.bin',data)
fs.writeFileSync(dir+'index.html',base.replace(/<script id="bundle".*?PACKED_ASSETS<\/script>/,''))
fs.writeFileSync(dir+'robots.txt','User-agent: *\nDisallow: /\n')
fs.writeFileSync('viewer-offline.html',base.replace('PACKED_ASSETS',()=>data.toString('base64')))
