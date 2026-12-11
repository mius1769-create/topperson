const established=new Set(['A','B']);
const directAnchors=new Map([[2,'G-L166'],[249,'H1af2']]);

export function cleanSuggestedBranch(value){
 const text=String(value||'').trim();
 const match=text.match(/^(?:[A-Z]{1,3}-[A-Za-z0-9]+|[A-Z][0-9][A-Za-z0-9]*\*?|[A-Z])(?=\s|$|[;(])/);
 return match?.[0]||null;
}

export function applyReview(person,review){
 if(!review)return person;
 const branch=cleanSuggestedBranch(review.suggestedBranch);
 const promoted=established.has(review.grade)&&branch;
 const next={...person,
  originalBranch:person.branch,
  reviewGrade:review.grade,
  reviewVerdict:review.verdict,
  reviewSuggested:review.suggestedBranch,
  reviewUrls:review.urls,
  urls:[...new Set([...review.urls,...person.urls])],
  unpublished:person.unpublished===true||review.grade==='D'
 };
 if(review.grade==='A/B'){
  next.branch=directAnchors.get(person.id)||person.group;
  next.candidateBranch=review.suggestedBranch.split(';').map(cleanSuggestedBranch).find(value=>value&&value!==next.branch)||null;
  delete next.treeUrl;
 }
 else if(promoted){
  next.branch=branch;
  if(person.type==='Y'&&review.urls.some(u=>u.includes('ftdnastat.github.io/')))
   next.treeUrl=`https://discover.familytreedna.com/y-dna/${encodeURIComponent(branch)}/tree`;
 }
 else{
  next.branch=person.group;
  next.candidateBranch=branch&&branch!==person.group?branch:null;
  delete next.treeUrl;
 }
 if(review.methodOverride)next.method=review.methodOverride;
 if(person.id===225&&promoted)next.group='R1b';
 return next;
}
