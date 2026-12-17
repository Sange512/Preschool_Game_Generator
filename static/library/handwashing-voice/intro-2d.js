import {STYLE} from './visual-style.js';
// Original SVG character. Shoulder, elbow and wrist paths share the same endpoints.
export function createStoryChild(stage){
 const host=document.createElement('div');host.id='story-child-2d';host.setAttribute('aria-hidden','true');
 const hand='M-12 8 L-23-6 L-29-35 Q-32-45-25-46 Q-19-47-18-38 L-15-25 L-17-60 Q-18-71-11-72 Q-4-73-3-62 L0-32 L-1-76 Q-1-86 6-85 Q13-85 13-75 L14-32 L17-63 Q18-73 25-71 Q32-70 30-59 L27-20 L37-31 Q44-38 49-32 Q54-27 48-20 L34 0 Q28 10 16 12 L13 21 L-10 21 Z';
 host.innerHTML=`<svg viewBox="0 0 420 640" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="kid-skin" cx=".35" cy=".28" r=".9"><stop stop-color="#ffd7a6"/><stop offset=".65" stop-color="#ffbf86"/><stop offset="1" stop-color="#eda36e"/></radialGradient><linearGradient id="kid-shirt" x2=".8" y2="1"><stop stop-color="#57afff"/><stop offset="1" stop-color="#2883dc"/></linearGradient><linearGradient id="kid-shorts" x2=".6" y2="1"><stop stop-color="#ffdf75"/><stop offset="1" stop-color="#ffba38"/></linearGradient></defs><g stroke="none" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
 <ellipse cx="210" cy="598" rx="92" ry="13" fill="#4d75a4" opacity=".15" stroke="none"/>
 <g id="kid-body">
 <g id="kid-leg-left"><path d="M178 402L172 527" stroke-width="35" stroke="#41415f"/><path d="M178 402L172 527" stroke-width="26" stroke="#ffc68f"/><path d="M157 510L187 510L186 553L157 553Z" fill="#fff8e7"/><path d="M157 545Q174 538 188 549L195 574Q172 593 137 583Q129 568 144 558Z" fill="#ef635b"/><path d="M139 579Q164 587 191 574" stroke="#fff8e7" stroke-width="9"/></g>
 <g id="kid-leg-right"><path d="M242 402L248 527" stroke-width="35" stroke="#41415f"/><path d="M242 402L248 527" stroke-width="26" stroke="#ffc68f"/><path d="M233 510L263 510L263 553L234 553Z" fill="#fff8e7"/><path d="M232 549Q246 538 263 545L276 558Q291 568 283 583Q248 593 225 574Z" fill="#ef635b"/><path d="M229 574Q256 587 281 579" stroke="#fff8e7" stroke-width="9"/></g>
 <path d="M154 367Q210 354 266 367L286 445Q249 460 210 456Q170 460 134 445Z" fill="#ffbb3e"/>
 <path d="M169 390L158 441M194 392L190 447M226 392L230 447M251 390L262 441" fill="none" stroke="#ffe797" stroke-width="4" opacity=".65"/>
 <g id="kid-arm-left"><path class="arm-edge" fill="none" stroke-width="44"/><path class="arm-shirt" fill="none" stroke="#368fee" stroke-width="34"/><path class="forearm-edge" fill="none" stroke-width="31"/><path class="forearm-skin" fill="none" stroke="#ffc68f" stroke-width="23"/><g class="kid-hand"><path d="${hand}" fill="#ffc68f" stroke-width="4"/><path d="M-9-12Q6-5 20-13M0-24Q8-14 7-3" fill="none" stroke="#d88f62" stroke-width="2.5"/></g></g>
 <g id="kid-arm-right"><path class="arm-edge" fill="none" stroke-width="44"/><path class="arm-shirt" fill="none" stroke="#368fee" stroke-width="34"/><path class="forearm-edge" fill="none" stroke-width="31"/><path class="forearm-skin" fill="none" stroke="#ffc68f" stroke-width="23"/><g class="kid-hand"><path d="${hand}" fill="#ffc68f" stroke-width="4"/><path d="M-9-12Q6-5 20-13M0-24Q8-14 7-3" fill="none" stroke="#d88f62" stroke-width="2.5"/></g></g>
 <path d="M180 231L179 258Q211 281 241 258L239 231" fill="#ffc68f"/>
 <path d="M178 252Q210 271 242 252L276 273L266 381Q211 399 154 381L144 273Z" fill="#368fee"/>
 <path d="M181 254Q210 278 240 254" fill="none" stroke="#fff7dc" stroke-width="10"/>
 <path d="M211 298L220 317L240 319L225 333L228 354L210 344L192 354L195 333L180 319L201 317Z" fill="#ffdc58" stroke-width="3"/>
 <g id="kid-head"><g id="girl-tail-left"><path d="M135 126Q96 108 90 145Q85 175 102 202Q112 222 98 237Q139 230 142 194Q143 170 131 151Z" fill="#533d42"/><path d="M109 145Q100 173 117 199" fill="none" stroke="#826057" stroke-width="5" opacity=".55"/></g><g id="girl-tail-right"><path d="M285 126Q324 108 330 145Q335 175 318 202Q308 222 322 237Q281 230 278 194Q277 170 289 151Z" fill="#533d42"/><path d="M311 145Q320 173 303 199" fill="none" stroke="#826057" stroke-width="5" opacity=".55"/></g><path d="M132 149Q109 139 111 165Q111 184 134 182M286 149Q309 139 307 165Q307 184 284 182" fill="#ffc68f"/>
 <path d="M131 122Q132 58 210 58Q289 58 289 125L284 181Q280 239 211 246Q140 239 135 184Z" fill="#ffc68f"/>
 <path d="M130 151Q111 116 129 87Q145 54 179 54Q218 31 256 59Q294 71 296 112L285 149L273 109Q243 119 216 85Q191 124 145 121L139 151Z" fill="#533d42"/>
 <rect x="120" y="128" width="21" height="13" rx="6" fill="#ef635b" transform="rotate(-13 130 135)"/><rect x="279" y="128" width="21" height="13" rx="6" fill="#ef635b" transform="rotate(13 290 135)"/>
 <path d="M254 88Q245 69 259 68Q267 65 273 79Q291 72 293 85Q296 100 276 99Q267 115 258 105Q252 100 254 88Z" fill="#ffbb3e"/><circle cx="271" cy="88" r="6" fill="#ef635b"/>
 <path d="M151 88Q162 73 180 73" stroke="#826057" fill="none" stroke-width="7"/>
 <path d="M157 147Q171 138 182 145M238 145Q251 138 263 147" fill="none" stroke-width="4"/>
 <ellipse cx="174" cy="167" rx="7" ry="10" fill="#41415f" stroke="none"/><ellipse cx="246" cy="167" rx="7" ry="10" fill="#41415f" stroke="none"/>
 <circle cx="176" cy="164" r="2" fill="white" stroke="none"/><circle cx="248" cy="164" r="2" fill="white" stroke="none"/>
 <ellipse cx="153" cy="193" rx="15" ry="8" fill="#f68b7c" stroke="none"/><ellipse cx="267" cy="193" rx="15" ry="8" fill="#f68b7c" stroke="none"/>
 <path d="M208 173L204 187L214 188" fill="none" stroke="#db9667" stroke-width="3"/>
 <path d="M188 204Q209 225 233 203Q217 237 200 222Z" fill="#cc665f" stroke-width="3"/><path d="M193 206Q212 217 229 206" stroke="#fff8e7" stroke-width="5" fill="none"/></g></g></g></svg>`;
 // Filled silhouettes, with internal facial/teaching lines only.
 host.querySelectorAll('[stroke="#41415f"],.arm-edge,.forearm-edge').forEach(node=>node.setAttribute('stroke','none'));
 const colours={'#ffc68f':STYLE.skin,'#368fee':STYLE.blue,'#ffbb3e':STYLE.yellow,'#ef635b':STYLE.coral};
 for(const node of host.querySelectorAll('[fill],[stroke]'))for(const attr of ['fill','stroke']){const colour=colours[node.getAttribute(attr)];if(colour)node.setAttribute(attr,colour);}
 for(const node of host.querySelectorAll('[fill]')){const f=node.getAttribute('fill');if(f===STYLE.skin)node.setAttribute('fill','url(#kid-skin)');if(f===STYLE.blue)node.setAttribute('fill','url(#kid-shirt)');if(f===STYLE.yellow)node.setAttribute('fill','url(#kid-shorts)');}
 const brows=host.querySelector('#kid-head path[d^="M157 147"]');if(brows)brows.setAttribute('stroke',STYLE.hair);
 // Reaching arms belong in front of the shirt, not behind the torso silhouette.
 const headLayer=host.querySelector('#kid-head');for(const id of ['kid-arm-left','kid-arm-right'])headLayer.parentNode.insertBefore(host.querySelector('#'+id),headLayer);
 const sparkles=document.createElementNS('http://www.w3.org/2000/svg','g');sparkles.id='clean-hand-sparkles';sparkles.innerHTML='<path d="M85 224l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" fill="#ffca4b"/><path d="M335 224l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" fill="#ffca4b"/><path d="M111 168l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#f46d61"/><path d="M309 168l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#49bead"/>';host.querySelector('svg').append(sparkles);sparkles.style.display='none';
 stage.append(host);let info={renderer:'svg2d',scale:.35,progress:0,pose:'standing'};
 const smooth=t=>t*t*(3-2*t),clamp=t=>Math.max(0,Math.min(1,t));
 return {animate(progress,time){host.hidden=false;sparkles.style.display='none';const walk=clamp(progress/.48),ease=smooth(walk),reach=smooth(clamp((progress-.48)/.36)),walking=walk<1;
  const extend=smooth(clamp((progress-.78)/.14));
  const stride=walking?Math.sin(time*.009):0,bob=walking?Math.abs(Math.sin(time*.009))*4:0;
  const scale=.35+.60*ease+.65*extend;host.style.transform=`translate(calc(-50% + ${stride*3}px),${-110*(1-ease)-bob+120*extend}px) scale(${scale})`;
  for(const [side,id] of [[-1,'left'],[1,'right']]){
   const x=v=>210+side*v,shoulder=[x(65),281],elbow=[x(75+30*reach+25*extend),343+25*extend],wrist=[x(78+20*reach+40*extend),405-115*reach+190*extend+side*stride*9*(1-reach)];
   const arm=host.querySelector('#kid-arm-'+id),upper=`M${shoulder} Q${x(79)} ${305+reach*9} ${elbow}`,lower=`M${elbow} Q${x(83+27*reach)} ${(elbow[1]+wrist[1])/2} ${wrist}`;
   arm.querySelector('.arm-edge').setAttribute('d',upper);arm.querySelector('.arm-shirt').setAttribute('d',upper);arm.querySelector('.forearm-edge').setAttribute('d',lower);arm.querySelector('.forearm-skin').setAttribute('d',lower);
   arm.querySelector('.forearm-skin').setAttribute('stroke-width',23+12*extend);
   arm.querySelector('.kid-hand').setAttribute('transform',`translate(${wrist}) rotate(${(1-reach)*180}) scale(${(side<0?1:-1)*(.63+extend)} ${.63+extend})`);
   host.querySelector('#kid-leg-'+id).setAttribute('transform',`rotate(${side*stride*7} ${x(32)} 405) translate(0 ${Math.max(0,side*stride)*-7})`);
  }
  host.querySelector('#kid-head').setAttribute('transform',`rotate(${walking?stride*.8:Math.sin(time*.001)*.6} 210 240) translate(210 240) scale(1.08) translate(-210 -240)`);
  host.querySelector('#girl-tail-left').setAttribute('transform',`rotate(${stride*4} 130 135)`);host.querySelector('#girl-tail-right').setAttribute('transform',`rotate(${-stride*4} 290 135)`);
  info={renderer:'svg2d',scale,progress,extension:extend,pose:reach>0?'reaching':walking?'walking':'standing'};
 },celebrate(elapsed){
  this.animate(.76,elapsed*1000);const arrive=smooth(clamp(elapsed/.8)),wave=Math.sin(elapsed*2.6);
  host.style.transform=`translate(-50%,${-10+Math.sin(elapsed*1.6)*2}px) scale(${.88+.07*arrive})`;
  for(const [side,id] of [[-1,'left'],[1,'right']]){const x=v=>210+side*v,arm=host.querySelector('#kid-arm-'+id),wrist=[x(145),267+side*wave*3],upper=`M${x(65)} 281 Q${x(94)} 303 ${x(105)} 333`,lower=`M${x(105)} 333 Q${x(132)} 308 ${wrist}`;
   arm.querySelector('.arm-edge').setAttribute('d',upper);arm.querySelector('.arm-shirt').setAttribute('d',upper);arm.querySelector('.forearm-edge').setAttribute('d',lower);arm.querySelector('.forearm-skin').setAttribute('d',lower);
   arm.querySelector('.kid-hand').setAttribute('transform',`translate(${wrist}) rotate(${side*(5+wave*5)}) scale(${side<0?.92:-.92} .92)`);
  }
  sparkles.style.display='block';sparkles.style.opacity=String(.60+.40*(.5+.5*Math.sin(elapsed*3)));info={renderer:'svg2d',pose:'celebrating',elapsed,cleanHands:true};
 },hide(){host.hidden=true;},inspect:()=>info};
}
