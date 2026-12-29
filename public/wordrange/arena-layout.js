// Shared coordinates for the one fictitious multiplayer game arena.
export const ARENA={minX:-13,maxX:13,minZ:-24,maxZ:5,blocks:[
 {x:0,z:-9,w:3.8,d:3.8,h:2.7},
 {x:-7.7,z:-15,w:3.3,d:2.4,h:1.9},
 {x:7.7,z:-3,w:3.3,d:2.4,h:1.9},
 {x:-7.8,z:-1,w:2,d:3.4,h:2.2},
 {x:7.8,z:-18,w:2,d:3.4,h:2.2},
 {x:-2.6,z:-21,w:3.8,d:1.6,h:1.5},
 {x:2.7,z:1.9,w:3.8,d:1.6,h:1.5}
],spawns:[
 [-10,2],[10,-21],[10,2],[-10,-21],[0,-17],[0,-1],[-10,-9],[10,-10]
]};
export function arenaOpen(x,z,r=.34){return x>=ARENA.minX+r&&x<=ARENA.maxX-r&&z>=ARENA.minZ+r&&z<=ARENA.maxZ-r&&!ARENA.blocks.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r)}
export function arenaSegmentOpen(x,z,xx,zz){let n=Math.max(1,Math.ceil(Math.hypot(x-xx,z-zz)/.25));for(let i=1;i<n;i++){let t=i/n;if(ARENA.blocks.some(b=>Math.abs((x+(xx-x)*t)-b.x)<b.w/2&&Math.abs((z+(zz-z)*t)-b.z)<b.d/2))return false}return true}
