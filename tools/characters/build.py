"""Compile the CC0 MakeHuman system pack into quantized browser assets.
Usage: python tools/characters/build.py PATH_TO_LOCAL_CACHE
Requires Python, numpy and Pillow. No executable content from the zip is run.
"""
import base64, json, re, sys, io, zipfile, hashlib, urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

cache=Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
out=Path(__file__).resolve().parents[2]/'assets'/'characters'
out.mkdir(exist_ok=True,parents=True)
url='https://raw.githubusercontent.com/makehumancommunity/makehuman/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/'
def get(name):
    dest=cache/Path(name).name
    if not dest.exists():
        urllib.request.urlretrieve(url+name if not name.startswith('https:') else name,dest)
    return dest

pack=cache/'mh.zip'
if not pack.exists():
    urllib.request.urlretrieve('https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip',pack)
print('CC0 pack',hashlib.sha256(pack.read_bytes()).hexdigest())
z=zipfile.ZipFile(pack)
base=get('3dobjs/base.obj').read_text()
def parse(obj):
    verts=[]; coords=[]; groups={}; current=''
    for line in obj.splitlines():
        if line.startswith('v '):verts.append(list(map(float,line.split()[1:4])))
        elif line.startswith('vt '):coords.append(list(map(float,line.split()[1:3])))
        elif line.startswith('g '):current=line[2:].strip()
        elif line.startswith('f '):
            groups.setdefault(current,[]).append([tuple(int(i)-1 for i in a.split('/')[:2]) for a in line.split()[1:]])
    return np.array(verts),np.array(coords),groups

V,UV,G=parse(base)
def delta(name):
    a=np.zeros_like(V)
    for line in get('targets/macrodetails/'+name+'.target').read_text().splitlines():
        if not line or line.startswith('#'):continue
        i,*q=line.split()
        a[int(i)]=np.array(q,float)
    return a
targets=['caucasian-male-young','african-male-young','asian-male-young','universal-male-young-averagemuscle-averageweight','universal-male-young-maxmuscle-averageweight']
with ThreadPoolExecutor(5) as pool:
    C,F,A,M,H=pool.map(delta,targets)
def joint(v):
    return {k[6:]:np.mean(v[[x[0] for row in fs for x in row]],0) for k,fs in G.items() if k.startswith('joint-')}

if '--inspect' in sys.argv:
    for k,arr in joint(V+C+M).items():
        if k.startswith(('l-','head','neck','spine','pelvis')) and 'finger' not in k and 'toe' not in k:print(k,arr)
    sys.exit()


def proxy(name,v):
    stem=name+'/'+name.split('/')[-1]
    spec=z.read(stem+'.mhclo').decode()
    scale=np.ones(3)
    for i,a in enumerate('xyz'):
        match=re.search(a+r'_scale\s+(\d+)\s+(\d+)\s+([\d.]+)',spec)
        if match:
            p,q,ref=match.groups()
            scale[i]=abs(v[int(p),i]-v[int(q),i])/float(ref)
    rows=spec.split('\nverts ')[1].split('\n')[1:]
    coords=[];masked=set()
    for row in rows:
        if row.startswith(('delete_verts','weights')):break
        if not row.strip() or not row.lstrip()[0].isdigit():continue
        fields=row.split()
        if len(fields)==1:coords.append(v[int(row)])
        elif len(fields)>=9:
            indices=np.array(fields[:3],int)
            coords.append(np.array(fields[3:6],float)@v[indices]+np.array(fields[6:9],float)*scale)
    if 'delete_verts' in spec:
        for a,b in re.findall(r'(\d+)(?:\s+-\s+(\d+))?',spec.split('delete_verts')[-1]):
            masked.update(range(int(a),int(b or a)+1))
    orig,uv,groups=parse(z.read(stem+'.obj').decode())
    assert len(orig)==len(coords),(name,len(orig),len(coords))
    return np.array(coords),uv,sum(groups.values(),[]),masked

