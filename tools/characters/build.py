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

def prepare(verts,uv,faces,kind,albedo,norm=None,coarse=None):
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
    result=dict(kind=kind,position=packed,uv=encode(np.rint(np.array(u)*16000).astype('<i2')),
                index=encode(np.array(tri,'<u2')),color=albedo,normal=norm)
    if coarse:
        # All original points are retained. Only indices change for distant
        # shots, so there is no duplicate texture, skin or animation rig.
        indices=[ids[row[j]] for row in coarse for j in (0,1,2,0,2,3)]
        result['coarse']=encode(np.array(indices,'<u2'))
    return result

# The V6 hand is one Catmull-Clark step over these quads, in OBJ order.
# Keep the exact topology, including all the seams in the original UV atlas.
def cuffs():
    faces=np.array(G['body'])
    ids=np.r_[8190:9479,9687:9878,9951:9953,10032:10037,10038:10043,
              10072:10171,10187:10188,10201:10209,10231:10289]
    left=faces[ids,:,0]
    corners=np.unique(left)
    assert len(corners)==1669 and len(ids)==1658
    # Match the opposite arm before applying any asymmetric surface detail.
    right=np.unique(faces[:,:,0])
    right=right[V[right,0]<-3]
    mirror={}
    for start in range(0,len(corners),128):
        chunk=corners[start:start+128]
        distance=np.sum((V[chunk,None,:]*[-1,1,1]-V[right])**2,axis=2)
        mirror.update(zip(map(int,chunk),map(int,right[distance.argmin(1)])))
    assert len(set(mirror.values()))==len(corners)
    by_set={frozenset(f):i for i,f in enumerate(faces[:,:,0])}
    cut=set(ids)|{by_set[frozenset(mirror[a] for a in f)] for f in left}
    assert len(cut)==2*len(ids)
    hand=json.JSONDecoder().raw_decode((out.parents[1]/'app.js').read_text(encoding='utf8').split('const T=THREE, data=')[1])[0]['hand']
    tris=np.array(hand['f']).reshape(-1,4,2,3)
    assert np.array_equal(tris[:,:,0,0],np.searchsorted(corners,left))
    edges={}
    for i,row in enumerate(left):
        for n,v in enumerate(row):
            pair=tuple(sorted([v,row[(n+1)%4]]))
            if pair in edges:del edges[pair]
            else:edges[pair]=int(tris[i,n,0,1])
    ring=[[int(np.searchsorted(corners,a)),edge,int(np.searchsorted(corners,b)),int(a),int(b),mirror[a],mirror[b]]
          for (a,b),edge in edges.items()]
    return cut,ring,encode(np.rint(UV[faces[ids,:,1]]*16000).astype('<u2'))

cut,ring,atlas=cuffs()

def sleeves(vs,uv,faces,k,joints):
    # Clip across the upper arm in bind space and interpolate the maps at
    # the hem. The tank's armholes follow the side of the chest.
    x=abs(vs[:,0]);y=vs[:,1]
    root=joints['l-shoulder']
    axis=joints['l-elbow']-root
    d=(np.stack([x,y,vs[:,2]],1)-root)@(axis/np.linalg.norm(axis))
    if k=='drums':
        plane=x-1.62+.10*np.maximum(0,y-5.34)
    else:
        plane=np.minimum(d-1.47,x-2.26)
    plane=np.where((y>3.6)|(x>3.1),plane,-1)
    p=list(vs);t=list(uv);trim=[]
    for row in faces:
        poly=[]
        for i,(a,u) in enumerate(row):
            b,v=row[(i+1)%len(row)]
            if plane[a]<=0:poly.append((a,u))
            if (plane[a]>0)!=(plane[b]>0):
                w=plane[a]/(plane[a]-plane[b])
                poly.append((len(p),len(t)))
                p.append(vs[a]+w*(vs[b]-vs[a]))
                t.append(uv[u]+w*(uv[v]-uv[u]))
        if len(poly)>=3:trim.append(poly)
    return np.array(p),np.array(t),trim

