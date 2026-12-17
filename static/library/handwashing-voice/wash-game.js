import * as T from './vendor/three.module.js';
import {Voice} from './voice.js';
import {STYLE} from './visual-style.js';
import {poseWrist,inspectWrist} from './wrist-rig.js';
import {createGestureDemo} from './gesture-demo.js';
import {createWashStation,createForearms} from './wash-station.js';
import {addHandLandmarks} from './child-character.js';
import {createStoryChild} from './intro-2d.js';
import {COMPLETE,FIELDS as fields,TOOLS as STAGE_TOOLS,requiredMask,coverage,completed,remainingIndices,nextStage} from './wash-progress.js';
const $=id=>document.getElementById(id),voice=new Voice(),host=$('world');
const icons={water:'<path d="M32 5C26 20 13 30 13 42a19 19 0 0038 0C51 30 38 20 32 5" fill="#66c8ef"/><path d="M23 40q-2 10 8 11" fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/>',soap:'<rect x="7" y="25" width="49" height="30" rx="12" fill="#ffa99f" transform="rotate(-12 32 40)"/><ellipse cx="32" cy="38" rx="13" ry="6" fill="#ffd7ce"/><g fill="#a4deed"><circle cx="19" cy="15" r="7"/><circle cx="41" cy="13" r="5"/></g>',rub:'<g fill="#ffc992" stroke="#e7a775" stroke-width="2"><rect x="13" y="24" width="27" height="33" rx="13" transform="rotate(-22 30 40)"/><rect x="29" y="12" width="24" height="37" rx="12" transform="rotate(22 40 35)"/></g><path d="M8 17l9-7 7 6M41 55l8 5 7-7" fill="none" stroke="#67bbae" stroke-width="4"/>',towel:'<rect x="10" y="10" width="44" height="44" rx="7" fill="#ffc95e"/><path d="M15 41h34M15 46h34" stroke="#fff5d4" stroke-width="3"/><path d="M18 54v5m8-5v5m9-5v5m9-5v5" stroke="#e3a538" stroke-width="3"/>'};
const toolArt={water:'<span class="tool-art water-animation" aria-hidden="true"><span class="faucet"></span><span class="stream"></span><span class="droplet drop-a"></span><span class="droplet drop-b"></span><span class="droplet drop-c"></span></span>',soap:'<span class="tool-art soap-animation" aria-hidden="true"><span class="soap-bar"></span><span class="bubble bubble-a"></span><span class="bubble bubble-b"></span><span class="bubble bubble-c"></span></span>',rub:'<span class="tool-art rub-animation" aria-hidden="true"><span class="palm palm-left"></span><span class="palm palm-right"></span><span class="rub-bubble"></span><span class="rub-bubble bubble-two"></span><span class="rub-bubble bubble-three"></span></span>',towel:'<span class="tool-art towel-animation" aria-hidden="true"><span class="cloth"></span></span>'};
$('tools').innerHTML=Object.entries(toolArt).map(([key,art])=>`<button data-tool="${key}">${art}<span class="tool-label">${{water:'水流',soap:'肥皂',rub:'搓搓',towel:'毛巾'}[key]}</span></button>`).join('');
let introClock=0,cinematicCut=false,introVoiceStep=0,introLastTime=0;
let celebrationClock=0;
const INTRO_SECONDS=14.6,reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=new T.Scene();scene.background=null;const camera=new T.PerspectiveCamera(36,1,.1,50);camera.position.set(0,1.5,9.6);camera.lookAt(0,.35,0);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;host.append(renderer.domElement);const canvas=renderer.domElement;
scene.add(new T.HemisphereLight(0xfffaf3,0xc9aba6,1.35));const light=new T.DirectionalLight(0xfff0e7,2.0);light.position.set(-3,5,6);scene.add(light);const fill=new T.DirectionalLight(0xe5f7ff,1.2);fill.position.set(4,2,-3);scene.add(fill);
const basinMat=new T.MeshPhysicalMaterial({color:0xedf9ff,roughness:.38,clearcoat:.22,emissive:0x8fb4c3,emissiveIntensity:.10});
const profile=[[0,-1.63],[1.6,-1.63],[2.65,-1.53],[3.0,-1.33],[3.12,-1.23],[3.22,-1.27],[3.16,-1.39],[2.78,-1.70],[1.6,-1.83],[0,-1.83]].map(([x,y])=>new T.Vector2(x,y));
const sink=new T.Mesh(new T.LatheGeometry(new T.SplineCurve(profile).getPoints(80),128),basinMat);sink.scale.z=.62;sink.position.z=.8;sink.scale.x=.90;sink.scale.z=.55;sink.scale.y=1;sink.position.y=-.95;scene.add(sink);
const drain=new T.Mesh(new T.CylinderGeometry(.19,.19,.025,32),new T.MeshStandardMaterial({color:0x8790a3,metalness:.7,roughness:.2}));drain.position.set(0,-2.56,1.0);scene.add(drain);
// Neutral studio reflection panels give silver and water readable highlights.
const envFaces=Array.from({length:6},(_,i)=>{const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,64,64);g.addColorStop(0,'#f7f2ec');g.addColorStop(1,i===3?'#c5c8da':'#dbe6f5');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);ctx.fillStyle='#ffffff';ctx.fillRect(12,6,14,44);return c;});const env=new T.CubeTexture(envFaces);env.needsUpdate=true;scene.environment=env;scene.environmentIntensity=.32;
const child=createStoryChild(host.parentElement),gestureDemo=createGestureDemo(host.parentElement);document.getElementById('show-demo').onclick=()=>gestureDemo.show(state.stageIndex);
const hands=[],ray=new T.Raycaster(),pointer=new T.Vector2(),brushPoint=new T.Vector3(),temp=new T.Vector3(),normal=new T.Vector3();let guideTime=-Infinity,guidePoint=null,guideNormal=null;let state,drag=null,rotating=false,angle=0,tilt=0,lastPoint=null,waterOn=false,loaded=false;
const target=new T.Mesh(new T.RingGeometry(.15,.18,40),new T.MeshBasicMaterial({color:0x38b06b,side:T.DoubleSide,transparent:true,opacity:.9,depthTest:false}));target.renderOrder=9;scene.add(target);
const water=new T.Group();scene.add(water);for(let i=0;i<36;i++){const p=new T.Mesh(new T.SphereGeometry(.028,8,6),new T.MeshBasicMaterial({color:i%3?0xffffff:0x98d7fa,transparent:true,opacity:.7}));water.add(p);}water.visible=false;
const waterCanvas=document.createElement('canvas');waterCanvas.width=64;waterCanvas.height=256;const wc=waterCanvas.getContext('2d');wc.fillStyle='#bde8ff';wc.fillRect(0,0,64,256);for(let i=0;i<16;i++){wc.strokeStyle=i%3?'#ffffff80':'#7ec9ed66';wc.lineWidth=i%3?1:3;wc.beginPath();for(let y=0;y<256;y+=3){const x=(i*11%64)+Math.sin(y*.035+i)*2;if(y===0)wc.moveTo(x,y);else wc.lineTo(x,y);}wc.stroke();}const waterTexture=new T.CanvasTexture(waterCanvas);waterTexture.wrapS=waterTexture.wrapT=T.RepeatWrapping;waterTexture.repeat.set(1,2);
const stream=new T.Mesh(new T.CylinderGeometry(.072,.048,1,16,20,true),new T.MeshPhysicalMaterial({map:waterTexture,color:0xbce8ff,transparent:true,opacity:.68,transmission:.25,thickness:.12,ior:1.333,roughness:.10,clearcoat:1,depthWrite:false}));stream.visible=false;scene.add(stream);
const flexSpout=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0xc1d9e3,roughness:.56,metalness:.1}));const flexNozzle=new T.Group();const station=createWashStation(scene,flexNozzle),forearms=createForearms(scene);scene.add(flexSpout,flexNozzle);let previousSpout=new T.Vector3(999,999,999);const nozzleSource=new T.Vector3(-2.15,1.48,.70),spoutHome=new T.Vector3(-2.15,1.48,.70),waterEnd=new T.Vector3(0,-1.48,.16);const pendingPulse={value:0},pendingTint={value:new T.Color('#f7d58a')};const flowUniform={value:0};stream.material.onBeforeCompile=shader=>{shader.uniforms.flowTime=flowUniform;shader.vertexShader='uniform float flowTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz *= 1.0 + .075*sin(position.y*43.0-flowTime*18.0)+.035*sin(position.y*81.0+flowTime*12.0);');};
const splashRings=Array.from({length:3},()=>{const r=new T.Mesh(new T.RingGeometry(.09,.115,32),new T.MeshBasicMaterial({color:0xe4f7ff,side:T.DoubleSide,transparent:true,opacity:.6,depthWrite:false}));scene.add(r);return r;});let contactNormal=new T.Vector3(0,0,1);
function animateWater(time,dt){const aim=waterOn?new T.Vector3(brushPoint.x,Math.max(1.9,brushPoint.y+.55),brushPoint.z):spoutHome;nozzleSource.lerp(aim,1-Math.exp(-Math.min(dt,.08)*8));const source=nozzleSource;flowUniform.value=time*.001;
// One spout stays visible for the entire session; releasing water only returns it home.
flexSpout.visible=flexNozzle.visible=loaded;const originalSpout=scene.getObjectByName('faucet_arch'),originalNozzle=scene.getObjectByName('aerator');if(originalSpout)originalSpout.visible=false;if(originalNozzle)originalNozzle.visible=false;
if(previousSpout.distanceTo(source)>.004){const path=new T.CatmullRomCurve3([new T.Vector3(-2.15,1.65,.70),new T.Vector3(-2.0,1.98,.48),new T.Vector3((source.x-2.15)*.5,Math.max(2.05,source.y+.35),source.z-.12),source.clone()]);flexSpout.geometry.dispose();flexSpout.geometry=new T.TubeGeometry(path,80,.035,16,false);previousSpout.copy(source);}flexNozzle.position.copy(source);
const aligned=Math.hypot(source.x-brushPoint.x,source.z-brushPoint.z)<.12;waterEnd.y=T.MathUtils.lerp(waterEnd.y,aligned?brushPoint.y:-1.48,1-Math.exp(-Math.min(dt,.08)*14));waterEnd.x=source.x;waterEnd.z=source.z;const streamStart=source.clone().add(new T.Vector3(0,-.195,0));const direction=waterEnd.clone().sub(streamStart);
stream.visible=waterOn;water.visible=waterOn&&aligned;waterTexture.offset.y-=dt*1.7;stream.position.copy(streamStart).add(waterEnd).multiplyScalar(.5);stream.scale.y=direction.length();stream.scale.x=stream.scale.z=1+.07*Math.sin(time*.018);stream.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());water.children.forEach((b,i)=>{const t=(time*.002+i/36)%1,a=i*2.399;const tangent=new T.Vector3(Math.cos(a),Math.sin(a),0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),contactNormal));b.position.copy(brushPoint).addScaledVector(tangent,t*.34).addScaledVector(contactNormal,Math.sin(t*Math.PI)*.18);b.position.y-=t*t*.38;b.scale.set((1-t*.65)*.75,(1-t*.4)*1.4,(1-t*.65)*.75);});splashRings.forEach((r,i)=>{const t=(time*.0018+i/3)%1;r.visible=waterOn&&aligned;r.position.copy(brushPoint).addScaledVector(contactNormal,.024);r.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),contactNormal);r.scale.setScalar(1+t*2.6);r.material.opacity=(1-t)*.5;});}
function geometry(d){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(d.position,3));g.setAttribute('normal',new T.Float32BufferAttribute(d.normal,3));g.setIndex(d.index);return g;}
// Surface state lives on the Blender mesh. Brushes travel along connected edges,
// never directly through the air between two neighbouring fingers.
const BRUSH=.34;
const ratio=coverage,all=key=>completed(hands,key),remaining=remainingIndices;
function cleanliness(h){return ratio(h,'clean');}
function allClean(){return state.stageIndex>=3;}
function step(){return Math.min(state.stageIndex,4);}
const viewLabels={palm:'手心',back:'手背',gaps:'指缝'};
const viewActions=['用水淋湿','抹上肥皂','轻轻搓一搓','把泡泡冲掉','用毛巾擦干'];
const turnMessages=['这一面打湿啦','这一面抹好啦','这一面搓好啦','这一面冲干净啦','这一面擦干啦'];
const ROTATION_HELP_DELAY=10000;
let rotationHelpAt=Infinity;
let brushedSinceGuide=false;
const announcedTurns=new Set();

