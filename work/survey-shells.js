import {surveyedFootprint} from './survey-footprint.js';
import {tallwood} from './survey-tallwood.js';
import {fnh} from './survey-fnh.js';
import {stadium} from './survey-stadium.js';
import {energy} from './survey-energy.js';
import {residence} from './survey-residence.js';
import {recreation} from './survey-recreation.js';
import {artsCentre} from './survey-arts.js';
import {maths} from './survey-math.js';
import {institute} from './survey-institute.js';
import {hall} from './survey-hall.js';
import {pharmacy} from './survey-pharmacy.js';
import {brock} from './survey-brock.js';
import {orchard} from './survey-orchard.js';
import {ting} from './survey-ting.js';
import {iona} from './survey-iona.js';
import {gage} from './survey-gage.js';
import {woodward} from './survey-woodward.js';

import {campus} from './survey-campus.js';
import {sports} from './survey-sports.js';
import {homes} from './survey-homes.js';
import {facilities} from './survey-facilities.js';

import {acadia} from './survey-acadia.js';
import {cedar} from './survey-cedar.js';
import {courts} from './survey-courts.js';
import {deck} from './survey-deck.js';
import {field} from './survey-field.js';
import {garden} from './survey-garden.js';
import {precinct} from './survey-precinct.js';
import {school} from './survey-school.js';
import {village} from './survey-village.js';

import {annexes} from './survey-annexes.js';
import {nursery} from './survey-nursery.js';
import {service} from './survey-service.js';
import {yard} from './survey-yard.js';

const shells={
  VBL10192:{draw:service},
  VBL10203:{draw:service},
  VBL10179:{draw:service},
  VBL10123:{draw:service},
  VBL10285:{draw:service},
  VBL10416:{draw:service},
  VBL10364:{draw:service},
  VBL10186:{draw:service},
  VBL10449:{draw:precinct,vacant:true},
  VBL10195:{draw:nursery},
  VBL10006:{draw:nursery},
  VBL10005:{draw:nursery},
  VBL10433:{draw:nursery},
  VBL10337:{draw:nursery},
  VBL10222:{draw:nursery},
  'way/98828747':{draw:nursery},
  VBL10057:{draw:annexes},
  VBL10056:{draw:annexes},
  VBL10053:{draw:annexes},
  VBL10050:{draw:annexes},
  VBL10049:{draw:annexes},
  VBL10033:{draw:annexes},
  VBL10030:{draw:annexes},
  VBL10026:{draw:annexes},
  VBL10023:{draw:annexes},
  'way/98678000':{draw:annexes},
  'way/571468962':{draw:annexes},
  'way/571468963':{draw:annexes},
  VBL10413:{draw:yard},
  VBL10408:{draw:yard},
  VBL10406:{draw:yard},
  VBL10401:{draw:yard},
  VBL10400:{draw:yard},
  VBL10410:{draw:yard},
  VBL10019:{draw:yard},
  VBL10402:{draw:yard},
  'way/98675533':{draw:yard},
  VBL10462:{draw:precinct},
  VBL10466:{draw:precinct},
  VBL10469:{draw:precinct},
  VBL10465:{draw:precinct},
  VBL10463:{draw:precinct},
  VBL10464:{draw:precinct},
  VBL10467:{draw:precinct},
  VBL10458:{draw:precinct},
  VBL10451:{draw:precinct},
  VBL10452:{draw:precinct},
  VBL10461:{draw:precinct},
  VBL10460:{draw:precinct},
  VBL10459:{draw:precinct},
  VBL10055:{draw:garden},
  VBL10014:{draw:garden},
  VBL10035:{draw:field},
  VBL10432:{draw:field},
  'way/671020877':{draw:school},
  'way/1130828876':{draw:village,flatRoof:true,eaves:4.08},
  'way/1130828891':{draw:village,flatRoof:true,eaves:4.08},
  VBL10306:{draw:acadia,flatRoof:true,eaves:2.93},
  VBL10274:{draw:acadia,flatRoof:true,eaves:2.1},
  'way/671959052':{draw:deck},
  'way/1011390976':{draw:cedar},
  'way/328507949':{draw:courts},
  'way/328507950':{draw:courts},
  'way/328507951':{draw:courts},
  'way/328507952':{draw:courts},
  VBL10431:{draw:sports},
  VBL10009:{draw:sports},
  VBL10246:{draw:sports},
  VBL10108:{draw:homes},
  VBL10145:{draw:homes},
  VBL10428:{draw:homes},
  VBL10059:{draw:facilities},
  VBL10032:{draw:facilities},
  VBL10031:{draw:facilities},
  VBL10022:{draw:facilities},
  VBL10094:{draw:campus},
  VBL10043:{draw:campus},
  VBL10201:{draw:campus},
  VBL10421:{draw:campus},
  VBL10100:{draw:facilities},
  VBL10007:{draw:ting},
  VBL10424:{draw:brock}, VBL10013:{draw:orchard},
  VBL10212:{draw:tallwood}, VBL10339:{draw:energy}, VBL10162:{draw:institute},
  VBL10082:{draw:fnh,flatRoof:true}, VBL10110:{draw:pharmacy}, VBL10441:{draw:recreation},
  VBL10383:{draw:hall}, VBL10378:{draw:hall}, VBL10426:{draw:artsCentre},
  VBL10214:{draw:stadium}, VBL10229:{draw:maths,flatRoof:true}, VBL10175:{draw:residence},
  VBL10292:{draw:iona}, VBL10262:{draw:woodward},
  ...Object.fromEntries(['VBL10393','VBL10394','VBL10395'].map(id=>[id,{draw:gage,flatRoof:true,eaves:48.3}]))
};
export const surveyedShell=b=>surveyedFootprint(b)?shells[b[6]]:null;