def refine_face(v,uv,faces):
    """Interpolate one curved patch per face without moving V6 landmarks."""
    src=np.asarray(faces)
    pts=v[src[:,:,0]]
    normals=np.cross(pts[:,2]-pts[:,0],pts[:,3]-pts[:,1])
    n=np.zeros_like(v)
    for corner in range(4):
        np.add.at(n,src[:,corner,0],normals)
    n/=np.maximum(1e-10,np.linalg.norm(n,axis=1)[:,None])
    verts=list(v);tex=list(uv);split=[];edges={}
    def point(row):
        key=tuple(sorted(row))
        if key in edges:return edges[key]
        ids=[i for i,_ in row]
        pos=v[ids];directions=n[ids]
        center=pos.mean(0)
        # Project onto the corner tangent planes. Fade to linear interpolation
        # at the neck and across sharp creases around the eyelids and mouth.
        shift=directions*np.sum((pos-center)*directions,axis=1)[:,None]
        weight=.46*np.clip((center[1]-6.58)/.25,0,1)*np.clip((np.linalg.norm(directions.mean(0))-.79)*6,0,1)
        edges[key]=(len(verts),len(tex))
        verts.append(center+weight*shift.mean(0))
        tex.append(uv[[j for _,j in row]].mean(0))
        return edges[key]
    for i,row in enumerate(faces):
        if pts[i,:,1].max()<6.55:
            split.append(row)
            continue
        mid=point(row)
        cuts=[point((a,b)) for a,b in zip(row,row[1:]+row[:1])]
        for j,a in enumerate(row):
            split.append([a,cuts[j],mid,cuts[j-1]])
    return np.array(verts),np.array(tex),split


def build(k,width,suit,hair,brows,skin,eyes,shoes):
    v=V+C+M
    v[:,0]*=1+(width-1)*np.clip((v[:,1]-6.7)/.44,0,1)
    joints=joint(v)
    hidden=set()
    meshes=[]
    for name,kind in [('clothes/male_casualsuit0'+suit,'cloth'),('clothes/shoes0'+shoes,'shoes'),
                      ('hair/'+hair,'hair'),('eyebrows/eyebrow0'+brows,'brow'),('eyes/low-poly','eyes')]:
        if kind=='hair' and not hair:continue
        vs,uv,faces,mask=proxy(name,v)
        if kind=='cloth':
            if k!='bass':vs,uv,faces=sleeves(vs,uv,faces,k,joints)
            hidden.update(i for i in mask if abs(v[i,0])<({'drums':1.32,'bass':2.13}.get(k,2.18)) or v[i,1]<2.1)
        if kind=='shoes':hidden|=mask
        if kind=='eyes':
            path='eyes/materials/'+eyes+'_eye.png'
        else:
            spec=z.read(name+'/'+name.split('/')[-1]+'.mhmat').decode()
            path=name+'/'+re.search('diffuseTexture +([^\n]+)',spec)[1].strip()
        tex=texture(path,dict(cloth=1024,shoes=512,hair=1536,brow=256,eyes=256)[kind])
        normal=texture(path.replace('diffuse','normal'),512,True) if kind=='cloth' else None
        meshes.append(prepare(vs,uv,faces,kind,tex,normal))
    faces=[row for i,row in enumerate(G['body']) if i not in cut and not any(t[0] in hidden for t in row)]
    skinpath=next(s for s in z.namelist() if s.startswith('skins/'+skin+'/') and '_diffuse' in s and s.endswith('.png'))
    surface=refine_face(v,UV,faces) if k=='rh' else (v,UV,faces)
    meshes.append(prepare(*surface,'skin',texture(skinpath,3072 if k=='rh' else 1536),coarse=faces if k=='rh' else None))
    edge=[[a,m,b,*((v[[l,r,n,t]]*2800).round()/2800).tolist()] for a,m,b,l,r,n,t in ring]
    asset=dict(width=width,edge=edge,joints={name:arr.round(5).tolist() for name,arr in joints.items() if name in
        ['neck','l-eye','l-upperlid','l-lowerlid','l-shoulder','l-hand','l-elbow','l-upper-leg','l-knee','l-ankle']},meshes=meshes)
    if k=='rh':asset['handUV']=atlas
    (out/(k+'.js')).write_text('StudioCast.'+k+'='+json.dumps(asset,separators=(',',':'))+';\n')

build('rh',.987,'1','','01','young_caucasian_male2','brownlight','3')
if '--rh' not in sys.argv:
    build('lead',1.04,'1','short04','08','young_caucasian_male','brown','4')
    build('bass',1.07,'6','','05','middleage_caucasian_male','brown','3')
    build('drums',.987,'4','','12','young_caucasian_male2','brown','6')
