import './people-pack.js';
import {updateClimate} from './phenology28.js'
import {updateBeds} from './beds28.js'
import {treeCard} from './botany.js';
import {weatherStation} from './campus-weather.js';
import {weatherEffects} from './weather-effects.js';
import {installMemorial} from './memorial18.js';
import {walks} from './boulevard-buildings.js';
import {westGrove} from './west-trees.js';
import {westSchedule} from './campus-timetable.js';
import {serviceEngine,transitMeshes,campusBoard} from './campus-shuttle.js';
import {sceneDoors} from './scene-doors.js';
import {addEntryPortals} from './entry-portals.js';
import {doorView} from './door-view.js';
import {tourFlight} from './tour-flight.js';
import {inside as withinRing} from './simulation.js';
import {installCommunity} from './community.js';
import ui from './en-CA.cjs';
import {connectGuide} from './guide-data.js';
import {campusAtlas} from './campus-atlas.js';
import {controls} from './controls.js';
import {prepareOutput} from './atlas-output.js';
import {support} from './finish-contact.js';
import {campusRenderer} from './finish-render.js';
import {student} from './campus-avatar.js';
import {photoMode} from './photo-mode.js';
import {campusPassport} from './campus-passport.js';
import {bikeTrial} from './bike-trial.js';
import {playTools} from './play-tools.js';
import {playerContact} from './player-contact.js';
import * as T from 'three';
import ringsRoute from './rings-route.cjs';
import southRoute from './south-route.cjs';
import {commonsPlaces,arrivals} from './commons-ground.js';
import artsSite from './buchanan-site.json';
import towerSite from './tower-site.json';
import eastSite from './east-site.json';
import {world,ground as terrain,footHeight as ground,clamp,canWalk,safePoint,busAt,fleet,initPlayer,bounds,dist} from './simulation.js';
import {studyView} from './street-views.js';
import {makeWorld,lettering} from './landscape.js';
import {trackCanopyView} from './campus-canopy.js';
import {vehicleModel,stopsModel,pedestrians} from './transit.js';
import {campusRoom} from './campus-room.js';
import {roomInput} from './room-input.js';
import {supportActions,openCoffee} from './player-support.mjs';
import {mouseLook} from './mouse-look.mjs';
import {jumpMotion} from './jump.mjs';
import {campusFireworks} from './campus-fireworks.js';
import {details,waitingPassengers} from './details.js';
import {bikeSystem} from './bikes.js';
import {driveMotor,parkingSpace,powered,resetMotor,rotateMotor} from './motor-motion.js';
import {gameAudio} from './game-audio.js';
import {motorGarage} from './motor-models.js';
import {collectLocalLights,prepareTerrain} from './solar-depth.js';
import {campusWildlife} from './campus-wildlife.js';
import {updateStreetShadow} from './local-street-light.js';
import {observeLightingFrame,lightingBudget,updateFinishQuality} from './lighting-budget.js';
import {isPhone,qualityControl} from './quality.mjs';
import {framePace} from './frame-pace.js';
import {phoneSurface} from './phone-surface.js';
import {thumbstick,walkAxes} from './play-input.mjs';
import {sunlight,nightUniform} from './sun.js';
import {addJunction} from './junction.js';
import {junction} from './junction-traffic.js';
import {inJunction} from './junction-art.js';
import {route,routeStatus,directionAt} from './exchange-navigation.js';
import {addExchangeRoute} from './exchange-scene.js';
import {ladnerClock} from './ladner-clock.js';
import {localMapPainter} from './campus-map-tile.js';
import {arenaPlay,stadium,approach} from './arena-play.js';
import jadeArt from './arena-jade.jpg';
import {CENTER,edgeDistance,outsidePoint} from './arena-rules.js';
import {mapAround,nearestStreet,indexLandmark,streetLabels as campusStreetLabels,streetDestinations,transitPlaces,searchCatalog,landingPoint,relocate,buildingLabel,mappedBuildings,campusViews,districtLookup,mapSelection,frontageLabel} from './campus-navigation.js';

