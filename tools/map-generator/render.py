"""Render precomputed country frequencies. Python 3.11+ / Pillow with WebP.

python tools/map-generator/render.py [--force] [--input data/map-statistics/pilot.json]
External resources are verified and cached outside the published project.
"""
from __future__ import annotations
import argparse, bisect, hashlib, json, math, os, re, tempfile, urllib.request
from concurrent.futures import ProcessPoolExecutor
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageChops, __version__ as pillow

ROOT = Path(__file__).resolve().parents[2]
CACHE = Path(os.getenv('HISTORY_MAP_CACHE', ROOT.parent / 'history-cartography-cache'))
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_'
FILES = {
 'ne50.geojson': (NE+'admin_0_map_units.geojson','b8d421aca6e9e08e8cdf09cc26af111cc3e0deba4fe915611d58ade71e8a4db0'),
 'ne-lakes.geojson': (NE+'lakes.geojson','d350b75978b26fe839b797c2c529b2fb8f47fb3983c03f4964e36d5df9378a52'),
 'golos-map.ttf': ('https://raw.githubusercontent.com/google/fonts/main/ofl/golostext/GolosText%5Bwght%5D.ttf','7beaf350d662e9304e61f0781d90ff340ed013c04b2e56607a160db444be2a4c')
}
def digest(b):
    return hashlib.sha256(b).hexdigest()

@lru_cache(None)
def resource(file):
    CACHE.mkdir(parents=True,exist_ok=True)
    obj=CACHE/file
    url, expected=FILES[file]
    if not obj.exists() or digest(obj.read_bytes())!=expected:
        with urllib.request.urlopen(url,timeout=60) as response:
            b=response.read()
        if digest(b)!=expected:
            raise ValueError('Unexpected resource checksum: '+url)
        obj.write_bytes(b)
    return obj

@lru_cache(None)
def geo(filename):
    return json.loads(resource(filename).read_bytes())['features']

W,H,S=1440,1020,2
MH=668
SEA='#cae5f2'
MISSING='#dddcd5'
INK='#182631'
GREY='#475b6a'
PAPER='#fffefa'
ZERO='#fdfdfb'
SCHEMES=[
 (1, [0,.01,.05,.1,.2,.5,1],['#eeeef8','#d3d5f1','#aeb4de','#8188cd','#5852a0','#422b79','#251041']),
 (8,[0,.1,.5,1,2,3,5],['#e1f3ed','#afe5d4','#7acfc4','#47b2b4','#20839e','#24558a','#182d64']),
 (25,[0,.5,1,3,5,10,15],['#fff3cd','#ffde91','#febc5d','#f58b42','#d65333','#ad2632','#711335']),
 (101,[0,1,5,10,20,35,60],['#fcf3b2','#f9d87f','#f4af52','#e97535','#cf3f35','#99284a','#542248'])
]

def scale(samples):
    peak=max((100*k/n for k,n in samples.values() if n>=30),default=0)
    return next((t,c) for lim,t,c in SCHEMES if peak<lim)

def paint(value,thresholds,colors):
    if not value:return MISSING
    k,n=value
    if not k:return ZERO
    return colors[bisect.bisect_right(thresholds,100*k/n)-1]

# Projection presets: central meridian, central latitude, pixels/radian.
PRESETS={'Европа':(17,53,971),'Европа и Кавказ':(23,51,900),
 'Европа и Западная Азия':(30,46,794),'Евразия':(72,46,522),
 'Африка':(18,2,460),'Азия':(98,36,463),'Северная Америка':(-100,44,560),
 'Южная Америка':(-60,-20,490),'Мир':(0,10,228)}

