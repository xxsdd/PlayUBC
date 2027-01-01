// Lightweight bundles never select the detailed desktop tier. Do not ship
// high-detail geometry generators, CPU texture bakers or their dependencies.
export function addRoomDetails(){}
export function addRoomSurfaces(){}
export function prepareRoomSurfaces(){}
export function roomLife(){return null}