const app=document.querySelector('.world > canvas[tabindex]'),actions=document.querySelector('nav');
const stage=(percent,label)=>app.dispatchEvent(new CustomEvent('campus-load',{detail:[percent,label]}));
stage(14,ui.graphics);
prepareOutput(app).then(startCampus).catch(error=>{window.dispatchEvent(new Event('error'));throw error});
function startCampus(display){
const renderer=new T.WebGLRenderer({canvas:display.source,alpha:!!display.present,premultipliedAlpha:!display.present,antialias:!display.stats.mobile,powerPreference:'high-performance'});
renderer.outputColorSpace=T.SRGBColorSpace;
const phone=isPhone(),stick=thumbstick(detail=>window.dispatchEvent(new CustomEvent('ubc:stick',{detail})));
let preferences=null;try{preferences=window.localStorage;}catch{}
const quality=qualityControl({phone,light:display.stats.mobile,storage:preferences,budget:lightingBudget,
  query:new URLSearchParams(location.search).get('quality'),capable:renderer.extensions.has('EXT_color_buffer_float')});
const scene=new T.Scene();scene.background=new T.Color(0xc7dde4);scene.fog=new T.FogExp2(0xc2d6d6,.00039);
const streetFog=scene.fog;
const pace=framePace(lightingBudget,phone,new URLSearchParams(location.search).get('fps'));
const ambient=new T.HemisphereLight(0xe7f3fa,0xbbb09b,1.85);scene.add(ambient);const sun=new T.DirectionalLight(0xffefce,2.05);sun.position.set(-300,590,200);scene.add(sun);
const camera=new T.PerspectiveCamera(67,1,.13,7500),atlas=new T.OrthographicCamera(-1,1,1,-1,.1,9000);
stage(24,ui.building);
const updateWoods=makeWorld(scene,camera,mesh=>prepareTerrain(renderer,mesh,camera,scene.fog,quality.active));
stage(60,ui.transit);
const models=studyView?fleet.map(vehicleModel):[];models.forEach(m=>scene.add(m.root));
const stationSigns=stopsModel(scene),walkPeople=pedestrians(scene);
const wildlife=campusWildlife(scene,ground,canWalk);
const walker=student();walker.group.visible=false;scene.add(walker.group);
const updateContact=playerContact(scene,walker);
stage(69,ui.greenery);
const sky=details(scene),bikes=bikeSystem(scene),waiting=waitingPassengers(scene);
const drawMotor=motorGarage(scene,quality);
const updateSun=sunlight(scene,sun,ambient,sky,renderer,models,streetFog);
const updateJunction=addJunction(scene);
const updateExchange=addExchangeRoute(scene);
const localLights=collectLocalLights(scene);
const updateLadner=ladnerClock(scene);
const player=initPlayer(),held=new Set(),pointers=new Map();
const drone=tourFlight(player,world,canWalk,withinRing,ground);
const community=installCommunity(scene,player);
const jump=jumpMotion();
function land(){jump.reset();bikes.horse.reset();player.jumpHeight=0;}
function startJump(){return player.mode==='horse'?bikes.horse.jump(player):jump.start(player.mode)}
land();
const exchangeRide=document.documentElement.dataset.start==='exchange-night';
const nightRide=exchangeRide||document.documentElement.dataset.start==='junction-night';
if(nightRide){
  player.p=safePoint(junction.spawn.slice());player.mode='bike';
  player.yaw=Math.atan2(junction.center[0]-player.p[0],junction.center[1]-player.p[1]);player.pitch=.035;
}
if(exchangeRide){
  player.p=route.points[0].slice();const dir=directionAt(0);
  player.yaw=Math.atan2(dir[0],dir[1]);
}
if(studyView){
  if(studyView.mode==='bike')player.mode='bike';
  player.p=[studyView.x,studyView.z];player.yaw=Math.PI-studyView.bearing*Math.PI/180;player.pitch=studyView.pitch*Math.PI/180;
}
let active=false,time=studyView?.transitTime??0,mapMode=false,clockOffset=0,network=false,elapsed=0,notice='',noticeUntil=0,sessionStarted=false;
let currentBuses=[],lastFrame=performance.now(),bob=0,walkWeight=0;
let chase=true,walkChase=false,atlasZoom=1,atlasFocus=null;
const thirdPerson=()=>!drone.active&&!player.ride&&(player.mode==='walk'?walkChase:chase);
const sound=gameAudio(preferences);
let inspectTree;
const weatherFX=weatherEffects(scene);
function viewHeading(){
  const tour=thirdPerson()?(studyView?.round?ringsRoute.turn(player,studyView):southRoute.tourTurn(player,studyView)):0;
  return player.yaw+tour;
}
const commandButtons=new Map(),landmarks=new Map();
const bindings=[
  ['bike','B',ui.bike],['horse','H',ui.horse],['ferrari','G',ui.car],['moto','V',ui.moto],
  ['boost','Shift+W',ui.boost],['camera','C',ui.view,ui.switchView],['interact','E',ui.exit],
  ['firework','R',ui.fireworks],['map','M',ui.map,ui.campusMap],
  ['chat','Enter',ui.chat],['settings','Escape',ui.settings]
];
const qualityLabels=ui.quality;
const tiers=quality.options;
for(const tier of tiers)bindings.push([tier,'',qualityLabels[tier]]);
const extras=document.documentElement.hasAttribute('data-live-room')?supportActions:[];
bindings.push(['sound','K',ui.sound],...extras,['return','Escape',ui.back]);
const settingsIds=new Set([...tiers,'sound',...extras.map(([id])=>id),'return']);
let settingsOpen=false,loadingQuality=false,qualityFrame=0,qualityStarted=0;
function toggleSettings(){
  chat.suspend();stopInput();
  settingsOpen=!settingsOpen;
  lastStatusTick=-Infinity;
}
let boostPointer=null;
function boosting(){return boostPointer!==null||held.has('ShiftLeft')||held.has('ShiftRight')||stick.amount>.85}
function message(s,secs=4){notice=s;noticeUntil=performance.now()+secs*1000;}
function wake(){active=true;sessionStarted=true;}
function overview(){
  chat.suspend();
  stopInput();
  mapTouches.clear();mapGesture=null;
  mapMode=!mapMode;app.classList.toggle('navigating',mapMode);
  if(mapMode){const near=inJunction(...player.p,175);atlasZoom=near?14:1;atlasFocus=near?player.p.slice():null;}
  if(mapMode&&exchangeRide){
    const [x0,z0,x1,z1]=bounds([...route.points,player.p]),t=world.terrain;
    const span=Math.max((t.nz-1)*t.step,(t.nx-1)*t.step/camera.aspect)*1.02;
    atlasFocus=[(x0+x1)/2,(z0+z1)/2];atlasZoom=clamp(span/(Math.max(z1-z0,(x1-x0)/camera.aspect)+170),1,14);
  }
  scene.fog=mapMode?null:streetFog;
  resize();
  panel.hidden=!mapMode;locator.hidden=mapMode;
  if(mapMode)paper.draw(atlas.position,metresPerPixel,atlasZoom,player);
  if(mapMode)message(ui.selectGround);
}
function act(id){
  if(room.choosing||loadingQuality||passport.active||photo.active&&!['camera','sound'].includes(id))return;
  if(arena.prompt||arena.active&&!['camera','sound','chat'].includes(id))return;
  if(mapMode&&(id==='settings'||id==='chat'))overview();
  if(id==='settings'||id==='return'){toggleSettings();return}
  if(id==='sound'){sound.toggle();lastStatusTick=-Infinity;return}
  if(settingsOpen){
    if(id==='feedback'){chat.openFeedback();return}
    if(id==='coffee'){openCoffee();return}
    if(tiers.includes(id))setQuality(id);
    return;
  }
  if(id==='chat'){chat.openChat();return}
  if(id==='horse'&&(player.ride||interiors.busy||interiors.room||mapMode))return;
  if(bikes.horse.leap&&player.mode==='horse'&&(powered(id)||['home','bike','horse','interact'].includes(id)))return;
  if(id==='horse'&&player.mode!=='horse'&&!bikes.horse.fits(player.p,player.yaw)){
    message('Move to an open spot to mount');return;
  }
  if(id==='interact'&&!mapMode&&interiors.interact())return;
  if(drone.active){
    if(id==='map'||id==='home')switchFlight();
    else return;
  }
  if(id==='home'||id==='map')interiors.leave();
  if(interiors.busy)return;
  wake();
  if(id==='home'||id==='map'||id==='bike'||id==='horse'||id==='interact'||powered(id)){
    if(id!=='map'||player.mode!=='horse')land();
    stick.end();pointers.clear();boostPointer=null;
  }
  if(id==='firework'){if(!mapMode&&!player.ride)room.celebrate();return}
  if(id==='camera'){
    if(player.mode==='walk')walkChase=!walkChase;
    else {chase=!chase;message(chase?ui.third:ui.first);}
    return;
  }
  if(id==='home'){const history={taps:player.taps,validUntil:player.validUntil};Object.assign(player,initPlayer(),history);resetArrival();time=network?time:0;if(mapMode)overview();return;}
  if(id==='bike'||id==='horse'||powered(id)){
    const mode=player.mode===id?'walk':id;
    if(mode==='horse')chase=true;
    if(powered(mode)){
      const point=parkingSpace(mode,player.p,player.yaw);
      if(!point)return;
      player.p=point;chase=true;
    }
    resetMotor(player);
    player.mode=mode;player.pitch=mode==='walk'?0:-.14;
    message(player.mode==='walk'?ui.walking:mode==='horse'?(phone?'Horse · Push stick fully to gallop':'Horse · Shift to gallop · Space to jump · H to dismount'):ui.drive);return;
  }
  if(id==='interact'&&player.mode!=='walk'){
    player.mode='walk';player.speed=0;player.pitch=0;bob=0;message(ui.walking);
  }else if(id==='map')overview();
}
for(const [id,key,label,description=label] of bindings){
  const button=document.createElement('button');
  button.type='button';button.textContent=label;
  button.title=key?key+' · '+description:description;
  if(key)button.setAttribute('aria-keyshortcuts',key);
  button.hidden=settingsIds.has(id);
  actions.append(button);commandButtons.set(id,button);
  // A touch tap also dispatches mousedown after pointerup. Keep the editor focused.
  if(id==='feedback'||id==='chat')button.onmousedown=e=>e.preventDefault();
  if(id==='boost'){
    button.onpointerdown=e=>{
      if(e.button!==0||boostPointer!==null||mapMode||room.choosing||settingsOpen||loadingQuality)return;
      e.preventDefault();button.setPointerCapture(e.pointerId);
      boostPointer=e.pointerId;wake();
    };
    const release=e=>{if(e.pointerId===boostPointer)boostPointer=null};
    for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,release);
    button.oncontextmenu=e=>e.preventDefault();
    continue;
  }
  const run=()=>{act(id);button.blur()};
  // A second finger does not reliably produce a synthetic mouse click.
  // Consume the native tap once and ignore swipes off the control.
  let start,fromTouch=false;
  button.onpointerdown=e=>{
    fromTouch=e.pointerType==='touch';
    start=fromTouch?e:null;
  };
  button.onpointercancel=()=>{start=null};
  if(id==='bike')button.addEventListener('touchmove',e=>{
    if(start&&e.cancelable)e.preventDefault();
  },{passive:false});
  button.onpointerup=e=>{
    const origin=start;
    start=null;
    if(id==='bike'&&origin&&origin.pointerId===e.pointerId){
      const dx=e.clientX-origin.clientX,dy=e.clientY-origin.clientY;
      if(Math.abs(dx)>=26&&Math.abs(dx)>Math.abs(dy)){act(dx<0?'moto':'ferrari');button.blur();return}
    }
    if(origin&&e.pointerId===origin.pointerId&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)<16&&
       button.contains(document.elementFromPoint(e.clientX,e.clientY)))run();
  };
  button.onclick=e=>{if(!fromTouch||e.detail===0)run()};
}
const places=document.createElement('select');places.setAttribute('aria-label',ui.destination);places.add(new Option(ui.choosePlace,''));
for(const [name,display] of [['UBC Exchange','UBC Exchange'],['AMS Student Nest','The Nest'],['Irving K. Barber Learning Centre','Irving K. Barber'],['Museum of Anthropology','Museum of Anthropology'],['Wesbrook Community Centre','Wesbrook Village'],['UBC Farm - Farm Centre','UBC Farm'],['TRIUMF - Accelerator','TRIUMF']]){
  const b=world.buildings.find(b=>b[0]===name);if(!b)continue;const [x0,z0,x1,z1]=bounds(b[3][0]);const center=[(x0+x1)/2,(z0+z1)/2];
  const pos=name==='UBC Exchange'?initPlayer().p:safePoint([center[0],z1+9])||safePoint([x0-4,center[1]]);if(pos){places.add(new Option(display,name));landmarks.set(name,{pos,center});}
}
for(const [name,target] of arrivals)if(landmarks.has(name))landmarks.set(name,target);
places.add(new Option(junction.title,junction.title));landmarks.set(junction.title,{pos:junction.spawn,center:junction.center});
for(const courtyard of [artsSite.place,eastSite.place,towerSite.place,...commonsPlaces]){
  places.add(new Option(courtyard.name,courtyard.name));landmarks.set(courtyard.name,courtyard);
}
function resetArrival(selection){
  selectedArrival=selection?{point:player.p.slice(),title:selection}:null;
  currentName='';where=streetOrigin=overviewPosition=null;
  picker.selectedIndex=0;lastStatusTick=-Infinity;
}
function travelTo(p,lookAt,name,selection=name,onFoot=false){
  if(arena.active||arena.prompt)return false;
  if(drone.active)switchFlight();
  if(edgeDistance(...p)<.35){p=outsidePoint(...p);lookAt=CENTER;onFoot=true;}
  interiors.leave();
  if(!relocate(player,p,lookAt))return false;
  walks.resetDeck();
  // A walking viewpoint has no vehicle footprint. Running parkingSpace()
  // first can move the camera several metres sideways before dismounting.
  if(onFoot){player.mode='walk';walkChase=false;resetMotor(player)}
  if(player.mode==='horse'&&!bikes.horse.fits(player.p,player.yaw))player.mode='walk';
  if(powered(player.mode)){
    const clear=parkingSpace(player.mode,player.p,player.yaw);
    if(clear)player.p=clear;else player.mode='walk';
    resetMotor(player);
  }
  land();wake();stopInput();bob=0;
  resetArrival(selection);
  if(mapMode)overview();if(name)message(name);return true;
}
function teleportPlace(id){
  if(id===cafeName+' 星巴克')id=cafeName;
  const target=landmarks.get(id);
  return !!target&&travelTo(target.pos,target.center,target.name??id,target.name??id,target.kind==='interior');
}
function teleportPoint(x,z){
  const pos=landingPoint(x,z);return !!pos&&travelTo(pos,null,nearestStreet(pos),mapSelection([x,z],views,district));
}
actions.append(places);places.onchange=()=>{teleportPlace(places.value);places.selectedIndex=0;places.blur();};
const featuredPlaces=new Set(landmarks.keys());
const touch=phone?globalThis.PlayUBCTouch?.install({
  actions,look,stick,jump:()=>{
    if(drone.active)return;
    if(!player.ride&&!interiors.busy&&!arena.active&&!arena.prompt&&!settingsOpen&&!mapMode&&
       !room.choosing&&!chat.editing&&!loadingQuality&&startJump())wake();
  }
}):null;
const hud=controls(actions,commandButtons,places,settingsIds);
const cafePoint=(x,z)=>{const a=28*Math.PI/180;return [Math.cos(a)*(-270.65-x)+Math.sin(a)*(118.81+z),Math.sin(a)*(270.65+x)+Math.cos(a)*(118.81+z)]};
const cafeName='Starbucks · UBC Bookstore';
const cafeLanding=safePoint(cafePoint(12,-7));
if(cafeLanding){
  landmarks.set(cafeName,{pos:cafeLanding,center:cafePoint(12,3.5)});
  places.add(new Option(cafeName,cafeName));
}
const court=safePoint([-83,1000]);
if(court){
  landmarks.set('Hawthorn Place',{pos:court,center:[-91,972]});
  places.add(new Option('Hawthorn Place','Hawthorn Place'));
}
const westPoint=(u,v)=>[.882948*u+.469472*v,-.469472*u+.882948*v];
const west=safePoint(westPoint(-637,41));
if(west){
  landmarks.set('Ponderosa Commons',{pos:west,center:westPoint(-702,42)});
  places.add(new Option('Ponderosa Commons','Ponderosa Commons'));
}
places.add(new Option(stadium,stadium));landmarks.set(stadium,{pos:approach,center:CENTER});
for(const [title,x,z,u,v] of [
  ['Stone Garden Bell',-647.32,-273.55,-649.55,-273.57],
  ['Rabindranath Tagore',-671.08,-275.61,-670.06,-278.85],
  ['Irving Old Library',-349.24,-172.726,-332.05,-172.726],
  ['Earthquake Engineering Research Facility',-250.72,343.12,-265.09,344.54],
  ['Irving South Terrace',-313.68,-109.6,-310.2,-117.6],
  ['Irving Southwest Entrance',-328.86,-132.45,-320.9,-136.45],
  ['Goddess of Democracy',-194.83,-176.16,-190,-176],
  ['Memorial Road Steps',-609.9,-264.5,-580.1,-264.5],
  ['Main Campus Greenhouse',-654.74,450.1,-635.3,432.3],
  ['Irving East Entrance',-248.16,-171.44,-269.7,-173.35],
  ['Education Annex',-615.72,-255.4,-597.5,-241.1],['Buchanan A',-428.36,-320.22,-400.87,-320.81],
  ['Buchanan D',-309.63,-421.02,-309.1,-408.92],['Tuning Fork',-564.12,-259.98,-555.3,-257.7],
  ['Graduate Student Centre',-569.2,-409.64,-570.2,-438.41],
  ['W. Robert Wyman Plaza',-444.66,-254.54,-448.8,-265.38]]){
  const pos=safePoint(westPoint(x,z));
  if(!pos||landmarks.has(title))continue;
  landmarks.set(title,{pos,center:westPoint(u,v)});
  places.add(new Option(title,title));
}
const streetDoors={
  VBL10448:[-241.68,339.603,-231.88,340.41],VBL10357:[-245.91,346.61,-236,347.48],
  VBL10330:[-256.48,395.488,-271.7,393.54],VBL10329:[-249.45,444.17,-266.05,447.34],
  VBL10062:[-247.51,519.51,-229.432,524.851],VBL10064:[-245.498,492.171,-258.78,489.29],
  VBL10045:[-248.49,596.08,-262.19,599.64],
  VBL10066:[-246.74,512.49,-259.81,525.59],VBL10107:[-237.42,294.51,-219.18,297.6],
  VBL10082:[-260.01,263.61,-276.82,268.21],
  VBL10150:[-654.2,400.6,-670,391.5],VBL10362:[-654.74,450.1,-635.3,432.3],
  VBL10397:[-728.8,-264.4,-726.34,-246.54],
  VBL10335:[-550.18,-259.19,-551.34,-239.4],VBL10323:[-427.1,-320.04,-402.1,-320.42],
  VBL10405:[-502.12,-391.61,-520.23,-377.49],VBL10371:[-651,-414.47,-672,-415.51],
  VBL10249:[-581.7,-405.6,-581.19,-419.99],VBL10348:[-613.18,-399.36,-611.72,-384.68],
  VBL10411:[-629.17,-128.29,-615.3,-128.2],VBL10146:[-635.74,-64.08,-644.79,-67.41],
  VBL10343:[-635.63,-2.14,-643,-9.7],VBL10283:[-633.42,-161,-644.09,-171],
  VBL10228:[-632.88,-189.51,-621.48,-203.59],VBL10315:[-456.34,-350.04,-473.83,-352.38],
  VBL10138:[-502.62,-261.57,-502.88,-244.78],VBL10334:[79.46,512.7,70.07,512.67],
  VBL10318:[-7.25,395.2,-13.39,395.21],VBL10103:[46.75,399.86,46.61,404.82],
  VBL10311:[-624.62,142.05,-618.61,142.05],VBL10304:[-636.24,220,-641,219.94]
};
for(const [name,{pos}] of landmarks)indexLandmark(name,name===stadium?CENTER:pos);
const closeVisits=new Set(['Swing Building','Spruce House','Douglas T. Kenny Building','Continuing Studies Building','West Mall Annex','University Transition Program','Geography Building','Klinck Service Court','Ponderosa Office Annex','Old Fire Hall']);
let visited=new Set();try{visited=new Set(JSON.parse(localStorage.getItem('ubc.visits.v1')||'[]'));}catch{}
const more=document.createElement('optgroup');more.label=ui.buildings;
for(const b of [...mappedBuildings].sort((a,b)=>buildingLabel(a).localeCompare(buildingLabel(b)))){
  const id=b[0],name=buildingLabel(b);if(b[5]!=='UBC'||!id||landmarks.has(id)||b[6]==='VBL10054')continue;
  if(streetDoors[b[6]]){
    const [x,z,u,v]=streetDoors[b[6]],pos=safePoint(westPoint(x,z));
    if(pos){landmarks.set(id,{name,pos,center:westPoint(u,v)});more.append(new Option(name,id));continue;}
  }
  if(arrivals.has(id)){landmarks.set(id,arrivals.get(id));more.append(new Option(name,id));continue;}
  const [x0,z0,x1,z1]=bounds(b[3][0]),center=[(x0+x1)/2,(z0+z1)/2],pos=safePoint([center[0],z1+5])||safePoint([x1+4,center[1]]);
  if(pos){landmarks.set(id,{name,pos,center});more.append(new Option(name,id));}
}
places.append(more);const bikestops=document.createElement('optgroup');bikestops.label=ui.docks;
for(const dock of world.docks){const tag='🚲 '+dock.name,pos=safePoint([dock.p[0]+3,dock.p[1]+2]);if(!pos)continue;landmarks.set(tag,{pos,center:dock.p});bikestops.append(new Option(tag,tag));}
places.append(bikestops);
for(const dock of world.docks){const entry=landmarks.get('🚲 '+dock.name);if(entry){entry.kind='bike';entry.name=dock.name;}}
for(const [kind,entries] of [[ui.stops,transitPlaces.map(s=>({id:'bus:'+s.name,name:s.name,kind:'bus',center:s.p,pos:safePoint(s.p)}))],[ui.streets,streetDestinations]]){
  const group=document.createElement('optgroup');group.label=kind;
  for(const entry of entries){if(!entry.pos)continue;landmarks.set(entry.id,entry);group.append(new Option(entry.name,entry.id));}
  places.append(group);
}
const mapNames=exchangeRide?[{name:'Wesbrook Mall × Thunderbird Blvd',p:[route.points[0][0]-104,route.points[0][1]-5],minZoom:2}]:junction.names.map((name,index)=>({name,p:[junction.center[0]+(index?-56:31),junction.center[1]+(index?32:57)],minZoom:5}));
if(exchangeRide){
  for(const i of [1,3,7]){const m=route.marks[i];mapNames.push({name:m.name,p:[m.p[0]+(i===7?-42:55),m.p[1]-12],minZoom:2});}
}
mapNames.unshift({name:stadium,p:CENTER,minZoom:1,ring:true});
for(const name of featuredPlaces){const target=landmarks.get(name);if(!mapNames.some(m=>m.name===name))mapNames.push({name,p:target.center,minZoom:1});}
mapNames.push({name:'Hawthorn Place',p:[-83,1000],minZoom:1},{name:'Starbucks · UBC Bookstore',p:cafePoint(12,3.5),minZoom:4});
for(const label of campusStreetLabels)if(!mapNames.some(m=>m.name===label.name))mapNames.push(label);
for(const [name,target] of landmarks){
  if(!target.kind&&!featuredPlaces.has(name)&&!mapNames.some(m=>m.name===(target.name??name)))mapNames.push({name:target.name??name,p:target.center,minZoom:13});
}
stage(79,ui.drawing);
const paper=campusAtlas(app,mapNames,exchangeRide?route.points:null);
let metresPerPixel,previousSize='',lensRise=0,photoPixels=0;
function resize(){
  const width=Math.max(1,app.parentElement.clientWidth),height=Math.max(1,app.parentElement.clientHeight);
  const ratio=Math.max(photoPixels&&Math.min(4,Math.sqrt(photoPixels/(width*height))),quality.ratio(window.devicePixelRatio,width,height));
  const size=width+'x'+height+'@'+ratio;
  if(size!==previousSize){renderer.setDrawingBufferSize(width,height,ratio);display.resize?.();previousSize=size;}
  camera.aspect=width/height;
  if(studyView)camera.fov=2*Math.atan(Math.tan(studyView.hfov*Math.PI/360)/camera.aspect)*180/Math.PI;
  camera.updateProjectionMatrix();
  const lensShift=studyView?.shift||lensRise;
  if(lensShift)camera.setViewOffset(width,height,0,-height*lensShift,width,height);
  else if(camera.view)camera.clearViewOffset();
  const t=world.terrain,spanX=(t.nx-1)*t.step,spanZ=(t.nz-1)*t.step,full=Math.max(spanZ,spanX/camera.aspect)*1.02;
  atlas.left=-full*camera.aspect/2;atlas.right=-atlas.left;atlas.top=full/2;atlas.bottom=-atlas.top;atlas.zoom=atlasZoom;atlas.updateProjectionMatrix();
  const [cx,cz]=atlasFocus||[t.x+spanX/2,t.z+spanZ/2];atlas.position.set(cx,5200,cz);atlas.up.set(0,0,-1);atlas.lookAt(cx,0,cz);atlas.updateMatrixWorld();
  metresPerPixel=full/(atlasZoom*height);
  paper.invalidate(mapMode);
}
const mapTouches=new Map();let mapGesture=null;
function mapAt(x,y){
  const rect=app.getBoundingClientRect(),p=new T.Vector3((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2,0).unproject(atlas);
  return [p.x,p.z];
}
function mapAnchor(anchor,x,y,zoom){
  const rect=app.getBoundingClientRect(),scale=(atlas.top-atlas.bottom)/(zoom*rect.height),t=world.terrain;
  atlasZoom=zoom;
  atlasFocus=[clamp(anchor[0]-(x-rect.left-rect.width/2)*scale,t.x,t.x+(t.nx-1)*t.step),
    clamp(anchor[1]-(y-rect.top-rect.height/2)*scale,t.z,t.z+(t.nz-1)*t.step)];
  if(zoom===1)atlasFocus=null;resize();
}
function stopInput(){
  mouse.release();
  touch?.cancel();
  boostPointer=null;
  arena.drop();
  held.clear();pointers.clear();stick.end();mapTouches.clear();mapGesture=null;
}
const pocket=display.stats.mobile?phoneSurface(display.source,stopInput):null;
resize();window.addEventListener('resize',()=>{
  stopInput();
  if(pocket)pocket.request(performance.now());
  else resize();
});
window.addEventListener('blur',stopInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopInput()});
app.addEventListener('wheel',e=>{if(!mapMode)return;e.preventDefault();
  mapAnchor(mapAt(e.clientX,e.clientY),e.clientX,e.clientY,clamp(atlasZoom*Math.exp(-e.deltaY*.002),1,52));
},{passive:false});
const keyboard={Home:'home'};
const supportsPopover=CSS.supports('selector(:popover-open)');
const panelOpen=()=>supportsPopover&&document.querySelector(':popover-open');
for(const [id,key] of bindings)if(/^[A-Z]$/.test(key))keyboard['Key'+key]=id;
addEventListener('keydown',e=>{
  if(room.choosing||loadingQuality||firstCampusFrame)return;
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&(photo.key(e)||passport.key(e))){e.preventDefault();return}
  if(passport.active)return;
  if(e.code==='Escape'){
    if(e.repeat||e.isComposing||panelOpen())return;
    if(arena.escape()){e.preventDefault();return}
    if(mapMode)overview();
    else toggleSettings();
    return;
  }
  if(e.target.closest?.('select,input,textarea,[contenteditable=true]'))return;
  if(settingsOpen&&e.code!=='KeyK')return;
  if(arena.inputs(e)){e.preventDefault();return}
  if(!mapMode&&!arena.active&&!arena.prompt&&!chat.editing&&!e.isComposing&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    if(e.code==='KeyJ'&&!player.ride&&player.mode==='walk'){
      if(!e.repeat&&!memorial.open)switchFlight();
      e.preventDefault();return;
    }
    if(drone.active&&['Space','KeyQ'].includes(e.code)){
      held.add(e.code);wake();e.preventDefault();return;
    }
  }
  if(e.code==='Space'||e.key===' '){
    if(interiors.busy||mapMode||player.ride||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||
       e.target.closest?.('button,select,[contenteditable]'))return;
    e.preventDefault();
    if(!e.repeat&&startJump())wake();
    return;
  }
  if(e.code==='KeyK'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing){
    if(!e.repeat)act('sound');
    return;
  }
  if(tools.key(e)){e.preventDefault();return}
  if(keyboard[e.code]&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();if(!e.repeat&&(!mapMode||!powered(keyboard[e.code])))act(keyboard[e.code]);return;}
  if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'].includes(e.code)){
    if(mapMode)return;
    wake();e.preventDefault();held.add(e.code);
  }
});addEventListener('keyup',e=>{held.delete(e.code);if(e.code==='Tab')arena.press('score',false)});
function look(dx,dy){
  if(powered(player.mode))rotateMotor(player,-dx*.003);
  else if(player.mode==='horse')bikes.horse.rotate(player,-dx*.003);
  else player.yaw-=dx*.003;
  const limit=drone.active?1.51:1.05;
  player.pitch=clamp(player.pitch-dy*.0027,-limit,limit);
}
app.addEventListener('contextmenu',e=>e.preventDefault());
const mouse=mouseLook(app,{
  enabled:!phone,turn:look,aiming:()=>arena.active,
  playing:()=>!passport.active&&!memorial.open&&!arena.prompt&&!mapMode&&!room.choosing&&!chat.editing&&!settingsOpen&&!loadingQuality&&
    !app.hasAttribute('aria-busy')&&!panelOpen()
});
app.addEventListener('pointerdown',e=>{
  if(room.choosing||arena.prompt||chat.editing||settingsOpen||app.hasAttribute('aria-busy'))return;
  wake();app.focus();
  if(mapMode){
    if(e.button!==0)return;
    app.setPointerCapture(e.pointerId);mapTouches.set(e.pointerId,[e.clientX,e.clientY]);
    if(mapTouches.size===1)mapGesture={origin:[e.clientX,e.clientY],anchor:mapAt(e.clientX,e.clientY),moved:false};
    if(mapTouches.size===2){const [a,b]=mapTouches.values(),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
      mapGesture={pinch:true,moved:true,length:Math.max(1,dist(a,b)),zoom:atlasZoom,anchor:mapAt(x,y)};}
    return;
  }
  if(e.pointerType==='mouse'&&e.button!==0&&e.button!==2)return;
  if(e.pointerType==='mouse'){
    mouse.begin(e);
    if(arena.active)arena.press(e.button===2?'guard':'bolt',true);
    return;
  }
  app.setPointerCapture(e.pointerId);
  if(e.pointerType==='touch'&&e.offsetX<app.clientWidth*.45){
    if(!touch?.start(e))stick.begin(e.pointerId,e.clientX,e.clientY,46);
    return;
  }
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
});
app.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&!mapMode)return;
  if(mapMode&&mapGesture&&mapTouches.has(e.pointerId)){
    const pos=[e.clientX,e.clientY];mapTouches.set(e.pointerId,pos);
    if(mapGesture.pinch&&mapTouches.size===2){const [a,b]=mapTouches.values();
      mapAnchor(mapGesture.anchor,(a[0]+b[0])/2,(a[1]+b[1])/2,clamp(mapGesture.zoom*dist(a,b)/mapGesture.length,1,52));}
    else if(!mapGesture.pinch&&(mapGesture.moved||dist(pos,mapGesture.origin)>5)){
      mapGesture.moved=true;mapAnchor(mapGesture.anchor,...pos,atlasZoom);}
    return;
  }
  if(stick.move(e.pointerId,e.clientX,e.clientY))return;
  const p=pointers.get(e.pointerId);if(!p)return;look(e.clientX-p.x,e.clientY-p.y);p.x=e.clientX;p.y=e.clientY;
});
addEventListener('mouseup',e=>{if(arena.active&&(e.button===0||e.button===2))arena.press(e.button===2?'guard':'bolt',false)});
app.addEventListener('pointerleave',e=>{
  if(e.pointerType==='mouse'&&arena.active){
    arena.press('bolt',false);arena.press('guard',false);
  }
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])app.addEventListener(ev,e=>{
  if(arena.active&&e.pointerType==='mouse'&&ev==='pointercancel')arena.drop();
  stick.end(e.pointerId);pointers.delete(e.pointerId);
  if(!mapTouches.delete(e.pointerId))return;
  if(ev==='pointercancel')mapGesture=null;
  if(ev==='pointerup'&&mapGesture&&!mapGesture.moved&&dist(mapGesture.origin,[e.clientX,e.clientY])<=5){
    if(!teleportPoint(...mapAt(e.clientX,e.clientY)))message(ui.outside);
  }
  if(!mapTouches.size)mapGesture=null;
});
let driveInput=0,motorImpact=0;
function stepWalk(dt){
  driveInput=motorImpact=0;
  if(mapMode||settingsOpen||loadingQuality||arena.prompt||passport.active)return false;
  if(trial.holding){player.speed=0;return false}
  const arrows=Number(held.has('ArrowLeft'))-Number(held.has('ArrowRight'));
  if(!powered(player.mode)&&player.mode!=='horse')player.yaw+=arrows*dt*1.75;
  let forward=Number(held.has('KeyW')||held.has('ArrowUp')||boostPointer!==null)-Number(held.has('KeyS')||held.has('ArrowDown'));
  let left=Number(held.has('KeyA'))-Number(held.has('KeyD'));
  const sprint=boosting();
  if(drone.active){
    if(stick.active){left=stick.left;forward=stick.forward}
    const vertical=Number(held.has('Space'))-Number(held.has('KeyQ'));
    if(!chat.editing&&!room.choosing&&!firstCampusFrame)drone.advance(dt,forward,left,vertical,sprint,interiors);
    return false;
  }
  if(arena.active){
    if(stick.active){left=stick.left;forward=stick.forward}
    const v=(arena.guarding?3.1:6.2)*dt/Math.max(1,Math.hypot(left,forward)),s=Math.sin(player.yaw),c=Math.cos(player.yaw);
    const distance=arena.step((s*forward+c*left)*v,(c*forward-s*left)*v);
    bob+=distance*2.8;return distance;
  }
  if(stick.active&&player.mode!=='walk'){
    left=stick.left;forward=stick.forward;
    if(Math.abs(forward)<.09)forward=0;
    if(boostPointer!==null&&forward>=0)forward=1;
  }
  if(player.mode!=='walk')driveInput=forward;
  if(powered(player.mode)){
    motorImpact=driveMotor(player,dt,forward,left+arrows,sprint);
    return false;
  }
  if(bikes.update(player,dt,forward,player.mode==='horse'?clamp(left+arrows,-1,1):left,sprint))return false;
  let speed=(sprint?6.8:2.6)/Math.max(1,Math.hypot(left,forward));
  if(stick.active&&boostPointer===null){
    ({left,forward}=walkAxes(stick));
    speed=1;
  }
  const dx=(Math.sin(player.yaw)*forward+Math.cos(player.yaw)*left)*speed*dt,dz=(Math.cos(player.yaw)*forward-Math.sin(player.yaw)*left)*speed*dt;
  if(interiors.step(dx,dz))return false;
  const p=player.p,[oldX,oldZ]=p;
  const step=q=>canWalk(q)&&walks.canStep(p,q,ground);
  if(dx&&step([p[0]+dx,p[1]]))p[0]+=dx;
  if(dz&&step([p[0],p[1]+dz]))p[1]+=dz;
  const distance=Math.hypot(p[0]-oldX,p[1]-oldZ);bob+=distance*2.8;return distance;
}
let lastStatusTick=-1;
const arena=arenaPlay({scene,player,camera,walker,student,app,held,stick,sound,land,jadeArt,deck:document.getElementById('jade-deck'),view:thirdPerson,
  stop:stopInput,setView:v=>{walkChase=v},invalidate:()=>{lastStatusTick=-Infinity;arrivalUntil=0},
  jump:()=>jump.start('walk')});