def extent(samples):
    regions={f['properties']['ISO_A2_EH']:f['properties']['CONTINENT'] for f in geo('ne50.geojson')}
    def share(codes):
        return sum(samples.get(c,[0])[0] for c in codes)/sum(k for k,n in samples.values())
    regions['RU']='Europe'
    euro={c for c,r in regions.items() if r=='Europe'}
    asia={c for c,r in regions.items() if r=='Asia'}
    cauc={'GE','AM','AZ'}
    west=cauc|set('TR IL JO SA IQ LB SY IR KW BH AE YE OM QA CY AF'.split())
    for reg,sel in [('Европа',euro),('Европа и Кавказ',euro|cauc),('Европа и Западная Азия',euro|west)]:
        if share(sel)>=.725:return reg
    for reg,cont in [('Африка','Africa'),('Азия','Asia'),('Северная Америка','North America'),('Южная Америка','South America')]:
        if share({c for c,r in regions.items() if r==cont})>=.70:return reg
    if share(euro|asia)>=.72:return 'Евразия'
    return 'Мир'

def projection(region,mini=False):
    lon,lat,z=PRESETS[region]
    width,height=(304,148) if mini else (W,MH)
    if mini:z=48
    phi=math.radians(lat)
    # Albers equal-area, standard parallels bracketing the central latitude.
    a,b=math.sin(phi-.2),math.sin(phi+.2)
    n=(a+b)/2
    c=1+a*b
    r0=math.sqrt(c-2*n*math.sin(phi))/n
    def xy(x,y):
        dx=math.radians(x-lon)
        if region=='Мир':
            return round((width/2+dx*z)*S),round((height/2-math.radians(y-lat)*z)*S)
        if dx>math.pi:dx-=math.tau
        if dx< -math.pi:dx+=math.tau
        rho=math.sqrt(c-2*n*math.sin(math.radians(y)))/n
        return round((width/2+z*rho*math.sin(n*dx))*S),round((height/2-z*(r0-rho*math.cos(n*dx)))*S)
    return xy,width*S,height*S

@lru_cache(maxsize=10)
def polygons(region,mini):
    xy,w,h=projection(region,mini)
    out=[]
    for file in ('ne50.geojson','ne-lakes.geojson'):
        for f in geo(file):
            p=f['properties']
            country=p.get('ISO_A2_EH') if file=='ne50.geojson' else None
            if not country and p['scalerank']>4:continue
            g=f['geometry']
            parts=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
            for poly in parts:
                rings=[[xy(x,y) for x,y in r] for r in poly]
                xs,ys=zip(*rings[0])
                if max(xs)<0 or max(ys)<0 or min(xs)>=w or min(ys)>=h:continue
                if max(xs)==min(xs) or max(ys)==min(ys):continue
                if region!='Мир' and any(abs(x1-x2)>w for x1,x2 in zip(xs,xs[1:])):continue
                out.append((country,rings))
    return out

@lru_cache(None)
def font(size,weight):
    f=ImageFont.truetype(str(resource('golos-map.ttf')),size*S)
    f.set_variation_by_axes([weight])
    return f

def label(draw,x,y,txt,size=20,weight=500,color=INK,anchor='lm',halo=0,back=PAPER):
    draw.text((x*S,y*S),txt,fill=color,font=font(size,weight),anchor=anchor,stroke_width=halo*S,stroke_fill=back)

def number(x):
    return f'{x:,}'.replace(',',' ')

def fmt(v):
    return f'{v:g}'.replace('.',',')

def hatch(image,mask,mini):
    stripes=Image.new('L',image.size,0)
    pen=ImageDraw.Draw(stripes)
    for x in range(0,image.width+image.height,(4 if mini else 6)*S):
        pen.line([(x,0),(x-image.height,image.height)],180,width=S)
    ink=image.convert('L').point(lambda level: 245 if level<120 else 65).convert('RGB')
    image.paste(ink,mask=ImageChops.multiply(mask,stripes))

