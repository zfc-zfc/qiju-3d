import {build} from 'esbuild'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from "node:url"
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const data=fs.readFileSync('docs/space.bin')
const extra=['surfaces.webp',...fs.readdirSync('docs/rooms').filter(x=>x.endsWith('.webp')).sort().map(x=>'rooms/'+x)]
if(extra.length!==31)throw Error('Missing room views')
const files=extra.map(name=>fs.readFileSync('docs/'+name))
const len=data.readUInt32LE()
const manifest=JSON.parse(data.subarray(4,len+4))
const list=Buffer.from(JSON.stringify([...manifest,...extra.map((name,i)=>[name,files[i].length])]))
const head=Buffer.alloc(4);head.writeUInt32LE(list.length)
const offline=Buffer.concat([head,list,data.subarray(len+4),...files])
const revision=createHash('sha256').update(offline).digest('hex').slice(0,10)
console.log('assets',revision)
const built=await build({define:{__REVISION__:JSON.stringify(revision)},entryPoints:['src/display.js'],bundle:true,write:false,legalComments:'inline',minify:true,target:['safari15','chrome95'],format:'iife'})
const script=built.outputFiles[0].text.replaceAll(/<\/script/ig,'<\\/script')
const css=fs.readFileSync('src/ui.css','utf8')
let base=fs.readFileSync('src/viewer.html','utf8').replace('STYLES',()=>css).replace(/<form id="lock".*?<\/form>/,'')
base=base.replace('VIEWER_SCRIPT',()=>script)
const dir='docs/'
const notices=['three','fflate'].map(n=>fs.readFileSync('node_modules/'+n+'/LICENSE','utf8')).join('\n')
base=base.replace('</body>', '<!--\n'+notices+'\n-->\n</body>')
fs.writeFileSync(dir+'index.html',base.replace(/<script id="bundle".*?PACKED_ASSETS<\/script>/,''))
fs.writeFileSync(dir+'robots.txt','User-agent: *\nDisallow: /\n')
fs.writeFileSync('viewer-offline.html',base.replace('PACKED_ASSETS',()=>offline.toString('base64')))