const fireworks=campusFireworks(scene,sound);
const room=campusRoom(scene,bikes,()=>{
  const body=drone.body;
  return {x:body.p[0],y:support(...body.p)+player.jumpHeight,z:body.p[1],
    yaw:body.yaw,pitch:body.pitch,mode:body.mode,
    rear:body.mode==='horse'?Math.round(bikes.horse.lift*100):undefined};
},fireworks,offset=>{
  if(offset===null){network=false;return;}
  clockOffset=!network||Math.abs(offset-clockOffset)>1?offset:clockOffset+(offset-clockOffset)*.18;
  network=true;
},arena);
let skyReadout='',street='',streetOrigin=null,indoorMinute=-1;
function snapshot(){
  return {...room.snapshot(),arena:arena.snapshot(),horse:player.mode==='horse'?bikes.horse.describe():null,jumpHeight:player.jumpHeight,position:player.p.slice(),heading:player.yaw,viewHeading:viewHeading(),mode:player.mode,ride:player.ride,clock:skyReadout.split(' ')[0],
    phase:skyReadout.split(' ')[1],preview:false,street,mapOpen:mapMode,
    mapZoom:atlasZoom,mapCenter:[atlas.position.x,atlas.position.z],speed:player.speed,cameraMode:thirdPerson()?'third':'first'};
}
const paintMap=localMapPainter(exchangeRide?route.points:[]);
function setQuality(mode){
  if(loadingQuality||!tiers.includes(mode))return false;
  if(lightingBudget.quality===mode)return true;
  if(!app.hasAttribute('aria-busy')&&!mapMode){
    chat.suspend();stopInput();loadingQuality=true;qualityStarted=performance.now();
    room.setLoading(true);
    app.dispatchEvent(new Event('campus-reload'));
    stage(14,qualityLabels[mode]);
  }
  quality.select(mode);
  if(loadingQuality){
    // Give the reusable loading canvas a paint before reallocating render targets.
    qualityFrame=0;
  }else resize();
  window.dispatchEvent(new CustomEvent('ubc:quality',{detail:campusAPI.graphics()}));
  return true;
}
const campusAPI=Object.freeze({
  joinGuest:room.joinGuest,setNickname:room.setNickname,sendChat:room.sendChat,chatHistory:room.chatHistory,
  graphics:()=>({...display.read(),quality:lightingBudget.quality,activeQuality:quality.active,
    fps:pace.fps,fpsLimit:pace.limit,fpsTarget:pace.target,pressure:lightingBudget.pressure,
    qualityOptions:quality.options,pixelRatio:renderer.getPixelRatio()}),setQuality,
  snapshot,interiors:()=>interiors.state(),creations:community.list,searchPlaces:(text,limit)=>searchCatalog(landmarks,text,limit),teleportPlace,teleportPoint,
  drawNearby:(canvas,options)=>paintMap(canvas,player.p,player.yaw,options),
  nearbyMap:({radius}={})=>{
    const data=mapAround(player.p,radius);
    data.route=exchangeRide?route.points:[];data.heading=player.yaw;
    return typeof structuredClone==='function'?structuredClone(data):JSON.parse(JSON.stringify(data));
  },
  toggleMap:()=>act('map'),
});
Object.defineProperty(window,'ubcCampus',{value:campusAPI,configurable:false});
const clockSlot=document.querySelector('[data-ubc-clock]');
const clockSummary=clockSlot?.parentElement.querySelector('small');
const campusLabel=clockSummary?.textContent;
const onlineSlot=document.querySelector('[data-ubc-online]');
onlineSlot.parentElement.addEventListener('click',()=>clockSummary.click());
const chat=roomInput(room,app,clockSummary,()=>arena.prompt||mapMode||settingsOpen||loadingQuality||firstCampusFrame,stopInput,touch?.enter);
const memorial=installMemorial(scene,terrain,player,()=>!firstCampusFrame&&!room.choosing&&!mapMode&&
  !chat.editing&&!settingsOpen&&!loadingQuality&&!interiors.busy&&!drone.active&&!arena.active&&!arena.prompt&&!player.ride&&!panelOpen(),stopInput);

