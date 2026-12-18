// Technical references remain in the dataset and methodology.
export function cardSource(url){
 if(!url)return false;
 try{
  const u=new URL(url);
  return u.protocol==='https:'&&!/(^|\.)(?:ftdnastat\.github\.io|yfull\.com)\.?$/i.test(u.hostname);
 }catch{return false}
}
