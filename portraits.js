// Anonymous generated illustration for records without a verified portrait.
// It deliberately does not claim to reproduce a person's real appearance.
function generatedPortrait(record){
  const id=Number(record.id)||0;
  const palettes=[['#345d65','#92d8c3'],['#65514b','#e3bd9d'],['#43556b','#b4c9e4'],['#654c63','#dbb6d5'],['#4b634d','#c4deaf'],['#625c49','#e4d29d']];
  const [dark,light]=palettes[id%palettes.length];
  const shape=id%4,head=shape===0?'M50 31c-13 0-21 9-21 23 0 13 9 23 21 23s21-10 21-23c0-14-8-23-21-23Z':shape===1?'M50 30c-12 0-22 11-22 24s10 23 22 23 22-10 22-23-10-24-22-24Z':shape===2?'M50 32c-14 0-23 11-23 24s10 22 23 22 23-9 23-22-9-24-23-24Z':'M50 30c-15 0-22 12-22 25 0 14 9 23 22 23s22-9 22-23c0-13-7-25-22-25Z';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" role="img"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${dark}"/><stop offset="1" stop-color="#14242e"/></linearGradient></defs><rect width="100" height="120" fill="url(#g)"/><circle cx="77" cy="24" r="32" fill="${light}" opacity=".09"/><path d="M0 120c1-28 17-39 50-39s49 11 50 39" fill="${light}" opacity=".8"/><path d="${head}" fill="${light}"/><path d="M30 53c1-22 10-31 20-31s19 9 20 31c-6-7-12-11-20-11S36 46 30 53Z" fill="${dark}"/><path d="M25 111c8-13 16-19 25-19s17 6 25 19" fill="none" stroke="${dark}" stroke-width="2" opacity=".5"/></svg>`;
  return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
for(const r of window.HAPLO_RECORDS||[]){
  if((r.source==='FTDNAStat'||r.noPhoto)&&!r.photo){r.photoKind='none';continue}
  r.fallbackPortrait=generatedPortrait(r);
  if(!r.photo){r.photo=r.fallbackPortrait;r.photoKind='illustration';}
  else r.photoKind='source';
}
