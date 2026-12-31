// The packed everyday figures. See tools/people/ for how they are made.
import packed from './campus-people.bin';
import colours from './campus-people.jpg';
import cutout from './campus-people-alpha.png';
import {installPeople} from './campus-people.js';
installPeople(packed,colours,cutout);