function hint(text,clip){$('feedback').textContent=text;if(clip)voice.play(clip);}
function refreshState(){if(state.phase!=='playing'||state.stageIndex>=5)return;const next=nextStage(hands,state.stageIndex);if(next===state.stageIndex)return;
state.stageIndex=next;gestureDemo.hide();guideTime=-Infinity;brushedSinceGuide=false;announcedTurns.clear();state.wet=state.stageIndex>=1;state.soaped=state.stageIndex>=2;state.rinsed=state.stageIndex>=4;state.dry=hands.map(h=>ratio(h,'dry')===1);state.cleanAnnounced=state.stageIndex>=3;waterOn=false;
if(state.stageIndex===5){state.phase='complete';startCelebration();hint('小手洗干净啦','complete');}
else{state.tool=STAGE_TOOLS[state.stageIndex];const messages=['','打湿完成，抹肥皂吧','抹皂完成，搓搓小手','搓洗完成，冲掉泡泡','泡泡冲净，擦干小手'];hint(messages[state.stageIndex],['','wet_done','soap_done','rub_all','rinse_done'][state.stageIndex]);}
ui();}
let lastCanvasPointer=null;
const toolCursor=document.createElement('div');toolCursor.id='tool-cursor';toolCursor.hidden=true;toolCursor.setAttribute('aria-hidden','true');document.querySelector('.play').append(toolCursor);
function hideToolCursor(){lastCanvasPointer=null;toolCursor.hidden=true;canvas.style.cursor='default';}
function updateToolCursor(event=null){if(event)lastCanvasPointer=event.pointerType==='touch'?null:{x:event.clientX,y:event.clientY};const r=canvas.getBoundingClientRect(),p=lastCanvasPointer,inside=p&&p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom;const show=inside&&state?.phase==='playing'&&!rotating&&['soap','towel'].includes(state.tool);toolCursor.hidden=!show;if(show){if(toolCursor.dataset.cursorTool!==state.tool){toolCursor.dataset.cursorTool=state.tool;toolCursor.innerHTML='<svg viewBox="0 0 64 64">'+icons[state.tool]+'</svg>';}toolCursor.style.left=p.x-r.left+'px';toolCursor.style.top=p.y-r.top+'px';canvas.style.cursor='none';}else canvas.style.cursor=rotating?'grab':'default';}
function ui(){if($('lesson-step')){$('lesson-step').textContent=['打湿小手','抹上肥皂','认真搓洗','冲净泡泡','擦干小手','小手洗干净啦'][state.stageIndex];$('lesson-action').textContent=['让水流过手心、手背和指缝','每一面都涂上肥皂','手心、手背、指缝都要搓一搓','把每一面的泡泡冲干净','用干净毛巾擦干每一面','带着好习惯，到洗手池再练一练'][state.stageIndex];}updateAllPending();updateToolCursor();const s=step();$('steps').innerHTML=['打湿','抹皂','搓洗','冲净','擦干'].map((t,i)=>`<div aria-label="${t}" title="${t}" class="step ${state.phase==='complete'||i<s?'done':i===s?'current':''}"><b>${state.phase==='complete'||i<s?'✓':'<svg viewBox="0 0 64 64" aria-hidden="true">'+icons[['water','soap','rub','water','towel'][i]]+'</svg>'}</b></div>`).join('');document.querySelectorAll('[data-tool]').forEach(b=>{b.setAttribute('aria-pressed',String(!rotating&&b.dataset.tool===state.tool));b.classList.toggle('next',state.phase==='playing'&&!rotating&&b.dataset.tool===['water','soap','rub','water','towel'][s]);b.disabled=!loaded||state.phase!=='playing'||b.dataset.tool!==STAGE_TOOLS[state.stageIndex];});$('rotate').setAttribute('aria-pressed',String(rotating));$('rotate').setAttribute('aria-label',rotating?'结束转动小手':'转动小手');$('rotate').classList.toggle('is-turning',rotating);$('angle').hidden=!rotating;$('angle').disabled=!rotating;document.querySelector('.tilt-control').hidden=!rotating;$('tilt').disabled=!rotating;$('gesture').textContent=rotating?'拖动可上下左右转动；点转好了继续洗':state.tool==='rub'?'按住来回搓':state.tool==='soap'?'来回涂一涂，手心手背都要抹':state.tool==='towel'?'来回擦干每一面':'让水流过每一面';}
const baseColor=new T.Color('#ffc797'),dirtColor=new T.Color('#cb9b7d'),soapColor=new T.Color('#fff0d9');const dummy=new T.Object3D();
const palmSkin=new T.Color(STYLE.skin),backSkin=new T.Color(STYLE.skinBack),creaseTint=new T.Color(STYLE.crease),blushTint=new T.Color(STYLE.blush),vertexColor=new T.Color();
function makeHandMaterial(side=0){const material=new T.MeshLambertMaterial({vertexColors:true,emissive:0x9b3d46,emissiveIntensity:.08});material.toneMapped=false;material.onBeforeCompile=shader=>{shader.uniforms.pendingPulse=pendingPulse;shader.uniforms.pendingTint=pendingTint;shader.uniforms.dirtVariation={value:side*.18};shader.vertexShader='attribute float pending; attribute float dirt; varying float vPending; varying float vDirt; varying vec3 vDirtPosition;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPending=pending;vDirt=dirt;vDirtPosition=position;');shader.fragmentShader='varying float vPending; varying float vDirt; varying vec3 vDirtPosition; uniform float pendingPulse; uniform vec3 pendingTint; uniform float dirtVariation;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec2 mudP=vDirtPosition.xy+vec2(dirtVariation,0.);float edgeNoise=.04*sin(mudP.x*13.+mudP.y*11.);
float blotA=length((mudP-vec2(-.29,.14))/vec2(.21,.14));
float blotB=length((mudP-vec2(.34,-.23))/vec2(.17,.23));
float blotC=length((mudP-vec2(.12,.72))/vec2(.12,.19));
float blotD=length((mudP-vec2(-.56,.98))/vec2(.10,.15));
float smearA=(1.-smoothstep(.84,.95,blotA+edgeNoise))*.92;
float smearB=(1.-smoothstep(.84,.95,blotB-edgeNoise*.8))*.64;
float smearC=(1.-smoothstep(.84,.95,blotC+edgeNoise*.9))*.80;
float smearD=(1.-smoothstep(.84,.95,blotD-edgeNoise))*.53;
float mudTone=.55;
float mudAlpha=vDirt*max(max(smearA,smearB),max(smearC,smearD))*.55;
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.47,.23,.09),vec3(.60,.33,.13),mudTone),mudAlpha);
float stripe=1.0-smoothstep(1.5,3.0,mod(gl_FragCoord.x+gl_FragCoord.y,15.0));
float breath=.88+.12*sin(pendingPulse*2.4);
float boundary=clamp(length(vec2(dFdx(vPending),dFdy(vPending)))*5.0,0.0,1.0);
float amount=clamp(vPending*(.07+.15*stripe)*breath+boundary*.45,0.0,.85);
diffuseColor.rgb=mix(diffuseColor.rgb,pendingTint,amount);`);shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=diffuseColor.rgb*(.78+.22*max(dot(normal,normalize(vec3(-.3,.5,1.0))),0.));\n#include <opaque_fragment>');};return material;}
function updatePending(h){const attribute=h.mesh.geometry.getAttribute('pending'),field=fields[state.stageIndex];if(!attribute)return;for(let i=0;i<attribute.count;i++)attribute.setX(i,state.phase==='playing'&&field&&h.required[i]&&h[field][i]<COMPLETE?1:0);attribute.needsUpdate=true;const dirt=h.mesh.geometry.attributes.dirt;for(let i=0;i<dirt.count;i++)dirt.setX(i,h.required[i]?1-h.clean[i]:0);dirt.needsUpdate=true;}
function updateAllPending(){for(const hand of hands)updatePending(hand);}
const germNormal=new T.Vector3(0,0,1);
function animateBacteria(time){for(const h of hands){const p=h.mesh.geometry.attributes.position,n=h.mesh.geometry.attributes.normal;h.bacteriaSamples.forEach((i,k)=>{const visible=state?.phase==='playing'&&h.required[i]&&h.clean[i]<COMPLETE;if(!visible){dummy.scale.set(0,0,0);dummy.updateMatrix();h.bacteria.setMatrixAt(k,dummy.matrix);h.germShine.setMatrixAt(k,dummy.matrix);}else{temp.fromBufferAttribute(p,i);normal.fromBufferAttribute(n,i);const pulse=.94+.10*Math.sin(time*.0022+k*.83),wobble=.004*Math.sin(time*.0016+k*.71);dummy.position.copy(temp).addScaledVector(normal,.013);dummy.position.x+=Math.cos(k*1.7)*wobble;dummy.position.y+=Math.sin(k*1.3)*wobble;dummy.quaternion.setFromUnitVectors(germNormal,normal);dummy.rotateZ(Math.sin(time*.0017+k)*.48);dummy.scale.set(pulse*.98,pulse*.98,.46);dummy.updateMatrix();h.bacteria.setMatrixAt(k,dummy.matrix);dummy.position.addScaledVector(normal,.008);dummy.scale.set(.68*pulse,.47*pulse,.3);dummy.updateMatrix();h.germShine.setMatrixAt(k,dummy.matrix);}});h.bacteria.instanceMatrix.needsUpdate=true;h.germShine.instanceMatrix.needsUpdate=true;}}
const handsToRepaint=new Set();
function paintHand(h){h.foamRadiusMax=0;h.foam.count=0;const colors=h.mesh.geometry.attributes.color,p=h.mesh.geometry.attributes.position;for(let i=0;i<h.clean.length;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const palm=z>0;const pattern=0;const c=vertexColor.copy(palm?palmSkin:backSkin).lerp(dirtColor,pattern*(1-h.clean[i]));const detail=h.detail[i]||0;const blush=.14*Math.exp(-((x+.38)**2/.15+(y+.1)**2/.25))+.12*Math.exp(-((y-1.05)**2/.30));c.lerp(blushTint,blush);c.lerp(creaseTint,detail*.42);const wet=h.wet[i]*(1-h.dry[i]);c.lerp(blushTint,wet*.015);c.lerp(soapColor,h.soap[i]*(1-h.rinsed[i])*(.065-.035*h.clean[i]));colors.setXYZ(i,c.r,c.g,c.b);}colors.needsUpdate=true;updatePending(h);const n=h.mesh.geometry.attributes.normal;for(let k=0;k<h.effectSamples.length;k++){const i=h.effectSamples[k];const amount=h.soap[i]*(1-h.rinsed[i]);if(amount<=.04)continue;const pos=new T.Vector3().fromBufferAttribute(p,i),norm=new T.Vector3().fromBufferAttribute(n,i);dummy.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),norm);const tangent=new T.Vector3(0,1,0).cross(norm).normalize();if(tangent.lengthSq()<.1)tangent.set(1,0,0);const across=new T.Vector3().crossVectors(norm,tangent);const radius=(.045+(k%4)*.010)*amount*(.72+.62*h.clean[i]);for(let lobe=0;lobe<3;lobe++){dummy.position.copy(pos).addScaledVector(norm,.042);if(lobe)dummy.position.addScaledVector(tangent,(lobe===1?1:-1)*radius*.66).addScaledVector(across,radius*.35);dummy.scale.setScalar(radius*(lobe?.66:1));dummy.updateMatrix();h.foam.setMatrixAt(h.foam.count++,dummy.matrix);}h.foamRadiusMax=Math.max(h.foamRadiusMax||0,radius);}const wetness=h.film.geometry.attributes.wetness;for(let i=0;i<wetness.count;i++)wetness.setX(i,h.wet[i]*(1-h.dry[i]));wetness.needsUpdate=true;h.foam.instanceMatrix.needsUpdate=true;}
// Surface-bound, translucent flow ribbons, not blue particles stuck to the skin.
// Reference-driven wet sheen: transparent domes, broken reflection patches and runnels.
// These optical cues live on the water film, leaving the warm matte skin unchanged.
function makeWaterFilmMaterial(side=0){return new T.ShaderMaterial({uniforms:{time:pendingPulse,variation:{value:side*19.37+4.13}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,vertexShader:`attribute float wetness;
varying float vWet; varying vec3 vFlow; varying vec3 vLocal; varying vec3 vLocalNormal; varying vec3 vWorldNormal;
void main(){vWet=wetness;vLocal=position;vLocalNormal=normal;vec4 world=modelMatrix*vec4(position+normal*.007,1.0);vFlow=world.xyz;vWorldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*world;}`,
fragmentShader:`uniform float time; uniform float variation; varying float vWet; varying vec3 vFlow; varying vec3 vLocal; varying vec3 vLocalNormal; varying vec3 vWorldNormal;
float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);}
vec3 beadLayer(vec2 uv,float scale,float density,vec3 N,vec3 H,vec3 T,vec3 B,float seedOffset){
vec2 grid=uv/scale+vec2(variation+seedOffset,seedOffset*.71),cell=floor(grid);float seed=hash21(cell);
vec2 center=vec2(.19+.62*hash21(cell+3.7),.19+.62*hash21(cell+8.3));vec2 q=fract(grid)-center;
float rotation=(hash21(cell+9.2)-.5)*1.3;mat2 rot=mat2(cos(rotation),-sin(rotation),sin(rotation),cos(rotation));q=rot*q;
float size=.045+.235*pow(hash21(cell+1.2),1.7);vec2 radii=vec2(size,size*(.85+.85*hash21(cell+5.1)));vec2 e=q/radii;float d2=dot(e,e);
float bead=step(1.-density,seed)*(1.-smoothstep(.76,1.,d2));float dome=sqrt(max(.001,1.-min(d2,1.)));
vec2 slope=transpose(rot)*e;vec3 dropN=normalize(N*dome-T*slope.x*.65-B*slope.y*.65);
float spec=pow(max(dot(dropN,H),0.),45.+30.*hash21(cell+7.1))*bead;
vec2 g=(e-vec2(-.27,.32))/vec2(.11+.07*seed,.16+.15*hash21(cell+2.9));float glint=exp(-dot(g,g))*bead;
float rim=pow(clamp(d2,0.,1.),7.)*bead;
return vec3(bead*.022,spec*.72+glint*.50,rim*.065);}
void main(){if(vWet<.025)discard;
vec3 N=normalize(vWorldNormal),V=normalize(cameraPosition-vFlow),L=normalize(vec3(-.5,.8,.9)),H=normalize(V+L);
vec3 absN=abs(normalize(vLocalNormal));vec2 uv=absN.z>absN.x&&absN.z>absN.y?vLocal.xy:absN.x>absN.y?vLocal.zy:vLocal.xz;
vec2 warp=uv+.085*vec2(noise21(uv*5.+variation)-.5,noise21(uv*6.3+variation+15.)-.5);
vec3 T=normalize(cross(abs(N.y)>.9?vec3(0.,0.,1.):vec3(0.,1.,0.),N)),B=normalize(cross(N,T));
vec3 beads=beadLayer(warp,.28,.66,N,H,T,B,0.)+beadLayer(warp+vec2(.071,-.093),.145,.38,N,H,T,B,37.);
// Domain warping and nonperiodic masks vary length, width, gaps and curvature independently.
float distortion=noise21(warp*12.+variation)*4.;float width=12.+24.*noise21(warp*7.1+31.);
float lane=pow(1.-abs(sin(warp.x*27.+distortion+warp.y*.7)),width);
float fragments=smoothstep(.48,.72,noise21(warp*vec2(14.,24.)+vec2(variation,time*.23)));
vec2 alternate=mat2(.981,-.194,.194,.981)*warp;
float fineLane=pow(1.-abs(sin(alternate.x*43.+noise21(alternate*18.+7.)*3.)),20.);
float fineBreak=smoothstep(.59,.78,noise21(alternate*vec2(22.,35.)+vec2(variation+9.,time*.12)));
float runnel=lane*fragments*.24+fineLane*fineBreak*.13;
float reflectionPatch=noise21(warp*vec2(9.,16.)+variation);
float sheetSpec=pow(max(dot(N,H),0.),30.)*(.10+.20*reflectionPatch)*smoothstep(.27,.76,reflectionPatch);
float alpha=vWet*clamp(.010+sheetSpec+beads.x+beads.y+beads.z+runnel,0.,.85);
gl_FragColor=vec4(vec3(1.0,.985,.96),alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});}
function configureCamera(){
 const story=(state?.phase==='intro'||state?.phase==='approaching'||state?.phase==='complete')&&!cinematicCut,gap=!story&&state?.view==='gaps';camera.fov=story?34:32;
 if(story||!hands.length){const target=new T.Vector3(0,-.2,-.5),depth=Math.max(7.5,6.5/camera.aspect)/(2*Math.tan(17*Math.PI/180));camera.position.set(0,.1,target.z+depth);camera.lookAt(target);}
 else{const distance=Math.max(8.8,7.0/(2*Math.tan(16*Math.PI/180)*camera.aspect));camera.position.set(0,.50,distance+.30);camera.lookAt(0,-.25,.30);}
 camera.updateProjectionMatrix();document.querySelector('.play').classList.toggle('gap-closeup',gap);
}
function reset(){celebrationClock=0;document.querySelector('.play').classList.remove('celebration-mode');gestureDemo.hide();introClock=0;cinematicCut=false;introVoiceStep=0;introLastTime=0;$('story-fade').style.opacity='0';$('story-caption').hidden=true;$('skip-intro').hidden=true;document.querySelector('.play').classList.add('story-mode');voice.stop();handsToRepaint.clear();rotationHelpAt=Infinity;brushedSinceGuide=false;announcedTurns.clear();drag=null;waterOn=false;rotating=false;angle=tilt=0;state={phase:'intro',tool:'water',wet:false,soaped:false,rinsed:false,dry:[false,false],view:'palm',cleanAnnounced:false,stageIndex:0};for(const h of hands){for(const field of fields)h[field].fill(0);paintHand(h);}turn();$('intro').hidden=false;$('finish').hidden=true;hint('一起洗洗小手');ui();}
function turn(){if(document.querySelector('.hand-region'))document.querySelector('.hand-region').textContent=({palm:'伸出小手 · 看看手心',back:'翻过小手 · 看看手背',gaps:'张开手指 · 看看指缝',free:'转转小手 · 找找遗漏'})[state.view]||'看看我的小手';guideTime=-Infinity;for(const h of hands){poseWrist(h,tilt,angle);paintHand(h);}scene.updateMatrixWorld(true);configureCamera();$('angle').value=Math.round(angle*180/Math.PI);if($('tilt'))$('tilt').value=Math.round(tilt*180/Math.PI);document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.view==='palm'&&Math.abs(angle)<.05&&Math.abs(tilt)<.05)||(b.dataset.view==='back'&&Math.abs(Math.abs(angle)-Math.PI)<.05&&Math.abs(tilt)<.05)||(b.dataset.view==='gaps'&&state.view==='gaps'))));}
function pick(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);scene.updateMatrixWorld(true);return ray.intersectObjects(hands.map(h=>h.mesh),false)[0];}
function adjacency(g){const p=g.attributes.position,links=Array.from({length:p.count},()=>new Map()),idx=g.index.array;for(let i=0;i<idx.length;i+=3){for(const [a,b] of [[idx[i],idx[i+1]],[idx[i+1],idx[i+2]],[idx[i+2],idx[i]]]){const d=new T.Vector3().fromBufferAttribute(p,a).distanceTo(new T.Vector3().fromBufferAttribute(p,b));links[a].set(b,d);links[b].set(a,d);}}return links;}
function brushArea(h,hit){const p=h.mesh.geometry.attributes.position,local=h.mesh.worldToLocal(hit.point.clone()),dist=new Map(),queue=[];for(const i of [hit.face.a,hit.face.b,hit.face.c]){const d=new T.Vector3().fromBufferAttribute(p,i).distanceTo(local);dist.set(i,d);queue.push(i);}for(let k=0;k<queue.length;k++){const i=queue[k],d=dist.get(i);if(d>BRUSH)continue;for(const [j,length] of h.links[i]){const next=d+length;if(next<=BRUSH&&next<(dist.get(j)??Infinity)){dist.set(j,next);queue.push(j);}}}return dist;}
function applyBrush(hit,amount){if(!hit||state.phase!=='playing'||state.tool!==STAGE_TOOLS[state.stageIndex]||drag&&drag.stage!==state.stageIndex)return;const h=hands.find(h=>h.mesh===hit.object);brushPoint.copy(hit.point);contactNormal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);const field=fields[state.stageIndex];let changed=false;waterOn=state.tool==='water';for(const [i,d] of brushArea(h,hit)){if(!h.required[i]||h[field][i]>=COMPLETE)continue;const a=amount*T.MathUtils.clamp((BRUSH-d)/.10,0,1);if(a<=0)continue;if(state.tool==='water'){h.wet[i]=Math.min(1,h.wet[i]+a);h.dry[i]=0;if(state.stageIndex===3)h.rinsed[i]=Math.min(1,h.rinsed[i]+a);}else if(state.tool==='soap'){if(h.wet[i]<.05)continue;h.soap[i]=Math.min(1,h.soap[i]+a);h.rinsed[i]=0;}else if(state.tool==='rub'){if(h.soap[i]<.05||h.rinsed[i]>.85)continue;h.clean[i]=Math.min(1,h.clean[i]+a);}else if(state.tool==='towel'){if(h.rinsed[i]<.85)continue;h.dry[i]=Math.min(1,h.dry[i]+a);}if(h[field][i]>=COMPLETE)h[field][i]=1;changed=true;}if(changed){handsToRepaint.add(h);guideTime=-Infinity;brushedSinceGuide=true;refreshState();}}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{if(state.phase!=='playing'||e.button!==0)return;const hit=pick(e);canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,rotate:rotating,hit:null,stage:state.stageIndex,lastBrush:performance.now()};lastPoint=null;if(!drag.rotate){drag.hit=hit;applyBrush(hit,.45);}});
canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();const hit=pick(e);updateToolCursor(e);if(toolCursor.hidden)canvas.style.cursor=rotating?'grab':hit?'crosshair':'default';$('brush').hidden=rotating||!hit||state.phase!=='playing'||!!drag?.rotate;$('brush').style.left=e.clientX-r.left+'px';$('brush').style.top=e.clientY-r.top+'px';if(hit){const center=hit.point.clone().project(camera),edge=hit.point.clone().add(new T.Vector3(BRUSH,0,0)).project(camera);const size=Math.abs(edge.x-center.x)*r.width;$('brush').style.width=$('brush').style.height=size+'px';}if(!drag)return;if(drag.rotate){angle+=(e.clientX-drag.x)*.012;angle=Math.atan2(Math.sin(angle),Math.cos(angle));tilt+=(e.clientY-drag.y)*.010;tilt=T.MathUtils.clamp(tilt,-Math.PI*75/180,Math.PI*75/180);turn();}else{drag.hit=hit;if(hit&&(!lastPoint||lastPoint.distanceTo(hit.point)>.02)){applyBrush(hit,.40);drag.lastBrush=performance.now();lastPoint=hit.point.clone();}if(!hit)waterOn=false;}drag.x=e.clientX;drag.y=e.clientY;});
function stop(){drag=null;lastPoint=null;waterOn=false;$('brush').hidden=true;}canvas.addEventListener('pointerup',()=>{flushHold();stop();});for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,stop);canvas.addEventListener('pointerenter',updateToolCursor);canvas.addEventListener('pointerleave',()=>{hideToolCursor();if(!drag)$('brush').hidden=true;});window.addEventListener('blur',hideToolCursor);document.addEventListener('visibilitychange',()=>{if(document.hidden)hideToolCursor();});window.addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(state.phase==='approaching')voice.el.pause();else voice.stop();}else if(state.phase==='approaching'){introLastTime=performance.now();const playing=voice.el.play();if(playing?.catch)playing.catch(()=>{});}});
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{if(b.disabled)return;stop();rotating=false;state.tool=b.dataset.tool;hint({water:allClean()?'冲掉每一面的泡泡':'打湿小手的每一面',soap:'每一面都抹上肥皂',rub:'搓搓深色的地方',towel:'擦干小手的每一面'}[state.tool],state.tool==='water'?(allClean()?'step_rinse':'step_wet'):'step_'+state.tool.replace('towel','dry'));ui();});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{stop();state.view=b.dataset.view;angle=state.view==='back'?Math.PI:0;tilt=state.view==='gaps'?1.15:0;brushedSinceGuide=false;turn();
if(state.phase==='playing'){
const stage=state.stageIndex, region=state.view, key=fields[stage];
if(hands.every(h=>remaining(h,key,region).length===0)){
hint(turnMessages[stage]+'，转一转看看吧','turn_'+key);
}else{
hint(viewLabels[region]+'：'+viewActions[stage],'view_'+key+'_'+region);
}
}});
$('rotate').onclick=()=>{
  stop();
  brushedSinceGuide=false;
  rotating=!rotating;
  rotationHelpAt=rotating ? performance.now()+ROTATION_HELP_DELAY : Infinity;
  if(rotating){state.view='free';turn();}
  ui();
};
$('angle').oninput=e=>{if(!rotating)return;stop();angle=Number(e.target.value)*Math.PI/180;turn();};
const tiltLabel=document.createElement('label');tiltLabel.className='tilt-control';tiltLabel.innerHTML='↕ <input id="tilt" type="range" min="-75" max="75" value="0" aria-label="上下转动小手">';document.querySelector('.views').append(tiltLabel);$('tilt').oninput=e=>{if(!rotating)return;stop();tilt=T.MathUtils.clamp(Number(e.target.value),-75,75)*Math.PI/180;turn();};$('angle').setAttribute('aria-label','左右转动小手');
$('restart').onclick=reset;$('again').onclick=reset;$('start').onclick=()=>{if(!loaded||state.phase!=='intro')return;introClock=0;introVoiceStep=0;introLastTime=performance.now();state.phase='approaching';$('intro').hidden=true;$('skip-intro').hidden=false;$('story-caption').hidden=false;$('story-caption').textContent='你好呀，我是小沐。我们一起把小手洗干净吧！';voice.play('intro_walk',{force:true});ui();};$('voice-toggle').onclick=()=>{voice.toggleMuted();$('voice-toggle').textContent=voice.muted?'♫':'♪';$('voice-toggle').setAttribute('aria-pressed',String(!voice.muted));};$('voice-replay').onclick=()=>{voice.replay();$('voice-toggle').textContent='♪';$('voice-toggle').setAttribute('aria-pressed','true');};
new ResizeObserver(()=>{camera.aspect=host.clientWidth/host.clientHeight;configureCamera();renderer.setSize(host.clientWidth,host.clientHeight,false);}).observe(host);
async function load(){const {default:data}=await import('./models/wash-assets.js?v=20261209d');for(let side=0;side<2;side++){const group=new T.Group();group.position.set(side?1.25:-1.25,.05,0);group.scale.set(side?1:-1,1,1);scene.add(group);const d=data.find(d=>d.name==='child_hand'),g=geometry(d);g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(d.position.length),3));g.setAttribute('pending',new T.Float32BufferAttribute(new Float32Array(d.position.length/3),1));g.setAttribute('dirt',new T.Float32BufferAttribute(new Float32Array(d.position.length/3),1));const mesh=new T.Mesh(g,makeHandMaterial(side));group.add(mesh);const count=g.attributes.position.count,effectSamples=[];for(let i=0;i<count;i+=80)effectSamples.push(i);const foam=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshPhysicalMaterial({color:0xffffff,roughness:.32,transparent:true,opacity:.94}),effectSamples.length*3);foam.frustumCulled=false;group.add(foam);const filmGeometry=g.clone();filmGeometry.setAttribute('wetness',new T.Float32BufferAttribute(new Float32Array(count),1));const film=new T.Mesh(filmGeometry,makeWaterFilmMaterial(side));film.renderOrder=1;film.raycast=()=>{};group.add(film);const required=requiredMask(g.attributes.position.array),kinds=[];for(let i=0;i<count;i++){const nz=g.attributes.normal.getZ(i);kinds.push(nz>.45?'palm':nz<-.45?'back':'gaps');}const cuff=new T.Mesh(new T.CylinderGeometry(.37,.35,.20,40),new T.MeshStandardMaterial({color:0x368fee,roughness:.8}));cuff.position.y=-1.15;cuff.visible=false;group.add(cuff);
const h={group,mesh,film,foam,effectSamples,required,kinds,detail:d.detail||[],links:adjacency(g)};for(const field of fields)h[field]=new Float32Array(count);h.bacteriaSamples=[];for(let i=0;i<count;i+=130)h.bacteriaSamples.push(i);h.bacteria=new T.InstancedMesh(new T.CapsuleGeometry(.012,.025,4,8),new T.MeshStandardMaterial({color:0x35c875,roughness:.32,metalness:.02,emissive:0x0f6b3a,emissiveIntensity:.22}),h.bacteriaSamples.length);h.bacteria.frustumCulled=false;const germColors=[new T.Color('#2fbd6d'),new T.Color('#62d786'),new T.Color('#159d5e')];h.bacteriaSamples.forEach((_,k)=>h.bacteria.setColorAt(k,germColors[k%germColors.length]));h.bacteria.instanceColor.needsUpdate=true;h.germShine=new T.InstancedMesh(new T.SphereGeometry(.012,8,6),new T.MeshBasicMaterial({color:0xf2ffe4,transparent:true,opacity:.88,depthWrite:false}),h.bacteriaSamples.length);h.germShine.frustumCulled=false;group.add(h.bacteria,h.germShine);addHandLandmarks(h);hands.push(h);}for(const d of data.filter(()=>false)){const model=new T.Mesh(geometry(d),new T.MeshBasicMaterial({color:d.name.includes('sensor')?0x35558e:0x79c9dc,toneMapped:false}));model.name=d.name;model.position.x=-2.3;model.userData.washingFixture=true;scene.add(model);}loaded=true;reset();}
window.spatialProbe=Object.freeze({visuals:()=>({camera:{position:camera.position.toArray(),view:state.view,tipDirection:new T.Vector3(0,1,0).applyEuler(hands[0]?.group.rotation||new T.Euler()).toArray()},hands:hands.map(h=>({material:h.mesh.material.type,foamRadiusMax:h.foamRadiusMax||0,bubbleInstances:h.foam.count,dropletInstances:0,effectAnchors:h.effectSamples.length,dirtyVertices:Array.from(h.mesh.geometry.attributes.dirt.array).filter(v=>v>.01).length,wetFilmVertices:Array.from(h.film.geometry.attributes.wetness.array).filter(v=>v>.08).length,required:h.required.reduce((a,b)=>a+b,0),pending:h.mesh.geometry.attributes.pending.array.reduce((a,b)=>a+b,0)})),faucet:{position:nozzleSource.toArray(),end:previousSpout.toArray(),visible:flexSpout.visible,nozzleVisible:flexNozzle.visible,staticVisible:!!scene.getObjectByName('faucet_arch')?.visible}}),snapshot:()=>({...state,loaded,angle,tilt,coverage:hands.map(cleanliness),stage:state.stageIndex<5?fields[state.stageIndex]:'complete',remaining:hands.map(h=>Object.fromEntries(fields.map(k=>[k,remaining(h,k).length]))),surfaceCoverage:hands.map(h=>Object.fromEntries(fields.map(k=>[k,ratio(h,k)]))),water_running:waterOn}),samples:()=>{scene.updateMatrixWorld(true);return hands.flatMap((h,side)=>{const p=h.mesh.geometry.attributes.position,n=h.mesh.geometry.attributes.normal;return Array.from({length:p.count},(_,i)=>{const pos=new T.Vector3().fromBufferAttribute(p,i),world=h.mesh.localToWorld(pos.clone()),v=world.clone().project(camera),norm=new T.Vector3().fromBufferAttribute(n,i).transformDirection(h.mesh.matrixWorld);return {side,i,required:!!h.required[i],kind:h.kinds[i],...Object.fromEntries(fields.map(k=>[k,h[k][i]])),skinColor:{r:h.mesh.geometry.attributes.color.getX(i),g:h.mesh.geometry.attributes.color.getY(i),b:h.mesh.geometry.attributes.color.getZ(i)},local:{x:pos.x,y:pos.y,z:pos.z},x:(v.x+1)/2,y:(1-v.y)/2,facing:norm.dot(camera.position.clone().sub(world).normalize())};}).filter(v=>v.required&&v.facing>.4&&v.x>0&&v.x<1&&v.y>0&&v.y<1);});},rig:()=>hands.map(h=>inspectWrist(h)),nails:()=>hands.map(h=>h.nailDiagnostics),connections:()=>forearms.inspect(),station:()=>station.inspect(),character:()=>({...child.inspect(),visible:!cinematicCut,introClock,celebrationClock,cinematicCut,actualHandsVisible:hands.every(h=>h.group.visible)}),renderer:()=>({type:'WebGLRenderer',revision:T.REVISION})});
load().catch(e=>{$('load-error').hidden=false;$('load-error').textContent=e.message;$('start').disabled=true;console.error(e);});
function findGuideTarget(key,region=null){
  const meshes=hands.map(hand=>hand.mesh);
  for(const hand of hands){
    const {position,normal}=hand.mesh.geometry.attributes;
    for(const i of remaining(hand,key,region)){
      const point=hand.mesh.localToWorld(new T.Vector3().fromBufferAttribute(position,i));
      const facing=new T.Vector3().fromBufferAttribute(normal,i).transformDirection(hand.mesh.matrixWorld);
      const towardCamera=camera.position.clone().sub(point).normalize();
      if(facing.dot(towardCamera)<.35)continue;
      const projected=point.clone().project(camera);
      if(Math.abs(projected.x)>.97||Math.abs(projected.y)>.95)continue;
      ray.set(camera.position,towardCamera.negate());
      const first=ray.intersectObjects(meshes,false)[0];
      if(first&&first.point.distanceTo(point)<=.035)return {point,normal:facing};
    }
  }
  return null;
}

