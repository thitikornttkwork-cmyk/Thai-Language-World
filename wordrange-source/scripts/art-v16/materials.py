from PIL import Image, ImageDraw, ImageFilter
import numpy as np, pathlib
P=pathlib.Path("dist/assets/v16");P.mkdir(parents=True,exist_ok=True)
N=512;Y,X=np.mgrid[:N,:N];rng=np.random.default_rng(3918)
def noise(grid):
 a=(rng.random((grid,grid))*255).astype(np.uint8)
 return np.asarray(Image.fromarray(a).resize((N,N),Image.Resampling.BICUBIC),dtype=np.float32)/255
n1,n2,n3,n4=(noise(g) for g in (7,28,100,256))
fine=rng.random((N,N)).astype(np.float32)-.5
def save(name, rgb, h, rough,metal,ao):
 rgb=np.clip(rgb,0,255).astype('uint8');Image.fromarray(rgb).save(P/(name+'-base.jpg'),quality=86,subsampling=0,optimize=True)
 # tangent normals calculated from surface micro-height, not just a tinted diffuse map
 dx=(np.roll(h,1,axis=1)-np.roll(h,-1,axis=1));dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))
 leng=np.sqrt(1+dx*dx+dy*dy)
 norm=np.stack([.5+dx/leng*.5,.5+dy/leng*.5,.5+.5/leng],axis=-1)
 Image.fromarray(np.uint8(np.clip(norm,0,1)*255)).save(P/(name+'-normal.jpg'),quality=86,subsampling=0,optimize=True)
 orm=np.stack([np.broadcast_to(ao,(N,N)),np.broadcast_to(rough,(N,N)),np.broadcast_to(metal,(N,N))],-1)
 Image.fromarray(np.uint8(np.clip(orm,0,1)*255)).save(P/(name+'-orm.png'),optimize=True)
def cloth(name,colors):
 masks=.70*n1+.20*n2+.10*n3
 cs=np.array(colors);cl=cs[np.digitize(masks,[.38,.49,.61])]
 weave=(np.cos(X*np.pi/2)*np.cos(Y*np.pi/2)*.24+np.sin((X+Y)*np.pi/2)*.07)
 lint=n4-.5;h=weave+(n2-.5)*.26+fine*.12
 val=1+(n1-.5)*.18+weave*.32+lint*.17+fine*.07
 save(name,cl*val[...,None],h,.83+.1*(n3-.5),0,.93+.07*n3)
cloth('olive',[(49,55,44),(73,77,59),(101,102,80),(123,114,86)])
cloth('slate',[(37,46,49),(55,63,65),(79,86,85),(104,105,99)])
cloth('webbing',[(49,51,46),(52,55,48),(68,70,60),(77,79,69)])
cloth('glove',[(27,30,30),(34,37,37),(48,50,48),(61,61,57)])
# Metal micro scratches painted into height and base, sparse through worn coating.
scratch=Image.new('L',(N,N));d=ImageDraw.Draw(scratch)
for _ in range(230):
 x=int(rng.integers(0,N));y=int(rng.integers(0,N));l=int(rng.integers(3,48));d.line((x,y,x+l,y+int(rng.integers(-2,3))),fill=int(rng.integers(20,120)),width=1)
sc=np.asarray(scratch).astype(np.float32)/255
brush=(np.sin(Y*.95)+np.sin(Y*2.1))*.025
for name,c,metal in [('steel',(79,83,84),.80),('black',(34,38,40),.62),('bronze',(100,93,73),.50),('polymer',(41,46,46),.06)]:
 base=np.array(c)[None,None,:]*(1+(n1-.5)[...,None]*.26+(n3-.5)[...,None]*.13+fine[...,None]*.16)+sc[...,None]*np.array([106,103,91])
 save(name,base,(n4-.5)*.25+brush+sc*.35,.35+(1-metal)*.35+sc*.22+(n2-.5)*.10,metal,.91+.09*n3)
skin=np.stack([162+24*n2+fine*9,111+22*n2+fine*7,82+20*n2+fine*6],-1)
save('skin',skin,fine*.08+(n3-.5)*.11,.62+.10*n3,0,.97+.03*n3)
print("Material channels:",len(list(P.glob('*'))))
