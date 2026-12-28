"""Independent pilot file, legend and ground-control tests. Python + Pillow."""
from pathlib import Path
import json
import hashlib
import math
from statistics import mean
from PIL import Image, ImageColor

root = Path(__file__).resolve().parents[2]
def read(path):
    return json.loads((root/path).read_bytes())

data = read('data/map-statistics/pilot.json')
manifest = read('data/map-manifest.json')
targets = {'Y':set('R-M269 R-M198 R-L1029 N-L550 G-M201 G-Y346578'.split()),'mt':{'H1','U5a2'}}
expected = {(d,b) for d,branches in targets.items() for b in branches}
def index(items):
    by_id = {(r['dna'],r['name']):r for r in items}
    assert len(items)==len(by_id) and set(by_id)==expected
    return by_id

profiles=index(data['rows'])
maps=index(manifest['maps'])
points={'FR':(2.1,48),'ES':(-4,39),'DE':(10.8,49.6),'PL':(20,52),'RU':(48,55),
        'TR':(34,40.7),'UA':(32,48),'FI':(25.6,65.5),'TM':(58,40.5),'KZ':(64,46.5),
        'IR':(53,34),'BY':(28,52.7),'RO':(24.5,44.8)}

# Independent spherical Albers control points, using the two published regional frames.
def position(area,x,y):
    cx,cy,z={'Европа':(17,53,971),'Европа и Западная Азия':(30,46,794),
             'Европа и Кавказ':(23,51,900),'Евразия':(72,46,522)}[area]
    phi=math.radians(cy)
    n=math.sin(phi)*math.cos(.2)
    def dist(a):
        return math.sqrt(1+math.sin(phi)**2-math.sin(.2)**2-2*n*math.sin(a))/n
    t=n*math.radians(x-cx)
    rho=dist(math.radians(y))
    return round(720+z*rho*math.sin(t)),round(464+z*(rho*math.cos(t)-dist(phi)))

def near(im,x,y,color,limit):
    rgb=ImageColor.getrgb(color)
    area=im.crop((x-6,y-6,x+7,y+7))
    pixels=area.get_flattened_data() if hasattr(area,'get_flattened_data') else area.getdata()
    return sum(max(abs(a-b) for a,b in zip(rgb,p))<=limit for p in pixels)

sizes=[]
for key,row in profiles.items():
    record=maps[key]
    assert record['version']==data['version'] and record['sha256']==data['sha256']
    countries=row['countries']
    assert all(0<=k<=n and n>0 for k,n in countries.values())
    assert record['carriers']==row['total']==sum(k for k,n in countries.values())
    assert record['sampleSize']==sum(n for k,n in countries.values())
    assert record['lowSampleBelow']==30
    if row.get('reason') or row['total']<10:
        assert record['reason'] and 'path' not in record and 'png' not in record
        continue
    palette=record['scale']
    t=palette['thresholds']
    colors=palette['colors']
    assert t[0]==0 and sorted(set(t))==t and len(t)==len(colors)==7
    assert len(set(colors+[palette['zero'],palette['missing']]))==9
    sizes.append(record['pathBytes'])
    for field,scale,fmt in [('png',2,'PNG'),('path',1,'WEBP')]:
        path=root/record[field]
        assert hashlib.sha256(path.read_bytes()).hexdigest()==record[field+'Hash']
        assert path.stat().st_size==record[field+'Bytes']
        with Image.open(path) as src:
            assert src.size==(1440*scale,1020*scale) and src.format==fmt
            im=src.convert('RGB')
        limit=0 if field=='png' else 14
        for i,color in enumerate(colors):
            assert near(im,(290+172*i)*scale,842*scale,color,limit)>120
        for x,kind in [(55,'zero'),(224,'missing')]:
            assert near(im,x*scale,924*scale,palette[kind],limit)>120
        for iso,(lon,lat) in points.items():
            k,n=countries[iso]
            color=colors[sum(100*k>=cut*n for cut in t)-1] if k else palette['zero']
            x,y=position(record['extent'],lon,lat)
            assert near(im,x*scale,y*scale,color,limit)>8,(key,field,iso,x,y,k,n,color)
        # Sea control in the Atlantic away from the inset.
        x,y=position(record['extent'],-16,44)
        assert near(im,x*scale,y*scale,'#cae5f2',limit)>70
    print(key,record['pathBytes'],record['pngBytes'])
print('Maps / total / mean / max WebP bytes:',len(sizes),sum(sizes),round(mean(sizes)),max(sizes))
