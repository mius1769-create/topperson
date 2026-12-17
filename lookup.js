const letters={'а':'a','в':'b','е':'e','к':'k','м':'m','н':'h','о':'o','р':'r','с':'c','т':'t','у':'y','х':'x'};
export function normalize(text){
 const s=String(text||'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
 if(!/\d/.test(s)|| !/^[a-zа-я][a-zа-я0-9 ‑–—-]*$/i.test(s))return s;
 return s.replace(/[ ‑–—-]/g,'').replace(/[авекмнорстух]/g,c=>letters[c]);
}
export function near(a,b){
 if(a===b||Math.abs(a.length-b.length)>1)return false;
 if(a.length>b.length)return near(b,a);
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
export function suggestions(query,names){
 const q=normalize(query);
 if(!/^[a-zа-я]{4,}$/i.test(q))return [];
 return [...new Set(names.filter(name=>normalize(name).split(/[ -]/).some(word=>near(q,word))))].slice(0,3);
}
