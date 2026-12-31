import bpy, bmesh, math, os, json, gzip, pathlib, random
from mathutils import Vector
from math import sin,cos,pi,sqrt
ROOT=pathlib.Path(os.getcwd()); OUT=ROOT/'dist/assets/v16'; OUT.mkdir(exist_ok=True,parents=True)
# All proportions are fictional game-art coordinates, not engineering dimensions.
def B(v): return Vector((v[0],-v[2],v[1]))
def vec(v): return Vector(v)
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for m in list(bpy.data.meshes):
  if not m.users:bpy.data.meshes.remove(m)
M={}
def mat(name,rgb,rough=.65,metal=0,tag=None):
 if name in M:return M[name]
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 m['textureSet']=tag or '';M[name]=m;return m
def material_set(female=False):
 return dict(cloth=mat('UniformSlate' if female else 'UniformOlive',(.21,.25,.25) if female else (.29,.30,.21),.84,0,'slate' if female else 'olive'),
 vest=mat('Webbing',(.14,.15,.12),.87,0,'webbing'),dark=mat('Glove',(.07,.08,.078),.8,0,'glove'),rubber=mat('Polymer',(.07,.08,.078),.74,.04,'polymer'),
 alloy=mat('Steel',(.20,.22,.24),.4,.75,'steel'),black=mat('BlackSteel',(.09,.10,.11),.44,.6,'black'),
 bronze=mat('Bronze',(.28,.24,.17),.43,.55,'bronze'),skin=mat('Skin',(.43,.26,.17),.63,0,'skin'),
 visor=mat('Visor',(.045,.080,.085),.11,.48),seam=mat('Seam',(.22,.23,.19),.88),
 light=mat('Patch',( .48,.36,.15) if not female else (.10,.40,.43),.54,.10),
 eye=mat('Lens',(.07,.15,.15),.12,.5),blade=mat('Blade',(.50,.65,.69),.22,.85,'steel'))
def empty(name,parent=None,pos=(0,0,0)):
 o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.parent=parent;o.location=B(pos);return o
def obj_mesh(name,vs,fs,uvs,m,parent=None,weights=None):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata([B(v) for v in vs],[],fs);mesh.update()
 # fix winding on custom closed sculpted cross-sections; smooth shading for organic surfaces
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
 mesh.update()
 uv=mesh.uv_layers.new(name="UVMap")
 for poly in mesh.polygons:
  poly.use_smooth=True
  for li in poly.loop_indices: uv.data[li].uv=uvs[mesh.loops[li].vertex_index]
 o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.parent=parent;o.data.materials.append(m)
 if weights:
  groups={}
  for i,ws in enumerate(weights):
   for k,w in ws.items():
    if w<.0001:continue
    if k not in groups:groups[k]=o.vertex_groups.new(name=k)
    groups[k].add([i],w,'REPLACE')
 return o
def constant(b):return lambda t:{b:1} if b else None
def blend(a,b,t,lo=.37,hi=.63):
 w=max(0,min(1,(t-lo)/(hi-lo)));w=w*w*(3-2*w);return {a:1-w,b:w}
def cat(a,b,c,d,t):return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
def smooth_rows(rows,detail=2):
 r=[]
 for i in range(len(rows)-1):
  a,b,c,d=rows[max(0,i-1)],rows[i],rows[i+1],rows[min(len(rows)-1,i+2)]
  for j in range(detail):
   t=j/detail
   r.append((cat(vec(a[0]),vec(b[0]),vec(c[0]),vec(d[0]),t),max(.0004,cat(a[1],b[1],c[1],d[1],t)),max(.0004,cat(a[2],b[2],c[2],d[2],t))))
 r.append((vec(rows[-1][0]),rows[-1][1],rows[-1][2]));return r
def loft(name,rows,m,parent=None,steps=24,detail=2,fold=0,weight=None,axis=(1,0,0),power=1,seed=0):
 r=smooth_rows(rows,detail);vs=[];uv=[];fs=[];ww=[];N=len(r)
 for j,(p,rx,rz) in enumerate(r):
  t=j/(N-1);D=(r[min(j+1,N-1)][0]-r[max(0,j-1)][0]).normalized()
  u=vec(axis);u=u-D*u.dot(D)
  if u.length<.1:u=vec((0,0,1))-D*vec((0,0,1)).dot(D)
  u.normalize();v=D.cross(u).normalized()
  for k in range(steps):
   a=k/steps*2*pi;x=math.copysign(abs(cos(a))**power,cos(a));z=math.copysign(abs(sin(a))**power,sin(a))
   # Sculpted pleats, seam channels and asymmetric fabric compression.
   wr=1+fold*(.55*sin(t*41+sin(a*2)*1.4+seed)+.23*sin(t*72+a*3+seed)+.20*cos(a*5-t*17))
   q=p+u*x*rx*wr+v*z*rz*wr
   vs.append(tuple(q));uv.append((k/steps,t));ww.append(weight(t) if weight else {})
 for j in range(N-1):
  for k in range(steps):
   a=j*steps+k;b=j*steps+(k+1)%steps;c=a+steps;d=b+steps;fs.append((a,b,d,c))
 fs.extend([tuple(range(steps-1,-1,-1)),tuple((N-1)*steps+i for i in range(steps))])
 return obj_mesh(name,vs,fs,uv,m,parent,ww if weight else None)
