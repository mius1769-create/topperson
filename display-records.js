// Source records stay intact. Each duplicate pair below is one historical person
// and one DNA type; the retained ID has the more precise or better sourced card.
const redundantIds=new Set([227,238,117,138,142,143,254,157,260,248,246,218,257,228,229,232,105,113,256,258,603]);
window.HAPLO_DISPLAY_RECORDS=(window.HAPLO_RECORDS||[]).filter(r=>!redundantIds.has(r.id)&&!r.unpublished);
window.HAPLO_REVIEW_STATUS=(grade,lang)=>{
 const labels={ru:{A:'прямой анализ',B:'по документированной линии',C:'кандидат, требуется проверка',D:'не подтверждено',F:'по данным FTDNA Discover',P:'предикция по данным FTDNA Discover','A/B':'прямой анализ и уточнение линии','A/C':'частичный анализ, глубина не подтверждена','B/C':'линия подтверждена частично'},en:{A:'direct DNA analysis',B:'documented lineage',C:'candidate, verification needed',D:'unconfirmed',F:'Published by FTDNA Discover',P:'Discover prediction','A/B':'direct analysis with lineage refinement','A/C':'partial analysis; deeper branch unconfirmed','B/C':'partly supported lineage'}};
 return grade?(labels[lang]?.[grade]||labels.ru[grade]||null):null;
};
window.HAPLO_STRICT_BRANCH=(branch,group)=>{
 const raw=String(branch||'').trim();
 const first=raw.split(/[;/>]/)[0].replace(/\([^)]*\)/g,'').trim();
 const match=first.match(/^(?:[A-Z]{1,3}-[A-Za-z0-9]+|[A-Z][0-9][A-Za-z0-9.]*)/);
 return match?.[0]||group;
};

// Keep the documented tree anchor separate from the published candidate label.
window.HAPLO_SUBCLADE_LABEL=(p,lang='ru')=>{
 const unknown=lang==='en'?'Subclade not established':'Субклад не установлен';
 const aliases={G:'G-M201',G2a:'G-P15',T:'T-M184',E:'E-M96',Q:'Q-M242',I1:'I-M253',I2:'I-M438',J1:'J-M267',J2:'J-M172',J2a:'J-M410',R1a:'R-M420',R1b:'R-M343',Q1b:'Q-L275',E1b1a:'E-M2',E1b1b:'E-M215','N-Tat':'N-M46',N:'N-M231'};
 const format=b=>p.type==='Y'?(aliases[b]||b):b;
 const broad=value=>!value||value===p.group||value===aliases[p.group]||/^[A-Z]$/.test(value);
 if(!broad(p.branch))return format(p.branch);
 if(!broad(p.candidateBranch))return format(p.candidateBranch);
 // A broad published assignment is still genetic information, not an unknown result.
 if(p.candidateBranch&&p.candidateBranch!==p.branch)return format(p.candidateBranch);
 return format(p.branch||p.group)||unknown;
};
