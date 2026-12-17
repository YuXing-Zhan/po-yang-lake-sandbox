import * as T from 'three'
import assert from 'node:assert/strict'
import {ground,bayMask,vec,Z_SCALE} from '../land.js'
import {cranes} from '../cranes.js'
import {river} from '../river.js'
import {basin} from '../basin.js'
import {fauna} from '../wildlife.js'
import {floating} from '../backwater.js'
import {breeze} from '../breeze.js'
import {insectsAndBirds} from '../sky.js'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const n=250,cells=new Set()
let wet=0,shallowest=-10
for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const x=(i+.5)*10/n,z=(j+.5)*7.3/n-3.65
  if(bayMask(x,z)>.5){
    cells.add(i+n*j)
    shallowest=Math.max(ground(x,z),shallowest)
    if(ground(x,z)<0)wet++
  }
}
const area=cells.size/n/n
assert(landscape(area)&&cells.size===wet)
function landscape(x){return x>.48&&x<.52}
let components=0
while(cells.size){
  components++
  const stack=[cells.values().next().value]
  while(stack.length){
    const v=stack.pop()
    if(!cells.delete(v))continue
    const x=v%n
    if(x>0)stack.push(v-1)
    if(x<n-1)stack.push(v+1)
    stack.push(v-n,v+n)
  }
}
assert.equal(components,1)
let front=-10
for(let i=0;i<=2000;i++)front=Math.max(front,ground(i*.01-10,3.65))
assert(front<0)
const scene=new T.Scene(),lake=new T.Group()
lake.scale.set(1,1,Z_SCALE)
const updates=[cranes(scene),basin(scene,lake),river(scene,lake),fauna(scene),floating(scene),breeze(scene),insectsAndBirds(scene)]
const sample=t=>{
  updates.forEach(action=>action(t));scene.updateMatrixWorld(true)
  return scene.children.map(o=>o.matrixWorld.toArray())
}
const initial=sample(0),finish=sample(10)
let seam=0
for(let i=0;i<finish.length;i++)for(let j=0;j<16;j++)seam=Math.max(seam,Math.abs(initial[i][j]-finish[i][j]))
assert(seam<1e-5)
let motion=Array(scene.children.length).fill(0),rest=Array(scene.children.length).fill(0)
let previous=initial
for(let frame=1;frame<=300;frame++){
  const current=sample(frame/30)
  for(let i=0;i<current.length;i++){
    const d=Math.hypot(...current[i].slice(12,15).map((x,j)=>x-previous[i][j+12]))
    assert(Number.isFinite(d)&&d<.25)
    motion[i]+=d
    if(d<.0001)rest[i]++
  }
  previous=current
}
const result={grid:[n,n],wetCells:wet,fractionOfQuadrant:area,fractionOfAll:area*.25,components,shallowest,front,loopSeconds:10,loopMaxMatrixDifference:seam,
  bodies:scene.children.map((o,i)=>({id:i,name:o.name||o.children[0]?.name||'group',length:motion[i],framesAlmostStill:rest[i]}))}
console.log({wet,area,components,front,seam,moving:motion.filter(d=>d>.01).length,still:rest.filter(d=>d>20).length})
await writeFile('检查/测量.json',JSON.stringify(result,null,2))
