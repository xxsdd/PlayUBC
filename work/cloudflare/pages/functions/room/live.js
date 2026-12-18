// Forward WebSocket upgrade internally, preserving the public Pages origin.
export function onRequest({request,env}){
  return env.ROOM_SERVICE.fetch(request);
}
