import * as T from './vendor/three.module.js';
import {STYLE} from './visual-style.js';

// Landmarks are projected onto the original mesh, so they turn with the hand.
export function addHandLandmarks(hand){
  const group=new T.Group();group.name='hand-landmarks';hand.group.add(group);
  const ray=new T.Raycaster(),crease=new T.MeshBasicMaterial({color:STYLE.crease,transparent:true,opacity:.58}),nail=new T.MeshBasicMaterial({color:'#ffe8cf',toneMapped:false});
  const source=new T.Mesh(hand.mesh.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));source.updateMatrixWorld(true);
  function onSurface(x,y,back=false){ray.set(new T.Vector3(x,y,back?-3:3),new T.Vector3(0,0,back?1:-1));const hit=ray.intersectObject(source)[0];return hit?hit.point.add(new T.Vector3(0,0,back?-.009:.009)):null;}
  function line(points,back=false){const p=points.map(([x,y])=>onSurface(x,y,back)).filter(Boolean);if(p.length<2)return;group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),32,.008,5,false),crease));}
  const diagnostics=[];
  function nailPatch(x,y,rotation=0){
    // Project the interior as well as the boundary. A boundary-only polygon cuts
    // through a curved finger, especially when the separate water film is drawn.
    const rings=4,segments=32,vertices=[],valid=[],indices=[];
    const p=source.geometry.attributes.position,n=source.geometry.attributes.normal;
    function surface(u,v){
      ray.set(new T.Vector3(x+u*Math.cos(rotation)-v*Math.sin(rotation),y+u*Math.sin(rotation)+v*Math.cos(rotation),-3),new T.Vector3(0,0,1));
      const hit=ray.intersectObject(source)[0];if(!hit)return null;
      const a=new T.Vector3().fromBufferAttribute(p,hit.face.a),b=new T.Vector3().fromBufferAttribute(p,hit.face.b),c=new T.Vector3().fromBufferAttribute(p,hit.face.c);
      const weights=new T.Triangle(a,b,c).getBarycoord(hit.point,new T.Vector3());
      const normal=new T.Vector3().fromBufferAttribute(n,hit.face.a).multiplyScalar(weights.x).addScaledVector(new T.Vector3().fromBufferAttribute(n,hit.face.b),weights.y).addScaledVector(new T.Vector3().fromBufferAttribute(n,hit.face.c),weights.z).normalize();
      if(normal.z>0)normal.negate();return hit.point.addScaledVector(normal,.024);
    }
    function add(u,v){const point=surface(u,v);valid.push(!!point);vertices.push(...(point?point.toArray():[0,0,0]));}
    add(0,0);
    for(let ring=1;ring<=rings;ring++)for(let j=0;j<segments;j++){const t=j*Math.PI*2/segments,c=Math.cos(t),s=Math.sin(t),r=ring/rings;add(.075*r*Math.sign(c)*Math.sqrt(Math.abs(c)),.105*r*Math.sign(s)*Math.sqrt(Math.abs(s)));}
    function triangle(a,b,c){if(valid[a]&&valid[b]&&valid[c])indices.push(a,c,b);}
    for(let j=0;j<segments;j++)triangle(0,1+j,1+(j+1)%segments);
    for(let ring=1;ring<rings;ring++)for(let j=0;j<segments;j++){const a=1+(ring-1)*segments+j,b=1+(ring-1)*segments+(j+1)%segments,c=1+ring*segments+j,d=1+ring*segments+(j+1)%segments;triangle(a,b,c);triangle(b,d,c);}
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    const material=nail.clone();material.side=T.DoubleSide;material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-1;
    const mesh=new T.Mesh(geometry,material);mesh.name='conforming-nail';group.add(mesh);
    let clearance=Infinity;
    for(let i=0;i<indices.length;i+=3){const center=new T.Vector3();for(let k=0;k<3;k++)center.add(new T.Vector3().fromArray(vertices,indices[i+k]*3));center.multiplyScalar(1/3);const skin=onSurface(center.x,center.y,true);if(skin)clearance=Math.min(clearance,skin.z+.009-center.z);}
    diagnostics.push({vertices:valid.length,invalidVertices:valid.filter(v=>!v).length,triangles:indices.length/3,minClearance:clearance});
  }
  line([[-.49,.30],[-.27,.24],[0,.26],[.27,.30],[.49,.36]]);
  line([[-.47,.04],[-.23,-.06],[.04,-.04],[.29,.02],[.49,.10]]);
  line([[-.47,.31],[-.29,.13],[-.24,-.08],[-.29,-.31],[-.41,-.46]]);
  for(const [x,y] of [[-.64,1.02],[-.21,1.18],[.23,1.08],[.65,.82]]){
    nailPatch(x,y);
    for(const yy of [y-.30,y-.55])line([[x-.085,yy],[x,yy-.025],[x+.085,yy]],true);
    line([[x-.075,y-.35],[x,y-.38],[x+.075,y-.35]]);
  }
  nailPatch(-.94,.29,-.6);
  hand.nailDiagnostics=diagnostics;
  source.material.dispose();
}