PLACES=[
 ('PL',19.4,52,'Польша'),('RU',44,58,'Россия'),('FR',2.2,46.6,'Франция'),('DE',9.9,51.4,'Германия'),
 ('UA',31.3,49.2,'Украина'),('GB',-1.2,52.4,'Британия'),
 ('LT',23.5,55.3,'Литва'),('LV',24.6,56.95,'Латвия'),('EE',25.5,58.7,'Эстония'),
 ('ES',-3.8,40.4,'Испания'),('IT',12.4,42.8,'Италия'),('FI',26.5,64.1,'Финляндия'),
 ('SE',15.3,60,'Швеция'),('NO',8.3,61.9,'Норвегия'),('IE',-9.7,53.45,'Ирландия'),
 ('TR',34,39,'Турция'),('RO',24.9,45.8,'Румыния'),('BY',29.3,53.52,'Беларусь'),
 ('KZ',67,48,'Казахстан'),('GE',43.4,42.1,'Грузия'),('IR',54,32.3,'Иран'),
 ('SA',43,23.6,'Саудовская Аравия'),('DZ',2,29,'Алжир'),('EG',29,26,'Египет'),
 ('MA',-7,32,'Марокко'),('IS',-19,64.8,'Исландия'),('DK',9.3,56.3,'Дания'),
 ('BG',25.2,42.6,'Болгария'),('HU',19.4,47,'Венгрия'),('PT',-9.35,39.4,'Португалия'),
 ('CZ',15,49.9,'Чехия'),('GR',22,39.2,'Греция'),('CN',102,35,'Китай'),
 ('US',-100,39,'США'),('CA',-109,56,'Канада'),('MX',-103,24,'Мексика'),
 ('BR',-52,-10,'Бразилия'),('AR',-65,-36,'Аргентина'),('IN',78,22,'Индия'),
 ('ZA',25,-29,'ЮАР'),('NG',8,9,'Нигерия'),('AU',134,-25,'Австралия'),
 ('AT',13.5,47.3,'Австрия'),('AF',66,34,'Афганистан'),('TJ',71,38.5,'Таджикистан'),
 ('TM',59,39,'Туркменистан'),('UZ',63,42.5,'Узбекистан'),('IQ',43.7,33,'Ирак'),
 ('SY',38,35,'Сирия'),('AM',44.9,40.1,'Армения'),('AZ',48.2,40.5,'Азербайджан')]
EXTRA=[('MN',104,47,'Монголия'),('JP',139,37,'Япония'),('KR',128,36,'Корея'),
 ('ID',116,-2,'Индонезия'),('TH',100,16,'Таиланд'),('PK',69,29,'Пакистан'),
 ('VN',108,15,'Вьетнам'),('PH',123,12,'Филиппины'),('KE',38,0,'Кения'),
 ('ET',40,8,'Эфиопия'),('SD',30,15,'Судан'),('ML',-3,17,'Мали'),('TZ',35,-6,'Танзания'),
 ('AO',18,-12,'Ангола'),('MG',47,-19,'Мадагаскар'),('CD',24,-3,'ДР Конго'),
 ('PE',-75,-10,'Перу'),('BO',-64,-17,'Боливия'),('CL',-72,-34,'Чили'),
 ('CO',-73,5,'Колумбия'),('VE',-65,7,'Венесуэла'),('CU',-79,22,'Куба'),
 ('GL',-43,73,'Гренландия'),('NZ',173,-41,'Новая Зеландия')]

