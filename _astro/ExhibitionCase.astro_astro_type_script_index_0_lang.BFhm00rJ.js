var e=window.matchMedia(`(prefers-reduced-motion: reduce)`);function t(t){let n=t.querySelector(`.nv-disassembly`),r=n?.querySelector(`video`);if(!n||!r)return;let i=matchMedia(`(max-width: 860px)`),a=()=>{let t=new AbortController,{signal:o}=t,s=()=>{t.abort(),r.pause(),a()};i.addEventListener(`change`,s,{signal:o}),e.addEventListener(`change`,s,{signal:o});let c=()=>r.duration-1/60,l=()=>{r.currentTime=c()};if(r.controls=!1,e.matches){l();return}if(i.matches){r.muted=!0,r.currentTime=0;let e=!0,t=new IntersectionObserver(([t])=>{t.boundingClientRect.top>=innerHeight?(e=!0,r.pause(),r.currentTime=0):e&&t.intersectionRatio>=.45&&(e=!1,r.play().catch(()=>{!o.aborted&&!e&&(r.controls=!0)}))},{threshold:[0,.45]});t.observe(r),o.addEventListener(`abort`,()=>t.disconnect());return}let u=0,d=()=>{!r.seeking&&Math.abs(r.currentTime-u)>1/90&&(r.currentTime=u)},f=()=>{let e=n.getBoundingClientRect(),t=Math.max(1,e.height-r.parentElement.offsetHeight);u=Math.max(0,Math.min(1,(72-e.top)/(t*.88)))*c(),d()};r.addEventListener(`seeked`,d,{signal:o}),window.addEventListener(`scroll`,f,{signal:o,passive:!0}),window.addEventListener(`resize`,f,{signal:o}),f()};r.readyState>=1?a():r.addEventListener(`loadedmetadata`,a,{once:!0})}function n(e){let t=e.querySelector(`[data-sig-anatomy]`);if(!t)return;let n=Array.from(t.querySelectorAll(`[data-anat-btn]`)),r=Array.from(t.querySelectorAll(`[data-anat-part]`)),i=Array.from(t.querySelectorAll(`[data-anat-beam]`)),a=e=>{n.forEach(t=>{let n=t.dataset.anatBtn===e;t.classList.toggle(`is-active`,n),t.setAttribute(`aria-selected`,String(n))}),r.forEach(t=>t.classList.toggle(`is-on`,t.dataset.anatPart===e)),i.forEach(t=>t.classList.toggle(`is-on`,t.dataset.anatBeam===e))};n.forEach(e=>{let t=e.dataset.anatBtn||`face`;e.addEventListener(`click`,()=>a(t)),e.addEventListener(`pointerenter`,e=>{e.pointerType===`mouse`&&a(t)})})}var r=`#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`,i=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uOriginal;
uniform sampler2D uShadowFloor;
uniform sampler2D uLayerAmbient;
uniform sampler2D uLayerFront;
uniform sampler2D uLayerLeft;
uniform sampler2D uLayerRight;
uniform sampler2D uLayerRim;
uniform sampler2D uLayerPrism;
uniform sampler2D uLayerBlinds;
uniform float uAmbientWeight;
uniform float uFrontWeight;
uniform float uLeftWeight;
uniform float uRightWeight;
uniform float uRimWeight;
uniform float uPrismWeight;
uniform float uBlindsWeight;
uniform vec3 uKeyTint;
uniform vec3 uFillTint;
uniform vec3 uRimTint;
uniform vec3 uBlindsTint;
uniform float uMistGlow;
uniform float uSplitPos;
uniform int uShowOriginal;