def path(name,points,radii,m,parent=None,steps=10,weight=None,detail=2,axis=(1,0,0)):
 rows=[(p,r if isinstance(r,(int,float)) else r[0],r if isinstance(r,(int,float)) else r[1]) for p,r in zip(points,radii)]
 return loft(name,rows,m,parent,steps,detail,0,weight,axis)
def patch(name,points,depth,m,parent=None,bevel=.005,bone=None,plane='xy'):
 # Author-defined nonrectangular contours with beveled perimeter.
 n=len(points);vs=[]
 for d in (-depth/2,depth/2):
  for p in points:
   if plane=='xy':vs.append((p[0],p[1],p[2]+d))
   else:vs.append((p[0]+d,p[1],p[2]))
 fs=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 for k in range(n):fs.append((k,(k+1)%n,(k+1)%n+n,k+n))
 xs=[v[0] if plane=='xy' else v[2] for v in vs];ys=[v[1] for v in vs];x0,x1=min(xs),max(xs);y0,y1=min(ys),max(ys)
 uvs=[((x-x0)/max(.0001,x1-x0),(y-y0)/max(.0001,y1-y0)) for x,y in zip(xs,ys)]
 o=obj_mesh(name,vs,fs,uvs,m,parent,[{bone:1} for _ in vs] if bone else None)
 if bevel:
  b=o.modifiers.new('Soft sculpted edge','BEVEL');b.width=bevel;b.segments=2;b.limit_method='ANGLE'
  bpy.context.view_layer.objects.active=o;o.select_set(True)
  try:bpy.ops.object.modifier_apply(modifier=b.name)
  except:pass
  o.select_set(False)
 return o
def rounded(name,c,w,h,depth,m,parent=None,bone=None,bevel=.008,plane='xy',tilt=0):
 # chiseled asymmetrical contour, shape tailored to the garment/body
 unit=[(-.5,-.33),(-.36,-.5),(.35,-.5),(.5,-.31),(.5,.25),(.34,.48),(-.33,.5),(-.5,.24)]
 pts=[]
 for u,v in unit:
  x=u*w*cos(tilt)-v*h*sin(tilt);y=u*w*sin(tilt)+v*h*cos(tilt)
  pts.append((c[0]+x,c[1]+y,c[2]) if plane=='xy' else (c[0],c[1]+y,c[2]+x))
 return patch(name,pts,depth,m,parent,bevel,bone,plane)
def bands(name,center,a,b,m,parent=None,bone=None,segments=24,depth=.008):
 # fitted oval cross-section cuff / edge around garment
 return loft(name,[((center[0],center[1]-depth,center[2]),a*.95,b*.95),(center,a,b),((center[0],center[1]+depth,center[2]),a*.95,b*.95)],m,parent,segments,1,0,constant(bone) if bone else None)
def joint_rig(bones):
 ar=bpy.data.armatures.new('AegisHumanoid');rig=bpy.data.objects.new('AegisRig',ar);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 for name,h,t,par in bones:
  eb=ar.edit_bones.new(name);eb.head=B(h);eb.tail=B(t)
  if par:eb.parent=ar.edit_bones[par]
 bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False);return rig
def merge_meshes(name,objects,parent=None,rig=None):
 # One model, split only by material in glTF, no hundreds of browser draw calls.
 if not objects:return None
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 if len(objects)>1:bpy.ops.object.join()
 o=bpy.context.object;o.name=name;o.parent=parent
 if rig:
  o.parent=rig;mod=o.modifiers.new('Weighted humanoid skeleton','ARMATURE');mod.object=rig;mod.use_vertex_groups=True
 o.select_set(False);return o