function aimAtRemaining(){
  const key=fields[state.stageIndex];
  const previous={view:state.view,angle,tilt};
  const poses=[
    ['palm',0,0],['back',Math.PI,0],['gaps',0,1.15],
    ['free',0,-1.15],['free',Math.PI,1.15],['free',Math.PI,-1.15],
    ['free',Math.PI/2,0],['free',-Math.PI/2,0],
  ];
  for(const [view,yaw,pitch] of poses){
    if(view!=='free'&&view===previous.view)continue;
    state.view=view;angle=yaw;tilt=pitch;turn();
    if(findGuideTarget(key,view==='free'?null:view))return true;
  }

  // Use the surface normal to bring a small leftover patch toward the camera.
  for(const hand of hands){
    const normal=hand.mesh.geometry.attributes.normal;
    for(const i of remaining(hand,key).slice(0,8)){
      const x=normal.getX(i)*hand.group.scale.x,y=normal.getY(i),z=normal.getZ(i);
      state.view='free';
      tilt=T.MathUtils.clamp(Math.atan2(y,z),-Math.PI*75/180,Math.PI*75/180);
      angle=-Math.atan2(x,Math.hypot(y,z));
      turn();
      if(findGuideTarget(key))return true;
    }
  }
  state.view=previous.view;angle=previous.angle;tilt=previous.tilt;turn();
  return false;
}

