"""Release gate for the full catalogue. Requires Python 3.12 and Pillow."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageColor

root = Path(__file__).resolve().parents[2]
if not __debug__:
    raise RuntimeError('Run QA without python -O')

def read(path):
    return json.loads((root / path).read_bytes())

def index(rows):
    records = {(item['dna'], item['name']):item for item in rows}
    assert len(records) == len(rows) and records, 'Missing or duplicate map IDs'
    return records

def check_image(m, field, fmt, scale):
    path = root / m[field]
    assert path.stat().st_size == m[field + 'Bytes'], path
    assert hashlib.sha256(path.read_bytes()).hexdigest() == m[field + 'Hash'], path
    with Image.open(path) as image:
        assert image.format == fmt and image.size == (1440*scale,1020*scale), path
        image.load()
        colors = m['scale']
        swatches = [(290 + 172*i,842,c) for i,c in enumerate(colors['colors'])]
        swatches.extend([(55,924,colors['zero']),(224,924,colors['missing'])])
        for x,y,c in swatches:
            rgb = image.getpixel((x*scale,y*scale))
            assert max(abs(a-b) for a,b in zip(rgb, ImageColor.getrgb(c))) <= (15 if scale==1 else 0), (path,x,y,c,rgb)
        assert len(image.crop((0,130*scale,1440*scale,798*scale)).resize((90,40)).getcolors(4000))>40, path

data=read('data/map-statistics/all.json')
manifest=read('data/map-manifest.json')
rows=index(data['rows'])
maps=index(manifest['maps'])
assert manifest['version']==data['version'] and rows.keys()==maps.keys()
files={}
groups={}
skipped=0
for key,row in rows.items():
    dna,name=key
    m=maps[key]
    assert m['sha256']==data['sha256'] and m['version']==data['version'] and m['source']==data['source'], key
    assert m['canonical']==row.get('canonical') and m.get('reason')==row.get('reason'), key
    pairs=row['countries']
    if row.get('canonical'):
        assert {c:n for c,(_,n) in pairs.items()}=={c:n for c,n in data['audit'][dna]['denominator'].items() if n}, key
    assert all(0<=k<=n and n>0 for k,n in pairs.values()), key
    assert m['carriers']==row['total']==sum(k for k,n in pairs.values()), key
    assert m['sampleSize']==sum(n for k,n in pairs.values()), key
    if row.get('reason'):
        assert not m.get('path') and not m.get('png') and row['total']<10, key
        skipped+=1
        continue
    assert row['total']>=10 and m['canonical'] and m['extent'] and m['generated'], key
    assert m['kind']=='choropleth' and m['lowSampleBelow']==30, key
    palette=m['scale']
    cuts=palette['thresholds']
    assert sorted(set(cuts))==cuts and len(cuts)==7 and cuts[0]==0, key
    assert len(set(palette['colors']+[palette['zero'],palette['missing']]))==9, key
    group=dna,m['canonical']
    stem='assets/maps/'+dna.lower()+'-dna/'+m['renderedName'].lower()
    assert m['path']==stem+'.webp' and m['png']==stem+'.png', key
    assert groups.setdefault(group,stem)==stem, key
    if stem in files:
        other=files[stem]
        assert other['canonical']==m['canonical'] and other['pathHash']==m['pathHash'] and other['pngHash']==m['pngHash'], key
        continue
    files[stem]=m
    check_image(m,'path','WEBP',1)
    check_image(m,'png','PNG',2)

sizes=[m['pathBytes'] for m in files.values()]
print('Rows:',len(rows),'Skipped:',skipped,'Unique:',len(files),'Aliases:',len(rows)-len(files)-skipped)
print('WebP total, mean, max, above 150 kB:',sum(sizes),round(sum(sizes)/len(sizes)),max(sizes),sum(s>150000 for s in sizes))
print('PNG total:',sum(m['pngBytes'] for m in files.values()))
