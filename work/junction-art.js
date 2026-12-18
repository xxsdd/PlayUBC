import junction from './junction.json';

export const junctionNight={value:0};
export const inJunction=(x,z,r=138)=>Math.hypot(x-junction.center[0],z-junction.center[1])<r;
