import fs from"node:fs"
import path from"node:path"
const fail=(m)=>{console.error(m);process.exit(1)}
let data;try{data=JSON.parse(fs.readFileSync(path.resolve(process.argv[2]||"data/map-statistics/pilot.json"),"utf8"))}catch(e){fail(String(e))}
const rows=data?.rows
if(!Array.isArray(rows)||rows.length!==8)fail("Expected 8 rows")
const seen=new Set(),branches=new Map()
for(const [i,r] of rows.entries()){
if(!r||typeof r!=="object"||Array.isArray(r))fail(`row ${i}`)
if(typeof r.dna!=="string"||!r.dna||typeof r.name!=="string"||!r.name)fail(`dna/name ${i}`)
if(r.reason!==undefined&&typeof r.reason!=="string")fail(`reason ${i}`)
const key=`${r.dna}:${r.name}`
if(seen.has(key))fail(`duplicate ${key}`)
seen.add(key)
if(!r.countries||typeof r.countries!=="object"||Array.isArray(r.countries))fail(`countries ${i}`)
let k=0,n=0
for(const [b,v] of Object.entries(r.countries)){
if(!Array.isArray(v)||v.length!==2)fail(`${key} ${b}`)
const [a,c]=v
if(!Number.isSafeInteger(a)||!Number.isSafeInteger(c)||a<0||c<=0||c<a)fail(`${key} ${b} requires 0<=k<=n`)
k+=a;n+=c}
branches.set(key,{dna:r.dna,name:r.name,k,n})}
console.log(JSON.stringify({rows:8,branches:[...branches.values()]},null,2))
