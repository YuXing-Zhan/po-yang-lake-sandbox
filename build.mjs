import {build} from 'vite'
import {readFile, writeFile, mkdir, rename} from 'node:fs/promises'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {dirname,resolve} from 'node:path'
import {chromium} from 'playwright'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const bundle=await build({configFile:false,root:process.cwd(),base:'./',publicDir:false,
  build:{write:false,modulePreload:false,chunkSizeWarningLimit:900,rolldownOptions:{output:{codeSplitting:false}}}})
const out=Array.isArray(bundle)?bundle[0]:bundle
const js=out.output.find(o=>o.type==='chunk').code
const html=await readFile('index.html','utf8')
const license=await readFile(resolve(dirname(createRequire(import.meta.url).resolve('three')),'../LICENSE'),'utf8')
const page=html.replace(/<script[^>]+><\/script>/,()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
await mkdir('检查',{recursive:true})
const candidate='检查/候选.html'
await writeFile(candidate,page+'\n<!--\n'+license+'\n-->','utf8')
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
try {
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  p.on('pageerror',e=>{errors.push(e);console.error(String(e).slice(0,1800))})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()!=='debug') console.log(m.text().slice(0,1600))})
  await p.goto(pathToFileURL(candidate).href+'?studio=1')
  await p.waitForFunction(()=>!!window.studio,null,{timeout:12000})
  const stats = await p.evaluate(()=>{window.studio.reset(false);return window.studio.render(0)})
  console.log(stats)
  if (stats.triangles<2000 || errors.length)throw Error('Invalid WebGL scene')
  await p.screenshot({path:'检查/预览.png'})
  await p.evaluate(()=>{window.studio.reset(true);return window.studio.render(5)})
  await p.screenshot({path:'检查/全景.png'})
  if(errors.length)throw Error('WebGL validation failed')
  if(process.argv.includes('--publish')){
    await rename(candidate,'春洲静水.html')
    console.log('已通过浏览器验证，发布离线网页')
  }
} finally{await browser.close()}