def basemap(region,samples,thresholds,colors,mini=False):
    xy,w,h=projection(region,mini)
    im=Image.new('RGB',(w,h),SEA)
    d=ImageDraw.Draw(im)
    if not mini:
        for lat in range(-80,90,10):
            center=PRESETS[region][0]
            d.line([xy(lon,lat) for lon in range(center-180,center+181)],'#b4d7e8')
        for lon in range(-180,181,10):
            d.line([xy(lon,lat) for lat in range(-89,90)],'#b4d7e8')
    mask=Image.new('L',(w,h),0)
    md=ImageDraw.Draw(mask)
    for code,rings in polygons(region,mini):
        sample=samples.get(code)
        color=paint(sample,thresholds,colors) if code else SEA
        low=255 if sample and sample[1]<30 else 0
        if len(rings)==1:
            d.polygon(rings[0],fill=color)
            md.polygon(rings[0],fill=low)
        else:
            clip=Image.new('1',(w,h),0)
            cd=ImageDraw.Draw(clip)
            for i,ring in enumerate(rings):cd.polygon(ring,fill=int(i==0))
            im.paste(color,mask=clip)
            mask.paste(low,mask=clip)
    hatch(im,mask,mini)
    for code,rings in polygons(region,mini):
        if code:
            for ring in rings:d.line(ring,'#576974' if not mini else '#8698a0',width=2 if not mini else 1)
    if mini:return im
    used=[]
    for iso,x,y,name in PLACES+([] if region.startswith('Европа') else EXTRA):
        X,Y=[v/S for v in xy(x,y)]
        size=17 if region=='Европа' else 15
        width=font(size,560).getlength(name)/S
        x1,y1,x2,y2=X-width/2-3,Y-11,X+width/2+3,Y+11
        if x1<6 or x2>W-6 or y1<6 or y2>MH-6:continue
        if any(l<x2 and r>x1 and t<y2 and b>y1 for l,t,r,b in used):continue
        used.append((x1,y1,x2,y2))
        label(d,X,Y,name,size,560,INK,'mm',1,'#fffdf1')
    return im

def plot(meta,countries):
    region=meta['extent']
    thresholds,colors=meta['scale']['thresholds'],meta['scale']['colors']
    img=Image.new('RGB',(W*S,H*S),PAPER)
    d=ImageDraw.Draw(img)
    title=meta['renderedName']
    title_size=46
    while font(title_size,740).getlength(title)>675*S and title_size>16:title_size-=1
    label(d,32,52,title,title_size,740)
    dna='Y-ДНК' if meta['dna']=='Y' else 'мтДНК'
    label(d,35,98,dna+'   /   '+region,21,540,GREY)
    label(d,W-34,47,'Доля носителей в выборке каждой страны',29,650,INK,'rm')
    label(d,W-34,92,'Включая дочерние ветви    ·    '+number(meta['carriers'])+' из '+number(meta['sampleSize'])+' записей в мире',21,460,GREY,'rm')
    img.paste(basemap(region,countries,thresholds,colors),(0,130*S))
    def box(x,y,w,h,col):
        d.rectangle((x*S,y*S,(x+w)*S-1,(y+h)*S-1),col,outline='#788995' if col in (ZERO,MISSING) else None,width=2)
    label(d,34,842,'Частота, %',23,620)
    for i,shade in enumerate(colors):
        x=205+172*i
        box(x,826,170,31,shade)
        left='>0' if i==0 else fmt(thresholds[i])
        interval=left+' – <'+fmt(thresholds[i+1]) if i+1<len(colors) else '≥ '+left
        label(d,x+85,881,interval,20,570,INK,'mm')
    box(36,913,42,23,ZERO)
    label(d,91,924,'0 %',19,500)
    box(205,913,42,23,MISSING)
    label(d,260,924,'Нет данных',19,500)
    box(440,913,42,23,ZERO)
    for x in range(440,482,6):
        d.line([(x*S,935*S),(min(481,x+20)*S,(935-min(481-x,20))*S)],INK,width=2)
    label(d,495,924,'Менее 30 тестов',19,500)
    label(d,W-34,924,'Данные участников базы, а не всего населения',19,500,GREY,'rm')
    d.line((34*S,956*S,(W-34)*S,956*S),'#afbdc1',width=S)
    label(d,34,985,'ГЕНОПОИСК    /    ЛИНИИ ИСТОРИИ',18,680)
    label(d,W-34,985,'Расчёт по FTDNAStat   ·   '+str(meta['version'])+'   ·   CC BY 4.0      /      Natural Earth',18,470,GREY,'rm')
    return img