vec3 srgbToLinear(vec3 c) {
  vec3 lo = c / 12.92;
  vec3 hi = pow((c + 0.055) / 1.055, vec3(2.4));
  return mix(hi, lo, lessThanEqual(c, vec3(0.04045)));
}
vec3 linearToSrgb(vec3 c) {
  c = max(c, vec3(0.0));
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return mix(hi, lo, lessThanEqual(c, vec3(0.0031308)));
}
vec3 softKneeRollOff(vec3 x) {
  const float knee = 0.80;
  vec3 over = max(x - knee, vec3(0.0));
  vec3 compressed = knee + (1.0 - knee) * (over / (over + (1.0 - knee)));
  return mix(x, compressed, step(vec3(knee), x));
}
void main() {
  vec3 origSrgb = texture(uOriginal, vUv).rgb;
  if (uShowOriginal == 1) {
    fragColor = vec4(origSrgb, 1.0);
    return;
  }
  vec3 shadowFloor = srgbToLinear(texture(uShadowFloor, vUv).rgb);
  vec3 lAmbient = srgbToLinear(texture(uLayerAmbient, vUv).rgb);
  vec3 lFront = srgbToLinear(texture(uLayerFront, vUv).rgb);
  vec3 lLeft = srgbToLinear(texture(uLayerLeft, vUv).rgb);
  vec3 lRight = srgbToLinear(texture(uLayerRight, vUv).rgb);
  vec3 lRim = srgbToLinear(texture(uLayerRim, vUv).rgb);
  vec3 lPrism = srgbToLinear(texture(uLayerPrism, vUv).rgb);
  vec3 lBlinds = srgbToLinear(texture(uLayerBlinds, vUv).rgb);
  vec3 lightContrib =
      lFront * uFrontWeight * uKeyTint
    + lLeft * uLeftWeight * uKeyTint
    + lRight * uRightWeight * uFillTint
    + lBlinds * uBlindsWeight * uBlindsTint
    + lRim * uRimWeight * uRimTint
    + lPrism * uPrismWeight;
  if (uMistGlow > 0.001) {
    float lum = dot(lightContrib, vec3(0.2126, 0.7152, 0.0722));
    float hl = smoothstep(0.42, 0.95, lum);
    lightContrib += lightContrib * hl * uMistGlow * 0.24;
  }
  vec3 finalLin = shadowFloor + lAmbient * uAmbientWeight + lightContrib;
  vec3 afterSrgb = linearToSrgb(softKneeRollOff(finalLin));
  vec3 outColor = (uSplitPos > 0.01 && vUv.x < uSplitPos) ? origSrgb : afterSrgb;
  fragColor = vec4(outColor, 1.0);
}`,a={default:{ambient:.95,front:0,left:0,right:0,rim:0,prism:0,blinds:0,mist:0,keyTint:[1,1,1],fillTint:[1,1,1],rimTint:[1,1,1],blindsTint:[1.14,.96,.76],original:!0},front:{ambient:.1,front:1.04,left:0,right:0,rim:0,prism:0,blinds:0,mist:.24,keyTint:[1,1,1],fillTint:[1,1,1],rimTint:[1,1,1],blindsTint:[1.14,.96,.76]},butterfly:{ambient:.05,front:.78,left:.42,right:.26,rim:.82,prism:0,blinds:0,mist:.16,keyTint:[1.03,.99,.94],fillTint:[.95,.99,1.05],rimTint:[1.04,1.02,.98],blindsTint:[1.14,.96,.76]},blinds:{ambient:.04,front:.08,left:0,right:0,rim:.12,prism:0,blinds:1.06,mist:.18,keyTint:[1.12,.96,.78],fillTint:[1,1,1],rimTint:[1.1,.96,.8],blindsTint:[1.15,.95,.74]},prism:{ambient:.82,front:.18,left:0,right:0,rim:.15,prism:1.12,blinds:0,mist:.3,keyTint:[1,1,1],fillTint:[1,1,1],rimTint:[1,1,1],blindsTint:[1,1,1]}};function o(t){let n=t.querySelector(`[data-sig-lighting-lab]`);if(!n)return;let o=n.querySelector(`[data-ll-canvas]`),s=n.querySelector(`[data-ll-frame]`),c=n.querySelector(`[data-ll-divider]`),l=Array.from(n.querySelectorAll(`[data-ll-preset]`));if(!o)return;let u=`default`,d=a.default,f=0,p={ambient:.95,front:0,left:0,right:0,rim:0,prism:0,blinds:0,mist:0,keyTint:[1,1,1],fillTint:[1,1,1],rimTint:[1,1,1],blindsTint:[1.14,.96,.76]},m=e=>{let t=a[e];t&&(u=e,d=t,l.forEach(t=>t.classList.toggle(`is-active`,t.dataset.llPreset===e)))};if(l.forEach(e=>{e.addEventListener(`click`,()=>{m(e.dataset.llPreset||`default`)})}),`IntersectionObserver`in window&&l.length>0){let e=new IntersectionObserver(e=>{let t=e.filter(e=>e.isIntersecting).sort((e,t)=>Math.abs(e.boundingClientRect.top-window.innerHeight*.42)-Math.abs(t.boundingClientRect.top-window.innerHeight*.42))[0];if(!t)return;let n=t.target.dataset.llPreset;n&&n!==u&&m(n)},{rootMargin:`-32% 0px -42% 0px`,threshold:.2});l.forEach(t=>e.observe(t))}s&&(s.addEventListener(`pointermove`,e=>{if(e.pointerType!==`mouse`||u==="default")return;let t=s.getBoundingClientRect();f=Math.max(.06,Math.min(.94,(e.clientX-t.left)/t.width)),c&&(c.hidden=!1,c.style.left=`${(f*100).toFixed(2)}%`)}),s.addEventListener(`pointerleave`,()=>{f=0,c&&(c.hidden=!0)}));let h=o.getContext(`webgl2`,{antialias:!1,preserveDrawingBuffer:!1});if(!h)return;let g=(e,t)=>{let n=h.createShader(e);return n?(h.shaderSource(n,t),h.compileShader(n),h.getShaderParameter(n,h.COMPILE_STATUS)?n:null):null},_=g(h.VERTEX_SHADER,r),v=g(h.FRAGMENT_SHADER,i);if(!_||!v)return;let y=h.createProgram();if(!y||(h.attachShader(y,_),h.attachShader(y,v),h.linkProgram(y),!h.getProgramParameter(y,h.LINK_STATUS)))return;h.useProgram(y);let b=[[`uOriginal`,`/images/lighting-lab/original.webp`],[`uShadowFloor`,`/images/lighting-lab/shadow_floor.webp`],[`uLayerAmbient`,`/images/lighting-lab/layer_ambient.webp`],[`uLayerFront`,`/images/lighting-lab/layer_front.webp`],[`uLayerLeft`,`/images/lighting-lab/layer_left.webp`],[`uLayerRight`,`/images/lighting-lab/layer_right.webp`],[`uLayerRim`,`/images/lighting-lab/layer_rim.webp`],[`uLayerPrism`,`/images/lighting-lab/layer_prism.webp`],[`uLayerBlinds`,`/images/lighting-lab/layer_blinds.webp`]],x={};[`uAmbientWeight`,`uFrontWeight`,`uLeftWeight`,`uRightWeight`,`uRimWeight`,`uPrismWeight`,`uBlindsWeight`,`uKeyTint`,`uFillTint`,`uRimTint`,`uBlindsTint`,`uMistGlow`,`uSplitPos`,`uShowOriginal`].forEach(e=>{x[e]=h.getUniformLocation(y,e)});let S=e=>new Promise((t,n)=>{let r=new Image;r.onload=()=>t(r),r.onerror=n,r.src=e}),C=!1,w=!0,T=(e,t,n)=>e+(t-e)*n,E=()=>{if(!C||!w)return;let t=e.matches?1:.14;p.ambient=T(p.ambient,d.ambient,t),p.front=T(p.front,d.front,t),p.left=T(p.left,d.left,t),p.right=T(p.right,d.right,t),p.rim=T(p.rim,d.rim,t),p.prism=T(p.prism,d.prism,t),p.blinds=T(p.blinds,d.blinds,t),p.mist=T(p.mist,d.mist,t);for(let e=0;e<3;e++)p.keyTint[e]=T(p.keyTint[e],d.keyTint[e],t),p.fillTint[e]=T(p.fillTint[e],d.fillTint[e],t),p.rimTint[e]=T(p.rimTint[e],d.rimTint[e],t),p.blindsTint[e]=T(p.blindsTint[e],d.blindsTint[e],t);h.viewport(0,0,o.width,o.height),h.uniform1f(x.uAmbientWeight,p.ambient),h.uniform1f(x.uFrontWeight,p.front),h.uniform1f(x.uLeftWeight,p.left),h.uniform1f(x.uRightWeight,p.right),h.uniform1f(x.uRimWeight,p.rim),h.uniform1f(x.uPrismWeight,p.prism),h.uniform1f(x.uBlindsWeight,p.blinds),h.uniform3fv(x.uKeyTint,p.keyTint),h.uniform3fv(x.uFillTint,p.fillTint),h.uniform3fv(x.uRimTint,p.rimTint),h.uniform3fv(x.uBlindsTint,p.blindsTint),h.uniform1f(x.uMistGlow,p.mist),h.uniform1f(x.uSplitPos,f),h.uniform1i(x.uShowOriginal,d.original&&p.front<.02&&p.blinds<.02&&p.prism<.02?1:0),h.drawArrays(h.TRIANGLES,0,3),requestAnimationFrame(E)};Promise.all(b.map(([,e])=>S(e))).then(e=>{h.pixelStorei(h.UNPACK_FLIP_Y_WEBGL,!0),e.forEach((e,t)=>{let n=h.createTexture();h.activeTexture(h.TEXTURE0+t),h.bindTexture(h.TEXTURE_2D,n),h.texParameteri(h.TEXTURE_2D,h.TEXTURE_WRAP_S,h.CLAMP_TO_EDGE),h.texParameteri(h.TEXTURE_2D,h.TEXTURE_WRAP_T,h.CLAMP_TO_EDGE),h.texParameteri(h.TEXTURE_2D,h.TEXTURE_MIN_FILTER,h.LINEAR),h.texParameteri(h.TEXTURE_2D,h.TEXTURE_MAG_FILTER,h.LINEAR),h.texImage2D(h.TEXTURE_2D,0,h.RGBA,h.RGBA,h.UNSIGNED_BYTE,e),h.uniform1i(h.getUniformLocation(y,b[t][0]),t)}),C=!0,o.classList.add(`is-ready`),requestAnimationFrame(E)}).catch(()=>{}),`IntersectionObserver`in window&&new IntersectionObserver(e=>{w=!!e[0]?.isIntersecting,w&&C&&requestAnimationFrame(E)},{threshold:.05}).observe(n)}function s(t){let n=t.querySelector(`[data-sig-haitang-morph]`);if(!n)return;let r=Array.from(n.querySelectorAll(`[data-morph-panel]`)),i=Array.from(n.querySelectorAll(`[data-morph-tab]`)),a=0,o=0,s=e=>{a=(e+r.length)%r.length,r.forEach((e,t)=>e.classList.toggle(`is-active`,t===a)),i.forEach((e,t)=>{e.classList.toggle(`is-active`,t===a),e.setAttribute(`aria-selected`,String(t===a))})};i.forEach((e,t)=>{e.addEventListener(`click`,()=>{s(t),o&&window.clearInterval(o)})}),e.matches||(o=window.setInterval(()=>s(a+1),3200))}function c(e){let t=e.querySelector(`[data-sig-shadowpal]`);if(!t)return;let n=Array.from(t.querySelectorAll(`[data-sp-view]`)),r=t.querySelector(`[data-sp-canvas]`),i=Array.from(t.querySelectorAll(`[data-sp-shape]`)),a=t.querySelector(`[data-sp-clear]`),o=t.querySelector(`[data-sp-jar]`),s=t.querySelector(`[data-sp-jar-status]`),c=t.querySelector(`[data-sp-buddy]`),l=t.querySelector(`[data-sp-bubble]`),u=Array.from(t.querySelectorAll(`[data-sp-act]`)),d=e=>{n.forEach((t,n)=>{let r=n===e;t.hidden=!r,t.classList.toggle(`is-active`,r)})};if(t.querySelectorAll(`[data-sp-next]`).forEach(e=>{e.addEventListener(`click`,()=>d(Number(e.dataset.spNext||0)))}),r){let e=r.getContext(`2d`),t=`deer`,n=!1,o=t=>{e&&(e.clearRect(0,0,r.width,r.height),e.fillStyle=`#fbf6eb`,e.fillRect(0,0,r.width,r.height),e.save(),e.fillStyle=`rgba(43, 44, 48, 0.14)`,e.beginPath(),t===`deer`?(e.ellipse(320,210,74,52,0,0,Math.PI*2),e.ellipse(320,128,34,42,0,0,Math.PI*2),e.moveTo(298,96),e.lineTo(272,48),e.lineTo(286,46),e.lineTo(308,92),e.moveTo(342,96),e.lineTo(368,48),e.lineTo(354,46),e.lineTo(332,92)):t===`bear`?(e.arc(320,175,78,0,Math.PI*2),e.arc(260,112,26,0,Math.PI*2),e.arc(380,112,26,0,Math.PI*2)):(e.ellipse(258,152,68,52,-.35,0,Math.PI*2),e.ellipse(382,152,68,52,.35,0,Math.PI*2),e.ellipse(276,224,48,34,.25,0,Math.PI*2),e.ellipse(364,224,48,34,-.25,0,Math.PI*2),e.ellipse(320,178,12,68,0,0,Math.PI*2)),e.fill(),e.restore())},s=e=>{let t=r.getBoundingClientRect();return{x:(e.clientX-t.left)/t.width*r.width,y:(e.clientY-t.top)/t.height*r.height}};r.addEventListener(`pointerdown`,t=>{if(!e)return;n=!0,r.setPointerCapture(t.pointerId);let i=s(t);e.beginPath(),e.moveTo(i.x,i.y),e.strokeStyle=`#2b2c30`,e.lineWidth=6,e.lineCap=`round`,e.lineJoin=`round`}),r.addEventListener(`pointermove`,t=>{if(!n||!e)return;let r=s(t);e.lineTo(r.x,r.y),e.stroke()}),r.addEventListener(`pointerup`,()=>{n=!1}),i.forEach(e=>{e.addEventListener(`click`,()=>{t=e.dataset.spShape||`deer`,i.forEach(t=>t.classList.toggle(`is-on`,t===e)),o(t)})}),a?.addEventListener(`click`,()=>o(t)),o(t)}let f=0;o?.addEventListener(`click`,()=>{f+=1,o.classList.remove(`is-shake`),o.offsetWidth,o.classList.add(`is-shake`),s&&(s.textContent=f>=2?`星光已集满，伙伴醒来啦`:`再点一下收集更多星光`),f>=2&&window.setTimeout(()=>d(2),520)});let p={wave:`你好呀`,spin:`好开心！`,flower:`送你一朵花`,dance:`一起跳吧`};u.forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.spAct||`wave`;u.forEach(t=>t.classList.toggle(`is-on`,t===e)),c&&(c.setAttribute(`data-action`,`idle`),c.offsetWidth,c.setAttribute(`data-action`,t)),l&&(l.textContent=p[t]||`你好呀`)})})}function l(e){t(e),n(e),o(e),s(e),c(e)}var u=document.querySelector(`[data-pw-case]`);if(u){let e=u.querySelector(`[data-case-header]`),t=u.querySelector(`[data-case-sticky-bar]`),n=t?.querySelector(`.nv-sticky-back`);e&&t&&`IntersectionObserver`in window&&new IntersectionObserver(e=>{let r=e[0];if(!r)return;let i=!r.isIntersecting&&r.boundingClientRect.bottom<80;t.classList.toggle(`is-visible`,i),t.setAttribute(`aria-hidden`,String(!i)),n&&(n.tabIndex=i?0:-1)},{threshold:0,rootMargin:`-64px 0px 0px 0px`}).observe(e);let r=u.querySelector(`[data-rail-stage]`),i=u.querySelector(`[data-rail-title]`),a=u.querySelector(`[data-rail-lead]`),o=Array.from(u.querySelectorAll(`[data-rail-dot]`)),s=Array.from(u.querySelectorAll(`[data-stream-chapter]`)),c=u.querySelector(`[data-rail-label]`),d=matchMedia(`(prefers-reduced-motion: reduce)`),f=0;if(r){let e=new IntersectionObserver(([t])=>{t.isIntersecting&&(r.classList.add(`is-entering`),e.disconnect())});e.observe(r)}let p=0,m=e=>{if(e===f||e<0||e>=s.length)return;f=e;let t=s[e],n=t.dataset.chapterTitle||``,l=t.dataset.chapterLead||``;if(o.forEach((t,n)=>{t.classList.toggle(`is-active`,n===e),n===e?t.setAttribute(`aria-current`,`step`):t.removeAttribute(`aria-current`)}),!r||!i)return;let u=()=>{p=0,c&&(c.textContent=t.dataset.chapterLabel||``),i.replaceChildren(...n.split(`
`).map(e=>{let t=document.createElement(`span`),n=document.createElement(`span`);return n.textContent=e,t.append(n),t})),a&&(a.textContent=l,a.hidden=!l),r.classList.remove(`is-swapping`),r.classList.remove(`is-entering`),r.offsetWidth,r.classList.add(`is-entering`)};if(p||d.matches){window.clearTimeout(p),u();return}r.classList.remove(`is-entering`),r.classList.add(`is-swapping`),p=window.setTimeout(u,90)};if(o.forEach((e,t)=>{e.addEventListener(`click`,()=>{let e=s[t];e&&e.scrollIntoView({behavior:d.matches?`instant`:`smooth`,block:`start`})})}),s.length>0){let e=0,t=()=>{e=0;let t=Math.min(220,window.innerHeight*.28),n=0;for(let e=0;e<s.length&&s[e].getBoundingClientRect().top<=t;e+=1)n=e;m(n)},n=()=>{e||=window.requestAnimationFrame(t)};window.addEventListener(`scroll`,n,{passive:!0}),window.addEventListener(`resize`,n,{passive:!0}),t()}let h=u.querySelector(`[data-pw-lightbox]`),g=h?.querySelector(`.nv-lightbox-stage`),_=h?.querySelector(`[data-lightbox-img]`),v=h?.querySelector(`[data-lightbox-caption]`),y=h?.querySelector(`[data-lightbox-close]`);if(h&&_){let e=null,t=()=>{g?.removeAttribute(`data-loading`)};_.addEventListener(`load`,t),_.addEventListener(`error`,t);let n=()=>{h.close(),document.documentElement.style.overflow=``,e?.focus({preventScroll:!0})};u.querySelectorAll(`[data-lightbox-open]`).forEach(n=>{n.addEventListener(`click`,()=>{let r=n.dataset.src;r&&(e=n,_.getAttribute(`src`)===r&&_.complete&&_.naturalWidth>0||g?.setAttribute(`data-loading`,`true`),_.src=r,_.alt=n.dataset.alt||``,v&&(v.textContent=n.dataset.caption||``),document.documentElement.style.overflow=`hidden`,h.showModal(),_.complete&&_.naturalWidth>0&&t())})}),y?.addEventListener(`click`,n),h.addEventListener(`click`,e=>{e.target===h&&n()}),h.addEventListener(`cancel`,()=>{document.documentElement.style.overflow=``})}l(u)}