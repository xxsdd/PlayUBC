// Draw and address in the same logical pixels. On phones keep a 256x56
// backing per sign and no empty columns on one- or two-sign buildings.
export function signAtlas(count,mobile=false){
  const cols=mobile?Math.min(4,count):4,rows=Math.ceil(count/cols);
  const w=512*cols,h=112*rows,scale=mobile?.5:1;
  return {width:w*scale,height:h*scale,scale,
    tile(i){
      const x=i%cols*512,y=Math.floor(i/cols)*112;
      return {x,y,u:(x+3)/w,v:1-(y+109)/h,U:(x+509)/w,V:1-(y+3)/h};
    }
  };
}
