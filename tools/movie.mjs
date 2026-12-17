// Render a fixed camera at exact animation times. Frames and the source snapshot
// are keyed by SHA-256 so an interrupted export can resume without mixing versions.
import http from 'node:http'
import {chromium} from 'playwright'
import {readFile,writeFile,stat,rename,mkdir,readdir,copyFile} from 'node:fs/promises'
import {spawn,spawnSync} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {existsSync} from 'node:fs'
import {once} from 'node:events'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const kind=process.argv[2]||'lake'
const settings={
  lake:['湖洲全景',3840,2160,true,79,88],
  bay:['右湾水下',1920,1080,'bay',88,94],
  crane:['白鹤浅湾',1920,1080,false,94,97],
  birds:['洲滩俯瞰',2560,1440,'birds',87,92]
}
if(!settings[kind])throw Error('Choose lake, bay, crane or birds')
const [label,width,height,view,begin,end]=settings[kind]
const fps=30,n=10*fps
const src=await readFile('春洲静水.html')
const hash=a=>createHash('sha256').update(a).digest('hex')
const job=hash(src).slice(0,12)+'_'+kind+'_'+width+'_'+fps+'_high'
const dir=join('检查',job)
const out='成片'
await mkdir(dir,{recursive:true});await mkdir(out,{recursive:true})
await writeFile(join(dir,'scene.html'),src)
const frame=i=>join(dir,String(i).padStart(4,'0')+'.jpg')
const bin=resolve('临时工具/imageio_ffmpeg/binaries')
const exe=existsSync(bin)?join(bin,(await readdir(bin)).find(x=>x.endsWith('.exe'))):'ffmpeg'
if(spawnSync(exe,['-version'],{windowsHide:true}).status!==0)throw Error('ffmpeg missing')
const info=(p,txt,kind='进行中')=>{
  console.log(new Date().toLocaleString(),label,p+'%',txt)
  const mark=spawnSync('python',['-X','utf8','tools/status.py','视频 · '+label,String(p),txt,kind],{encoding:'utf8',windowsHide:true})
  if(mark.status)console.error(mark.stderr)
}
const signature=Buffer.from('89504e470d0a1a0a','hex')
const tail=Buffer.from('49454e44ae426082','hex')
function valid(b){return b.length>4096&&b.readUInt16BE(0)===0xffd8&&b.readUInt16BE(b.length-2)===0xffd9}
const temp=output=>output+'.'+process.pid+'.partial'
async function complete(i){
  if(!existsSync(frame(i)))return false
  return valid(await readFile(frame(i)))
}
async function capture(){
  const key='/'+randomBytes(18).toString('hex')
  let expected=-1
  const server=http.createServer(async(req,res)=>{
    try{
      if(req.url===key+'?studio=1'&&req.method==='GET'){
        res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}).end(src);return
      }
      if(expected<0||req.url!==key+'/'+expected||req.method!=='POST'){res.writeHead(404).end();return}
      const i=expected
      expected=-1
      const data=[];let size=0
      for await(const c of req){
        size+=c.length
        if(size>64e6)throw Error('Unexpected frame size')
        data.push(c)
      }
      const b=Buffer.concat(data)
      if(!valid(b))throw Error('Frame validation failed '+i)
      await writeFile(temp(frame(i)),b)
      await rename(temp(frame(i)),frame(i))
      res.writeHead(204).end()
    }catch(e){console.error(e);res.writeHead(500).end()}
  })
  server.listen(0,'127.0.0.1');await once(server,'listening')
  let browser
  try{
    browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
    const errors=[]
    page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))errors.push(m.text())})
    page.on('requestfailed',r=>console.warn('本机传输重试',r.failure()?.errorText))
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto('http://127.0.0.1:'+server.address().port+key+'?studio=1')
    await page.waitForFunction(()=>window.studio)
    await page.evaluate(({width,height,view})=>{
      window.studio.resize(width,height,1)
      window.studio.reset(view)
    },{width,height,view})
    const poster=join(dir,'poster.png')
    if(!existsSync(poster)){
      const png=Buffer.from(await page.evaluate(()=>{
        window.studio.render(5.1)
        return document.querySelector('canvas').toDataURL('image/png').split(',')[1]
      }),'base64')
      if(!png.subarray(0,8).equals(signature)||!png.subarray(-8).equals(tail)||png.readUInt32BE(16)!==width||png.readUInt32BE(20)!==height)throw Error('Invalid poster')
      await writeFile(temp(poster),png)
      await rename(temp(poster),poster)
    }
    const start=Date.now()
    let last=start,count=0
    const snap=async i=>{
      expected=i
      const fallback=await page.evaluate(async({key,i,fps})=>{
        const s=window.studio.render(i/fps)
        const c=document.querySelector('canvas')
        if(!s.triangles||c.getContext('webgl2').isContextLost())throw Error('GPU context lost')
        const buf=await new Promise(r=>c.toBlob(r,'image/jpeg',.968))
        if(!buf)throw Error('Missing image data')
        try{
          const res=await fetch(key+'/'+i,{method:'POST',body:await buf.arrayBuffer()})
          if(res.ok)return null
        }catch{}
        return c.toDataURL('image/jpeg',.968).split(',')[1]
      },{key,i,fps})
      if(fallback){
        const b=Buffer.from(fallback,'base64')
        if(!valid(b))throw Error('Invalid fallback frame '+i)
        if(!await complete(i)){
          const tmp=frame(i)+'.alt.partial'
          await writeFile(tmp,b)
          await rename(tmp,frame(i))
        }
        console.log('备用通道已完成第 '+i+' 帧')
      }
      if(errors.length)throw Error(errors[0].slice(0,1200))
      count++
    }
    for(let i=0;i<n;i++){
      if(!await complete(i))await snap(i)
      if(i===0||i===8||i===n-1||Date.now()-last>12000){
        last=Date.now()
        const rate=(count/((last-start)/1000)).toFixed(2)
        info(begin+Math.floor((end-begin-2)*(i+1)/n),width+' × '+height+'　已校验 '+(i+1)+' / '+n+' 帧　'+rate+' 帧/秒　支持断点续作')
      }
    }
    await snap(n)
    const match=hash(await readFile(frame(0)))===hash(await readFile(frame(n)))
    console.log('zero/end frames identical:',match)
    if(!match)throw Error('Loop boundary differs at 0s and 10s')
  }finally{
    if(browser)await browser.close()
    server.closeAllConnections();server.close()
  }
}
async function ff(args,progress=false){
  const child=spawn(exe,['-hide_banner','-loglevel','error','-nostdin',...args],{stdio:['ignore','pipe','pipe'],windowsHide:true})
  let errors='',log='',last=Date.now()
  child.stderr.setEncoding('utf8');child.stdout.setEncoding('utf8')
  child.stderr.on('data',s=>errors+=s)
  child.stdout.on('data',s=>{
    log+=s
    if(progress&&Date.now()-last>12000){
      last=Date.now()
      const f=[...log.matchAll(/frame=(\d+)/g)].at(-1)?.[1]
      info(end-1,'编码 H.264　'+(f||0)+' / '+n+' 帧')
    }
  })
  const [code]=await once(child,'close')
  if(code||errors.trim())throw Error('ffmpeg '+code+' '+errors.slice(-900))
  return log
}
const base='春洲静水_'+label
const movie=join(out,base+'.mp4'),staging=join(dir,'encoding.partial.mp4')
try{
  info(begin,'读取已验证的离线版，建立本机渲染任务 '+job)
  await capture()
  info(end-2,'第 0 秒与第 10 秒逐字节一致。开始 H.264 编码。')
  await ff(['-y','-framerate',String(fps),'-i',join(dir,'%04d.jpg'),'-frames:v',String(n),'-an',
    '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:v','libx264','-preset','veryfast','-crf','15','-threads','8','-movflags','+faststart','-progress','pipe:1',staging],true)
  const log=await ff(['-i',staging,'-map','0:v:0','-progress','pipe:1','-f','null','-'])
  const count=Number([...log.matchAll(/frame=(\d+)/g)].at(-1)?.[1])
  const micros=Number([...log.matchAll(/out_time_us=(\d+)/g)].at(-1)?.[1])
  if(count!==n||Math.abs(1e7-micros)>35000)throw Error('Validation: '+log.slice(-450))
  const img=join(out,base+'.png')
  await copyFile(join(dir,'poster.png'),temp(img));await rename(temp(img),img)
  await rename(staging,movie)
  const proof={file:movie,source:hash(src),movie:hash(await readFile(movie)),bytes:(await stat(movie)).size,
    width,height,frames:count,fps,seconds:micros/1e6,loopBoundaryEqual:true,job}
  await writeFile(join(dir,'validated.json'),JSON.stringify(proof,null,2))
  console.log(JSON.stringify(proof))
  info(end,'成片解码验证通过。'+count+' 帧，'+micros/1e6+' 秒。已生成同分辨率静帧。')
}catch(e){
  info(begin,'导出暂停。保留离线版和完整帧。'+String(e).slice(0,120),'已暂停')
  throw e
}
