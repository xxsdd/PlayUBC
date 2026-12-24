import {sceneDoors} from './scene-doors.js';
import {installCommunity} from './community.js';
import ui from './en-CA.cjs';
import {connectGuide} from './guide-data.js';
import {campusAtlas} from './campus-atlas.js';
import {controls} from './controls.js';
import {prepareOutput} from './atlas-output.js';
import {support} from './finish-contact.js';
import {campusRenderer} from './finish-render.js';
import {student} from './campus-avatar.js';
import {playerContact} from './player-contact.js';
import * as T from 'three';
import ringsRoute from './rings-route.cjs';
import southRoute from './south-route.cjs';
import {commonsPlaces,arrivals} from './commons-ground.js';
import artsSite from './buchanan-site.json';
import towerSite from './tower-site.json';
import eastSite from './east-site.json';
import {world,footHeight as ground,clamp,canWalk,safePoint,busAt,fleet,initPlayer,bounds,dist} from './simulation.js';
import {studyView} from './street-views.js';
import {makeWorld} from './landscape.js';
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
import {updateStreetShadow} from './local-street-light.js';
import {observeLightingFrame,lightingBudget,updateFinishQuality} from './lighting-budget.js';
import {isPhone,qualityControl} from './quality.mjs';
import {thumbstick,walkAxes} from './play-input.mjs';
import {sunlight,nightUniform} from './sun.js';
import {addJunction} from './junction.js';
import {junction} from './junction-traffic.js';
import {inJunction} from './junction-art.js';
import {route,routeStatus,directionAt} from './exchange-navigation.js';
import {addExchangeRoute} from './exchange-scene.js';
import {ladnerClock} from './ladner-clock.js';
import {localMapPainter} from './campus-map-tile.js';
import {mapAround,nearestStreet,indexLandmark,streetLabels as campusStreetLabels,streetDestinations,transitPlaces,searchCatalog,landingPoint,relocate,buildingLabel} from './campus-navigation.js';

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
const ambient=new T.HemisphereLight(0xe7f3fa,0xbbb09b,1.85);scene.add(ambient);const sun=new T.DirectionalLight(0xffefce,2.05);sun.position.set(-300,590,200);scene.add(sun);
const camera=new T.PerspectiveCamera(67,1,.13,7500),atlas=new T.OrthographicCamera(-1,1,1,-1,.1,9000);
stage(24,ui.building);
const updateWoods=makeWorld(scene);
stage(60,ui.transit);
const models=fleet.map(vehicleModel);models.forEach(m=>scene.add(m.root));
const stationSigns=stopsModel(scene),walkPeople=pedestrians(scene);
const walker=student();walker.group.visible=false;scene.add(walker.group);
const updateContact=playerContact(scene,walker);
stage(69,ui.greenery);
const sky=details(scene),bikes=bikeSystem(scene),waiting=waitingPassengers(scene);
const drawMotor=motorGarage(scene,quality);
const updateSun=sunlight(scene,sun,ambient,sky,renderer,models,streetFog);
const updateJunction=addJunction(scene);
const updateExchange=addExchangeRoute(scene);
const updateLadner=ladnerClock(scene);
const player=initPlayer(),held=new Set(),pointers=new Map();
const community=installCommunity(scene,player);
const jump=jumpMotion();
function land(){jump.reset();player.jumpHeight=0;}
land();
const exchangeRide=document.documentElement.dataset.start==='exchange-night';
const nightRide=exchangeRide||document.documentElement.dataset.start==='junction-night';
const evening=new Date('2026-12-03T04:10:00Z');
const studyDay=studyView&&new Date(studyView.date);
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
let currentBuses=fleet.map(v=>busAt(v,time)),lastFrame=performance.now(),bob=0,walkWeight=0;
let chase=true,walkChase=false,atlasZoom=1,atlasFocus=null;
const thirdPerson=()=>!player.ride&&(player.mode==='walk'?walkChase:chase);
const sound=gameAudio(preferences);
function viewHeading(){
  const tour=thirdPerson()?(studyView?.round?ringsRoute.turn(player,studyView):southRoute.tourTurn(player,studyView)):0;
  return player.yaw+tour;
}
const commandButtons=new Map(),landmarks=new Map();
const bindings=[
  ['bike','B',ui.bike],['ferrari','G',ui.car],['moto','V',ui.moto],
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
  mouse.release();chat.suspend();stopInput();
  settingsOpen=!settingsOpen;
  app.classList.toggle('pointer',settingsOpen);
  lastStatusTick=-Infinity;
}
let boostPointer=null;
function boosting(){return boostPointer!==null||held.has('ShiftLeft')||held.has('ShiftRight')||stick.amount>.85}
function message(s,secs=4){notice=s;noticeUntil=performance.now()+secs*1000;}
function wake(){active=true;sessionStarted=true;}
function overview(){
  mouse.release();
  chat.suspend();
  stopInput();
  mapTouches.clear();mapGesture=null;
  app.classList.remove('pointer');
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
  if(room.choosing||loadingQuality)return;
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
  if(id==='interact'&&!mapMode&&interiors.interact())return;
  if(id==='home'||id==='map')interiors.leave();
  if(interiors.busy)return;
  wake();
  if(id==='home'||id==='map'||id==='bike'||id==='interact'||powered(id)){
    land();stick.end();pointers.clear();boostPointer=null;
  }
  if(id==='firework'){if(!mapMode&&!player.ride)room.celebrate();return}
  if(id==='camera'){
    if(player.mode==='walk')walkChase=!walkChase;
    else {chase=!chase;message(chase?ui.third:ui.first);}
    return;
  }
  if(id==='home'){const history={taps:player.taps,validUntil:player.validUntil};Object.assign(player,initPlayer(),history);time=network?time:0;if(mapMode)overview();return;}
  if(id==='bike'||powered(id)){
    const mode=player.mode===id?'walk':id;
    if(powered(mode)){
      const point=parkingSpace(mode,player.p,player.yaw);
      if(!point)return;
      player.p=point;chase=true;
    }
    resetMotor(player);
    player.mode=mode;player.pitch=mode==='walk'?0:-.14;
    message(player.mode==='walk'?ui.walking:ui.drive);return;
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
function travelTo(p,lookAt,name){
  interiors.leave();
  if(!relocate(player,p,lookAt))return false;
  if(powered(player.mode)){
    const clear=parkingSpace(player.mode,player.p,player.yaw);
    if(clear)player.p=clear;else player.mode='walk';
    resetMotor(player);
  }
  land();wake();stopInput();bob=0;
  if(mapMode)overview();if(name)message(name);return true;
}
function teleportPlace(id){
  if(id===cafeName+' 星巴克')id=cafeName;
  const target=landmarks.get(id);return !!target&&travelTo(target.pos,target.center,target.name??id);
}
function teleportPoint(x,z){
  const pos=landingPoint(x,z);return !!pos&&travelTo(pos,null,nearestStreet(pos));
}
actions.append(places);places.onchange=()=>{teleportPlace(places.value);places.selectedIndex=0;places.blur();};
const featuredPlaces=new Set(landmarks.keys());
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
for(const [name,{pos}] of landmarks)indexLandmark(name,pos);
let visited=new Set();try{visited=new Set(JSON.parse(localStorage.getItem('ubc.visits.v1')||'[]'));}catch{}
const more=document.createElement('optgroup');more.label=ui.buildings;
for(const b of [...world.buildings].sort((a,b)=>buildingLabel(a).localeCompare(buildingLabel(b)))){
  const id=b[0],name=buildingLabel(b);if(b[5]!=='UBC'||!id||landmarks.has(id)||b[6]==='VBL10054')continue;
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
for(const name of featuredPlaces){const target=landmarks.get(name);if(!mapNames.some(m=>m.name===name))mapNames.push({name,p:target.center,minZoom:1});}
mapNames.push({name:'Hawthorn Place',p:[-83,1000],minZoom:1},{name:'Starbucks · UBC Bookstore',p:cafePoint(12,3.5),minZoom:4});
for(const label of campusStreetLabels)if(!mapNames.some(m=>m.name===label.name))mapNames.push(label);
for(const [name,target] of landmarks){
  if(!target.kind&&!featuredPlaces.has(name))mapNames.push({name:target.name??name,p:target.center,minZoom:13});
}
stage(79,ui.drawing);
const paper=campusAtlas(app,mapNames,exchangeRide?route.points:null);
let metresPerPixel,previousSize='';
function resize(){
  const width=Math.max(1,app.parentElement.clientWidth),height=Math.max(1,app.parentElement.clientHeight);
  const ratio=quality.ratio(window.devicePixelRatio,width,height);
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
  const size=width+'x'+height+'@'+ratio;
  if(size!==previousSize){renderer.setSize(width,height,false);display.resize?.();previousSize=size;}
  camera.aspect=width/height;
  if(studyView)camera.fov=2*Math.atan(Math.tan(studyView.hfov*Math.PI/360)/camera.aspect)*180/Math.PI;
  camera.updateProjectionMatrix();
  if(studyView?.shift)camera.setViewOffset(width,height,0,-height*studyView.shift,width,height);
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
  boostPointer=null;
  held.clear();pointers.clear();stick.end();mapTouches.clear();mapGesture=null;
}
resize();window.addEventListener('resize',()=>{stopInput();resize()});
function leaveGame(){mouse.release();stopInput()}
window.addEventListener('blur',leaveGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden)leaveGame()});
app.addEventListener('wheel',e=>{if(!mapMode)return;e.preventDefault();
  mapAnchor(mapAt(e.clientX,e.clientY),e.clientX,e.clientY,clamp(atlasZoom*Math.exp(-e.deltaY*.002),1,52));
},{passive:false});
const keyboard={KeyH:'home'};
const supportsPopover=CSS.supports('selector(:popover-open)');
const panelOpen=()=>supportsPopover&&document.querySelector(':popover-open');
for(const [id,key] of bindings)if(/^[A-Z]$/.test(key))keyboard['Key'+key]=id;
addEventListener('keydown',e=>{
  if(room.choosing||loadingQuality||firstCampusFrame)return;
  if(e.code==='Escape'){
    if(e.repeat||e.isComposing||panelOpen()||mouse.justEscaped())return;
    if(mapMode)overview();
    else toggleSettings();
    return;
  }
  if(e.target.closest?.('select,input,textarea,[contenteditable=true]'))return;
  if(settingsOpen&&e.code!=='KeyK')return;
  if(e.code==='Space'||e.key===' '){
    if(interiors.busy||mapMode||player.ride||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||
       e.target.closest?.('button,select,[contenteditable]'))return;
    e.preventDefault();
    if(!e.repeat&&jump.start(player.mode))wake();
    return;
  }
  if(e.code==='KeyK'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing){
    if(!e.repeat)act('sound');
    return;
  }
  if(keyboard[e.code]&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();if(!e.repeat&&(!mapMode||!powered(keyboard[e.code])))act(keyboard[e.code]);return;}
  if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'].includes(e.code)){
    if(mapMode)return;
    if(!e.repeat&&!e.code.startsWith('Shift')&&!e.ctrlKey&&!e.altKey&&!e.metaKey)mouse.request();
    app.classList.remove("pointer");wake();e.preventDefault();held.add(e.code);
  }
});addEventListener('keyup',e=>held.delete(e.code));
function look(dx,dy){
  if(powered(player.mode))rotateMotor(player,-dx*.003);
  else player.yaw-=dx*.003;
  player.pitch=clamp(player.pitch-dy*.0027,-1.05,1.05);
}
app.addEventListener('contextmenu',e=>e.preventDefault());
const mouse=mouseLook(app,{
  enabled:!phone,turn:look,onEscape:toggleSettings,
  playing:()=>!mapMode&&!room.choosing&&!chat.editing&&!settingsOpen&&!loadingQuality&&
    !app.hasAttribute('aria-busy')&&!panelOpen()
});
app.addEventListener('pointerdown',e=>{
  if(room.choosing||chat.editing||settingsOpen||app.hasAttribute('aria-busy'))return;
  app.classList.remove("pointer");wake();app.focus();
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
    mouse.track(e);
    if(e.button===0)mouse.request();
    return;
  }
  app.setPointerCapture(e.pointerId);
  if(e.pointerType==='touch'&&e.offsetX<app.clientWidth*.45){
    stick.begin(e.pointerId,e.clientX,e.clientY,46);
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
for(const ev of ['pointerup','pointercancel','lostpointercapture'])app.addEventListener(ev,e=>{
  stick.end(e.pointerId);pointers.delete(e.pointerId);
  if(!mapTouches.delete(e.pointerId))return;
  if(ev==='pointercancel')mapGesture=null;
  if(ev==='pointerup'&&mapGesture&&!mapGesture.moved&&dist(mapGesture.origin,[e.clientX,e.clientY])<=5){
    if(!teleportPoint(...mapAt(e.clientX,e.clientY)))message(ui.outside);
  }
  if(!mapTouches.size)mapGesture=null;
});
let motorThrottle=0,motorImpact=0;
function stepWalk(dt){
  motorThrottle=motorImpact=0;
  if(mapMode||settingsOpen||loadingQuality)return false;
  const arrows=Number(held.has('ArrowLeft'))-Number(held.has('ArrowRight'));
  if(!powered(player.mode))player.yaw+=arrows*dt*1.75;
  let forward=Number(held.has('KeyW')||held.has('ArrowUp')||boostPointer!==null)-Number(held.has('KeyS')||held.has('ArrowDown'));
  let left=Number(held.has('KeyA'))-Number(held.has('KeyD'));
  const sprint=boosting();
  if(stick.active&&player.mode!=='walk'){
    left=stick.left;forward=stick.forward;
    if(Math.abs(forward)<.09)forward=0;
    if(boostPointer!==null&&forward>=0)forward=1;
  }
  if(powered(player.mode)){
    motorThrottle=forward;
    motorImpact=driveMotor(player,dt,forward,left+arrows,sprint);
    return false;
  }
  if(bikes.update(player,dt,forward,left,sprint))return false;
  let speed=(sprint?6.8:2.6)/Math.max(1,Math.hypot(left,forward));
  if(stick.active&&boostPointer===null){
    ({left,forward}=walkAxes(stick));
    speed=1;
  }
  const dx=(Math.sin(player.yaw)*forward+Math.cos(player.yaw)*left)*speed*dt,dz=(Math.cos(player.yaw)*forward-Math.sin(player.yaw)*left)*speed*dt;
  if(interiors.step(dx,dz))return false;
  const p=player.p,[oldX,oldZ]=p;if(dx&&canWalk([p[0]+dx,p[1]]))p[0]+=dx;if(dz&&canWalk([p[0],p[1]+dz]))p[1]+=dz;
  const distance=Math.hypot(p[0]-oldX,p[1]-oldZ);bob+=distance*2.8;return distance;
}
let lastStatusTick=-1;
const fireworks=campusFireworks(scene,sound);
const room=campusRoom(scene,bikes,()=>({
  x:player.p[0],y:support(...player.p)+player.jumpHeight,z:player.p[1],
  yaw:player.yaw,pitch:player.pitch,mode:player.mode
}),fireworks,offset=>{
  if(offset===null){network=false;return;}
  clockOffset=!network||Math.abs(offset-clockOffset)>1?offset:clockOffset+(offset-clockOffset)*.18;
  network=true;
});
let skyReadout='',street='',streetOrigin=null;
function snapshot(){
  return {...room.snapshot(),jumpHeight:player.jumpHeight,position:player.p.slice(),heading:player.yaw,viewHeading:viewHeading(),mode:player.mode,ride:player.ride,clock:skyReadout.split(' ')[0],
    phase:skyReadout.split(' ')[1],preview:nightRide,street,mapOpen:mapMode,
    mapZoom:atlasZoom,mapCenter:[atlas.position.x,atlas.position.z],speed:player.speed,cameraMode:thirdPerson()?'third':'first'};
}
const paintMap=localMapPainter(exchangeRide?route.points:[]);
function setQuality(mode){
  if(loadingQuality||!tiers.includes(mode))return false;
  if(lightingBudget.quality===mode)return true;
  if(!app.hasAttribute('aria-busy')&&!mapMode){
    mouse.release();chat.suspend();stopInput();loadingQuality=true;qualityStarted=performance.now();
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
const onlineSlot=document.querySelector('[data-ubc-online]');
onlineSlot.parentElement.addEventListener('click',()=>clockSummary.click());
const chat=roomInput(room,app,clockSummary,()=>mapMode||settingsOpen||loadingQuality||firstCampusFrame,leaveGame,mouse.request);
if(room.choosing)app.classList.add('pointer');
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
let where;
const interiors=sceneDoors(player,()=>{stopInput();land();walkChase=false;where=null},message);
for(const {from,yaw,room:r} of interiors.doors){
  landmarks.set('scene-'+r.id,{name:r.title,pos:from,center:[from[0]+Math.sin(yaw),from[1]+Math.cos(yaw)],kind:'interior'});
}
const districts=[...landmarks].filter(([id,v])=>!v.kind&&v.center&&id&&!/^\d+$/.test(id))
  .map(([id,v])=>[v.name??id,v]);
let currentName='',arrivalUntil=0;
function showLocation(now){
  if(mapMode||where&&dist(player.p,where)<4)return;
  where=player.p.slice();
  const hawthorn=dist(where,[-95,991])<74;
  let best=44,title='',caption=street;
  for(const [name,v] of districts){
    const distance=Math.min(dist(where,v.center),dist(where,v.pos));
    const score=distance-(featuredPlaces.has(name)?8:0)-(name===currentName?6:0);
    if(score<best){best=score;title=name}
  }
  if(hawthorn){caption='Hawthorn Place';if(!/^(Cascara|Sumac|Gardenia) House$/.test(title))title='Hawthorn Lane'}
  if(title.startsWith('Ponderosa Commons')){caption='West Mall';title='Ponderosa Commons'}
  if(cafeLanding&&dist(where,cafeLanding)<16){title='Starbucks';caption='UBC Bookstore'}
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
  if(clockSlot&&clockSlot.textContent!==state.clock)clockSlot.textContent=state.clock;
  onlineSlot.parentElement.hidden=state.online===null;
  const count=roomLabel(state.online);
  if(onlineSlot.textContent!==count)onlineSlot.textContent=count;
  if(!miniSlot||state.mapOpen)return;
  const p=state.position;
  if(!miniView||dist(miniView.p,p)>.35||Math.abs(miniView.angle-state.heading)>.016||
    miniView.w!==miniSlot.width||miniView.h!==miniSlot.height){
    campusAPI.drawNearby(miniSlot);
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
  if(loadingQuality){
    // Let the worker paint its first frame before shader compilation stalls the main thread.
    if(!qualityFrame&&now-qualityStarted<140){requestAnimationFrame(frame);return}
    qualityFrame++;
    if(qualityFrame===1){requestAnimationFrame(frame);return}
    if(qualityFrame===2){stage(54,ui.graphics);resize()}
  }
  const seconds=(now-lastFrame)/1000;
  if(!firstCampusFrame&&!loadingQuality)observeLightingFrame(seconds);
  updateFinishQuality();
  const dt=clamp(seconds,0,.075);lastFrame=now;
  if(network)time=Math.max(0,now/1000+clockOffset);else if(active)time+=dt;
  currentBuses=fleet.map(v=>busAt(v,time));currentBuses.forEach((b,i)=>models[i].update(b));
  const distance=stepWalk(dt)||0,walking=distance>0;
  community.step(now/1000,!room.choosing&&!firstCampusFrame&&!loadingQuality&&!settingsOpen&&!chat.editing,mapMode,message);
  player.jumpHeight=jump.step(dt);
  sound.update(player,mapMode||settingsOpen||loadingQuality,distance,boosting(),motorThrottle,motorImpact,chase,dt);
  if(player.mode==='ferrari'){
    const x=player.p[0]+Math.sin(player.yaw),z=player.p[1]+Math.cos(player.yaw);
    camera.position.set(x,support(x,z)+1.13,z);
  }else if(player.mode!=='walk'){
    const x=player.p[0]-.38*Math.sin(player.yaw),z=player.p[1]-.38*Math.cos(player.yaw);camera.position.set(x,ground(...player.p)+1.59,z);
  }else camera.position.set(player.p[0],ground(...player.p)+(studyView?.opticalHeight&&Math.hypot(player.p[0]-studyView.x,player.p[1]-studyView.z)<.02?studyView.opticalHeight:1.65)+(walking?Math.sin(bob)*.045:0),player.p[1]);
  if(!mapMode){
  const viewYaw=viewHeading(),sin=Math.sin(viewYaw),cos=Math.cos(viewYaw);
  camera.lookAt(camera.position.x+sin*Math.cos(player.pitch),camera.position.y+Math.sin(player.pitch),camera.position.z+cos*Math.cos(player.pitch));
  walkWeight=T.MathUtils.damp(walkWeight,walking?1:0,17,dt);
  walker.group.visible=thirdPerson()&&player.mode==='walk'&&!mapMode;
  if(walker.group.visible){
    walker.group.position.set(player.p[0],support(...player.p)+player.jumpHeight,player.p[1]);
    walker.group.rotation.y=player.yaw;walker.step(bob,walkWeight,boosting(),dt);
  }
  if(thirdPerson()&&!mapMode){
    const [px,pz]=player.p;
    const car=player.mode==='ferrari';
    const reach=car?6.85+Math.max(0,player.speed)*.025:player.mode==='bike'&&studyView?.guided?studyView.followDistance:4.3;
    let back=0;for(let d=.20;d<=reach;d+=.20){if(!canWalk([px-d*sin,pz-d*cos],true))break;back=d;}
    const eyeX=px-back*sin,eyeZ=pz-back*cos;
    camera.position.set(eyeX,Math.max(ground(eyeX,eyeZ)+.30,ground(...player.p)+(car&&back<2.8?3.65:2.13)+back*.17),eyeZ);
    if(back<.65)walker.group.visible=false;
    const pad=powered(player.mode)&&phone?clamp((560-app.clientHeight)/160,0,1):0;
    camera.lookAt(px+sin*3,ground(...player.p)+(car?.88:1.36)+player.pitch*2-pad*(car?1.71:1.58),pz+cos*3);
    trackCanopyView(camera,px,ground(px,pz)+1.1,pz);
  }else trackCanopyView(null);
  camera.position.y+=player.jumpHeight*(thirdPerson()?.5:1);
  for(const s of stationSigns){s.visible=!mapMode&&s.position.distanceToSquared(camera.position)<150*150;if(s.visible)s.rotation.y=Math.atan2(camera.position.x-s.position.x,camera.position.z-s.position.z);}
  updateWoods(camera.position,mapMode,nightUniform.value,now/1000);walkPeople(time,camera.position);waiting(time,currentBuses,camera.position);bikes.draw(player,mapMode,thirdPerson(),dt,nightUniform.value,walker);
  drawMotor(player,mapMode,thirdPerson(),dt);
  updateContact(player,!mapMode&&thirdPerson()&&(player.mode!=='walk'||walker.group.visible));
  }
  const localSky=mapMode?skyReadout:updateSun(studyDay||(nightRide?evening:new Date()),mapMode,camera.position,now/1000);
  skyReadout=localSky;
  if(!firstCampusFrame&&!room.choosing)sound.music(nightUniform.value===1);
  if(!firstCampusFrame)room.poll(performance.now());
  room.animate(dt,camera,thirdPerson()&&!mapMode,app.clientHeight);
  fireworks.draw(now/1000,camera,renderer.domElement.height);
  if(!mapMode){
  updateLadner(localSky.split(' ')[0],nightUniform.value);
  updateExchange(mapMode,camera.position,nightUniform.value,player);
  trafficEpoch??=now;updateJunction(10+(network?time:(now-trafficEpoch)/1000),mapMode,camera.position,nightUniform.value);
  updateStreetShadow(scene,camera.position,!mapMode&&nightUniform.value>.012,now/1000);
  }
  if(now-lastStatusTick>170){
    lastStatusTick=now;
    for(const name of featuredPlaces){if(!visited.has(name)&&dist(landmarks.get(name).pos,player.p)<24){visited.add(name);try{localStorage.setItem('ubc.visits.v1',JSON.stringify([...visited]));}catch{}if(name!=='UBC Exchange')message(ui.visited+name);}}
    const guidance=exchangeRide?routeStatus(player.p)+'  |  ':'';
    if(!streetOrigin||dist(streetOrigin,player.p)>3){street=nearestStreet(player.p);streetOrigin=player.p.slice();}
    const playing=!room.choosing&&!firstCampusFrame&&!loadingQuality&&!mapMode&&!settingsOpen&&!chat.editing;
    if(playing)showLocation(now);
    const announcing=playing&&now<arrivalUntil;
    arrival.classList.toggle('show',announcing);
    const hint=chat.status(now<noticeUntil&&notice!==currentName?notice:guidance.split('  |  ')[0]);
    hud({mode:player.mode,mapMode,editing:chat.naming,choices:chat.choices,settingsOpen,
      tier:quality.active==='ultra'?'high':quality.active,audio:sound.enabled,online:room.online!==null,
      boost:boostPointer!==null||boosting()&&(held.has('KeyW')||held.has('ArrowUp')||stick.forward>.1),
      speed:Math.round(Math.abs(player.speed)*3.6),count:visited.size,total:featuredPlaces.size,
      tip:announcing?'':hint});
    const state=snapshot();syncHUD(state);window.dispatchEvent(new CustomEvent('ubc:state',{detail:state}));
  }
  if(mapMode)paper.draw(atlas.position,metresPerPixel,atlasZoom,player);
  else if(interiors.room&&!loadingQuality){
    interiors.room.render(renderer,camera.aspect,player.yaw,player.pitch);
    display.present?.(sky.material.uniforms,0,camera.position,0,0);
  }else {
    const compiling=renderCampus(camera,nightUniform.value,now/1000,sky.material.uniforms,loadingQuality&&qualityFrame===2,player.speed);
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
  requestAnimationFrame(frame);
}
if(display.stats.mobile)stage(92,ui.rendering);
requestAnimationFrame(frame);
}
