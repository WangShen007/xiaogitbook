'use strict';
const coverCache=Object.assign(Object.create(null),lsRead('paper.cardcovers.3')||{}),coverLive=new Set(),coverCooldown=new Map();
const uncovered=new Set(),coverTTL=7*dayMs,coverMissingTTL=1*dayMs;
let coverObserver=null,coverWake=null,coverFallbackPane=null,coverTimer=0,coverBackoff=0,coverNextStart=0;const coverParallel=2;
const NETWORK_OR_LIMIT=/网络|限流|超时|timeout|network|rate limit|403|429|Bad Gateway|failed to fetch/i;
function coverSource(p){const seed=imageSeed[p.full];if(seed&&seed.file&&!seed.excluded)return {src:seed.file,url:seed.url,alt:p.full+' 项目截图或原图',label:seed.label||'项目配图',fit:seed.fit||'cover'};
 const live=coverCache[p.full];if(live&&live.url&&safePic(live.url,live.url))return {src:live.url,url:live.url,alt:live.alt||p.full+' README 配图',label:live.label||'项目配图',fit:live.fit||'cover'};
 return null;}
function cardArt(p){
 const item=coverSource(p),fallback=coverLive.has(p.full)?'正在寻找项目原图':coverCache[p.full]?.none?'README 暂无可展示配图':'暂未找到项目配图';
 const value=rt.page==='rank'&&L.rank[rt.period]&&L.rank[rt.period].growth?L.rank[rt.period].growth[p.full]||'—':num(p.stars);
 return '<div class="art card-visual '+(item?'has-art':'no-art')+'" data-cover-key="'+h(p.full)+'">'+
  (item?'<img src="'+h(item.src)+'" decoding="async" loading="lazy" class="cardshot fit-'+(item.fit==='contain'?'contain':'cover')+'" alt="'+h(item.alt)+'" referrerpolicy="no-referrer" data-photo-url="'+h(item.url)+'"><span class="shot-label">'+h(item.label)+'</span>':'<span class="shot-missing">'+ic('folder',17)+'<span>'+fallback+'</span></span>')+((p.stars==null&&rt.page!=='rank')?'':'<span class="stars">★ '+h(value)+'</span>')+'</div>';}
function stampCover(p){const cardEl=flow.pane&&flow.pane.isConnected?flow.byId.get(p.full.toLowerCase()):null;
const nodes=cardEl?[cardEl.querySelector('[data-cover-key]')]:[...((!flow.pane||!flow.pane.isConnected)&&document.querySelectorAll('[data-cover-key]')||[])].filter(e=>e.dataset.coverKey===p.full);
for(const el of nodes){if(!el)continue;const entry=coverSource(p);if(entry&&el.querySelector('img')?.getAttribute('src')===entry.src)continue;
if(!entry){const txt=el.querySelector('.shot-missing>span');if(txt)txt.textContent=coverLive.has(p.full)?'正在寻找项目原图':coverCache[p.full]?.none?'README 暂无可展示配图':'暂未找到项目配图';continue;}
const t=document.createElement('template');t.innerHTML=cardArt(p);const n=t.content.firstElementChild;el.className=n.className;el.replaceChildren(...Array.from(n.childNodes));}}
document.addEventListener('load',e=>{const im=e.target;if(im?.classList?.contains('cardshot'))im.classList.add('pic-ready')},true);
function saveCardCovers(){const out={};Object.keys(coverCache).sort((a,b)=>coverCache[b].at-coverCache[a].at).slice(0,320).forEach(k=>out[k]=coverCache[k]);lsWrite('paper.cardcovers.3',out);}
function candidateCovers(full,story){
 const exactRepoHost=(url)=>{try{return new URL(url).hostname.toLowerCase()}catch(_){return ''}};
 const demo=/screenshot|screen[-_ .]?shot|screen[-_ .]?capture|scrnshot|\/screens\/|(?:^|[\/ ._-])screen[0-9]+|(?:^|[\/ ._-])(?:demo|preview|showcase|interface|gallery|dashboard|editor|home-screen|hero|ui|running)(?:[\/ ._-]|$)|截图|界面|效果图|操作演示|运行效果/i;
 const explainer=/diagram|architecture|visualization|visualisation|workflow|example|overview|illustration|plot|chart|graph|架构|说明图|示意|流程|示例/i;
 const junk=/\b(?:logo|logos|wordmark|logotype|badge|badges|avatar|icons?|favicon|sponsor|discord|donate|mastodon|opengraph|open[-_ ]?graph|social[-_ ]?(?:preview|card|image)|newsletter|contributors|license|workflow[-_ ]?status|patreon|screencast-widget)\b|open-graph|\.(?:svg|gif|mp4|mov|webm)(?:\?|$)|(?:mp4|gif|video)\s+(?:preview|demo)/i;
 return story.pics.map((x,i)=>{if(imageSeed[full]?.excluded&&imageSeed[full].url===x.url)return null;let a=(x.alt||'')+' '+decodeSafe(x.url);if(junk.test(a)||/banner|poster|header[-_]logo/i.test(a)||exactRepoHost(x.url)==='opengraph.githubassets.com')return null;
 const screenshot=demo.test(a),diagram=explainer.test(a),score=(screenshot?30:diagram?18:5)+(x.score||0)-i*.2;
 return Object.assign({},x,{label:screenshot?'项目截图':diagram?'项目说明图':'项目配图',score});}).filter(Boolean).sort((a,b)=>b.score-a.score).slice(0,4);}