// Photo mode, the passport and the time trial share one guard: only one of them
// opens, and never over a room choice, the map, the arena or a text field.
const free=()=>!firstCampusFrame&&!loadingQuality&&!room.choosing&&!mapMode&&!settingsOpen&&!chat.editing&&
  !arena.active&&!arena.prompt&&!memorial.open&&!interiors.busy&&!player.ride&&!studyView&&!panelOpen();
const sight=new T.Vector3();
const viewPitch=()=>interiors.room?player.pitch:Math.asin(clamp(camera.getWorldDirection(sight).y,-1,1));
const photo=photoMode({canvas:app,camera,message,stopInput,
  place:()=>currentName||street||'UBC Vancouver',time:()=>clockSlot?.textContent||'',
  mayOpen:()=>free()&&!passport.active&&!trial.active,mayRise:()=>!interiors.room,
  level(){
    if(!thirdPerson()||interiors.room){player.pitch=0;return}
    // The chase camera looks at a point three metres ahead of the player.
    // Raise that point to the height of the lens.
    const ahead=Math.hypot(camera.position.x-player.p[0]-3*Math.sin(player.yaw),camera.position.z-player.p[1]-3*Math.cos(player.yaw));
    player.pitch=clamp(player.pitch-Math.tan(viewPitch())*ahead/2,-1.05,1.05);
  },
  rise(value){lensRise=value;resize()},
  // A saved picture deserves more pixels than a moving frame.
  fine(on){photoPixels=on?(phone?2.6e6:6e6):0;resize()},onChange:()=>{lastStatusTick=-Infinity}});
const passport=campusPassport({places:()=>[...featuredPlaces],visited,stopInput,
  travel:name=>{trial.cancel();return teleportPlace(name)},
  distance:name=>dist(landmarks.get(name).pos,player.p),
  mayOpen:()=>free()&&!photo.active&&!trial.active,onChange:()=>{lastStatusTick=-Infinity}});
const trial=bikeTrial({scene,ground,message,mode:()=>player.mode,
  mayStart:()=>free()&&!photo.active&&!passport.active,
  goTo(p,lookAt){
    if(!travelTo(p,lookAt,null,null,true))return false;
    player.mode='bike';player.pitch=-.14;chase=true;return true;
  },onChange(){stopInput();lastStatusTick=-Infinity}});
const tools=playTools(document.querySelector('.readouts'),[
  {key:'P',label:'Photo mode',icon:'camera',run:photo.toggle},
  {key:'L',label:'Campus passport',icon:'passport',run:passport.toggle},
  {key:'T',label:'Bike time trial',icon:'flag',run:trial.toggle}
],()=>free()&&!photo.active&&!passport.active);

