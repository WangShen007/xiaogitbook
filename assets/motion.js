'use strict';
// The list keeps the same scroll container, cards and decoded images while paging.
const flow={pane:null,stream:null,ids:new Set(),order:[],byId:new Map(),job:0,serial:0,added:0,last:null,lastState:'',closeTimer:0,observer:null,hits:new Set()};
const lowMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
function syncMotion(){document.documentElement.classList.toggle('quiet-motion',lowMotion.matches||localStorage.getItem('paper.quiet.motion')==='1')}
syncMotion();if(lowMotion.addEventListener)lowMotion.addEventListener('change',syncMotion);
function flowStatus(s,tail){
 const limit=/限流/.test(s.msg||''),busy=s.busy||s.painting;
 let mode=busy?'busy':s.msg?'error':s.past?'end':'ready';
 const e=tail.querySelector('.flow-tailbox'),button=tail.querySelector('button'),title=tail.querySelector('.flow-title'),sub=tail.querySelector('.flow-sub');
 const hasMore=backups().length>s.localN;
 if(!e)return;
 e.dataset.mode=mode;tail.setAttribute('aria-busy',String(!!busy));
 title.textContent=busy?(s.refreshing?'正在刷新项目':'正在接下一页'):s.msg?(limit?'GitHub 暂时限流':'暂时连不上 GitHub'):s.past?'已到这一轮末尾':'继续翻阅';
 sub.textContent=busy?'保留当前位置，项目到了就接上':s.msg?(hasMore?'已保留列表，可先浏览离线缓存':'已保留列表，请稍后再试'):s.past?'下拉刷新，查看新项目':'再往下滑，自动加载下一批';
 button.textContent=busy?'加载中':s.msg?(limit&&s.cool>Date.now()&&hasMore?'浏览缓存':'重试'):'下一页';
 button.disabled=!!busy||!!s.past&&!s.msg;
 const top=flow.pane.querySelector('.liveline');if(top){top.children[1].textContent=statusLine(s);top.classList.toggle('working',!!busy);top.lastElementChild.disabled=!!busy;}
 flow.pane.dataset.phase=mode;
}
function flowTail(){return '<div id="feedTail" aria-live="polite"><div class="flow-tailbox" data-mode="ready"><div class="flow-icon" aria-hidden="true"><i></i><i></i><i></i></div><div class="flow-tailcopy"><b class="flow-title">继续翻阅</b><small class="flow-sub">再往下滑，自动加载下一批</small></div>'+b('morefeed','下一页','flow-more')+'</div><div class="flow-rule" aria-hidden="true"><i></i></div></div>';}
function feedback(s){
 if(!active(s)||flow.pane!==document.getElementById('streamPane'))return;
 const tail=flow.pane&&flow.pane.querySelector('#feedTail');if(tail)flowStatus(s,tail);
}
function flowNewGrid(pane){let g=pane.querySelector('.grid');if(g)return g;const em=pane.querySelector('.empty');if(em)em.remove();g=document.createElement('div');g.className='grid';g.innerHTML='<div class="col"></div><div class="col"></div>';pane.insertBefore(g,pane.querySelector('#feedTail'));return g}
function mountFlow(){
 const pane=document.querySelector('#streamPane');flow.job++;flow.pane=pane;flow.byId=new Map();flow.order=[];flow.ids=new Set();if(!pane)return;
 const s=getStream();s.painting=false;flow.stream=s;const cols=pane.querySelectorAll('.grid>.col');if(cols.length===2){const a=Array.from(cols[0].children),b=Array.from(cols[1].children);for(let i=0;i<Math.max(a.length,b.length);i++)for(const e of [a[i],b[i]])if(e&&e.dataset.v){const id=e.dataset.v.toLowerCase();flow.ids.add(id);flow.byId.set(id,e);flow.order.push(e.dataset.v);}}
 s.drawOrder=flow.order.slice();feedback(s);
 let pullY=null,armed=false,last=0;
 pane.addEventListener('touchstart',e=>{pullY=pane.scrollTop<1?e.touches[0].clientY:null;armed=false;},{passive:true});
 pane.addEventListener('touchmove',e=>{if(pullY===null)return;const d=e.touches[0].clientY-pullY;if(d<0||pane.scrollTop>2)return;const t=performance.now();if(t-last<40)return;last=t;armed=d>=85;
 const l=pane.querySelector('.liveline');if(l&&!s.busy&&rt.tab!=='关注'){l.dataset.pull=armed?'armed':'pull';l.children[1].textContent=armed?'松手刷新':'继续下拉刷新';}},{passive:true});
 pane.addEventListener('touchend',()=>{pullY=null;const l=pane.querySelector('.liveline');if(l)delete l.dataset.pull;feedback(s)},{passive:true});
}
function initialOrder(s,ids){
 if(!s.drawOrder||!s.drawOrder.length||rt.tab==='关注')return ids;
 const known=new Set(s.drawOrder.map(k=>k.toLowerCase()));return s.drawOrder.concat(ids.filter(k=>!known.has(k.toLowerCase())));
}
function patchFlow(s,reset){
 if(!active(s))return;
 const pane=document.getElementById('streamPane');if(!pane||flow.pane!==pane){redrawFeed(s);return}
 const grid=flowNewGrid(pane),cols=grid.children,wanted=projectList(s),token=++flow.job;
 // If a reset response arrives after the reader already scrolled away, never bump them back up.
 const replace=reset&&pane.scrollTop<24,added=[];const old=flow.byId;let newFirst=null;
 if(replace){
  const next=new Set(wanted.map(x=>x.toLowerCase()));for(const [id,e] of old){if(!next.has(id)){if(coverObserver)coverObserver.unobserve(e);visibleCovers.delete(e);e.remove();old.delete(id);}}
  flow.ids=new Set();flow.order=[];flow.byId=old;
 }
 for(const k of wanted){const id=k.toLowerCase();if(!flow.ids.has(id)){flow.ids.add(id);added.push(k);}}
 let cur=0;const n0=flow.order.length,serial=++flow.serial;s.painting=!!added.length;feedback(s);
 // A small per-frame budget avoids a large parse/layout task on weaker WebViews.
 function flush(){
  if(token!==flow.job||pane!==flow.pane||!active(s)||!pane.isConnected){s.painting=false;return;}
  const start=performance.now(),frags=[document.createDocumentFragment(),document.createDocumentFragment()],batch=[];
  while(cur<added.length&&(cur===0||batch.length===0||(batch.length<8&&performance.now()-start<5))){
   const k=added[cur++],id=k.toLowerCase(),idx=flow.order.length;let el=old.get(id);
   if(!el){const t=document.createElement('template');t.innerHTML=card(get(k));el=t.content.firstElementChild;if(!el)continue;
    flow.byId.set(id,el);if(!reset){el.classList.add('arrival');el.style.setProperty('--stagger',Math.min(3,(cur-1)%8)*18+'ms');}if(!newFirst)newFirst=el;}
   flow.order.push(k);frags[idx%2].append(el);batch.push(el);
  }
  for(let j=0;j<2;j++)cols[j].append(frags[j]);
  for(const el of batch){if(coverObserver)coverObserver.observe(el);if(el.classList.contains('arrival'))armArrival(el);}
  if(cur<added.length){requestAnimationFrame(flush);return;}
  s.painting=false;s.drawOrder=flow.order.slice();flow.added=added.length;feedback(s);queueCoverWork();
  if(!reset&&added.length&&n0&&flow.pane===pane){const f=pane.querySelector('.liveline span:nth-child(2)');if(f&&!s.msg)f.textContent='已接上 '+added.length+' 个项目 · '+statusLine(s);}
 }
 flush();
}
let arrivalObserver=null;function armArrival(el){
 if(lowMotion.matches||document.documentElement.classList.contains('quiet-motion')){el.classList.remove('arrival');return;}
 if(!window.IntersectionObserver){el.classList.remove('arrival');return;}
 if(!arrivalObserver)arrivalObserver=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){e.target.classList.add('arriving');arrivalObserver.unobserve(e.target);}}},{threshold:.02});
 arrivalObserver.observe(el);
}
document.addEventListener('animationend',e=>{if(e.animationName==='paper-arrive'){e.target.classList.remove('arrival','arriving');e.target.style.removeProperty('--stagger')}});
const visibleCovers=new Set();
function renderMotion(page){
 if(arrivalObserver){arrivalObserver.disconnect();arrivalObserver=null;}
 const prior=flow.last;flow.last=page;mountFlow();
 if(prior&&prior!==page&&!document.documentElement.classList.contains('quiet-motion')){
 const surface=app.querySelector('.scroll, .welcome, .pubbox');if(surface)surface.animate?.([{opacity:.84,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:170,easing:'cubic-bezier(.2,.7,.25,1)'});
 }
}
function syncLike(id){const el=flow.byId.get(id.toLowerCase());if(!el||!el.isConnected)return false;const btn=el.querySelector('.minihe');if(!btn)return false;const yes=!!L.likes[id];btn.classList.toggle('hot',yes);btn.setAttribute('aria-pressed',String(yes));btn.innerHTML=ic('heart',15,yes)+' '+(yes?1:0);if(!document.documentElement.classList.contains('quiet-motion'))btn.querySelector('svg')?.animate?.([{transform:'scale(.85)'},{transform:'scale(1.19)',offset:.5},{transform:'scale(1)'}],{duration:230});return true;}
