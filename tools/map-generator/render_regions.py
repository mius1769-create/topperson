"""Render Russian regional data after render.py. No spatial interpolation."""
from pathlib import Path
from functools import lru_cache
from concurrent.futures import ProcessPoolExecutor
import json, math, argparse, tempfile, re
import render as r
from render import ROOT, Image, ImageDraw, digest, S, W, H, PAPER, SEA, GREY, INK, label, number, fmt

SOURCE=('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_1_states_provinces.geojson',
        '22d0e3ad85eb3e27f17cabf8ba2d50e554fbc27a87796ff891d958185da62fb5')
r.FILES['regions.geojson']=SOURCE
# Local display keys for six disputed entities, deliberately not represented as ISO codes.
EXTRA={'UA-43':'Крым','UA-40':'Севастополь','UA-14':'ДНР','UA-09':'ЛНР','UA-23':'Запорожская область','UA-65':'Херсонская область'}
NOTICE='Границы субъектов по российской системе, без указания фактического контроля'
NAMES={'AD':'Адыгея','KC':'Карачаево-Черкесия','KB':'Кабардино-Балкария','SE':'Северная Осетия','IN':'Ингушетия','CE':'Чечня','DA':'Дагестан',
       'AL':'Республика Алтай','BA':'Башкортостан','BU':'Бурятия','CU':'Чувашия','KL':'Калмыкия','KR':'Карелия','KO':'Коми',
       'ME':'Марий Эл','MO':'Мордовия','TA':'Татарстан','UD':'Удмуртия'}