function decodeSafe(x){try{return decodeURI(x)}catch(_){return x}}
function probeCover(candidate){return new Promise(resolve=>{const i=new Image(),done=v=>{clearTimeout(w);i.onload=i.onerror=null;resolve(v);},w=setTimeout(()=>{i.removeAttribute('src');done(null)},4600);i.referrerPolicy='no-referrer';i.onload=()=>{const w=i.naturalWidth,h=i.naturalHeight,r=w/h;const ok=w>=300&&h>=160&&r>.38&&r<4.0;done(ok?Object.assign({},candidate,{fit:r>2.1||r<1.16||candidate.label==='项目说明图'?'contain':'cover'}):null);};i.onerror=()=>done(null); i.src=candidate.url;});}
function coverEligible(full){
 if(!parseRepo(full)||(imageSeed[full]&&!imageSeed[full].excluded)||uncovered.has(full)||coverLive.has(full)||coverCooldown.get(full)>Date.now())return false;
 const was=coverCache[full];return !was||Date.now()-was.at>(was.none?coverMissingTTL:coverTTL);
}
async function findCardCover(full){
 const p=get(full);if(!p||!coverEligible(full))return;
 coverLive.add(full);stampCover(p);const before=coverCache[full];
 try{
  const memo=readers[full];
  let story=memo&&Date.now()-memo.at<coverMissingTTL?memo:articleSeed[full]?extractStory(full,articleSeed[full]):null;
  if(!story){
   const source=await request('cover',JSON.stringify({full,branch:p.branch||'HEAD'}));
   if(source?.body){story=extractStory(full,source);readers[full]=story;}
   else if(source?.missing){uncovered.add(full);coverCache[full]={at:Date.now(),none:true};saveCardCovers();return;}
   else throw Error('暂未取得 README');
  }
  const options=candidateCovers(full,story);
  let found=null;
  for(let j=0;j<options.length;j++){
   if(rt.page!=='feed'&&!watchCardsRoot())break;
   found=await probeCover(options[j]); if(found)break;
  }
  if(found){coverCache[full]={at:Date.now(),url:found.url,label:found.label,alt:found.alt,fit:found.fit};saveCardCovers();}
  else if(!options.length){uncovered.add(full);if(!before?.url){coverCache[full]={at:Date.now(),none:true};saveCardCovers();}}
  else coverCooldown.set(full,Date.now()+30*60e3);
 } catch(e){
  coverCooldown.set(full,Date.now()+5*60e3);
  if(NETWORK_OR_LIMIT.test(err(e)))coverBackoff=Date.now()+45000;
 } finally{
  coverLive.delete(full);stampCover(p);queueCoverWork();
 }
}
function watchCardsRoot(){return rt.page==='feed'?flow.pane:document.querySelector('#app .scroll:not(.paper-ghost)');}
function queueCoverWork(delay=55){if(coverTimer)return;coverTimer=setTimeout(()=>{coverTimer=0;pumpCovers()},delay);}
function pumpCovers(){
 if(!window.Pocket||document.hidden||navigator.onLine===false||coverLive.size>=coverParallel)return;
 let pane=watchCardsRoot();if(!pane||!pane.querySelector('.grid'))return;
 const now=Date.now();
 if(coverBackoff>now){queueCoverWork(coverBackoff-now+200);return;}
 if(coverNextStart>now){queueCoverWork(coverNextStart-now);return;}
 const r=pane.getBoundingClientRect(),nearby=(coverObserver?[...visibleCovers]:[...pane.querySelectorAll('.card[data-v]')]).map(el=>({full:el.dataset.v,r:el.getBoundingClientRect()}))
  .filter(x=>x.r.bottom>=r.top-110&&x.r.top<r.bottom+230&&x.r.height>0&&coverEligible(x.full))
  .sort((a,b)=>Math.max(a.r.top-r.top,0)-Math.max(b.r.top-r.top,0));
 if(nearby.length){coverNextStart=Date.now()+500;findCardCover(nearby[0].full);if(coverLive.size<coverParallel&&nearby.length>1)queueCoverWork(515);}
}
function watchCardCovers(){
 visibleCovers.clear();
 if(coverObserver)coverObserver.disconnect();coverObserver=null;
 if(coverFallbackPane)coverFallbackPane.removeEventListener('scroll',scrollCover, false);coverFallbackPane=null;
 if(coverWake){clearTimeout(coverWake);coverWake=null;}
 const pane=watchCardsRoot();if(!pane||!pane.querySelector('.grid'))return;
 if(window.IntersectionObserver){coverObserver=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)visibleCovers.add(e.target);else visibleCovers.delete(e.target)}queueCoverWork()},{root:pane,rootMargin:'110px 0px 230px 0px'});
  pane.querySelectorAll('.card[data-v]').forEach(e=>coverObserver.observe(e));
 }else{coverFallbackPane=pane;pane.addEventListener('scroll',scrollCover,{passive:true});}
 queueCoverWork();
}
function scrollCover(){queueCoverWork();}
window.addEventListener('online',()=>{coverBackoff=0;coverCooldown.clear();clearTimeout(coverTimer);coverTimer=0;queueCoverWork()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueCoverWork()});
document.addEventListener('error',e=>{
 const im=e.target,holder=im&&im.closest&&im.closest('[data-cover-key]');
 if(!holder||!im.classList.contains('cardshot'))return;
 const full=holder.dataset.coverKey;
 if(im.getAttribute('src')===coverCache[full]?.url){delete coverCache[full];saveCardCovers();}
 if(!imageSeed[full])coverCooldown.set(full,Date.now()+30*60e3);
 const mark=holder.querySelector('.shot-label');if(mark)mark.remove();im.remove();holder.classList.replace('has-art','no-art');
 const note=document.createElement('span');note.className='shot-missing';note.textContent='项目原图暂不可用';holder.prepend(note);},true);