def hand(name,center,side,matset,parent=None,bone=None,grip='rifle'):
 m=matset;w=constant(bone) if bone else None;cx,cy,cz=center;s=side
 # Palm modeled by asymmetric anatomical cross-sections. Wrist, palm heel, knuckles and five fingers.
 loft(name+'Palm',[((cx+s*.015,cy-.092,cz+.018),.034,.035),((cx+s*.014,cy-.049,cz+.017),.048,.044),((cx+s*.010,cy,.0+cz),.057,.046),((cx-s*.001,cy+.046,cz-.009),.047,.036),((cx-s*.008,cy+.058,cz-.02),.031,.025)],m['dark'],parent,20,2,.02,w)
 if grip=='support':
  for i in range(4):
   z=cz-.048+i*.032
   pts=[(cx-s*.016,cy+.016,z),(cx-s*.040,cy+.060,z-.006),(cx-s*.01,cy+.097,z-.012),(cx+s*.028,cy+.084,z-.010)]
   path(name+'Digit'+str(i),pts,[.015,.015,.012,.008],m['dark'],parent,12,w,2,(0,0,1))
  path(name+'Thumb',[(cx+s*.034,cy-.021,cz+.04),(cx+s*.066,cy+.008,cz+.065),(cx+s*.046,cy+.045,cz+.067)],[.021,.020,.012],m['dark'],parent,14,w)
 else:
  for i in range(4):
   y=cy+.025-i*.028
   pts=[(cx+s*.035,y,cz-.010),(cx+s*.024,y-.004,cz-.054),(cx-s*.018,y-.007,cz-.068),(cx-s*.043,y-.003,cz-.038)]
   path(name+'Digit'+str(i),pts,[.014,.015,.011,.009],m['dark'],parent,12,w,2,(0,1,0))
   rounded(name+'Finger pad'+str(i),(cx+s*.040,y,cz-.02),.042,.019,.008,m['rubber'],parent,bone,.003,'yz')
  path(name+'Thumb',[(cx-s*.023,cy+.029,cz+.025),(cx-s*.057,cy+.039,cz+.004),(cx-s*.058,cy+.003,cz-.026)],[.019,.019,.010],m['dark'],parent,14,w)
 # back-of-hand protective plate with real seam relief
 rounded(name+'Knuckles',(cx+s*.052,cy+.017,cz+.004),.068,.063,.015,m['rubber'],parent,bone,.006,'yz')
 for i in range(3):
  path(name+'Stitch'+str(i),[(cx+s*.054,cy-.018+i*.013,cz+.031),(cx+s*.055,cy-.018+i*.013,cz+.013)],[.0018,.0018],m['seam'],parent,6,w,1)
