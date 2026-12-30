// The ring stores changed IDs only. Lagging clients get a full snapshot.
// Its length bounds history, never the number of players.
export class Presence {
  constructor(historySize=4096){
    this.poses=new Map();
    this.changes=new Array(historySize);
    this.version=0;
  }
  update(id,pose){
    const old=this.poses.get(id);
    if(!pose){
      if(!this.poses.delete(id))return;
    }else{
      if(old&&old.x===pose.x&&old.y===pose.y&&old.z===pose.z&&
         old.yaw===pose.yaw&&old.mode===pose.mode&&old.rear===pose.rear&&old.nickname===pose.nickname)return;
      this.poses.set(id,pose);
    }
    this.changes[this.version%this.changes.length]=id;
    this.version++;
  }
  snapshot(self,cursor){
    const players={},online=this.poses.size;
    if(cursor===undefined||this.version-cursor>this.changes.length){
      for(const [id,pose] of this.poses)if(id!==self)players[id]=pose;
      return {players,online};
    }
    const removed=new Set();
    for(let i=cursor;i<this.version;i++){
      const id=this.changes[i%this.changes.length];
      if(id===self)continue;
      const pose=this.poses.get(id);
      if(pose)players[id]=pose;
      else removed.add(id);
    }
    return {players,online,delta:true,removed:[...removed]};
  }
}
