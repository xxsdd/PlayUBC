import {avenueSites,walks} from './boulevard-buildings.js';
import {marineSites} from './commons-marine.js';
import {choi,choiObstacles} from './commons-choi.js';
import {asian,asianObstacles} from './commons-asian.js';
import {forest,forestObstacles} from './commons-forest.js';
import {law,lawObstacles} from './commons-law.js';
import {bookstore,bookstoreObstacles} from './commons-bookstore.js';
import {heritage,heritageObstacles} from './commons-heritage.js';
import {nest,nestObstacles} from './commons-nest.js';
import {square,plazaObstacles} from './commons-ground.js';
import {life,lifeObstacles} from './commons-life.js';
import {alumni,alumniObstacles} from './commons-alumni.js';
import {science,scienceObstacles} from './commons-science.js';
import {residence,residenceObstacles} from './exchange-residence.js';
import {aquatic,aquaticObstacles} from './exchange-aquatic.js';
import {gym,gymObstacles} from './exchange-gym.js';
import {terminal,terminalObstacles} from './exchange-terminal.js';
import {field,fieldObstacles} from './exchange-field.js';
import {rose,roseObstacles} from './commons-rose.js';
import {chan,chanObstacles} from './commons-chan.js';
import {moa,moaObstacles} from './commons-moa.js';
import {koerner,koernerObstacles} from './commons-koerner.js';
export const commonsSites={
  VBL10093:[koerner,koernerObstacles,true],
  VBL10338:[choi,choiObstacles,true],
  VBL10054:[rose,roseObstacles,false],
  VBL10282:[chan,chanObstacles,false],
  VBL10235:[moa,moaObstacles,true],
  VBL10119:[forest,forestObstacles,true],
  VBL10227:[(g,b)=>{asian(g,b);walks.asianWall(g)},b=>[...asianObstacles(),...walks.obstacles(b)],false],
  VBL10104:[law,lawObstacles,false],
  VBL10065:[bookstore,bookstoreObstacles,false],
  VBL10051:[heritage,heritageObstacles,true],
  VBL10407:[(g,b)=>{nest(g,b);square(g)},b=>[...nestObstacles(b),...plazaObstacles()],false],
  VBL10248:[life,lifeObstacles,true],
  VBL10256:[alumni,alumniObstacles,true],
  VBL10047:[science,scienceObstacles,true],
  VBL10163:[science,scienceObstacles,true],
};
import {sauder,sauderObstacles} from './south-sauder.js';
import {beaty,beatyObstacles,aerl,aerlObstacles} from './south-beaty.js';
import {kaiser,kaiserObstacles} from './south-kaiser.js';
export const southSites={
  VBL10067:[sauder,sauderObstacles,false],VBL10456:[sauder,sauderObstacles,false],
  VBL10086:[beaty,beatyObstacles,false],VBL10087:[aerl,aerlObstacles,false],
  VBL10085:[kaiser,kaiserObstacles,false],VBL10099:[kaiser,kaiserObstacles,false],
  VBL10073:[kaiser,kaiserObstacles,false]
};
import {nitobe,nitobeObstacles} from './rings-nitobe.js';
import {halls,hallsObstacles} from './rings-halls.js';
export const ringsSites={
  VBL10331:[halls,hallsObstacles,false],
  VBL10042:[(g,b)=>{halls(g,b);walks.memorial(g,10042)},hallsObstacles,false],
  VBL10101:[(g,b)=>{halls(g,b);walks.memorial(g,10101)},hallsObstacles,false],
  VBL10230:[nitobe,nitobeObstacles,false]
};
export const exchangeSites={
  ...avenueSites,
  ...marineSites,
  ...ringsSites,
  ...southSites,
  ...commonsSites,
  VBL10354:[terminal,terminalObstacles,false],
  VBL10370:[residence,residenceObstacles,false],
  VBL10071:[aquatic,aquaticObstacles,true],
  VBL10161:[gym,gymObstacles,true],
  VBL10355:[field,fieldObstacles,false]
};
export const exchangeBuilding=b=>Object.hasOwn(exchangeSites,b[6])&&(b[6]!=='VBL10328'||[4,54].includes(b[3][0].length));