def character(female=False,lod=False):
 clear();m=material_set(female);w=.91 if female else 1;H=.975 if female else 1
 # Original Aegis operator: anatomical stature, arm/leg lengths, continuous tailored suit.
 bones=[('hips',(0,.94,0),(0,1.08,0),None),('spine',(0,1.08,0),(0,1.44,0),'hips'),('head',(0,1.44,0),(0,1.82,0),'spine')]
 coords={}
 for k,s in [('L',-1),('R',1)]:
  shoulder=(s*.218*w,1.412,0);elbow=(s*.245*w,1.17,-.095 if s>0 else -.16);wrist=(.090 if s>0 else -.065,1.235,-.33 if s>0 else -.54);palm=(wrist[0],wrist[1],wrist[2]-.075)
  hip=(s*.108*w,.91,0);knee=(s*.112*w,.52,-.025);ankle=(s*.115*w,.115,.03);toe=(s*.115*w,.075,-.10)
  bones.extend([(f'upper_{k}',shoulder,elbow,'spine'),(f'fore_{k}',elbow,wrist,f'upper_{k}'),(f'hand_{k}',wrist,palm,f'fore_{k}'),(f'thigh_{k}',hip,knee,'hips'),(f'shin_{k}',knee,ankle,f'thigh_{k}'),(f'foot_{k}',ankle,toe,f'shin_{k}')])
  coords[k]=(shoulder,elbow,wrist,palm,hip,knee,ankle,toe)
 rig=joint_rig(bones);rig.scale=(1,1,H)
 c=lambda y,rx,rz,z=0:((0,y,z),rx*w,rz)
 loft('Torso tailored suit',[c(.80,.14,.10),c(.89,.18,.12),c(1.00,.163,.11),c(1.11,.167,.105),c(1.24,.196,.128),c(1.35,.215,.134),c(1.42,.218,.112),c(1.47,.13,.090),c(1.50,.073,.061)],m['cloth'],steps=36,detail=3,fold=.064,weight=lambda t:blend('hips','spine',t,.20,.50),power=.90)
 loft('Armored carrier chest',[c(1.025,.153,.116,-.028),c(1.06,.175,.145,-.028),c(1.19,.196,.154,-.031),c(1.32,.207,.146,-.031),c(1.405,.193,.123,-.023),c(1.435,.116,.08,-.01)],m['vest'],steps=32,detail=2,fold=.025,weight=constant('spine'),power=.72)
 # Angular fitted ballistic vest panels and sewn front pouches, original fictional insignia.
 patch('Main carrier plate',[(-.171*w,1.11,-.17),(-.163*w,1.31,-.18),(-.102*w,1.36,-.17),(.102*w,1.36,-.17),(.163*w,1.31,-.18),(.171*w,1.11,-.17),(.13*w,1.065,-.17),(-.13*w,1.065,-.17)],.036,m['vest'],bone='spine',bevel=.012)
 for s in [-1,1]:
  path('Harness',[ (s*.119*w,1.44,-.08),(s*.145*w,1.35,-.17),(s*.144*w,1.26,-.19),(s*.135*w,1.19,-.19) ],[(.024,.01),(.026,.010),(.023,.009),(.021,.009)],m['rubber'],weight=constant('spine'),steps=12)
  rounded('Harness buckle',(s*.135*w,1.27,-.206),.055,.049,.016,m['alloy'],bone='spine',bevel=.004)
 for i in range(3):
  x=(i-1)*.105*w
  loft('Sewn chest pouch',[((x,1.047,-.158),.033,.025),((x,1.066,-.17),.049,.042),((x,1.155,-.174),.048,.042),((x,1.18,-.169),.040,.032)],m['webbing'] if 'webbing' in m else m['vest'],steps=20,detail=2,fold=.04,weight=constant('spine'),power=.65)
  rounded('Pouch flap',(x,1.153,-.215),.092,.052,.019,m['rubber'],bone='spine',bevel=.006)
  for y in [1.081,1.10,1.119]:
   path('Bar tack',[(x-.036,y,-.218),(x+.036,y,-.218)],[.002,.002],m['seam'],weight=constant('spine'),steps=6,detail=1)
 rounded('Identification patch',(0,1.30,-.208),.13,.046,.012,m['light'],bone='spine',bevel=.003)
 for s in [-1,1]:
  rounded('Side utility pocket',(s*.191*w,.965,.028),.10,.16,.08,m['vest'],bone='hips',plane='yz',bevel=.015)
  path('Belt seam',[(s*.158*w,.934,-.07),(s*.18*w,.932,.02),(s*.133*w,.93,.11)],[.021,.023,.019],m['rubber'],weight=constant('hips'))
 bands('Duty belt',(0,.94,0),.185*w,.133,m['rubber'],bone='hips',depth=.024)
 rounded('Belt buckle',(0,.94,-.144),.072,.045,.019,m['alloy'],bone='hips',bevel=.005)
 loft('Back carrier',[c(1.00,.12,.045,.13),c(1.05,.155,.060,.14),c(1.31,.165,.068,.145),c(1.40,.13,.043,.12)],m['vest'],steps=28,detail=2,fold=.02,weight=constant('spine'),power=.72)
 for y in [1.09,1.15,1.21,1.27,1.33]:
  path('Back webbing',[(-.12*w,y,.207),(.12*w,y,.207)],[.010,.010],m['rubber'],weight=constant('spine'),steps=8,detail=1)
 # Neck, sculpted head and tailored full lower-face cover. Eye region behind optical visor, no uncanny painted eyes.
 loft('Head sculpt',[c(1.46,.059,.052),c(1.51,.065,.06,-.004),c(1.55,.075,.073,-.006),c(1.61,.097,.086,-.010),c(1.68,.101,.099,.001),c(1.75,.104,.094,.002),c(1.815,.081,.078,.006),c(1.85,.025,.024,.01)],m['skin'],steps=36,detail=3,weight=constant('head'))
 loft('Cloth face wrap',[c(1.496,.063,.058),c(1.545,.080,.079,-.012),c(1.59,.099,.088,-.014),c(1.635,.102,.098,-.006),c(1.656,.102,.099,0)],m['dark'],steps=34,detail=3,weight=constant('head'),fold=.035)
 loft('Helmet custom sculpt',[c(1.677,.100,.093,.002),c(1.71,.125,.114,.008),c(1.775,.133,.123,.01),c(1.83,.112,.110,.015),c(1.876,.070,.075,.018),c(1.895,.004,.004,.014)],m['rubber'],steps=40,detail=3,weight=constant('head'),power=.78)
 # Fitted wrap-around polycarbonate lens over eyebrow ridge; curved contour with lens, rim and subtle bevel.
 for s in [-1,1]:
  p=[(s*.006,1.704,-.113),(s*.051,1.71,-.123),(s*.100,1.697,-.1),(s*.123,1.667,-.065),(s*.112,1.638,-.078),(s*.070,1.642,-.117),(s*.008,1.655,-.124)]
  patch('Goggle housing',p,.018,m['rubber'],bone='head',bevel=.006)
  q=[(x*.95,1.67+(y-1.67)*.76,z-.011) for x,y,z in p]
  patch('Curved smoked lens',q,.006,m['visor'],bone='head',bevel=.007)
  path('Helmet side rail',[(s*.12,1.73,-.055),(s*.127,1.752,.005),(s*.116,1.741,.084)],[.010,.014,.008],m['black'],weight=constant('head'),steps=12)
  loft('Headset shell',[((s*.116,1.63,.004),.016,.024),((s*.122,1.665,.004),.02,.033),((s*.122,1.715,.004),.021,.033),((s*.116,1.742,.004),.014,.025)],m['black'],steps=24,detail=2,weight=constant('head'))
  path('Helmet rim',[(s*.113,1.721,-.068),(s*.133,1.735,.006),(s*.117,1.727,.091)],[.008,.009,.006],m['seam'],weight=constant('head'))
  rounded('Jaw protection',(s*.079,1.59,-.077),.047,.067,.014,m['rubber'],bone='head',bevel=.007,tilt=s*.22)
 path('Respirator seam',[(-.064,1.568,-.091),(0,1.552,-.116),(.064,1.568,-.091)],[.004,.005,.004],m['seam'],weight=constant('head'),steps=10)
 if female:
  # restrained tied silhouette beneath helmet, with sculpted strands
  loft('Tied hair',[((.025,1.73,.102),.04,.039),((.046,1.65,.131),.056,.046),((.060,1.56,.157),.045,.033),((.047,1.50,.165),.009,.014)],m['black'],steps=24,detail=3,fold=.04,weight=constant('head'))
 for k,s in [('L',-1),('R',1)]:
  shoulder,elbow,wrist,palm,hip,knee,ankle,toe=coords[k]
  a=vec(shoulder);e=vec(elbow);b=vec(wrist)
  rows=[(a,.071,.071),(a.lerp(e,.18),.088,.077),(a.lerp(e,.51),.076,.068),(a.lerp(e,.83),.067,.062),(e,.061,.057),(e.lerp(b,.24),.068,.063),(e.lerp(b,.57),.063,.056),(e.lerp(b,.86),.046,.049),(b,.039,.037)]
  loft('Articulated sleeve '+k,rows,m['cloth'],steps=28,detail=3,fold=.10,weight=lambda t:blend('upper_'+k,'fore_'+k,t,.40,.62))
  loft('Shoulder reinforcement '+k,[(a,.069,.070),(a.lerp(e,.13),.094,.086),(a.lerp(e,.32),.088,.073),(a.lerp(e,.43),.068,.064)],m['vest'],steps=26,detail=2,fold=.025,weight=constant('upper_'+k))
  e2=e.lerp(b,.28);e3=e.lerp(b,.66)
  loft('Forearm armor '+k,[(e2,.065,.067),(e2.lerp(e3,.25),.075,.068),(e2.lerp(e3,.78),.062,.058),(e3,.051,.051)],m['rubber'],steps=24,detail=2,weight=constant('fore_'+k),power=.84)
  hand('Operator glove '+k,tuple(palm),s,m,bone='hand_'+k,grip='support' if s<0 else 'rifle')
  h=vec(hip);n=vec(knee);f=vec(ankle)
  rows=[(h,.101,.108),(h.lerp(n,.16),.115,.101),(h.lerp(n,.37),.114,.096),(h.lerp(n,.68),.093,.088),(n,.072,.073),(n.lerp(f,.20),.074,.07),(n.lerp(f,.42),.083,.076),(n.lerp(f,.69),.071,.066),(n.lerp(f,.91),.056,.055),(f,.049,.049)]
  loft('Continuous sculpted trousers '+k,rows,m['cloth'],steps=30,detail=3,fold=.092,weight=lambda t:blend('thigh_'+k,'shin_'+k,t,.38,.60))
  rounded('Thigh utility pouch',(s*.199*w,.752,-.018),.126,.18,.054,m['vest'],bone='thigh_'+k,bevel=.015,plane='yz')
  # Knee, high boot and a sculpted toe/sole silhouette
  rounded('Knee shield',(knee[0],knee[1],knee[2]-.067),.128,.145,.045,m['rubber'],bone='shin_'+k,bevel=.019)
  rounded('Knee inset',(knee[0],knee[1]-.005,knee[2]-.097),.087,.093,.018,m['vest'],bone='shin_'+k,bevel=.010)
  x=ankle[0]
  loft('Boot leather upper',[((x,.055,-.042),.067,.123),((x,.078,-.041),.073,.124),((x,.107,-.012),.067,.097),((x,.146,.025),.057,.063),((x,.22,.029),.056,.053),((x,.241,.028),.054,.048)],m['rubber'],steps=28,detail=2,fold=.029,weight=constant('foot_'+k),power=.77)
  loft('Boot rubber outsole',[((x,.012,-.035),.075,.135),((x,.026,-.037),.079,.137),((x,.05,-.037),.077,.134),((x,.06,-.038),.072,.122)],m['dark'],steps=30,detail=2,weight=constant('foot_'+k),power=.73)
  for j in range(5):
   y=.13+j*.018;z=-.06+j*.013
   path('Boot laces',[(x-.037,y,z),(x+.037,y+.009,z)],[.003,.003],m['seam'],weight=constant('foot_'+k),steps=6,detail=1)
 all_mesh=[o for o in bpy.context.scene.objects if o.type=='MESH'];mesh=merge_meshes('SculptedOperator',all_mesh,rig=rig)
 if lod:
  mod=mesh.modifiers.new('Mobile LOD','DECIMATE');mod.ratio=.40;bpy.context.view_layer.objects.active=mesh
  try:bpy.ops.object.modifier_move_up(modifier=mod.name);bpy.ops.object.modifier_apply(modifier=mod.name)
  except Exception as e:print('LOD:',e)
 return rig
