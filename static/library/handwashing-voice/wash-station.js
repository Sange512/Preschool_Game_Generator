import * as T from './vendor/three.module.js';
import {STYLE} from './visual-style.js';
import {basePoint} from './wrist-rig.js';

function softMaterial(colour){
 const m=new T.MeshLambertMaterial({color:colour,toneMapped:false});
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=diffuseColor.rgb*(.78+.22*max(dot(normal,normalize(vec3(-.3,.5,1.0))),0.));\n#include <opaque_fragment>');};return m;
}
export function createWashStation(scene,nozzle){
 const root=new T.Group();root.name='premium-wash-station';root.userData.washingFixture=true;scene.add(root);
 const body=softMaterial('#72c5d8'),white=softMaterial('#f5fcff'),trim=softMaterial('#4599ba'),sensor=new T.MeshBasicMaterial({color:'#315b7f',toneMapped:false});
 function ball(parent,material,xyz,scale){const o=new T.Mesh(new T.SphereGeometry(1,40,28),material);o.position.set(...xyz);o.scale.set(...scale);parent.add(o);return o;}
 function cylinder(parent,material,r1,r2,height,xyz){const o=new T.Mesh(new T.CylinderGeometry(r1,r2,height,64),material);o.position.set(...xyz);parent.add(o);return o;}
 const x=-2.60;
 cylinder(root,white,.34,.40,.12,[x,-2.08,.15]);cylinder(root,trim,.25,.30,.10,[x,-1.99,.15]);
 const curve=new T.CatmullRomCurve3([new T.Vector3(x,-1.96,.15),new T.Vector3(x,.55,.15),new T.Vector3(x,1.65,.15),new T.Vector3(-2.48,1.95,.31),new T.Vector3(-2.25,1.98,.52),new T.Vector3(-2.15,1.65,.70)]);
 root.add(new T.Mesh(new T.TubeGeometry(curve,120,.125,28,false),body));
 const shine=new T.CatmullRomCurve3([new T.Vector3(x-.046,-1.80,.265),new T.Vector3(x-.046,.50,.265),new T.Vector3(x-.036,1.53,.265)]);
 root.add(new T.Mesh(new T.TubeGeometry(shine,45,.016,8,false),white));
 ball(root,sensor,[x,.12,.275],[.060,.092,.018]);ball(root,white,[x-.015,.145,.292],[.015,.021,.005]);
 cylinder(root,white,.135,.135,.11,[-2.15,1.65,.70]);
 // A detachable rinse head and fine hose keep the pedestal fixed while rinsing.
 cylinder(nozzle,body,.105,.13,.28,[0,.04,0]);cylinder(nozzle,white,.135,.14,.10,[0,-.12,0]);cylinder(nozzle,trim,.105,.105,.025,[0,-.18,0]);
 for(let i=0;i<7;i++){const a=i*2.399,r=i?.065:0;cylinder(nozzle,white,.009,.009,.008,[Math.cos(a)*r,-.196,Math.sin(a)*r]);}
 ball(nozzle,white,[-.045,.055,.097],[.020,.10,.012]);
 return {inspect:()=>({fixed:true,position:root.position.toArray()})};
}

export function createForearms(scene){
 const pairs=[];
 for(const side of [-1,1]){
  const root=new T.Group();root.name='connected-forearm-'+side;scene.add(root);
  const skin=new T.Mesh(new T.CylinderGeometry(.36,.36,1,48),softMaterial(STYLE.skin));root.add(skin);
  const sleeve=new T.Mesh(new T.CylinderGeometry(.39,.46,1,48),softMaterial(STYLE.blue));root.add(sleeve);
  const cuff=new T.Mesh(new T.CylinderGeometry(.395,.395,.12,48),softMaterial('#fff5df'));root.add(cuff);
  const joint=new T.Mesh(new T.SphereGeometry(1,48,32),softMaterial(STYLE.skin));joint.scale.set(.395,.25,.395);root.add(joint);
  pairs.push({root,skin,sleeve,cuff,joint,side});
 }
 const connections=[];
 function segment(mesh,a,b){mesh.position.copy(a).lerp(b,.5);mesh.scale.y=a.distanceTo(b);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),a.clone().sub(b).normalize());}
 return {update(hands,visible){connections.length=0;hands.forEach((hand,i)=>{
  const p=pairs[i];p.root.visible=visible;if(!visible)return;
  const wrist=basePoint(hand),elbow=new T.Vector3(p.side*1.48,-3.50,.38),edge=elbow.clone().lerp(wrist,.47);
  segment(p.skin,wrist,elbow);segment(p.sleeve,edge,elbow);p.cuff.position.copy(edge);p.cuff.quaternion.copy(p.skin.quaternion);
  p.joint.position.copy(wrist);p.skin.updateWorldMatrix(true,false);const endpoint=p.skin.localToWorld(new T.Vector3(0,.5,0));connections.push({wrist:wrist.toArray(),forearmEnd:endpoint.toArray(),armQuaternion:p.skin.quaternion.toArray(),jointCenter:p.joint.position.toArray()});
 });},inspect:()=>connections};
}