def encode(a):return base64.b64encode(a).decode()
def texture(path,size,normal=False):
    # Transcode maps for the embedded static-file build.
    im=Image.open(io.BytesIO(z.read(path)))
    im.thumbnail((size,size),Image.Resampling.LANCZOS)
    stream=io.BytesIO()
    im.save(stream,'WEBP',quality=84 if normal else 89,method=4)
    return 'data:image/webp;base64,'+encode(stream.getvalue())

def prepare(verts,uv,faces,kind,albedo,norm=None):
    ids={}; tri=[]; v=[];u=[]
    for face in faces:
        polygon=[]
        for vi,ti in face:
            if (vi,ti) not in ids:
                ids[vi,ti]=len(ids)
                v.append(verts[vi]);u.append(uv[ti])
            polygon.append(ids[vi,ti])
        for i in range(2,len(polygon)):tri.extend([polygon[0],polygon[i-1],polygon[i]])
    a=np.array(v)
    print(kind,len(ids),len(tri)//3,a.min(0).round(2),a.max(0).round(2))
    packed=encode(np.rint(a*2800).astype('<i2'))
    return dict(kind=kind,position=packed,uv=encode(np.rint(np.array(u)*16000).astype('<i2')),
                index=encode(np.array(tri,'<u2')),color=albedo,normal=norm)

def build(k,features,muscle,suit,hair,brows,skin,eyes,shoes):
    v=V+features+M*(1-muscle)+H*muscle
    joints=joint(v)
    hidden=set()
    meshes=[]
    for name,kind in [('clothes/male_casualsuit0'+suit,'cloth'),('clothes/shoes0'+shoes,'shoes'),
                      ('hair/'+hair,'hair'),('eyebrows/eyebrow0'+brows,'brow'),('eyes/low-poly','eyes')]:
        vs,uv,faces,mask=proxy(name,v)
        if kind in ['cloth','shoes']:hidden|=mask
        if kind=='eyes':
            path='eyes/materials/'+eyes+'_eye.png'
        else:
            spec=z.read(name+'/'+name.split('/')[-1]+'.mhmat').decode()
            path=name+'/'+re.search('diffuseTexture +([^\n]+)',spec)[1].strip()
        tex=texture(path,dict(cloth=1024,shoes=512,hair=1024,brow=256,eyes=256)[kind])
        normal=texture(path.replace('diffuse','normal'),512,True) if kind=='cloth' else None
        meshes.append(prepare(vs,uv,faces,kind,tex,normal))
    # Leave the hand surface and its contact weights to the exercise rig.
    side=v.copy();side[:,0]=abs(side[:,0])
    axis=joints['l-hand']-joints['l-elbow']
    dist=(side-joints['l-hand'])@(axis/np.linalg.norm(axis))
    hidden.update(np.where((side[:,0]>3.3)&(dist>.08))[0])
    faces=[row for row in G['body'] if not any(t[0] in hidden for t in row)]
    skinpath=next(s for s in z.namelist() if s.startswith('skins/'+skin+'/') and '_diffuse' in s and s.endswith('.png'))
    meshes.append(prepare(v,UV,faces,'skin',texture(skinpath,1536)))
    asset=dict(joints={name:arr.round(5).tolist() for name,arr in joints.items() if name in
        ['neck','l-eye','l-upperlid','l-lowerlid','l-shoulder','l-hand','l-elbow','l-upper-leg','l-knee','l-ankle']},meshes=meshes)
    (out/(k+'.js')).write_text('StudioCast.'+k+'='+json.dumps(asset,separators=(',',':'))+';\n')

build('rh',.78*C+.22*A,.28,'1','short02','01','young_caucasian_male2','brownlight','1')
if '--rh' not in sys.argv:
    build('lead',.75*A+.25*C,.11,'3','short04','08','young_asian_male','brown','4')
    build('bass',.92*F+.08*C,.62,'6','afro01','05','young_african_male','brown','3')
    build('drums',.81*C+.19*F,.48,'4','short01','12','middleage_caucasian_male','green','6')