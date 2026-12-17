import {chromium} from 'playwright'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
const options=JSON.parse(process.argv[2]||'{}')
const {width=1440,height=900,dpr=1,views=[{}]}=options
const target=options.source||(existsSync('检查/候选.html')?'检查/候选.html':'春洲静水.html')
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr})
page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1000))})
page.on('pageerror',e=>console.error(e.message))
await page.goto(pathToFileURL(target).href+'?studio=1')
await page.waitForFunction(()=>window.studio)
for(const {name='test',t=0,angle=0,elev,zoom=1,clip,focus} of views){
  const stats=await page.evaluate(({t,angle,elev,zoom,focus})=>{
    const {camera,control,render,reset}=window.studio
    reset()
    const p=camera.position.sub(control.target)
    const phi=elev===undefined?Math.atan2(p.y,Math.hypot(p.x,p.z)):elev*Math.PI/180
    const a=Math.atan2(p.x,p.z)+angle*Math.PI/180
    if(focus)control.target.set(...focus)
    p.set(Math.sin(a)*Math.cos(phi),Math.sin(phi),Math.cos(a)*Math.cos(phi)).multiplyScalar(32).add(control.target)
    camera.zoom=zoom;camera.updateProjectionMatrix()
    control.update();return render(t)
  },{t,angle,elev,zoom,focus})
  await page.screenshot({path:'检查/'+name+'.png',clip})
  console.log(name,t,stats.triangles)
}
} finally{await browser.close()}
