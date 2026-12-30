// University Boulevard water feature. UBC Campus + Community Planning,
// March 2018, https://planning.ubc.ca/news/university-boulevard-makeover-improve-biodiversity
// Palette only: layouts, cover and phenology are estimates, not a stem survey.
// Regional flowering windows: Burke Herbarium Image Collection (WA).
import {cycle,ramp} from './phenology28.js'
const source='UBC 2018 planting list · modelled location'
export const bulrush={
 species:'Schoenoplectus acutus',common:'Hardstem bulrush',habit:'Perennial sedge',source,
 calendar:'Shoots Mar–May · spikelets May–Jul · dry stems in winter',culm:true
}
function bank(species,common,bud,drop,bloom,window,petal,calendar,extra={}){
 return {species,common,source,habit:bud?'deciduous shrub':'evergreen shrub',
   bud,drop,bloom,window,petal,calendar:'Typical bloom · '+calendar,terrace:true,
   display:.60,water:.62,...extra}
}
export const banks=[
 bank('Cornus sericea','Red-twig dogwood',87,304,153,31,'fffde9','May–Jul',{redTwig:true}),
 bank('Holodiscus discolor','Ocean spray',92,308,193,37,'fff0c7','Jun–Aug'),
 bank('Vaccinium ovatum','Evergreen huckleberry',0,0,141,42,'f7bbc5','Apr–Jun',{display:.35}),
 bank('Ribes sanguineum','Red-flowering currant',69,293,99,37,'e44c7d','Mar–May',{heat:1.12}),
 bank('Philadelphus lewisii','Lewis’s mock orange',98,302,166,30,'fffef3','May–Jul',{display:.84}),
 bank('Cornus sericea ‘Kelseyi’','Kelsey dogwood',90,300,158,29,'fff9ed','May–Jul',{redTwig:true,dwarf:true}),
 bank('Spiraea splendens','Rosy spirea',94,299,202,36,'f08eb6','Jun–Aug',{dwarf:true,alias:'Spiraea densiflora'})
]
// Separate last year's broken straw from the new green culms growing up
// through it. Wet substrate is less responsive to short periods of drought.
export function rushYear(phase,env=cycle){
 const spring=env.day+phase+env.shift*.93
 const autumn=env.day+phase-env.shift*.35+env.frost*8+env.dry*2
 const shoots=ramp(74,133,spring),fade=ramp(245,321,autumn)
 const stems=shoots*(1-ramp(282,350,autumn)),green=ramp(74,95,spring)*(1-fade)
 const heads=ramp(134,161,spring)*(1-ramp(244,282,autumn))
 const seed=ramp(180,219,spring)
 const straw=1-ramp(82,145,spring)+ramp(260,321,autumn)
 const stage=stems<.015?'Dormant rhizomes · dry stems':fade>.12?'Stems turning to straw':
  heads<.1&&seed>.58?'Mature culms':seed>.58?'Ripening seed heads':heads>.13?'Flowering · spikelets':
  shoots<.42?'New shoots':'Culms lengthening'
 return {stems,green,heads,seed,straw,stage}
}
export function rushStyle(phase,part,env=cycle){
 const {stems,green,heads,seed,straw}=rushYear(phase,env)
 if(part==='straw')return [straw,1,1,1]
 // Heads appear while the main stem is full-sized; scale at their attachment.
 if(part==='spikelet')return [heads,1-.36*seed,1-.49*seed,1-.58*seed]
 return [stems,1-.80*green,1-.11*green,1-.56*green]
}
