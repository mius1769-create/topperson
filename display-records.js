// Source records stay intact. Each duplicate pair below is one historical person
// and one DNA type; the retained ID has the more precise or better sourced card.
const redundantIds=new Set([227,238,117,138,142,143,254,157,260,248,246,218,257,228,229,232,105,113,256,258]);
window.HAPLO_DISPLAY_RECORDS=(window.HAPLO_RECORDS||[]).filter(r=>!redundantIds.has(r.id)&&!r.unpublished);
window.HAPLO_REVIEW_STATUS=(grade,lang)=>{
 const labels={ru:{A:'прямой анализ',B:'по документированной линии',C:'кандидат, требуется проверка',D:'не подтверждено','A/B':'прямой анализ и уточнение линии','A/C':'частичный анализ, глубина не подтверждена','B/C':'линия подтверждена частично'},en:{A:'direct DNA analysis',B:'documented lineage',C:'candidate, verification needed',D:'unconfirmed','A/B':'direct analysis with lineage refinement','A/C':'partial analysis; deeper branch unconfirmed','B/C':'partly supported lineage'}};
 return grade?`${grade} — ${labels[lang]?.[grade]||labels.ru[grade]}`:null;
};
window.HAPLO_STRICT_BRANCH=(branch,group)=>{
 const raw=String(branch||'').trim();
 const first=raw.split(/[;/>]/)[0].replace(/\([^)]*\)/g,'').trim();
 const match=first.match(/^(?:[A-Z]{1,3}-[A-Za-z0-9]+|[A-Z][0-9][A-Za-z0-9.]*)/);
 return match?.[0]||group;
};
