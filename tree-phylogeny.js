// Resolve reported labels against the actual FTDNAStat parent graph, not their spelling.
export const Y_GROUPS={A:'A-PR2921',B:'B-M60',C:'C-M130',D:'D-M174',E:'E-M96',E1b:'E-P2',E1b1:'E-P2',E1b1a:'E-M2',E1b1b:'E-M215',F:'F-M89',G:'G-M201',G2:'G-P287',G2a:'G-P15',H:'H-M69',I:'I-M170',I1:'I-M253',I2:'I-P215',J:'J-M304',J1:'J-M267',J2:'J-M172',J2a:'J-M410',J2b:'J-M102',K:'K-M9',L:'L-M20',N:'N-M231',O:'O-M175',P:'P-P295',Q:'Q-M242',Q1b:'Q-L275',R:'R-M207',R1:'R-M173',R1a:'R-M420',R1b:'R-M343',T:'T-M184'};
const aliases={...Y_GROUPS,'I2a1a':'I-M26','J2a1-M319':'J-M319','J2a1d-M319':'J-M319','J2a1-L26':'J-L26'};
export function resolveReported(tree,r){
 const branch=String(r.branch||'').trim(),terminal=branch.split('>').at(-1).trim();
 const clean=terminal.replace(/\*$/,'');
 if(tree.type==='MT')return tree.resolve(clean);
 const group=String(r.group||'');
 let key=aliases[clean]||clean;
 if(/^[A-T][0-9][a-z0-9]*-/i.test(key))key=group[0]+'-'+key.split('-').at(-1);
 if(!key.includes('-')&&!aliases[clean]&&/^[A-Z]+\d+[A-Z0-9]*$/i.test(key)&&!/^([A-T])\d[a-z]/.test(key))key=group[0]+'-'+key;
 const n=tree.resolve(key);
 if(!n||n.name[0]!==group[0])return null;
 const anchor=Y_GROUPS[group]&&tree.resolve(Y_GROUPS[group]);
 if(anchor&&!tree.path(n).some(x=>x.id===anchor.id))return null;
 return n;
}
export function catalogPaths(tree,people){
 const out={};for(const r of people){if(r.type!==tree.type)continue;const n=resolveReported(tree,r);if(n)out[r.id]=tree.path(n).map(x=>x.name)}
 return out;
}