def encode(job):
    stage,meta,samples=job
    img=plot(meta,samples)
    webp=stage/meta['path']
    webp.parent.mkdir(parents=True,exist_ok=True)
    reduced=img.resize((W,H),Image.Resampling.LANCZOS)
    for q in (82,74,65,58,50):
        reduced.save(webp,quality=q,method=3)
        if webp.stat().st_size<=150000:break
    img.save(stage/meta['png'],compress_level=3)
    for t in ('path','png'):
        obj=stage/meta[t]
        with Image.open(obj) as im:
            if im.size!=((W,H) if t=='path' else (W*S,H*S)):raise ValueError('Incorrect dimensions')
            im.load()
        meta[t+'Hash']=digest(obj.read_bytes())
        meta[t+'Bytes']=obj.stat().st_size
    meta['generated']=datetime.now(timezone.utc).isoformat()
    return meta

def render(data,force=False,workers=1):
    output=ROOT/'data/map-manifest.json'
    previous={(r['dna'],r['name']):r for r in json.loads(output.read_bytes())['maps']} if output.exists() else {}
    code=digest(Path(__file__).read_bytes().replace(b'\r\n',b'\n'))
    # The previous encoder differs only in path validation. Reuse verified bytes once, provided this exact migration revision is running.
    migration=Path(__file__).with_name('map-path-migration.sha256')
    migrate=migration.is_file() and migration.read_text().strip()==code
    prior_code='3ad0389d3941516c694304d0b827fc634a65eb5433a41f5880baafb619d630c3'
    def slug(name):
        return name.lower().replace('_','_5f').replace("'",'_27').replace('!','_21')
    maps={}
    groups={}
    actual={}
    seen=set()
    jobs=[]
    if not data['rows']:raise ValueError('Empty statistics file')
    with tempfile.TemporaryDirectory(dir=ROOT.parent) as td:
        stage=Path(td)
        for row in data['rows']:
            name,dna=row['name'],row['dna']
            if dna not in ('Y','mt') or not isinstance(name,str):raise ValueError('Unknown lineage type')
            key=dna,name.lower()
            if key in seen:raise ValueError('duplicate '+name)
            seen.add(key)
            samples=row.get('countries',{})
            if any(not re.fullmatch('[A-Z]{2}',iso) or type(k)!=int or type(n)!=int or not 0<=k<=n or n<=0 for iso,(k,n) in samples.items()):raise ValueError(name)
            k=sum(v[0] for v in samples.values())
            n=sum(v[1] for v in samples.values())
            if k!=row.get('total',k):raise ValueError('Carrier count mismatch '+name)
            meta=dict(name=name,dna=dna,canonical=row.get('canonical'),source=data['source'],version=data['version'],
                      sha256=data['sha256'],sampleSize=n,carriers=k,method='100 * country subtree count / country DNA sample size',
                      generator=code,pillow=pillow,lowSampleBelow=30,kind='choropleth')
            reason=row.get('reason')
            if not re.fullmatch(r"[a-zA-Z0-9][-a-zA-Z0-9_.'!]{0,39}",name) or name.endswith('.') or '..' in name or re.match(r'(?i)^(con|aux|prn|nul|com\d|lpt\d)(\.|$)',name):
                reason=reason or 'Составное или неподдерживаемое обозначение ветви'
            if reason or k<10:
                maps[dna,name]=dict(meta,reason=reason or 'Менее 10 носителей')
                if row.get('fallback'):maps[dna,name]['fallback']=row['fallback']
                continue
            group=dna,row.get('canonical') or name
            if group in actual and actual[group]!=samples:raise ValueError('Conflicting aliases '+name)
            actual[group]=samples
            groups.setdefault(group,[]).append(meta)
        aliases={}
        for group,items in groups.items():
            dna,canonical=group
            samples=actual[group]
            meta=min(items,key=lambda item:(item['name']!=canonical,item['name']))
            name=meta['name']
            aliases[dna,name]=[r['name'] for r in items]
            region=extent(samples)
            thresholds,colors=scale(samples)
            stem='assets/maps/'+('y' if dna=='Y' else 'mt')+'-dna/'+slug(name)
            meta.update(width=W,height=H,extent=region,scale=dict(thresholds=thresholds,colors=colors,zero=ZERO,missing=MISSING),
                        path=stem+'.webp',png=stem+'.png',renderedName=name)
            meta['fingerprint']=digest(json.dumps([code,pillow,name,dna,data['version'],samples],sort_keys=True).encode())
            old=previous.get((dna,name),{})
            if migrate and slug(name)==name.lower():
                prior=digest(json.dumps([prior_code,pillow,name,dna,data['version'],samples],sort_keys=True).encode())
                for obj in (old,old.get('world',{})):
                    if obj.get('generator')==prior_code and obj.get('fingerprint')==prior:
                        obj['fingerprint']=meta['fingerprint']
            if not force and old.get('fingerprint')==meta['fingerprint'] and all((ROOT/meta[t]).exists() and digest((ROOT/meta[t]).read_bytes())==old.get(t+'Hash') for t in ['path','png']):
                maps[dna,name]={**old,**meta}
                continue
            jobs.append((stage,meta,samples))
        worlds={}
        for group,items in groups.items():
            dna,canonical=group
            meta=min(items,key=lambda item:(item['name']!=canonical,item['name']))
            if meta['extent']=='Мир':continue
            name=meta['name']
            stem='assets/maps/world/'+dna.lower()+'-'+slug(name)
            world=dict(meta,extent='Мир',path=stem+'.webp',png=stem+'.png')
            old=previous.get((dna,name),{}).get('world',{})
            if not force and old.get('fingerprint')==world['fingerprint'] and all((ROOT/world[t]).exists() and digest((ROOT/world[t]).read_bytes())==old.get(t+'Hash') for t in ['path','png']):
                worlds[dna,name]={**old,**world}
            else:jobs.append((stage,world,actual[group]))
        print('Render',len(jobs),'of',len(groups),'unique maps',flush=True)
        if jobs:
            for file in FILES:resource(file)
            jobs.sort(key=lambda job:job[1]['extent'])
            pool=ProcessPoolExecutor(max_workers=workers) if workers>1 else None
            try:
                for i,meta in enumerate(pool.map(encode,jobs) if pool else map(encode,jobs),1):
                    target=worlds if meta['path'].startswith('assets/maps/world/') else maps
                    target[meta['dna'],meta['name']]=meta
                    print(i,len(jobs),meta['name'],meta['extent'],meta['pathBytes'],flush=True)
            finally:
                if pool:pool.shutdown(cancel_futures=True)
        for key,names in aliases.items():
            if key in worlds:maps[key]['world']=worlds[key]
            for alias in names:maps[key[0],alias]=dict(maps[key],name=alias)
        for obj in stage.rglob('*'):
            if obj.is_file():
                dest=ROOT/obj.relative_to(stage)
                dest.parent.mkdir(parents=True,exist_ok=True)
                obj.replace(dest)
        ordered=[maps[row['dna'],row['name']] for row in data['rows']]
        manifest={'version':data['version'],'source':data['source'],'maps':ordered,'resources':FILES}
        tmp=stage/'manifest.json'
        tmp.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
        if not output.exists() or tmp.read_bytes()!=output.read_bytes():tmp.replace(output)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--input',type=Path,default=ROOT/'data/map-statistics/all.json')
    parser.add_argument('--force',action='store_true')
    parser.add_argument('--workers',type=int,choices=range(1,5),default=2)
    args=parser.parse_args()
    render(json.loads(args.input.read_bytes()),args.force,args.workers)
