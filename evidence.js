// Type of evidence and reliability of attribution are independent dimensions.
export const methods={
 personal:['Личный тест','Personal test'],family:['Тест родственника (линия не уточнена)','Relative’s test (line unspecified)'],
 paternal:['Тест по мужской линии','Paternal relative'],maternal:['Тест по женской линии','Maternal relative'],
 remains:['ДНК идентифицированных останков / волос','DNA of authenticated remains / hair'],line:['Реконструкция по родословной','Lineage reconstruction'],
 project:['Исследование Генопоиска','Genopoisk study'],reported:['Источник без уточнения метода','Source without specified method'],
 direct:['Прямой анализ (тип образца не уточнён)','Direct analysis (sample unspecified)']
};
export const levels={reviewed:['Проверено по источнику','Source-reviewed'],uncertain:['Предикция / спорная атрибуция','Prediction / disputed attribution'],source:['По данным источника','As reported by source']};
export function evidence(p,v){
 const m=[v.method,p.method].filter(Boolean).join(' ').toLowerCase(), grade=p.reviewGrade||'';
 const uncertain=p.discoverPredicted||/[CDP]/.test(grade)||(!['A','B','A/B','F'].includes(grade)&&/предполож|спорно|гипотез|вероятн|предикци|не подтвержден|кандидат|probable|disputed|tentative|prediction|low\/secondary/.test([v.status,p.status,m].join(' ')));
 let method='reported';
 if(p.evidenceMethod)method=p.evidenceMethod;
 else if(p.genopoiskTested)method='project';
 else if(/own ancient genome|own remains|authenticated hair|direct mtDNA analysis of remains|собственн.*останки|собственный древний геном|исторические останки|прямой анализ древней днк|анализ останков|секвенирование .*останков/i.test(m)&&!/предполагаемые останки|attributed remains|reported analysis of son/.test(m))method='remains';
 else if(/личный тест|personal test|self.test|tested himself|tested herself/.test(m)&&!/не обязательно|not necessarily|not a personal/.test(m))method='personal';
 else if(/patrilineal|paternal relative|paternal descendant|мужской линии|патернальн|по отцу|отцовской линии/.test(m)&&!/not specified|не уточн|не установлен/.test(m))method='paternal';
 else if(/matrilineal|maternal relative|maternal descendant|женской линии|матрилинейн/.test(m))method='maternal';
 else if(/тест (потомка|родственника)|relative testing|descendant testing|brother.s dna|family test|дальний родственник/.test(m))method='family';
 else if(/реконструкци|genealogical reconstruction|общая мать|lineage reconstruction|same patrilineal line/.test(m))method='line';
 else if(grade==='A')method='direct';
 const reviewed=!uncertain&&(p.genopoiskTested||['A','B','A/B'].includes(grade));
 return {method,level:uncertain?'uncertain':reviewed?'reviewed':'source'};
}