def prop_profile(name,x,pts,depth,m,parent,edge=.012):
 return patch(name,[(x,y,z) for y,z in pts],depth,m,parent,edge,None,'yz')
def axial(name,rows,m,parent,steps=28,power=1):
 return loft(name,[((0,y,z),rx,rz) for z,y,rx,rz in rows],m,parent,steps,2,0,None,(1,0,0),power)
def weapon(kind):
 clear();m=material_set(False);root=empty('ViewRig');rifle=empty('Rifle',root);mag=empty('Magazine',rifle);rs=empty('RightHand',root);ls=empty('Support',root)
 if kind=='blade':
  # The grip is the origin; prop, glove and two forearms have separate animated nodes.
  br=empty('BladeRig',rifle);prop=empty('BladeProp',br);grip=empty('SwordGrip',br)
  spine=mat('BladeCore',(.54,.61,.63),.29,.86,'steel');edge=mat('BladeEdge',(.75,.81,.84),.22,.92)
  # Original, faceted brushed steel silhouette with distinct polished cutting bevels.
  rows=[(.12,.055,.017),(.22,.063,.020),(.48,.059,.018),(.74,.053,.015),(.98,.037,.010),(1.15,.0008,.001)]
  vs=[];uv=[]
  for y,w,t in rows:
   for i,(x,z) in enumerate([(-w,0),(-w*.72,-t*.75),(0,-t),(w*.72,-t*.75),(w,0),(w*.72,t*.75),(0,t),(-w*.72,t*.75)]):
    vs.append((x,y,z));uv.append((i/8,(y-.12)/1.03))
  fs=[]
  for j in range(len(rows)-1):
   for k in range(8):fs.append((j*8+k,j*8+(k+1)%8,(j+1)*8+(k+1)%8,(j+1)*8+k))
  fs.extend([tuple(range(7,-1,-1)),tuple((len(rows)-1)*8+i for i in range(8))])
  o=obj_mesh('Forged blade with edge bevels',vs,fs,uv,spine,prop);o.data.materials.append(edge)
  for f in o.data.polygons:
   f.use_smooth=False
   if f.index<40 and f.index%8 in (0,3,4,7):f.material_index=1
  # Fine shallow fuller and dark inlay, narrow polished ricasso.
  for z in [-1,1]:
   patch('Refined central inlay',[(0,.26,z*.020),(.009,.34,z*.020),(.006,.82,z*.014),(0,.91,z*.012),(-.006,.82,z*.014),(-.009,.34,z*.020)],.002,m['black'],prop,.001)
  patch('Sculpted swept guard',[(-.15,.08,0),(-.18,.13,0),(-.15,.18,0),(-.075,.15,0),(0,.17,0),(.075,.15,0),(.15,.18,0),(.18,.13,0),(.15,.08,0),(.06,.10,0),(0,.07,0),(-.06,.10,0)],.052,m['black'],prop,.010)
  patch('Guard bronze inset',[(-.13,.118,-.029),(-.075,.138,-.029),(0,.13,-.029),(.075,.138,-.029),(.13,.118,-.029),(.05,.109,-.029),(-.05,.109,-.029)],.006,m['bronze'],prop,.003)
  loft('Wrapped ergonomic grip',[((0,-.21,0),.031,.030),((0,-.18,0),.038,.035),((0,-.10,0),.039,.035),((0,.04,0),.039,.035),((0,.105,0),.030,.030)],m['rubber'],prop,24,3,.08)
  for i in range(7):
   y=-.17+i*.038
   path('Grip wrap seam',[(.033*cos(k*pi/12),y+.016*k/24,.033*sin(k*pi/12)) for k in range(25)],[.0026]*25,m['seam'],prop,6,detail=1,axis=(0,1,0))
  loft('Pommel cap',[((0,-.26,0),.026,.026),((0,-.24,0),.043,.039),((0,-.20,0),.038,.034)],m['alloy'],prop,24,2,.01)
  hand('Sword glove',(.035,-.02,.026),1,m,grip)
  empty('RightWrist',grip,(.05,-.115,.044))
  empty('Muzzle',prop,(0,1.15,0))
  # Forearm geometry points along +Z from a cuff at the anatomical wrist.
  def sleeve(name):
   arm=empty(name,root)
   loft(name+' cloth',[((0,0,0),.045,.043),((0,0,.065),.053,.052),((0,-.010,.22),.071,.068),((0,-.018,.40),.088,.083),((0,-.025,.60),.100,.096)],m['cloth'],arm,30,4,.095,seed=12)
   loft(name+' cuff',[((0,0,-.012),.049,.047),((0,0,.012),.059,.057),((0,0,.056),.058,.056)],m['rubber'],arm,26,3,.025)
   merge_meshes(name+'Mesh',[o for o in arm.children if o.type=='MESH'],parent=arm)
  sleeve('RightForearm');sleeve('LeftForearm')
  hand('Support glove',(0,0,0),-1,m,ls,grip='support');empty('LeftWrist',ls,(-.015,-.092,.018))

 else:
  long=kind=='precision';compact=kind=='compact'
  end=-1.58 if long else -1.22 if compact else -1.44
  rear= .49 if long else .46
  # Continuous, deliberately fictional receiver contours with sculpted bevels and material boundaries.
  profile=[(-.075,rear),(.085,rear),(.157,.16),(.17,-.13),(.155,-.43),(.104,-.60),(.077,-.69),(-.040,-.65),(-.093,-.42),(-.118,-.085),(-.11,.15)]
  prop_profile('Receiver machined contour',0,profile,.216,m['bronze'] if long else m['black'],rifle,.023)
  front=-.94 if long else -.84 if compact else -.93
  axial('Contoured fore-end',[(-.38,.065,.119,.111),(-.48,.065,.127,.12),(-.58,.067,.111,.102),(front+.12,.067,.104,.093),(front,.075,.074,.078)],m['rubber'] if compact else m['black'],rifle,36,.56)
  axial('Muzzle shroud',[ (front+.08,.074,.055,.056),(front-.02,.074,.043,.044),(end+.16,.074,.036,.038),(end+.10,.074,.052,.053),(end,.074,.050,.050)],m['alloy'],rifle,36,.92)
  axial('Dark muzzle face',[(end+.001,.074,.043,.043),(end-.011,.074,.028,.028)],m['black'],rifle,32)
  prop_profile('Sculpted rear stock',0,[(-.085,.20),(.11,.15),(.13,.30),(.11,.62),(.05,.70),(-.14,.69),(-.17,.55),(-.105,.42)],.174,m['rubber'],rifle,.025)
  prop_profile('Padded stock contour',0,[(-.15,.62),(.08,.62),(.10,.70),(-.15,.72)],.184,m['dark'],rifle,.019)
  prop_profile('Grip wrapped contour',0,[(-.06,.085),(-.06,-.065),(-.26,-.055),(-.33,.01),(-.30,.075),(-.15,.13)],.12,m['rubber'],rifle,.018)
  # Sculpted exterior trim details and insets, only aesthetic fictional shapes
  for s in [-1,1]:
   x=s*.124
   prop_profile('Receiver relief panel',x,[(-.020,.09),(.113,.13),(.127,-.13),(.087,-.39),(.047,-.44),(-.035,-.31),(-.052,-.05)],.021,m['alloy'] if long else m['black'],rifle,.009)
   prop_profile('Recessed side panel',x+s*.016,[(.025,-.04),(.09,-.055),(.092,-.31),(.05,-.36),(.02,-.25)],.012,m['rubber'],rifle,.008)
   for i in range(6 if not compact else 4):
    z=front+.08+i*.064
    rounded('Inset sculpted relief',(s*.110,.065,z),.044,.081,.012,m['alloy'] if i%3==0 else m['rubber'],rifle,None,.004,'yz',.12)
   for i in range(3):
    zz=.06-i*.097
    # low-profile ornamental fasteners with custom edge ring
    path('Exterior cap',[(x+s*.007,.102,zz),(x+s*.022,.102,zz)],[.011,.009],m['alloy'],rifle,14,detail=1,axis=(0,1,0))
   prop_profile('Colored field mark',x+s*.021,[(.005,-.22),(.021,-.23),(.04,-.12),(.025,-.12)],.006,m['bronze'],rifle,.002)
  # compact / precision silhouettes vary, all optics use sculpted lathed glass housing
  z=-.18 if not long else -.30;length=.46 if long else .25;radius=.074 if long else .066
  axial('Optical housing',[(z+length*.55,.284,radius*.92,radius*.94),(z+length*.44,.284,radius*1.06,radius*1.06),(z+length*.28,.284,radius*.88,radius*.91),(z-length*.26,.284,radius*.88,radius*.90),(z-length*.43,.284,radius*1.15,radius*1.12),(z-length*.56,.284,radius*1.16,radius*1.16)],m['black'],rifle,40,.96)
  axial('Rear glass lens',[(z+length*.553,.284,radius*.83,radius*.83),(z+length*.563,.284,radius*.79,radius*.79)],m['eye'],rifle,40)
  axial('Front glass lens',[(z-length*.555,.284,radius*.98,radius*.98),(z-length*.563,.284,radius*.95,radius*.95)],m['eye'],rifle,40)
  for k in range(4):
   zz=z+length*.34+k*.019
   axial('Grip ring',[(zz,.284,radius*.99,radius*.99),(zz-.007,.284,radius*1.045,radius*1.045)],m['alloy'],rifle,30)
  prop_profile('Optic support',0,[(.143,z+.11),(.20,z+.09),(.24,z+.066),(.24,z-.065),(.205,z-.11),(.143,z-.13)],.095,m['black'],rifle,.010)
  for i in range(11 if not compact else 8):
   zz=-.23-i*.054
   prop_profile('Ridge',(0),[(.16,zz-.024),(.184,zz-.019),(.184,zz+.017),(.16,zz+.024)],.15,m['alloy'],rifle,.004)
  # Magazine cosmetic piece has detached node for the existing reload animation.
  bottom=-.24 if long else -.41
  prop_profile('Curved magazine shell',0,[(-.074,-.23),(-.073,-.40),(-.13,-.43),(bottom+.025,-.48),(bottom,-.42),(bottom,-.22),(-.16,-.205)],.148,m['black'],mag,.016)
  for s in [-1,1]:
   for j in range(3):
    prop_profile('Magazine relief',s*.075,[(-.14,-.30-j*.03),(-.15,-.315-j*.03),(bottom+.035,-.35-j*.025),(bottom+.035,-.33-j*.025)],.012,m['rubber'],mag,.005)
  empty('Muzzle',rifle,(0,.075,end))
  # Original anatomical hands, individually sculpted fingers and sewn glove plates. The supporting limb is independently animated.
  supportZ=-.69 if not compact else -.65
  hand('Trigger hand',(.044,-.19,.016),1,m,rs)
  loft('Right fitted sleeve',[((.051,-.272,.039),.054,.051),((.105,-.355,.16),.076,.074),((.17,-.46,.31),.089,.086),((.26,-.62,.54),.116,.103)],m['cloth'],rs,steps=32,detail=4,fold=.115,seed=4)
  loft('Right cuff',[((.050,-.272,.035),.055,.052),((.066,-.305,.089),.065,.063),((.075,-.322,.121),.066,.060)],m['rubber'],rs,steps=28,detail=2,fold=.024)
  hand('Supporting hand',(-.105,-.12,supportZ),-1,m,ls,grip='support')
  loft('Left fitted sleeve',[((-.13,-.214,supportZ+.018),.051,.05),((-.205,-.319,supportZ+.24),.073,.073),((-.30,-.43,supportZ+.44),.087,.079),((-.42,-.64,supportZ+.78),.109,.097)],m['cloth'],ls,steps=32,detail=4,fold=.11,seed=7)
  loft('Left cuff',[((-.13,-.21,supportZ+.02),.057,.05),((-.17,-.269,supportZ+.14),.07,.061),((-.19,-.29,supportZ+.17),.068,.06)],m['rubber'],ls,steps=26,detail=2)
 # retain named animated groups; combine their sculpted meshes by material
 for parent in [rifle,mag,rs,ls]+([root.children[0].children[-1]] if False else []):
  children=[o for o in parent.children if o.type=='MESH']
  merge_meshes(parent.name+'Mesh',children,parent=parent)
 if kind=='blade':
  merge_meshes('BladeSculpt',[o for o in prop.children if o.type=='MESH'],parent=prop)
  merge_meshes('SwordGlove',[o for o in grip.children if o.type=='MESH'],parent=grip)
 return root
def export(name):
 p=OUT/(name+'.glb');bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',export_yup=True,export_texcoords=True,export_normals=True,export_materials='EXPORT',export_animations=False,export_skins=True,export_apply=False)
 # store gzip-compressed GLB transport without duplicating the raw asset in deployed files
 raw=p.read_bytes();(OUT/(name+'.glb.gz')).write_bytes(gzip.compress(raw,compresslevel=9,mtime=0));p.unlink()
 print('ASSET',name,len(raw),len((OUT/(name+'.glb.gz')).read_bytes()),flush=True)
import sys
if '--blade-v17' in sys.argv:
 weapon('blade');export('blade-v17');sys.exit(0)
for f in (False,True):
 for lod in (False,True):
  character(f,lod);export(('lyra' if f else 'atlas')+('-lod' if lod else ''))
for kind in ('carbine','precision','compact','blade'):
 weapon(kind);export(kind)
print('ART V16 COMPLETE',flush=True)
