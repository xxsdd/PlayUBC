// Positions in campus metres. Optical bearings and lenses are estimated from
// street vanishing points and surveyed facade corners; GPS headings can describe
// the vehicle's motion through a turn instead of the camera's optical axis.
import campusViews from './campus-study-views.json';
import mainMallViews from './mainmall-views.json';
import libraryViews from './library-views.json';
import artsViews from './buchanan-views.json';
import towerViews from './tower-views.json';
import eastViews from './east-views.json';
import lightingViews from './lighting-views.json';
import surveyViews from './survey-views.json';
import ringsRoute from './rings-route.cjs';
import ringsViews from './rings-views.json';
import southRoute from './south-route.cjs';
import southViews from './south-views.json';
import commonsViews from './commons-views.json';
import exchangeViews from './exchange-views.json';
const commonsRide={x:-173.725,z:154.663,bearing:332,pitch:6,hfov:86,mode:'bike',cloud:.16};
export const streetViews={
  ...surveyViews,
  ...ringsViews,...ringsRoute.entries,
  'south-ride':southRoute.ride(-23,false),'south-ride-night':southRoute.ride(-23,true),
  'south-tour':southRoute.ride(-23,false,true),'south-tour-night':southRoute.ride(-23,true,true),
  ...southViews,
  'commons-ride':{...commonsRide,date:'2025-06-14T23:10:00Z'},
  'commons-ride-night':{...commonsRide,date:'2025-06-15T06:10:00Z'},...commonsViews,...exchangeViews,...campusViews,...mainMallViews,...libraryViews,...artsViews,...eastViews,...towerViews,...lightingViews,
  parkade:{x:457.32,z:647.53,bearing:276,pitch:0,hfov:66,shift:.21,opticalHeight:2.5,date:'2019-06-11T17:00:00Z',cloud:.01},
  fraser:{x:474.1,z:639.32,bearing:105,pitch:0,hfov:78,shift:.31,opticalHeight:2.65,date:'2017-11-27T21:00:00Z',cloud:.94},
  wesbrook:{x:475.0,z:669.3,bearing:152.5,pitch:-3,hfov:79,date:'2019-03-12T20:00:00Z',cloud:.91},
  triumf:{x:479.2,z:652.7,bearing:345,pitch:9.0,hfov:71,date:'2017-06-07T18:00:00Z',cloud:.055}
};
// The planted screen immediately outside the guest house has no surveyed
// heights. The street photographs show the front gables above these shrubs.
export function guestHousePlantHeight(x,z){
  const dx=x-467.468,dz=z-646.863,u=.874*dx-.486*dz,v=.486*dx+.874*dz;
  if(u>24&&u<53&&v>-22&&v<-5)return 3.4+.9*Math.cos(u);
}
const key=new URLSearchParams(location.search).get('view');
export const studyView=!document.documentElement.dataset.start&&Object.hasOwn(streetViews,key)?streetViews[key]:null;