app.classList.add('pointer');
const roomLabel=count=>count===null?'':ui.online(count);
const miniSlot=document.querySelector('canvas[data-ubc-minimap]');
const locator=document.querySelector('.locator'),panel=document.querySelector('.map-panel'),search=panel.querySelector('input'),hits=panel.querySelector('[data-hits]'),streetSlot=locator.querySelector('[data-street]');
search.addEventListener('input',()=>{
  hits.replaceChildren();if(!search.value.trim())return;
  for(const item of campusAPI.searchPlaces(search.value,5)){
    const button=document.createElement('button');button.type='button';button.textContent=item.name;
    button.onclick=()=>{if(teleportPlace(item.id)){search.value='';hits.replaceChildren();app.focus();}};hits.append(button);
    if(document.documentElement.hasAttribute('data-live-room'))connectGuide(button,item);
  }
});
panel.addEventListener('click',e=>{
  const action=e.target.dataset.map;if(!action)return;
  if(action==='close'){overview();app.focus();return;}
  if(action==='all'){atlasFocus=null;atlasZoom=1;}
  if(action==='me'){atlasFocus=player.p.slice();atlasZoom=12;}
  if(action==='in'||action==='out'){atlasFocus=[atlas.position.x,atlas.position.z];atlasZoom=clamp(atlasZoom*(action==='in'?1.65:1/1.65),1,52);if(atlasZoom===1)atlasFocus=null;}
  resize();
});
document.querySelector('[data-ubc-map-toggle]')?.addEventListener('click',campusAPI.toggleMap);
let miniView=null;
const arrival=document.querySelector('#arrival');
// Keep the place label above the full controls, including wrapped hints and speed.
new ResizeObserver(([entry])=>{
  arrival.style.setProperty('--controls-height',entry.contentRect.height+'px');
}).observe(actions.parentElement);
let where,selectedArrival=null,cueYaw=0;
const queryTour=new URLSearchParams(location.search);
const launchTour=queryTour.get('drone')==='1'&&!player.ride&&player.mode==='walk'&&!studyView&&!nightRide;
if(launchTour)walkChase=drone.toggle(walkChase);
const interiors=sceneDoors(player,()=>{stopInput();land();walkChase=false;where=null;selectedArrival=null},message,drone);
if(launchTour&&queryTour.has('door'))Object.assign(drone.body,{p:player.p.slice(),yaw:player.yaw,pitch:player.pitch});
const updatePortals=addEntryPortals(scene,interiors.doors,ground,nightUniform);
const doorway=doorView(renderer,scene,ground,phone);
function switchFlight(){
  stopInput();land();overviewPosition=null;
  if(drone.active){doorway.hide();interiors.leave()}
  else interiors.room?.enableFlight();
  walkChase=drone.toggle(walkChase);
  wake();
}
for(const {from,yaw,room:r} of interiors.doors){
  landmarks.set('scene-'+r.id,{name:r.title,pos:from,center:[from[0]+Math.sin(yaw),from[1]+Math.cos(yaw)],kind:'interior'});
}
const district=districtLookup(landmarks,featuredPlaces);
let currentName='',arrivalUntil=0;
function showLocation(now){
  if(selectedArrival&&dist(player.p,selectedArrival.point)>=12){selectedArrival=null;where=null}
  if(mapMode||where&&dist(player.p,where)<2&&Math.abs(player.yaw-cueYaw)<.15)return;
  cueYaw=player.yaw;
  where=player.p.slice();
  const hawthorn=dist(where,[-95,991])<74;
  let title=district(where,currentName),caption=street;
  if(hawthorn){caption='Hawthorn Place';if(!/^(Cascara|Sumac|Gardenia) House$/.test(title))title='Hawthorn Lane'}
  if(title.startsWith('Ponderosa Commons')){caption='West Mall';title='Ponderosa Commons'}
  if(cafeLanding&&dist(where,cafeLanding)<16){title='Starbucks';caption='UBC Bookstore'}
  // A viewpoint can be on the opposite sidewalk from its destination.
  // Prefer the chosen label until the player leaves the landing area.
  title=frontageLabel(where,cueYaw)||title;
  const entrance=interiors.doors.find(d=>dist(where,d.from)<14&&Math.cos(cueYaw-d.yaw)>.5&&
    Math.abs((where[0]-d.from[0])*Math.cos(d.yaw)-(where[1]-d.from[1])*Math.sin(d.yaw))<5.8);
  if(entrance)title=entrance.room.site;
  if(selectedArrival){title=selectedArrival.title;caption=street}
  title=title||street||'UBC Vancouver';
  if(interiors.room){title=interiors.room.info.title;caption='@'+interiors.room.info.author}
  if(currentName===title)return;
  currentName=title;
  arrivalUntil=now+4000;
  const small=document.createElement('span'),large=document.createElement('b');
  small.textContent=caption&&caption!==title?caption:'UBC Vancouver';large.textContent=title;
  arrival.replaceChildren(small,large);
}
function syncHUD(state){
  locator.hidden=state.mapOpen||room.choosing;panel.hidden=!state.mapOpen;
  const road=state.street||'UBC Vancouver';if(streetSlot.textContent!==road)streetSlot.textContent=road;
  const metric=pace.fps===null?'':' · '+pace.fps+' FPS';
  const remaining=arena.timer;
  const label=remaining?stadium+' · '+remaining:campusLabel;

  if(clockSummary&&clockSummary.textContent!==label)clockSummary.textContent=label;
  onlineSlot.parentElement.hidden=state.online===null;
  const count=state.online===null?'':roomLabel(state.online)+metric;
  if(onlineSlot.textContent!==count)onlineSlot.textContent=count;
  if(!miniSlot||state.mapOpen)return;
  const p=state.position;
  if(!miniView||dist(miniView.p,p)>.35||Math.abs(miniView.angle-state.heading)>.016||
    miniView.w!==miniSlot.width||miniView.h!==miniSlot.height){
    campusAPI.drawNearby(miniSlot,arena.active?{radius:164}:undefined);
    miniView={p,angle:state.heading,w:miniSlot.width,h:miniSlot.height};
  }
}
let trafficEpoch=null;
stage(86,ui.lighting);
let warmPercent=86,firstCampusFrame=true,settleSince=0,stableFrames=0;
const renderCampus=campusRenderer(renderer,scene,camera,display,quality,fraction=>{
  const percent=86+Math.floor(11*fraction);
  if(percent>warmPercent)stage(warmPercent=percent,ui.lighting);
});
function frame(now){
  if(pocket){
    if(pocket.lost||document.hidden){
      // Preserve the room heartbeat while the browser restores WebGL.
      if(!firstCampusFrame&&!document.hidden)room.poll(now);
      lastFrame=now;
      requestAnimationFrame(frame);
      return;
    }
    pocket.flush(now,resize);
  }
  if(!pace.due(now,!firstCampusFrame&&!loadingQuality&&!mapMode&&!document.hidden,!!interiors.room)){
    requestAnimationFrame(frame);return;
  }
  const frameStart=performance.now();
  if(loadingQuality){
    // Let the worker paint its first frame before shader compilation stalls the main thread.
    if(!qualityFrame&&now-qualityStarted<140){requestAnimationFrame(frame);return}
    qualityFrame++;
    if(qualityFrame===1){requestAnimationFrame(frame);return}
    if(qualityFrame===2){stage(54,ui.graphics);resize()}
  }
  const seconds=(now-lastFrame)/1000;
  if(!firstCampusFrame&&!loadingQuality){
    const {economy,reduced}=lightingBudget;
    observeLightingFrame(document.hidden||mapMode||interiors.room?0:seconds);
    if(lightingBudget.reduced!==reduced||(lightingBudget.quality==='auto'&&lightingBudget.economy!==economy))resize();
  }
  updateFinishQuality();
  const dt=clamp(seconds,0,.075);lastFrame=now;
  if(network)time=Math.max(0,now/1000+clockOffset);else if(active)time+=dt;
  if(studyView){currentBuses=fleet.map(v=>busAt(v,time));currentBuses.forEach((b,i)=>models[i].update(b));}
  else currentBuses=westTime.tick(now);
  if(studyView)westTime.tick(now);
  const distance=memorial.open?0:stepWalk(dt)||0,walking=distance>0;
  memorial.update();
  arena.tick(!drone.active&&!memorial.open&&!firstCampusFrame&&!mapMode&&!room.choosing&&!chat.editing&&!settingsOpen&&!loadingQuality&&!interiors.busy);
  if(overviewPosition&&(dist(overviewPosition,player.p)>.01||player.mode!=='walk'))overviewPosition=null;
  // A longer lens for the elevation from across the pool. Keep the whole
  // front in view on narrow screens. Walking immediately releases the lens.
  const elevationZoom=overviewPosition&&Number(picker.value)===340&&!studyView
    ?Math.min(2.43,1.66*camera.aspect):1;
  if(camera.zoom!==elevationZoom){camera.zoom=elevationZoom;camera.updateProjectionMatrix();}
  community.step(now/1000,!drone.active&&!room.choosing&&!firstCampusFrame&&!loadingQuality&&!settingsOpen&&!chat.editing,mapMode,message);
  if(player.mode!=='horse')player.jumpHeight=jump.step(dt);
  sound.update(player,mapMode||settingsOpen||loadingQuality,distance,boosting(),driveInput,motorImpact,chase,dt);
  if(!arena.active||mapMode){
    if(drone.active){
      camera.position.set(player.p[0],ground(...player.p)+drone.height,player.p[1]);
    }else if(player.mode==='ferrari'){
      const x=player.p[0]+Math.sin(player.yaw),z=player.p[1]+Math.cos(player.yaw);
      camera.position.set(x,support(x,z)+1.13,z);
    }else if(player.mode!=='walk'){
      const x=player.p[0]-.38*Math.sin(player.yaw),z=player.p[1]-.38*Math.cos(player.yaw);camera.position.set(x,player.mode==='horse'?support(...player.p)+2.35:ground(...player.p)+1.59,z);
    }else camera.position.set(player.p[0],ground(...player.p)+(overviewPosition?viewHeight:studyView?.opticalHeight&&Math.hypot(player.p[0]-studyView.x,player.p[1]-studyView.z)<.02?studyView.opticalHeight:1.65)+(walking?Math.sin(bob)*.045:0),player.p[1]);
  }
  let localSky=skyReadout;
  // The room has its own camera and lights. Keep the clock, audio and room
  // network in sync without streaming invisible street geometry or vehicles.
  const inside=!!interiors.room&&!mapMode&&!loadingQuality&&!firstCampusFrame;
  if(inside){
    // Keep the campus reflected in the glass on the same clock, including
    // a day/night switch made while the pilot is still in the room.
    const minute=Math.floor(westTime.date.getTime()/60000);
    if(indoorMinute!==minute){
      localSky=updateSun(westTime.date,false,camera.position,now/1000);
      indoorMinute=minute;
    }
    walker.group.visible=false;sound.ambience(player,currentBuses,nightUniform.value,0,true);
  }else indoorMinute=-1;
  if(!mapMode&&!inside){
  walkWeight=T.MathUtils.damp(walkWeight,walking?1:0,17,dt);
  walker.group.visible=thirdPerson()&&player.mode==='walk'&&!mapMode;
  if(walker.group.visible||arena.active&&!mapMode){
    walker.group.position.set(player.p[0],support(...player.p)+player.jumpHeight,player.p[1]);
    walker.group.rotation.y=player.yaw;walker.step(bob,walkWeight,arena.active||boosting(),dt,arena.pose());
  }
  if(arena.active){
    // The arena camera already casts its own cover ray.
    arena.follow();
    if(thirdPerson())trackCanopyView(camera,player.p[0],ground(...player.p)+1.1,player.p[1]);
    else trackCanopyView(null);
  }else{
    const viewYaw=viewHeading(),sin=Math.sin(viewYaw),cos=Math.cos(viewYaw);
    camera.lookAt(camera.position.x+sin*Math.cos(player.pitch),camera.position.y+Math.sin(player.pitch),camera.position.z+cos*Math.cos(player.pitch));
    if(thirdPerson()&&!mapMode){
      const [px,pz]=player.p;
      const car=player.mode==='ferrari';
      const mounted=player.mode==='horse';
      const reach=mounted?6.18:car?6.85+Math.max(0,player.speed)*.025:player.mode==='bike'&&studyView?.guided?studyView.followDistance:4.3;
      let back=0;for(let d=.20;d<=reach;d+=.20){if(!canWalk([px-d*sin,pz-d*cos],true))break;back=d;}
      // Small side offset for the stationary rear only, with clearance.
      const arc=mounted?.33*bikes.horse.display:0;
      let side=arc*back;
      for(let d=.2;side>0&&d<=back;d+=.2){
        if(!canWalk([px-d*(sin-arc*cos),pz-d*(cos+arc*sin)],true)){side=0;break;}
      }
      const eyeX=px-back*sin+side*cos,eyeZ=pz-back*cos-side*sin;
      camera.position.set(eyeX,Math.max(ground(eyeX,eyeZ)+.30,ground(...player.p)+(mounted?(back<1.8?3.6:2.65):car&&back<2.8?3.65:2.13)+back*.17),eyeZ);
      if(back<.65)walker.group.visible=false;
      const pad=powered(player.mode)&&phone?clamp((560-app.clientHeight)/160,0,1):0;
      camera.lookAt(px+sin*3,ground(...player.p)+(mounted?(phone?1:1.36):car?.88:1.36)+player.pitch*2-pad*(car?1.71:1.58),pz+cos*3);
      trackCanopyView(camera,px,ground(px,pz)+1.1,pz);
    }else trackCanopyView(null);
    const rear=player.mode==='horse'&&bikes.horse.leap?.stand;
    camera.position.y+=player.jumpHeight*(thirdPerson()?(rear?.13:.5):1);
    if(rear&&!thirdPerson())camera.position.y+=.32*bikes.horse.lift;
  }
  if(photo.active)photo.update(viewPitch());
  trial.update(now,player.p,player.yaw,dt,!mapMode);
  if(firstCampusFrame&&settleSince&&!mapMode)arena.prime();
  // Publish the new phase before windows, vegetation and vehicles sample it.
  updateClimate(westTime.date,now);updateBeds();
  inspectTree?.(player.p,now,mapMode||!!interiors.room||arena.active,viewHeading());
  weatherFX(westTime.date,now,mapMode||!!interiors.room,nightUniform.value);
  localSky=updateSun(westTime.date,mapMode,camera.position,now/1000);
  for(const s of stationSigns){s.visible=!mapMode&&s.position.distanceToSquared(camera.position)<150*150;if(s.visible)s.rotation.y=Math.atan2(camera.position.x-s.position.x,camera.position.z-s.position.z);}
  updateWoods(camera.position,mapMode,nightUniform.value,now/1000);
  const nearbyPeople=walkPeople(time,camera.position,nightUniform.value);
  waiting(time,currentBuses,camera.position,studyView);
  wildlife(camera.position,now/1000,nightUniform.value);
  sound.ambience(player,currentBuses,nightUniform.value,nearbyPeople,firstCampusFrame||room.choosing||!!interiors.room||!!studyView);
  bikes.draw(player,mapMode,thirdPerson(),dt,nightUniform.value,walker);
  drawMotor(player,mapMode,thirdPerson(),dt);
  updateContact(player,!mapMode&&thirdPerson()&&(player.mode!=='walk'||walker.group.visible));
  }
  if(!inside)westGrove.update(scene,camera.position,mapMode);
  if(!inside&&!mapMode&&!studyView)westFleet(currentBuses,camera.position);
  skyReadout=localSky;
  if(!firstCampusFrame&&!room.choosing)sound.music(nightUniform.value>.5);
  if(!firstCampusFrame)room.poll(performance.now());
  room.animate(dt,camera,thirdPerson()&&!mapMode,app.clientHeight);
  if(!inside){
    arena.draw(mapMode,room.peers);
    fireworks.draw(now/1000,camera,renderer.domElement.height);
  }
  if(!mapMode&&!inside){
  updateLadner(localSky.split(' ')[0],nightUniform.value);
  updateExchange(mapMode,camera.position,nightUniform.value,player);
  trafficEpoch??=now;updateJunction(10+(network?time:(now-trafficEpoch)/1000),mapMode,camera.position,nightUniform.value);
  updateStreetShadow(scene,camera.position,!mapMode&&nightUniform.value>.012,now/1000);
  localLights(nightUniform.value);
  }
  if(now-lastStatusTick>170){
    lastStatusTick=now;
    if(!drone.active)for(const name of featuredPlaces){if(!(overviewPosition&&Number(picker.value)>=236)&&!visited.has(name)&&dist(landmarks.get(name).pos,player.p)<(closeVisits.has(name)?7.25:24)){visited.add(name);try{localStorage.setItem('ubc.visits.v1',JSON.stringify([...visited]));}catch{}if(name!=='UBC Exchange')passport.stamped(name);}}
    const guidance=exchangeRide?routeStatus(player.p)+'  |  ':'';
    if(!streetOrigin||dist(streetOrigin,player.p)>3){street=nearestStreet(player.p);streetOrigin=player.p.slice();}
    const playing=!memorial.open&&!room.choosing&&!firstCampusFrame&&!loadingQuality&&!mapMode&&!settingsOpen&&!chat.editing;
    arrival.hidden=arena.active||!!arena.prompt;
    if(playing&&!arrival.hidden)showLocation(now);
    const announcing=playing&&!arena.active&&!arena.prompt&&now<arrivalUntil;
    arrival.classList.toggle('show',announcing);
    const hint=chat.status(now<noticeUntil&&notice!==currentName?notice:guidance.split('  |  ')[0]);
    hud({mode:player.mode,mapMode,inside:interiors.busy,editing:chat.naming,choices:chat.choices||arena.choices,commands:arena.commands,bindSkills:arena.bindSkills,settingsOpen,
      tier:quality.active==='ultra'?'high':quality.active,audio:sound.enabled,online:room.online!==null,
      boost:boostPointer!==null||boosting()&&(held.has('KeyW')||held.has('ArrowUp')||stick.forward>.1),
      speed:Math.round(Math.abs(player.speed)*3.6),count:visited.size,total:featuredPlaces.size,
      tip:mapMode?'':arena.hint||(announcing||arena.active&&!chat.editing||touch&&playing&&(hint===ui.chat||hint===room.nickname+ui.shortcuts)?'':hint)});
    if(touch)touch.sync(playing&&!arena.prompt,arena.active,player.mode);
    const state=snapshot();syncHUD(state);window.dispatchEvent(new CustomEvent('ubc:state',{detail:state}));
  }
  if(!mapMode&&!loadingQuality&&!firstCampusFrame){
    updatePortals(camera.position);
    interiors.prepare(!room.choosing&&player.mode==='walk'&&!arena.active&&!studyView&&!player.ride,phone);
    doorway.paint(interiors,drone,player,camera,now,renderCampus,quality.explicitHigh||quality.active==='ultra',nightUniform.value);
  }
  if(mapMode)paper.draw(atlas.position,metresPerPixel,atlasZoom,player);
  else if(interiors.room&&!loadingQuality){
    interiors.room.render(renderer,camera.aspect,player.yaw,player.pitch,drone.active?drone.height-1.63:0,camera.fov,nightUniform.value);
    display.present?.(sky.material.uniforms,0,camera.position,0,0);
  }else {
    const compiling=renderCampus(camera,nightUniform.value,now/1000,sky.material.uniforms,loadingQuality&&qualityFrame===2,player.speed,false,doorway.graded);
    if(compiling?.then){
      // Keep the same room alive even if the first GPU compile takes several seconds.
      const heartbeat=setInterval(()=>room.poll(performance.now()),450);
      compiling.catch(error=>console.warn('Shader warmup',error)).finally(()=>{
        clearInterval(heartbeat);
        if(loadingQuality)stage(92,ui.lighting);
        requestAnimationFrame(frame);
      });
      return;
    }
  }
  photo.painted();
  if(loadingQuality&&qualityFrame===2)stage(92,ui.lighting);
  // Avoid a single-frame flash on fast GPUs. Keep rendering and networking while it plays.
  if(loadingQuality&&qualityFrame>=3&&now-qualityStarted>=550){
    app.dispatchEvent(new Event('campus-painted'));
    loadingQuality=false;
    room.setLoading(false);
  }
  if(firstCampusFrame){
    if(!display.stats.mobile){
      if(!settleSince){settleSince=now;stage(98,ui.rendering)}
      stableFrames=seconds>0&&seconds<.05?stableFrames+1:0;
      // Absorb the first texture uploads and fill temporal history. Keep
      // low-end devices playable even when they cannot sustain 20 FPS.
      if(stableFrames<6&&now-settleSince<2200){requestAnimationFrame(frame);return}
    }
    firstCampusFrame=false;
    app.dispatchEvent(new Event('campus-painted'));
  }
  const pressure=lightingBudget.pressure;
  pace.finish(performance.now()-frameStart,document.hidden);
  if(pressure!==lightingBudget.pressure&&(lightingBudget.quality==='auto'||lightingBudget.forceEco))resize();
  requestAnimationFrame(frame);
}
if(display.stats.mobile)stage(92,ui.rendering);

  let overviewPosition=null,viewHeight=0;
  const picker=document.createElement('select');
  ["Rose Garden · Overlook", "Arbour · Flag view", "West pergola", "Curved seating", "Garden stairs", "Plaza · Lookout", "Flag Pole · Main Mall", "Crescent Rd", "West stairs", "Rose Garden Parkade", "North landing", "East pergola", "Terrace", "Site overview", "Plaza threshold", "East · Forest steps", "West · Lawn exit", "Chan Centre walk", "North deck · East", "North deck · West", "East · Full axis", "East · Cedar bank", "West · Full axis", "East · Side walk", "Plaza · Glass lift", "Down to Chan Centre", "Landing · Flag view", "Chan · Twin stairs", "Parkade · Return", "Parkade · Flat facade", "Woodland pergola", "East stair fork", "Chan · Entrance", "East · Toward plaza", "Chan · Stair plan", "East · Toward Crescent", "Chan · East steps", "Chan · Forest edge", "Flag Pole · West", "Garden · Koerner wing", "University Centre", "University Centre · East", "West · Shelters", "Garden · Balcony", "University Centre · Entry", "Crescent · Rail", "Chan doors · Garden walk", "Forecourt · Garden walk", "Rose Garden · Forest gate", "Woodland trail", "Woodland · Garden view", "East · Site overview", "Parkade · Garden walk", "Garden · Forecourt", "UBC · Wesbrook Mall", "Shoppers · Campus corner", "University Blvd · Strangway", "University Blvd · Chatime", "Central · JJ Bean", "Central · Restaurants", "Focal · Shops", "Focal · Browns", "SBME · Chachi’s", "MacIsaac · Gateway", "Alumni · South plaza", "Alumni · Walk through", "Musqueam Post", "Bookstore · Short deck", "University Blvd · Reeds", "Water terraces · East Mall", "Wetland · Diagonal walk", "Bookstore · Corner Store", "Martha Piper Plaza", "Ponderosa · Harvest", "Ponderosa · Mercante", "Belkin Art Gallery", "Old Administration", "Chemistry · University Blvd", "Earth Sciences", "MacMillan", "ICICS · Main Mall", "Reconciliation Pole", "University Blvd · Overview", "Water terraces · Overview", "Lower Mall · Ponderosa", "Thunderbird · Main Mall", "Alumni · Loafe", "C-Shore · Chemistry", "Chemistry · Screens", "Chemistry Physics · East Mall", "Wetland · Cascades", "Trolley Loop · Hastings", "Wesbrook · Route 4", "Strangway · Shoppers", "Focal · University Blvd", "Trolley Loop · Plan", "C-Shore · Inside", "Gateway · Letters", "Central · JJ Bean", "Wetlands · Bookstore", "SBME · Fins", "Chemistry · Pavilion", "Cascades · Fountain", "Wesbrook · Arrival", "University Blvd · Canopies", "Musqueam · Water terraces", "Alumni Centre · South", "Wesbrook · Entrance", "MacIsaac Health · Atrium", "Chemistry · Main Mall", "Triple O’s · David Lam", "Hennings · Agricultural Rd", "Leonard S. Klinck · 6356", "Mathematics Annex", "Geography · Courtyard", "Neville Scarfe · Education", "Scarfe · University Blvd", "Agricultural Rd · West", "Chemistry · Stonework", "Alumni · From East Mall", "Triple O’s · Patio", "Wesbrook · Front steps", "Scarfe · Entry canopy", "Geography · South entry", "Chemistry · Link", "Chemistry · Agricultural Rd", "David Lam · Arcade", "Hennings · Portico", "LSK · Entrance", "Musqueam · Carving", "Chemistry · Oak doors", "Chemistry · North Wing", "Chemistry · View from Main Mall", "Scarfe · Entry court", "Scarfe · Library frontage", "Scarfe · Steel braces", "University Blvd · From the fountain", "Henry Angus · South wing", "Somerset & Binning", "Ponderosa East · Audain", "Audain · Entry", "West Mall · Maple House", "Arbutus & Maple", "Arbutus · Lower Mall", "Ponderosa · Oak & Cedar", "Oak · Garden", "Oak · Seating court", "Lower Mall · Looking uphill", "St. John’s · Lower Mall", "St. John’s · Approach", "West Mall · SWING", "SWING · Stair tower", "West Parkade · Lower Mall", "West Parkade · Blue canopy", "Kenny · West lawn", "Kenny · South walk", "Continuing Studies", "Spruce House · West Mall", "PCN · Oak and Cedar", "PCN · Alcove Lounge", "Ponderosa Office Annex", "Old Fire Hall · 2038 West Mall", "Klinck · Service court", "X̱wi7x̱wa Library", "Geography · South bay", "Geography · Entrance stair", "West Mall Annex", "University Transition Program", "C.K. Choi · Stone Garden", "C.K. Choi · Stone lions", "C.K. Choi · West Mall", "International House · Entry", "International House · Balcony", "Liu Institute · Courtyard", "Liu Institute · Round room", "C.K. Choi · Roof overview", "C.K. Choi · Guardian detail", "Ponderosa · Aerial view", "Lower Mall · Service yard", "Main Mall · Lasserre east face", "Main Mall · Memorial garden", "Memorial · Old Administration", "Memorial · Frederic Lasserre", "Memorial · Old Auditorium", "Memorial · School of Music", "Memorial · Auditorium Annex Offices", "West Mall · Planning and Development II", "West Mall · CIRS living screen", "West Mall · CIRS timber elevation", "West Mall · Horticulture", "West Mall · University Services", "West Mall · Glasshouses", "West Mall · Vantage College", "West Mall · Orchard Commons", "West Mall · Thunderbird Residence", "Agronomy · Thunderbird Hazelton", "Agronomy · Orchard Commons entrance", "Agronomy · B4 parking", "Agronomy · ICICS atrium", "Agronomy · ICICS skybridge", "Agronomy · Computer Science east", "Agronomy · Bioproducts Institute", "Agronomy · University-Industry Liaison Office", "Agronomy · Gerald McGavin Building", "Agronomy · Urgent and Primary Care Centre", "Agronomy · Campus Energy Centre", "Agronomy · Life Sciences east atrium", "Agronomy · Pharmaceutical Sciences", "Agronomy · PHRM mezzanine", "Wesbrook · Pharmacy corner", "Wesbrook · J.B. Macdonald Building", "Wesbrook · Dentistry", "Wesbrook · UBC Hospital approach", "Wesbrook · Koerner Pavilion", "Wesbrook · Graduate Program in Neuroscience", "Wesbrook · Centre for Brain Health", "Wesbrook · Psychiatry / Detwiller", "Wesbrook · Ambulance Station", "Wesbrook · Hospital district", "Wesbrook · Brain Health colonnade", "Wesbrook · Glass atrium", "Wesbrook · Clinic passage", "Wesbrook · Visitor parking", "Wesbrook · Hospital Driveway", "Brain Health · Koerner skybridge", "Koerner Pavilion · Main entrance", "Koerner Pavilion · Covered drive", "Detwiller Pavilion · 2255 Wesbrook", "Swing · North stair tower", "Continuing Studies · South bay", "Continuing Studies · 2121 West Mall", "Spruce House · Kenny passage", "Douglas T. Kenny · West entrance", "Spruce House · Outdoor stairs", "Kenny · Under the walkway", "Continuing Studies · Sloping roof", "Continuing Studies · Maple House court", "Ponderosa Annex A · 2011 West Mall", "Ponderosa Annex B · 2029 West Mall", "Geography · North switchback", "Geography · South switchback", "West Mall Annex · Timber gallery", "West Mall Annex · South woodland", "University Transition · Auditorium Annex", "W. Robert Wyman Plaza", "Morris and Helen Belkin Art Gallery", "Old Administration · Memorial Road", "Old Administration · Ivy and sash windows", "Auditorium Annex · North wing", "Geography · Upper landing", "Education Annex · Memorial Road", "Education Annex · Lower steps", "Old Auditorium · Memorial Road", "Old Auditorium · Stair and side door", "Music Building · Tuning Fork", "Music Building · Tuning Fork detail", "Buchanan A · Main Mall", "Buchanan A · Stair terraces", "Buchanan A · Entrance and relief", "Buchanan D · Courtyard", "Buchanan D · North entrance", "Thea Koerner House · 6371 Crescent Road", "Graduate Student Centre · Lower lobby", "Graduate Student Centre · Upper terrace", "Sing Tao Building · 6388 Crescent Road", "Frederic Wood Theatre · Crescent Road", "Frederic Wood Theatre · Colonnade", "Frederic Wood Theatre · Side entrance", "International House · West Mall", "University Services · West Mall", "University Services · Lower level", "Horticulture · Glasshouses", "Horticulture · Propagation bays", "Irving K. Barber · East Mall", "Irving · North glazing", "Goddess of Democracy · 民主女神", "Goddess of Democracy · Inscription", "Memorial Road · Steps to Music", "Memorial Road · Step-free path", "Asian Centre · Garden wall", "Fraser River Parkade · Memorial Rd", "Irving · South terrace", "Irving · Southwest entrance", "Irving · Ground floor", "Irving · North lawn", "Irving · North corner", "C.K. Choi · Curved roofs", "C.K. Choi · South wing", "Asian Centre · Lower Mall", "Nitobe · Garden wall", "Nitobe · Garden gate", "Asian Centre · Woodland", "Rabindranath Tagore", "Stone Garden · 鐘銘", "Music · Short ramp", "Irving · Agricultural Road", "Irving · East Mall corner", "Irving · Lower level stairs", "Irving · Southeast lobby", "Irving · Old library north", "Irving · Old library south", "University Blvd · C-Shore path", "University Blvd · Water gardens", "Biological Sciences · North wing", "Biological Sciences · Passage", "The Corner Store · University Blvd", "UBC Bookstore · East Mall", "Michael Smith · East Mall", "Michael Smith · Biological Sciences Rd", "Wesbrook · Main steps", "Wesbrook · East Mall", "Wesbrook · University Blvd", "Food, Nutrition and Health · East Mall", "Irving · South terrace", "Irving · B1 landing", "University Blvd · Planted edges", "Biological Sciences · Under the link", "Michael Smith · South lobby", "Irving · Historic entrance", "Irving · North stone wall", "Irving · South stone wall", "Irving · Reading bays", "Irving · West stairs", "East Mall · North junction", "Health Sciences Parkade · North stair", "Health Sciences Parkade · West screen", "Health Sciences Parkade · South approach", "Civil and Mechanical · North hall", "Earthquake Engineering · East Mall", "Civil and Mechanical · Applied Science Lane", "CEME · High bay", "CEME · Service wing", "White Design Centre · North", "White Design Centre · Main facade", "CHBE · East Mall corner", "CHBE · Stair tower", "Pulp and Paper Centre · Approach", "Pulp and Paper Centre · Entry", "Engineering · Looking south", "Irving · Full west elevation", "Irving · South approach", "Irving · North approach", "Irving · North lower stairs / street", "Irving · South lower stairs / landing", "Irving · Three-sided landing", "Irving · North lower court", "Irving · South lower court", "Pulp and Paper · Glass roof", "Pulp and Paper · Atrium", "Brimacombe · East Mall", "Brimacombe · White brick", "Brimacombe · QMI entrance", "EERF · Main hall and annex", "EERF · Recessed entrance", "EERF · Roofs and link", "SPPH · West entrance", "SPPH · Timber porch", "SPPH · North steps", "FNH · East Mall", "FNH · Entrance terrace", "FNH · Glass corner", "FNH · South window wall", "Brimacombe · Corner lobby"].forEach((s,i)=>picker.add(new Option((i+1)+'   '+s,i+1)));
  picker.insertBefore(new Option('',''),picker.firstChild);
  const stops=[[0, 0, 0, 0, 0], [0, 5.1, 0, -15, -19], [0, -26.9, 0, -3, 6], [-22, -7.5, -10, -17, -6], [14, -3.1, -3, 1, 4], [21.905, -4, 21.905, 12, 12], [5.1, 18, 5, 5, -9], [-1, 65, -5.2, 44, 21], [-5, 29, -2, 10, -4], [-21.905, -48, -21.905, -29, 12], [12, -53, 0, -33, 6], [0, -34.6, 0, -17, 4], [21.905, -26, 21.905, 2, -4], [9, 7, -2, 9, -9], [0, 27, 0, -6, -51], [21.905, 10.8, 21.905, 15, -23], [21.905, -30, 21.905, -43, -23], [-21.905, -36.6, -31, -36.6, -12], [21.905, -1.05, 57.2, 16.1, 1], [0.2, -29.21, 8, -27.49, -19], [-0.2, -29.21, -8, -27.49, -19], [21.905, 14.6, 21.905, -40, -16], [21.905, -40, 21.905, -30, 12], [-21.905, 13.4, -21.905, -40, -12], [23.74, -0.55, 46, 21, 2], [25, 25.6, 34, 21, -3], [32.8, 27, 43, 27, -15], [39.86, 27, 31, 27, 9], [45.36, 13.04, 45.36, 27, -12], [47.5, 16.85, 31.5, 12.1, 1], [41.4, 20.1, 33, 19.21, 6], [21.94, -2.48, 21.94, -14, 0], [25, 0.22, 21.55, 9.4, 9], [41, 16, 57, 16, 9], [56.9, 27, 42, 27, -12], [45.3, 14.03, 45.3, 27, -55], [48.16, 27, 58, 27, 7], [42.65, 15.6, 54, 26, 6], [44.9, 17, 46, 4, 7], [-6.9, 38.4, -41, 30, 1], [-3, -13.9, -29, -3, 5], [-19.5, 34.26, -54, 26, 2], [-36.72, 25.9, -43, 15, 13], [-28.35, 41, -34, 24, 1], [-28.9, -14.3, -35, -6, 9], [-53, 37.1, -65, 29, 6], [48.8, 33.1, 47.5, 24, -16], [57.2, 16.1, 21.905, -1.05, -3], [46, 21.47, 21.905, -1.43, -3], [21.71, -14.51, 40, -14.51, -4], [29.7, -14.51, 43, -14.51, 1], [33.94, -14.51, 19, -14.51, 3], [37, 20, 37, -8, -55], [39.74, 10.53, 21.905, -1.05, 1], [24.02, -0.6, 57.2, 16.1, 2], [94, 191, 81, 187, 3], [79, 189, 61, 201, 7], [17, 179, 23, 194, 4], [-4, 172, 4, 186, 5], [25, 162, 9, 149, 3], [-26, 148, -35, 135, 6], [-70, 133, -98, 115, 5], [-128, 121, -115, 110, 5], [-22, 165, -30, 177, 6], [87, 174, 54, 150, 18], [-242, 104, -205, 101, 4], [-221, 104, -189, 111, 1], [-296, 95, -304, 90.5, 12], [-262, 94.6, -273, 90, -4], [-299, 95, -319, 91, 4], [-324, 95, -285, 90, -5], [-378, 97, -392, 86, -5], [-259, 155, -271, 154, 5], [-448, 111, -448, 90, 5], [-662, 75, -664, 69, 11], [-660, 101, -656, 114, 7], [-464, -353, -475, -351, 11], [-459, -224, -486, -230, 5], [-380, 77, -383, 55, 10], [-468, 296, -479, 283, 8], [-450, 502, -473, 512, 6], [-441, 587, -416, 598, 8], [-444, 711, -447, 692, 15], [-15, 222, -32, 126, -32], [-250, 120, -346, 90, -24], [-757, 90, -701, 91, 6], [-442, 778, -447, 703, 0], [-207, 98, -208, 87, 6], [-414, 105, -408, 90, 3], [-392, 78, -391, 55, 11], [-265, 87, -309, 54, 8], [-312, 95, -298, 90, -9], [-99, 143, -123, 142, 3], [-139, 131, -160, 131, 5], [89, 196, 70, 205, 20], [-139, 117, -108, 112, 14], [-194, 128, -156, 120, -35], [-407.25, 94, -407.25, 89, 0], [92, 192, 81, 186, 5], [28, 156, 18, 150, 13], [-264, 97, -312, 80, 3], [-22, 154, -48, 173, 15], [-406, 102, -406, 90, 3], [-379, 95, -430, 90, -3], [-110, 147, -147, 135, 2], [56, 190, 74, 204, 11], [-289, 96, -305, 90, 7], [-243, 112, -208, 96, 6], [-237, 116, -205, 147, 9], [61, 183, 57, 149, 20], [-437, -28, -410, -28, 13], [-472, -80, -483, -64, 11], [-318, -88, -324, -73, 12], [-546, -97, -562, -76, 10], [-463, -89, -492, -108, 8], [-563, -88, -596, -110, 5], [-442, 142, -474, 163, 7], [-472, 93, -510, 113, 10], [-548, -88, -599, -92, 2], [-429, -42, -410, -30, 15], [-261, 95, -217, 93, 7], [-478, -92, -498, -80, 5], [-216.1, 138.3, -211.4, 145.6, 14], [-477, 147, -488, 150, 9], [-595, -91, -594.9, -100, 13], [-426, 22, -402, 26, 7], [-415, -97, -395, -84, 16], [-484, -60, -484, -37, 4], [-324, -84, -323, -71, 12], [-556, -94, -556, -75, 13], [-299, 94.9, -304, 90.6, 18], [-421, -28.4, -411, -28.4, 13], [-424, -94, -406, -79, 18], [-444, -96, -407, -74, 11], [-466, 144, -488, 146, 9], [-448, 171, -472, 172, 5], [-478, 96, -516, 114, 13], [-467, 99, -565, 97, 5], [-484, 101, -519, 60, 13], [-558, 95, -583, 65, 7], [-605, 88, -600, 114, 15], [-628, 99, -614, 114, 14], [-630, 99, -659, 114, 18], [-680, 91, -693, 115, 22], [-757, 89, -732, 121, 22], [-659, 100, -687, 68, 15], [-743, 93, -731, 76, 10], [-700, 98, -690, 81, 8], [-756, 101, -652, 95, 9], [-748, 118, -770, 139, 8], [-757, 138, -764, 138, 9], [-625, 251, -644, 229, 14], [-630, 223, -642, 229, 29], [-756, 251, -740, 222, 11], [-747, 282, -735, 269, 13], [-635, 232, -614, 204, 10], [-631, 262, -608, 232, 9], [-629, 182, -642, 158, 9], [-636, 188, -619, 141, 25], [-637, 88, -654, 65, 13], [-631, 62, -642, 62, 5], [-632, -4, -643, -26, 9], [-631, -33, -616, -41, 8], [-632, -51, -616, -62, 16], [-634, -95, -652, -103, 3], [-632, -99, -617, -121, 10], [-631, -129, -615, -124, 8], [-631, -173, -645, -202, 7], [-634, -214, -620, -205, 11], [-637.48, -277.85, -648, -277.85, -2], [-634.52, -321.29, -646, -321.29, 7], [-625, -285, -650, -326, 12], [-658, -404, -674, -415, 9], [-671, -443, -685, -426, 9], [-686, -382, -706, -402, 10], [-718, -373, -729, -388, 9], [-600, -310, -648, -326, -16], [-638.3, -324.3, -641.19, -323.69, -12], [-632.5, 105, -665, 62, -32], [-748, 286, -735, 285, 6], [-460, -289, -481, -293, 14], [-461, -253, -449, -265, -10, 4.5], [-485, -262, -506, -242, 9], [-542, -265, -507, -284, 9], [-566, -269, -545, -240, 10], [-554, -254, -563, -282, 16], [-622, -264, -596, -242, 6], [-631, 299, -610, 309, 8], [-642, 343, -629, 352, 24, 2.25], [-637, 391, -613, 366, 13], [-652, 396, -642, 421, 5], [-652.6, 421, -668, 452, 6], [-650, 480, -627, 465, 3], [-641, 545, -599, 518, 20], [-636, 564, -584, 568, 21], [-632, 671, -624, 652, 11], [-587, 625, -604, 641, 10], [-530, 634, -543, 617, 13], [-544, 630, -503, 664, -8, 9], [-415, 635, -390, 616, 17], [-375, 625, -375, 601, 16], [-342, 634, -351, 609, 19], [-312, 632, -280, 615, 11], [-249, 626, -218, 642, 16], [-242, 629, -218, 614, 14], [-158, 632, -182, 616, 10], [-148, 626, -116, 642, 11], [-70, 635, -48, 615, 14], [-51, 636, -23, 648, 20, 2.25], [19, 625, 6, 642, 24], [106, 626, 71, 653, 15], [96, 268, 68, 250, 12], [101, 340, 67, 310, 10], [95, 357, 35, 336, 4], [13.5, 387, -17, 390, 12], [101, 365, 64, 407, 12], [108, 452, 75, 420, 16], [96, 529, 70, 503, 9], [78, 576, 66, 564, 7], [89, 474, 6, 373, -25, 64], [69, 378, 64, 411, 12], [47, 382, 39, 405, 12], [86, 250, 59, 249, 8], [51, 374, 57, 335, 4], [79, 375, 4, 384, 6], [9.52, 391.55, 14.96, 412, 15], [2.8, 386.27, -13.12, 397.83, 12], [2.73, 397.09, -3.64, 408.4, 6], [91, 502.24, 69.53, 514.09, 16], [-630.25, 182.49, -650.04, 203.1, 15], [-632.32, 191.42, -648.41, 174.42, 10], [-628.28, 149.85, -640.03, 150.55, 8], [-632.81, 158.61, -610.59, 158, 9], [-629.37, 161.38, -611.62, 180.21, 11], [-626.46, 153.71, -608.12, 152.09, 14], [-620.11, 167.78, -600, 167.65, 3], [-631.34, 190.54, -647.52, 174.98, 12], [-632.34, 135.55, -654.26, 135.59, 6], [-633.43, -60.71, -645.17, -68.38, 9], [-633.43, 3.88, -643, -11.59, 9], [-634.32, -166.42, -615.67, -158.91, 12, 2.11], [-632.62, -129.18, -615.38, -126.13, 9, 2.21], [-630.24, -157.76, -644.48, -175.96, 8], [-631.52, -163.23, -644.91, -148.83, 9], [-635.01, -190.73, -620.91, -204.19, 7], [-444.66, -254.54, -448.84, -265.26, -8, 3.17], [-456.34, -350.04, -474.64, -352.38, 6, 2.08], [-502.85, -262.73, -502.85, -245, 9, 1.9], [-518.2, -255.98, -509.39, -245.32, 10, 1.9], [-635.16, -228.74, -617.79, -220.45, 6, 2.05], [-616.51, -164.35, -618.49, -158.82, -31, 1.68], [-616.08, -255.65, -598.73, -241.02, 7, 1.98], [-614.46, -251.26, -609.72, -243, 13, 1.67], [-548.62, -259.45, -547.8, -239.77, 6, 1.92], [-539.25, -252.47, -539.87, -239.36, 11, 1.71], [-563.08, -259.03, -555.3, -258.83, 12.5, 1.76], [-557.7, -263.99, -555.3, -257.7, 16, 1.77], [-446.63, -321.88, -400, -321.47, 4, 2.19], [-430.28, -320.07, -403.42, -320.98, 4, 2.07], [-417.16, -316.47, -404.16, -323.85, 5, 1.83], [-355.52, -379.63, -340.88, -387.98, 8, 1.76], [-309.78, -422.5, -309.02, -408.93, 13, 1.82], [-596.43, -401.07, -588.02, -420.08, 8, 2.14], [-581.66, -404.85, -581.16, -420.21, 9, 1.9], [-551.95, -414.74, -571.93, -442.5, 9, 2.37], [-613.18, -399.36, -611.72, -384.68, 10, 1.96], [-501.82, -396.86, -519.9, -381.23, 11, 1.94], [-501.62, -383.85, -516.15, -371.03, 13, 2.11], [-538.49, -404.11, -538.04, -385.88, 14, 1.89], [-650.35, -413.64, -672.36, -415.45, 9, 1.94], [-654.2, 400.6, -670, 391.5, 5, 1.86], [-656.05, 429.91, -668.4, 419.8, 2, 1.85], [-654.74, 450.1, -635.3, 432.3, 6, 1.84], [-638.65, 452.2, -622.6, 425.84, -18, 15.42], [-248.16, -171.44, -269.7, -173.35, 20, 1.74], [-250.58, -163.62, -271, -186.05, 14, 1.76], [-195.595, -176.16, -190, -176, 10.4, 1.61], [-191.88, -176, -190, -176, -35.9, 1.49], [-609.99, -264.5, -580.1, -264.5, 3.8, 1.8], [-600.6, -250.14, -580.3, -250.23, 4.21, 1.66], [-683.9, -262.19, -720.34, -272.25, 4.9, 1.82], [-728.84, -264.42, -726.34, -246.54, 9, 1.83], [-315.89, -99.09, -307.3, -117.6, 18.9, 2.26], [-342.15, -128.72, -320.13, -134.89, 17.5, 2.12], [-313.72, -111.49, -309.6, -120.31, 7.9, 1.62], [-343.11, -213.73, -321.44, -216.66, 18.51, 1.89], [-334.19, -253.86, -306.64, -240.46, 14.31, 1.97], [-628.48, -347.31, -645.17, -347.91, 15.68, 1.97], [-628.08, -297.38, -645.32, -297.15, 16.3, 1.73], [-765.13, -257.15, -752.71, -277.03, 8.11, 1.87], [-760.86, -262.65, -773.42, -272.81, 4.6, 1.85], [-766.87, -299.08, -774, -300, 3.21, 1.73], [-671.67, -268.04, -670.71, -290.14, 3.48, 1.87], [-670.99, -275.94, -670.06, -278.85, -4.2, 1.54], [-647.08, -273.55, -649.55, -273.57, 3.2, 1.59], [-600.4, -250.27, -585.9, -251.54, 1.1, 1.61], [-265.04, -99.17, -276.32, -117.58, 16.12, 1.88], [-251.93, -118.32, -270.82, -123.26, 16.57, 1.97], [-273.62, -110.2, -282.67, -115.8, -17.07, 2.53], [-275.86, -125.91, -271.69, -119.51, -4.14, 1.61], [-341.71, -201.94, -324.44, -188.6, 15.18, 1.82], [-342.46, -141.16, -325.94, -156.8, 13.38, 1.97], [-373.84, 98.19, -388.01, 89.99, -5.67, 1.84], [-373.26, 99.68, -337.69, 90.02, -8.1, 3.38], [-317.68, 100.02, -338.55, 116.56, 10.82, 2.03], [-310.87, 99.25, -319.04, 120.62, 9.7, 1.87], [-298.78, 104.36, -297.52, 118.8, 5.16, 1.98], [-248.15, 139.49, -270.65, 133.9, 6.34, 1.89], [-244.95, 172.32, -265.28, 192.62, 16.61, 2.11], [-258.78, 240.14, -276.15, 229.69, 17.31, 1.78], [-238.93, 135.97, -210.51, 146.36, 11.59, 2.33], [-246.15, 177.62, -219.13, 175.19, 10.27, 1.96], [-191.4, 116.8, -177.14, 144.23, 12.18, 1.92], [-247.98, 266.25, -274, 273.88, 9.65, 1.86], [-324.14, -94.01, -305.84, -117.6, 13.24, 1.96], [-285.18, -113.17, -277.31, -115.86, 11.34, 1.64], [-373.86, 102.17, -386.75, 89.96, -31.87, 9.14], [-318.32, 110.26, -319.27, 128.5, 6.34, 1.75], [-268.33, 235.23, -275.33, 227.45, 18.25, 1.76], [-354.1998, -172.7268, -327.9228, -172.7152, 17.25, 1.85], [-338.62, -202.33, -324.78, -188.6, 12.17, 1.82], [-338.21, -141.79, -325.07, -156.8, 12.18, 1.97], [-349.4501, -156.1447, -331.3328, -172.7167, 17.9, 1.84], [-348.718, -183.6344, -337.0428, -172.7192, 5.4, 1.73], [-248.94, 322.91, -234, 341.3, 6.42, 1.99], [-251.45, 337.84, -236.54, 351.67, 12.12, 1.8], [-253.31, 386.11, -237.61, 394.64, 13.16, 1.86], [-247.61, 455.16, -236.64, 433.8, 8.98, 1.73], [-245.74, 321.85, -266.31, 337.1, 9.57, 1.86], [-245.71, 359.37, -261.82, 354.71, 15.01, 1.8], [-246.49, 404.17, -272.03, 391.72, 7.08, 1.93], [-244.8, 400.32, -270.91, 422.86, 7.24, 1.78], [-246.41, 454.2, -265.97, 454.45, 6.85, 1.79], [-247.87, 465.92, -265.33, 485.14, 8.15, 1.89], [-244.88, 487.22, -258.78, 488.83, 15.16, 1.83], [-252.46, 468.87, -235.4, 486.55, 9.29, 1.84], [-253.12, 527.17, -230.32, 530.22, 23.49, 1.8], [-245.21, 590.74, -263.45, 602.94, 11.36, 1.94], [-246.12, 605.27, -262.97, 602.49, 14.53, 1.84], [-249.13, 460.19, -248.65, 497.7, 6.47, 1.84], [-386.1228, -172.7409, -326.9228, -172.7148, 2.72, 7.52], [-346.5288, -159.1234, -338.6228, -172.7199, 6, 1.75], [-346.0168, -186.3732, -338.6228, -172.7199, 6, 1.75], [-336.1073, -185.1188, -336.1099, -179.2188, -30, 1.77], [-336.1237, -170.6888, -336.1174, -162.2188, -34, 1.73], [-345.7144, -168.983, -337.5228, -172.7194, -51, 14.1], [-336.0701, -178.8188, -336.0678, -183.9588, 18, 1.7], [-336.0975, -162.0888, -336.0939, -170.2688, 23, 1.68], [-247.62, 595.13, -262.4, 599.82, 17.42, 1.84], [-253.14, 594.95, -262.74, 597.5, 22.31, 1.76], [-243.55, 510.25, -258.342, 538.94, 16.18, 1.92], [-247.566, 526.23, -258.521, 539.601, 18.73, 1.931], [-267.785, 506.518, -275.94, 518.94, 16.02, 1.78], [-244.336, 342.1, -261.871, 346.881, 14.43, 1.82], [-254.683, 343.073, -264.96, 344.616, 14.82, 1.78], [-245.67, 334.27, -267.44, 346.878, -21.63, 18.76], [-245.067, 293.844, -220.271, 295.076, 12.99, 1.86], [-232.174, 294.306, -219.836, 296.812, 10.5, 2.094], [-244.38, 280.904, -222.537, 286.31, 12.52, 1.84], [-255.754, 310.214, -271.846, 298.146, 17.35, 2.075], [-255.544, 263.535, -274.06, 269.63, 16.911, 1.84], [-256.875, 316.733, -274.997, 300.188, 14.67, 1.838], [-261.79, 302.41, -270.293, 298.62, 27.713, 1.72], [-251.46, 517.88, -260.42, 524.13, 14.213, 1.77]];
  const views=campusViews(stops,picker.options);
  const westEngine=serviceEngine(westSchedule);
  const westFleet=transitMeshes(T,scene,terrain,westEngine,westSchedule,lettering,nightUniform,support);
  const westTime=campusBoard(panel,westSchedule,westEngine,f=>{
    const pt=f.p,at=(d,k)=>pt.map((q,j)=>q+f.forward[j]*d+f.right[j]*k);
    const choices=[[11,6.4],[8,4.1],[10,-7],[9,-4],[6,3],[4,5],[0,5],[-9,5]];
    const from=choices.map(t=>at(...t)).find(q=>canWalk(q))||safePoint(at(8,4));
    if(!from||!travelTo(from,pt,null,null,true))return false;
    viewHeight=1.72;overviewPosition=player.p.slice();player.pitch=.035;return true;
  });
  weatherStation();
  inspectTree=treeCard();
  window.marineView=i=>{
    if(!Number(i))return false;
    i=Number(i);
    if(!Number.isInteger(i)||!views[i])return false;
    const {pos,center,name,pitch}=views[i];
    if(!travelTo(pos,center,null,name,true))return false;
    viewHeight=i>=180?(stops[i][5]??1.74):i===176?29:i===178?48:i===96?32:i===83?52:i===84?34:i>=55?1.74:i===1?2.64:i===14?48:i===52?39:i===35?18:i===28?5.2:2.35;overviewPosition=[1,14,19,20,28,35,52,83,84].includes(i)||i>=55?player.p.slice():null;picker.value=String(i);player.pitch=pitch;return true;
  };
  window.addEventListener('keydown',e=>{if(!passport.active&&!trial.active&&!room.choosing&&!chat.editing&&!settingsOpen&&!mapMode&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest?.('input,textarea,select')&&/^Digit[0-9]$/.test(e.code))window.marineView(+e.key)});
  // Only a deliberate viewpoint selection may override the Exchange / deep-link spawn.
  picker.selectedIndex=0;
  if(new URLSearchParams(location.search).get('arena')==='1')travelTo(approach,CENTER,null,stadium,true);
requestAnimationFrame(frame);
}