function helpWithRotation(time){
  if(!rotating||state.phase!=='playing'||drag||time<rotationHelpAt||document.hidden)return;
  rotationHelpAt=time+ROTATION_HELP_DELAY;
  if(findGuideTarget(fields[state.stageIndex])||!aimAtRemaining())return;

  rotating=false;
  rotationHelpAt=Infinity;
  const stage=state.stageIndex;
  hint('找到啦，继续处理绿圈标出的地方', 'step_'+['wet','soap','rub','rinse','dry'][stage]);
  ui();
}

function updateTarget(time){target.visible=false;const active=state.phase==='playing'&&!rotating;
if(!active){$('rotate').classList.remove('needs-turn');return;}
if(drag)return;
if(time-guideTime>180){guideTime=time;guidePoint=guideNormal=null;scene.updateMatrixWorld(true);const key=fields[state.stageIndex];
const next=findGuideTarget(key);
if(next){guidePoint=next.point;guideNormal=next.normal;}
const region=state.view;
const regionDone=region in viewLabels&&hands.every(h=>remaining(h,key,region).length===0);
$('rotate').classList.toggle('needs-turn',regionDone||!guidePoint);
if(brushedSinceGuide&&regionDone&&!announcedTurns.has(region)){
announcedTurns.add(region);
hint(turnMessages[state.stageIndex]+'，转一转看看吧','turn_'+key);
}
brushedSinceGuide=false;
document.querySelectorAll('[data-view]').forEach(button=>{const missing=hands.some(h=>remaining(h,key,button.dataset.view).length>0),labels={palm:'看看手心',back:'看看手背',gaps:'看看指缝'};button.classList.toggle('region-done',!missing);button.setAttribute('aria-label',labels[button.dataset.view]+(missing?'，还有没洗到的地方':'，这面已完成'));});}
if(guidePoint){target.position.copy(guidePoint).addScaledVector(guideNormal,.02);target.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),guideNormal);target.scale.setScalar(1+.08*Math.sin(time*.003));target.visible=true;}}
function flushHold(){if(!drag||drag.rotate||!drag.hit)return;const elapsed=(performance.now()-drag.lastBrush)/1000;if(elapsed>.04){applyBrush(drag.hit,Math.min(.8,elapsed*2.4));drag.lastBrush=performance.now();}}
function startCelebration(){
 celebrationClock=0;cinematicCut=false;stop();hideToolCursor();gestureDemo.hide();$('finish').hidden=true;$('skip-intro').hidden=true;$('story-fade').style.opacity='0';$('story-caption').hidden=false;$('story-caption').textContent='看！我的小手洗干净啦！';document.querySelector('.play').classList.add('celebration-mode');configureCamera();
}
function enterWashing(){cinematicCut=true;state.phase='playing';voice.stop();child.hide();for(const h of hands)h.group.visible=true;$('story-caption').hidden=true;$('skip-intro').hidden=true;$('story-fade').style.opacity='0';document.querySelector('.play').classList.remove('story-mode');configureCamera();hint('打湿每一面，翻过来也洗洗','step_wet');ui();}
$('skip-intro').onclick=()=>{if(state.phase==='approaching')enterWashing();};
function tickStory(dt,time){
 if(state.phase==='complete'){
  if(!document.hidden)celebrationClock+=dt;child.celebrate(reduceMotion?0:celebrationClock);for(const hand of hands)hand.group.visible=false;
  const showResult=celebrationClock>=(reduceMotion?1:4.4);$('finish').hidden=!showResult;$('story-caption').hidden=showResult;
  if(celebrationClock>2.3)$('story-caption').textContent='手心、手背和指缝，都照顾到啦！';return;
 }

 if(state.phase==='approaching'&&!document.hidden){introClock+=Math.max(0,(time-introLastTime)/1000);introLastTime=time;if(introClock>=7.1&&introVoiceStep===0){introVoiceStep=1;voice.play('intro_reach',{force:true});$('story-caption').textContent='伸出小手，看看手心，再翻翻手背。准备好，我们开始啦！';}
  const fade=T.MathUtils.clamp((introClock-13.25)/.65,0,1);$('story-fade').style.opacity=String(introClock<13.9?fade:Math.max(0,1-(introClock-13.9)/.7));
  if(introClock>=13.9&&!cinematicCut){cinematicCut=true;configureCamera();}
  if(introClock>=INTRO_SECONDS){enterWashing();return;}
 }
 const story=state.phase==='intro'||state.phase==='approaching';
 if(story&&!cinematicCut){const p=state.phase==='intro'?0:introClock/INTRO_SECONDS;child.animate(reduceMotion?Math.max(.48,p):p,reduceMotion?0:time);}else child.hide();
 if(document.hidden)introLastTime=time;for(const h of hands)h.group.visible=cinematicCut;
}
let previousFrame=0;function frame(time){const dt=Math.min(.25,(time-previousFrame)/1000);previousFrame=time;pendingPulse.value=time*.001;flushHold();for(const hand of handsToRepaint)paintHand(hand);handsToRepaint.clear();tickStory(dt,time);helpWithRotation(time);updateTarget(time);animateBacteria(time);animateWater(time,dt);scene.updateMatrixWorld(true);forearms.update(hands,cinematicCut);for(const object of [sink,drain,flexSpout,flexNozzle,...scene.children.filter(o=>o.userData.washingFixture)])object.visible=cinematicCut&&!['faucet_arch','aerator'].includes(object.name);renderer.render(scene,camera);requestAnimationFrame(frame);}reset();requestAnimationFrame(frame);