MISSING='#d5d9db'
@lru_cache(None)
def features():
    out={}
    for f in json.loads(r.resource('regions.geojson').read_bytes())['features']:
        p=f['properties']
        c=p['iso_3166_2']
        if c=='RU-X01~' or not (c.startswith('RU-') or c in EXTRA):continue
        if c in ('RU-MOW','RU-MOS'):
            c='RU-MOW' if p['name_ru']=='Москва' else 'RU-MOS'
        assert c not in out
        g=f['geometry']
        out[c]=(g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']],p['longitude'],p['latitude'])
    assert len(out)==89 and EXTRA.keys()<=out.keys() and all('RU-'+k in out for k in NAMES)
    return out

@lru_cache(None)
def frame(zoom):
    # Spherical Albers projection with longitude unwrapping across the date line.
    w,h=((540,300) if zoom else (870,573))
    lon0,lat0=(44,43.8) if zoom else (100,60)
    a,b=math.sin(math.radians(lat0-10)),math.sin(math.radians(lat0+10))
    n=(a+b)/2
    def xy(lon,lat):
        theta=n*math.radians((lon-lon0+180)%360-180)
        rho=math.sqrt(1+a*b-2*n*math.sin(math.radians(lat)))/n
        return rho*math.sin(theta),rho*math.cos(theta)
    geo=features()
    visible=[c for c in geo if not zoom or c[3:] in list(NAMES)[:7]]
    points=[xy(x,y) for c in visible for poly in geo[c][0] for x,y in poly[0]]
    left,top=map(min,zip(*points))
    right,bottom=map(max,zip(*points))
    z=min((w-35)/(right-left),(h-32)/(bottom-top))
    def project(lon,lat):
        x,y=xy(lon,lat)
        return (round((w/2+(x-(left+right)/2)*z)*S),round((h/2+(y-(top+bottom)/2)*z)*S))
    layer=Image.new('P',(w*S,h*S),0)
    border=Image.new('L',layer.size,0)
    bd=ImageDraw.Draw(border)
    indices={}
    for i,(code,(parts,lon,lat)) in enumerate(geo.items(),1):
        if zoom and code not in visible:continue
        indices[code]=i
        mask=Image.new('1',layer.size)
        md=ImageDraw.Draw(mask)
        for poly in parts:
            for j,ring in enumerate(poly):
                pts=[project(x,y) for x,y in ring]
                md.polygon(pts,fill=int(j==0))
                bd.line(pts,fill=220,width=2)
        layer.paste(i,mask=mask)
    return layer,border,indices,project

def tile(samples,t,c,zoom):
    layer,border,indices,project=frame(zoom)
    lut=[0]*256
    palette=[0]*768
    from PIL.ImageColor import getrgb
    palette[:3]=getrgb('#eef3f5')
    for key,i in indices.items():
        v=samples.get(key)
        palette[3*i:3*i+3]=getrgb(r.paint(v,t,c) if v else MISSING)
        lut[i]=255 if v and v[1]<30 else 0
    im=layer.copy()
    im.putpalette(palette)
    im=im.convert('RGB')
    r.hatch(im,layer.point(lut,mode='L'),False)
    im.paste('#617383',mask=border)
    dr=ImageDraw.Draw(im)
    for code,i in indices.items():
        s=code[3:]
        _,lon,lat=features()[code]
        x,y=project(lon,lat)
        if zoom:
            txt=str(list(NAMES).index(s)+1)
            radius=11*S
            dr.ellipse((x-radius,y-radius,x+radius,y+radius),INK,outline=PAPER,width=S)
            label(dr,x/S,y/S,txt,14,640,PAPER,'mm')
        elif s in ['SA','KO','KYA','KR','BA','BU','AL','KAM','CHU','IRK','KL','KHM']:
            txt=NAMES.get(s,{'SA':'Якутия','KYA':'Красноярский край','KAM':'Камчатка','CHU':'Чукотка','IRK':'Иркутская обл.','KHM':'Югра'}.get(s))
            label(dr,x/S,y/S,txt,15,550,INK,'mm',1,PAPER)
    return im

def plot(meta,samples):
    img=Image.new('RGB',(W*S,H*S),PAPER)
    d=ImageDraw.Draw(img)
    t,c=meta['scale']['thresholds'],meta['scale']['colors']
    label(d,30,47,meta['renderedName'],42,730)
    label(d,32,95,('Y-ДНК' if meta['dna']=='Y' else 'мтДНК')+'   /   Регионы России',22,540,GREY)
    label(d,1408,43,'Доля носителей в выборке региона',30,650,INK,'rm')
    label(d,1408,92,'Включая дочерние ветви    ·    '+number(meta['carriers'])+' из '+number(meta['sampleSize'])+' записей с регионом',21,470,GREY,'rm')
    img.paste(tile(samples,t,c,False),(15*S,130*S))
    img.paste(tile(samples,t,c,True),(890*S,130*S))
    label(d,913,389,'СЕВЕРНЫЙ КАВКАЗ',15,660)
    for i,code in enumerate(list(NAMES)[:7]):
        key='RU-'+code
        y=451+i*31
        label(d,907,y,str(i+1).zfill(2),16,650,GREY)
        label(d,950,y,NAMES[code],19,520)
        if key in samples:
            k,n=samples[key]
            label(d,1300,y,f'{number(k)} / {number(n)}',17,420,GREY,'rm')
            label(d,1410,y,(f'{100*k/n:.2f}'.replace('.',',') if k else '0')+' %',18,670,INK,'rm')
        else:label(d,1410,y,'Нет данных',17,430,GREY,'rm')
    label(d,904,682,'В таблице показаны носители и размер выборки',16,450,GREY)
    label(d,32,734,NOTICE+'.',18,550)
    label(d,32,770,'Указаны полные контуры Крыма, Севастополя, ДНР, ЛНР, Запорожской и Херсонской областей.',17,430,GREY)
    def box(x,y,w,h,col):
        d.rectangle((x*S,y*S,(x+w)*S-1,(y+h)*S-1),col,outline='#788995' if col==r.ZERO else None,width=2)
    label(d,34,842,'Частота, %',23,620)
    for i,shade in enumerate(c):
        x=205+172*i
        box(x,826,170,31,shade)
        left='>0' if i==0 else fmt(t[i])
        label(d,x+85,881,left+' – <'+fmt(t[i+1]) if i+1<len(c) else '≥ '+left,20,570,INK,'mm')
    for x,col,txt in [(36,r.ZERO,'0 %'),(205,MISSING,'Нет данных'),(440,r.ZERO,'Менее 30 тестов')]:
        box(x,913,42,23,col)
        label(d,x+55,924,txt,19,500)
    for x in range(440,482,6):d.line([(x*S,935*S),(min(481,x+20)*S,(935-min(481-x,20))*S)],INK,width=S)
    label(d,W-34,924,'Данные участников базы, а не всего населения',19,500,GREY,'rm')
    d.line((34*S,956*S,(W-34)*S,956*S),'#afbdc1',width=S)
    label(d,34,985,'ГЕНОПОИСК    /    ЛИНИИ ИСТОРИИ',18,680)
    label(d,W-34,985,'Расчёт по FTDNAStat   ·   '+str(meta['version'])+'   ·   CC BY 4.0      /      Natural Earth',18,470,GREY,'rm')
    return img

def encode(job):
    r.plot=plot
    return r.encode(job)

def main(force,workers):
    manifest=ROOT/'data/map-manifest.json'
    old=manifest.read_bytes()
    data=json.loads(old)
    stats=json.loads((ROOT/'data/map-statistics/all.json').read_bytes())
    assert stats['version']==data['version']
    rows={(m['dna'],m['name']):m for m in stats['rows']}
    gen=digest(Path(__file__).read_bytes().replace(b'\r\n',b'\n')+Path(r.__file__).read_bytes().replace(b'\r\n',b'\n').split(b'def render(')[0])
    done={}
    jobs=[]
    seen={}
    with tempfile.TemporaryDirectory(dir=ROOT.parent) as td:
        stage=Path(td)
        for row in data['maps']:
            prior=row.pop('regional',{})
            if row.get('reason'):continue
            dna,name=row['dna'],row['renderedName']
            assert dna in ('Y','mt')
            sample=rows[dna,row['name']].get('regions',{})
            assert all(c.startswith('RU-') and c[3:] in NAMES and type(k)==int and type(n)==int and 0<=k<=n and n>0 for c,(k,n) in sample.items())
            if (dna,name) in seen:
                assert seen[dna,name]==sample
                continue
            seen[dna,name]=sample
            k=sum(t[0] for t in sample.values())
            if not k:continue
            stem='assets/maps/regions/'+dna.lower()+'-dna/'+Path(row['path']).stem
            fingerprint=digest(json.dumps([gen,r.pillow,dna,name,data['version'],stats['sha256'],sample],sort_keys=True).encode())
            if not force and prior.get('fingerprint')==fingerprint and all((ROOT/(stem+ext)).exists() and digest((ROOT/(stem+ext)).read_bytes())==prior.get(field+'Hash') for ext,field in [('.webp','path'),('.png','png')]):
                done[dna,name]=prior
                continue
            t,c=r.scale(sample)
            meta=dict(dna=dna,name=name,renderedName=name,path=stem+'.webp',png=stem+'.png',width=W,height=H,kind='choropleth',
                      source=stats['source'],version=stats['version'],sha256=stats['sha256'],attribution=NOTICE,geometry=SOURCE[1],
                      extent='Регионы России',subjects=89,regionsWithData=len(sample),carriers=k,sampleSize=sum(v[1] for v in sample.values()),
                      lowSampleBelow=30,scale=dict(thresholds=t,colors=c,missing=MISSING,zero=r.ZERO),fingerprint=fingerprint,
                      method='100 * regional subtree count / regional DNA sample size')
            jobs.append((stage,meta,sample))
        print('Generating',len(jobs),'regional maps, reusing',len(done),flush=True)
        if jobs:
            r.resource('regions.geojson')
            with ProcessPoolExecutor(max_workers=workers) as pool:
                for i,meta in enumerate(pool.map(encode,jobs),1):
                    done[meta['dna'],meta['name']]=meta
                    print(i,meta['name'],meta['pathBytes'],flush=True)
        for row in data['maps']:
            key=row['dna'],row.get('renderedName')
            if key in done:row['regional']=done[key]
        assert manifest.read_bytes()==old,'Manifest changed while rendering'
        for p in stage.rglob('*'):
            if p.is_file():
                dest=ROOT/p.relative_to(stage)
                dest.parent.mkdir(parents=True,exist_ok=True)
                p.replace(dest)
        data['resources']['regions.geojson']=SOURCE
        out=json.dumps(data,ensure_ascii=False,indent=2).encode()+b'\n'
        if out!=old:
            tmp=stage/'manifest.json'
            tmp.write_bytes(out)
            tmp.replace(manifest)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--force',action='store_true')
    parser.add_argument('--workers',type=int,choices=range(1,5),default=2)
    args=parser.parse_args()
    main(args.force,args.workers)
