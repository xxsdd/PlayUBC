// Studio releases can run on a previously packaged asset set. Keep the
// same phone limits as cloudflare/build.cjs, even on older base images.
export function textureSize({width,height},limit){
  const side=Math.max(width,height);
  if(!globalThis.__ubcMobile||side<=limit)return [width,height];
  return [Math.max(1,Math.round(width*limit/side)),Math.max(1,Math.round(height*limit/side))];
}

// Called in TextureLoader's load callback, before the first GPU upload.
// Retain the scaled canvas as the source for a future WebGL restoration.
export function fitPhoneTexture(texture,limit,nearest=false){
  const image=texture.image;
  const [w,h]=textureSize(image,limit);
  if(w===image.width&&h===image.height)return;
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const ctx=c.getContext('2d');
  if(!ctx){c.width=c.height=1;return}
  ctx.imageSmoothingEnabled=!nearest;
  ctx.drawImage(image,0,0,w,h);
  texture.image=c;
}
