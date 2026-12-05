window.HAPLO_BRANCH_EN={
 "H3s (вероятно)":"H3s (probable)",
 "H3s (по матрилинейной линии)":"H3s (maternal-line inference)",
 "H3s (по линии Christine Louise); также исторически указывается H":"H3s (Christine Louise's maternal line); H also reported historically",
 "не определён; H":"undetermined; H",
 "не определён":"undetermined",
 "T-BY78550; вероятно T-Y284718":"T-BY78550; possibly T-Y284718",
 "T-M70 (глубже не указано в записи)":"T-M70 (deeper branch not stated in the record)",
 "E-Y15936 (предикция)":"E-Y15936 (prediction)",
 "Q1b (предположительно)":"Q1b (tentative)",
 "Q1b1a (предположение о связи)":"Q1b1a (relationship hypothesized)",
 "D-P99 (предположение)":"D-P99 (hypothesis)",
 "R-FT32400; обсуждается CTS3873":"R-FT32400; CTS3873 also discussed",
 "R1b-FT121274; в обсуждении также L20":"R1b-FT121274; L20 also mentioned in discussion",
 "R1b (12 STR; в MolGen обсуждалась ветвь Oisin)":"R1b (12 STR markers; Oisin branch discussed on MolGen)",
 "H1af2a (ветвь обсуждается как H1af2)":"H1af2a (branch discussed as H1af2)",
 "H1af2 (YFull-ветвь)":"H1af2 (YFull branch)",
 "J (глубина не указана в сообщении)":"J (deeper branch not stated in the post)"
};
window.HAPLO_YEARS_EN={"I век":"1st century","XX–XXI вв.":"20th–21st centuries","ок. 3300 до н.э.":"c. 3300 BCE","ок. 1900 до н.э.":"c. 1900 BCE","ок.1690–1775":"c. 1690–1775","ок.1660–":"c. 1660–","ок.1720–1775":"c. 1720–1775","XIV век":"14th century","ок.3300–3250 до н.э.":"c. 3300–3250 BCE"};
window.HAPLO_BRANCH_RU={"same as Theodore Roosevelt":"та же линия, что у Теодора Рузвельта","same Hunyadi E-V13 lineage":"та же линия E-V13 семьи Хуньяди","probably G2a3":"вероятно G2a3","E-V13 predicted":"E-V13 (предикция)","L161.1 branch":"ветвь L161.1","Z280 Pomeranian P269":"Z280, поморская ветвь P269"};
window.HAPLO_LOCAL_YEARS=(value,lang)=>{
 if(lang==='en')return window.HAPLO_YEARS_EN[value]||value;
 return value.replace(/(\d+)(st|nd|rd|th) c\./g,'$1-й век').replace(/\bc\.\s*/g,'ок. ').replace(/\bb\.\s*/g,'р. ').replace(/\bd\.\s*/g,'ум. ').replace(/\bBCE\b/g,'до н. э.');
};
