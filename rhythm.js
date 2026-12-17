// A periodic clock with smooth acceleration, a cruise and a true dwell.
// Its integral over one loop is exactly one turn, independent of the rest length.
import {tau,PI,sin,cos,smooth,clamp} from './land.js'
export function travel(t,offset,rest=1.32,ease=.82){
  const u=(t+10-offset%10)%10
  const length=10-rest
  const run=length-ease
  const edge=x=>(x-ease/PI*sin(PI*x/ease))*.5
  const distance=u>=length?run:u<ease?edge(u):u>length-ease?run-edge(length-u):u-ease*.5
  const speed=u>=length?0:u<ease?.5-.5*cos(PI*u/ease):u>length-ease?.5-.5*cos(PI*(length-u)/ease):1
  return {angle:tau*distance/run,speed}
}
export function windowed(t,start,duration){
  return smooth((t-start)/duration)
}
export function step(t,start,length){
  const f=clamp((t-start)/length)
  return {f:smooth(f),arch:sin(PI*f)**2}
}
