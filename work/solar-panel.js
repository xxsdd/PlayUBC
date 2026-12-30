import {almanac,localISO} from './campus-sun.js'
export function solarPanel(){
 const box=document.querySelector('.clockbox'),time=box.querySelector('time')
 const day=document.createElement('div'),events=document.createElement('div')
 day.className='campusDate';events.className='solarTimes'
 box.prepend(day);box.append(events)
 const icon=up=>`<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M2 18h20M5 21h14M6 18a6 6 0 0 1 12 0M2 11l2 2m16 0 2-2M12 2v7${up?'M9 5l3-3 3 3':'M9 6l3 3 3-3'}"/></svg>`
 events.innerHTML=`<span>${icon(true)}Sunrise <b></b></span><span>${icon(false)}Sunset <b></b></span>`
 const style=document.createElement('style')
 style.textContent=`
 .readouts .clockbox{order:-1;display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px 12px;max-width:none;background:#0c2330ed;color:#f5fcff;border:1px solid #c1dfec40;box-shadow:0 3px 12px #051c2d32;border-radius:13px;padding:10px 13px;font:600 13px/1.25 system-ui;font-variant-numeric:tabular-nums;white-space:nowrap}
 .readouts .clockbox time{grid-column:2;grid-row:1/3;font-size:22px;letter-spacing:.3px}
 .readouts .clockbox small{grid-column:1;grid-row:2;color:#9de6ce;font-size:10px;font-weight:600}
 .solarTimes{display:flex;grid-column:1/-1;justify-content:space-between;gap:10px;border-top:1px solid #ffffff26;margin-top:4px;padding-top:6px;font-size:11px;color:#cee1e7;font-weight:500}
 .solarTimes span{display:flex;align-items:center;gap:4px}
 .solarTimes b{color:white;font-size:12px}
 .solarTimes svg{color:#ffda83}.solarTimes span+span svg{color:#ffaa84}
 @media(max-width:580px),(max-height:480px){
 .readouts .clockbox,body[data-touch-mode] .readouts .clockbox{padding:6px 8px;font-size:11px;gap:1px 6px}
 .readouts .clockbox time{font-size:16px}
 .solarTimes{font-size:10px;gap:7px;padding-top:4px}.solarTimes b{font-size:11px}.solarTimes svg{width:13px;height:13px}.solarTimes span{gap:3px}
 }
 @media(max-width:365px){.solarTimes svg{display:none}.readouts .clockbox{white-space:normal;max-width:calc(100vw - 140px)}.readouts .clockbox time{font-size:14px}}
 `
 document.head.append(style)
 const dateFormat=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
 let shown=''
 return {update(date){
  const iso=localISO(date),ymd=iso.slice(0,10)
  time.textContent=iso.slice(11,19)
  if(shown===ymd)return
  shown=ymd
  day.textContent=dateFormat.format(new Date(ymd))
  const rows=almanac(ymd)
  events.querySelectorAll('b').forEach((el,i)=>{
   const instant=rows[i?5:3].date
   el.textContent=localISO(+instant+30000).slice(11,16)
   el.title=localISO(instant).slice(11,19)
  })
 }}
}
