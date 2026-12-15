// Use only explicit evidence. A DNA method and the certainty of a branch are independent.
export const methods={
 personal:['Личный тест','Personal test'],family:['Тест родственника','Relative’s test'],
 paternal:['Тест по мужской линии','Paternal relative'],maternal:['Тест по женской линии','Maternal relative'],
 remains:['Анализ останков','Remains tested'],line:['Реконструкция по родословной','Lineage reconstruction'],
 project:['Исследование Генопоиска','Genopoisk study'],reported:['По публикации','Published attribution'],
 direct:['Прямой анализ','Direct analysis']
};
export const levels={reviewed:['Проверено','Reviewed'],uncertain:['Предположительно','Tentative'],source:['По данным источника','As reported']};
export function evidence(p,v){
 const m=(v.method||'').trim().toLowerCase();
 const grade=p.reviewGrade||'';
 const uncertain=p.discoverAttribution?Boolean(p.discoverPredicted):grade.includes('C')||/предполож|спорно|гипотез|вероятн|предикци|не подтвержден|кандидат|probable|disputed/i.test([v.status,p.status,m].join(' '));
 let method='reported';
 if(/^личный тест(?:$|[,; ])/u.test(m))method='personal';
 else if(p.genopoiskTested)method='project';
 else if(/^(собственные останки|прямой анализ древней днк|анализ останков)|^секвенирование .*останков/.test(m))method='remains';
 else if(/^(тест (потомка|родственника|патернального|патернальной)|дальний родственник)/.test(m))method=/патернальн|мужской линии/.test(m)?'paternal':/материнск|женской линии/.test(m)?'maternal':'family';
 else if(/реконструкци|матрилинейная линия/.test(m)||grade==='B')method='line';
 else if(grade==='A')method='direct';
 return {method,level:uncertain?'uncertain':['A','B','A/B'].includes(grade)?'reviewed':'source'};
}
