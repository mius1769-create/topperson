const Y_ORDER='A B C D E F G H I J K L M N O P Q R S T'.split(' ');
const MT_ORDER='L M N R H V J T U K I W X A B C D E F G O P Q S Y Z'.split(' ');
const natural=new Intl.Collator('en',{numeric:true,sensitivity:'base'});

export function groupPath(type,group){
 if(type!=='Y')return [group];
 if(!/^[A-T](?:\d+[a-z]*)*$/i.test(group))return [group];
 const parts=[];
 for(let i=1;i<=group.length;i++)parts.push(group.slice(0,i));
 return parts;
}

export function compareTreeNodes(a,b,type,root=false){
 if(root){
  const order=type==='Y'?Y_ORDER:MT_ORDER;
  const ai=order.indexOf(a.name[0]?.toUpperCase()),bi=order.indexOf(b.name[0]?.toUpperCase());
  if(ai!==bi)return (ai<0?999:ai)-(bi<0?999:bi);
 }
 return natural.compare(a.name,b.name);
}
