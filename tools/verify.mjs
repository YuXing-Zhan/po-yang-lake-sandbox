// Exercise the released HTML without changing the viewer. The test page records
// only camera uniforms sent to the default framebuffer, plus the water tap uniform.
import {chromium} from 'playwright'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {ground,bayMask} from '../land.js'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const errors=[],results={}
const test=process.argv[2]||'desktop'
const file=pathToFileURL('春洲静水.html').href
const wait=t=>new Promise(r=>setTimeout(r,t))
const equal=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])))<.0001
async function setup(browser,url=file,touch=false){
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1366,height:768}})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',request=>{if(request.url().startsWith('http')&&!request.url().startsWith('http://127.0.0.1:'))errors.push('External '+request.url())})
  await page.addInitScript(()=>{
    const g=WebGL2RenderingContext.prototype
    const ids=new WeakMap()
    const data=window.audit={t:0}
    let main=true
    for(const name of ['bindFramebuffer','getUniformLocation','uniformMatrix4fv','uniform3f','uniform1f']){
      const f=g[name]
      g[name]=function(...args){
        const r=f.apply(this,args)
        if(name==='getUniformLocation'&&r)ids.set(r,args[1])
        if(name==='bindFramebuffer'&&args[0]!==this.READ_FRAMEBUFFER)main=!args[1]
        if(main){
          const tag=ids.get(args[0])
          if(name==='uniformMatrix4fv'&&tag==='projectionMatrix')data.proj=args[2][0]
          if(name==='uniformMatrix4fv'&&tag==='viewMatrix')data.view=Array.from(args[2])
          if(name==='uniform3f'&&tag==='wake')data.wake=args[3]
          if(name==='uniform1f'&&tag==='clockSec')data.t=args[1]
        }
        return r
      }
    }
  })
  await page.goto(url,{waitUntil:'load',timeout:45000})
  await page.waitForFunction(()=>window.audit.view&&window.audit.t>0,null,{timeout:28000})
  assert.equal(await page.locator('body > :visible').count(),1)
  return page
}
async function measure(p,name,n=6){
  const s=await p.evaluate(async n=>{
    for(let i=0;i<n;i++)await new Promise(r=>requestAnimationFrame(r))
    const {proj,view,t,wake}=window.audit
    return {proj,basis:view.slice(0,11),pos:view.slice(12,15),t,wake}
  },n)
  results[name]=s
  console.log(name,s.proj?.toFixed(4),s.pos.map(x=>x.toFixed(3)),s.t?.toFixed(2),s.wake)
  return s
}
async function touch(session,start,target){
  for(let i=0;i<=8;i++){
    const touchPoints=start.map(([x,y],index)=>({id:index+1,x:x+(target[index][0]-x)*i/8,y:y+(target[index][1]-y)*i/8}))
    await session.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':'touchMove',touchPoints})
  }
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
}
async function mouse(p){
  const start=await measure(p,'start')
  assert(start.proj>.061&&start.proj<.068,'initial panorama')
  assert(Math.abs(start.basis[0]-.7455)<.012,'diagonal heading')
  await p.screenshot({path:'检查/全景交互.png'})
  await p.keyboard.down('w')
  for(const key of ['1','4','g','r','Space'])await p.keyboard.press(key)
  const still=await measure(p,'keysInactive')
  await p.keyboard.up('w')
  assert(equal(start.pos,still.pos)&&equal(start.basis,still.basis)&&start.proj===still.proj)
  assert(still.t>start.t)
  await p.mouse.click(720,526)
  const wake=await measure(p,'tap')
  assert(wake.wake>0,'water wake')
  async function drag(button){
    await p.mouse.move(575,375)
    await p.mouse.down({button})
    await p.mouse.move(716,304,{steps:7})
    await p.mouse.up({button})
    return measure(p,button)
  }
  const pan=await drag('middle')
  assert(!equal(start.pos,pan.pos)&&equal(start.basis,pan.basis)&&pan.proj===start.proj,'middle pans only')
  const orbit=await drag('left')
  assert(!equal(start.basis,orbit.basis),'rotate')
  await p.mouse.wheel(0,-760)
  const wheel=await measure(p,'zoom')
  assert(wheel.proj>start.proj)
  await p.mouse.dblclick(701,399,{delay:28})
  const full=await measure(p,'double')
  assert(Math.abs(start.proj-full.proj)<.001&&equal(start.basis,full.basis)&&equal(start.pos,full.pos))
  await p.mouse.dblclick(461,493,{delay:28})
  const close=await measure(p,'inspect')
  assert(close.proj>full.proj*1.55)
}
async function phone(p){
  const s=await p.context().newCDPSession(p)
  const start=await measure(p,'portrait')
  await p.screenshot({path:'检查/手机开场.png'})
  await touch(s,[[121,379]],[[246,424]])
  const orbit=await measure(p,'orbit')
  assert(!equal(start.basis,orbit.basis))
  await touch(s,[[123,388],[268,388]],[[57,388],[334,388]])
  const zoom=await measure(p,'pinch')
  assert(zoom.proj>start.proj*1.32)
  await touch(s,[[98,381],[238,381]],[[139,473],[279,473]])
  const pan=await measure(p,'pan')
  assert(!equal(pan.pos,zoom.pos))
  for(let i=0;i<2;i++)await p.touchscreen.tap(191,429)
  const dbl=await measure(p,'doubleTap')
  assert(dbl.proj<start.proj*.6)
  await p.setViewportSize({width:844,height:390})
  await measure(p,'landscape')
  await p.screenshot({path:'检查/手机横屏.png'})
}
async function main(){
  const channel=test==='edge'?'msedge':'chrome'
  const browser=await chromium.launch({channel,headless:true})
  let child
  try{
    let url=file
    if(test==='phone'){
      child=spawn(process.execPath,['tools/phone.mjs','--local'],{windowsHide:true,stdio:['ignore','pipe','pipe']})
      url=await new Promise((ok,no)=>{
        let log=''
        const timer=setTimeout(()=>no(new Error('local preview timeout')),9000)
        child.stdout.on('data',data=>{
          log+=String(data)
          const m=log.match(/http:\/\/127\.0\.0\.1:\d+\/[\w-]+/)
          if(m){clearTimeout(timer);ok(m[0])}
        })
      })
      assert.equal((await fetch(url+'/no')).status,404)
      assert((await readFile('春洲静水.html')).equals(Buffer.from(await (await fetch(url)).arrayBuffer())))
    }
    const p=await setup(browser,url,test==='phone')
    if(test==='desktop')await mouse(p)
    else if(test==='phone')await phone(p)
    else {
      await measure(p,'edge')
      await p.mouse.dblclick(650,473)
      await measure(p,'edgeFull')
    }
    assert.equal(errors.length,0,errors.join('\n'))
    console.log('PASS',test)
    results.ok=true
  }finally{
    console.log(errors)
    await browser.close()
    if(child)child.kill()
    await writeFile('检查/'+test+'.json',JSON.stringify({results,errors},null,2))
  }
}
await main()
