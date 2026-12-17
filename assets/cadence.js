'use strict';
// Persistent chrome and short-lived compositor surfaces. No whole-app snapshot,
// layout animation or dependency on View Transitions (older Android WebViews).
const tabs=['关注','发现','最新'],dockTabs=['feed','rank','saves','mine'];
const settle='cubic-bezier(.18,.78,.22,1)',glide='cubic-bezier(.23,.8,.29,1)';
const cadence={page:'',id:'',filters:'',dock:null,feed:new Map(),motion:new Map(),marks:new WeakMap(),
 ghost:null,choice:null,task:0,mainKey:'',localRevision:0,scrollX:0,sheet:0,sheetUntil:0};
function moving(){return !document.documentElement.classList.contains('quiet-motion')}
function lerpMotion(el,from,to,options={}){
 if(!el)return null;
 stopMotion(el);
 if(!moving()||!el.animate)return null;
 const a=el.animate([from,to],Object.assign({duration:235,easing:settle},options));
 cadence.motion.set(el,a);
 const ended=()=>{if(cadence.motion.get(el)===a)cadence.motion.delete(el);};
 a.addEventListener('finish',ended,{once:true});a.addEventListener('cancel',ended,{once:true});
 return a;
}
function stopMotion(el){const a=cadence.motion.get(el);if(a){a.cancel();cadence.motion.delete(el);}}
function groupMarkup(name,inner){return '<i class="glide-mark '+name+'" aria-hidden="true"></i>'+inner}
function groupTarget(root){return root&&root.querySelector('button.sel,button.active,button.hot')}
const groupDefined=new WeakSet();
let measurement=0;
function scheduleMarks(){if(!measurement)measurement=requestAnimationFrame(()=>{measurement=0;for(const n of app.querySelectorAll('.middle,.cats,.pillnav,.filters'))drawMark(n,false)})}
function initMark(root){
 if(!root)return;
 if(!groupDefined.has(root)){
  groupDefined.add(root);
  const rail=root.querySelector('.glide-mark');
  if(!rail){const i=document.createElement('i');i.className='glide-mark';i.setAttribute('aria-hidden','true');root.prepend(i);}
  root.classList.add('has-mark');
  if(root.matches('.middle,.cats,.filters'))root.setAttribute('role','tablist');
  if(resizeGroups)resizeGroups.observe(root);
 }
 drawMark(root,false);
}
const resizeGroups=typeof ResizeObserver==='undefined'?null:new ResizeObserver(scheduleMarks);
window.addEventListener('resize',scheduleMarks);
if(document.fonts)document.fonts.ready.then(scheduleMarks);
function drawMark(root,animate=true){
 const rail=root?.querySelector('.glide-mark'),target=groupTarget(root);if(!rail||!target)return;
 const buttons=root.querySelectorAll('button');for(const b of buttons){
  if(root.matches('.pillnav')){if(b===target)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
  else if(b.dataset.a!=='channels'){b.setAttribute('role','tab');b.setAttribute('aria-selected',String(b===target));b.tabIndex=b===target?0:-1;}
 }
 const w=target.offsetWidth, x=target.offsetLeft,fill=root.matches('.cats,.filters,.pillnav');
 const width=fill?(root.matches('.cats')?Math.max(19,w-8):Math.max(19,w-10)):18;
 const end=x+(w-width)/2,tx='translateX('+end+'px) scaleX('+width+')';
 const previous=cadence.marks.get(rail);if(previous===tx)return;
 // Sample *the current interpolated transform*, not the previous destination.
 const from=previous?getComputedStyle(rail).transform:tx;
 rail.style.transform=tx;cadence.marks.set(rail,tx);
 if(animate&&previous&&from!=='none')lerpMotion(rail,{transform:from},{transform:tx},{duration:280,easing:glide});
 else stopMotion(rail);
 rail.dataset.ready='1';
}
function centerChip(root,target){
 if(!root||!target)return;
 const min=root.scrollLeft+15,max=root.scrollLeft+root.clientWidth-43,l=target.offsetLeft,r=l+target.offsetWidth;
 if(l>=min&&r<=max||root.scrollWidth<=root.clientWidth+1)return;
 const x=Math.max(0,Math.min(root.scrollWidth-root.clientWidth,l-(root.clientWidth-target.offsetWidth)/2));
 if(root.scrollTo)root.scrollTo({left:x,behavior:moving()?'smooth':'auto'});else root.scrollLeft=x;
}
function markFeed(tab,cat,reveal){
 const top=app.querySelector('.middle'),group=app.querySelector('.cats');
 for(const [root,key,cls] of [[top,tab,'sel'],[group,cat,'active']]){
  if(!root)continue;
  for(const t of root.querySelectorAll('button'))t.classList.toggle(cls,t.dataset.v===key);
  drawMark(root);
 }
 if(reveal)centerChip(group,groupTarget(group));
}
function dockIcons(el,page,animate){
 const prev=groupTarget(el),buttons=el.querySelectorAll('[data-a="tab"]');
 const names=['home','flame','bookmark','user'];
 buttons.forEach((e,i)=>{const on=e.dataset.v===page;if(e.classList.contains('hot')!==on){e.classList.toggle('hot',on);e.innerHTML=ic(names[i],21,on);}});
 drawMark(el,animate);
 const next=groupTarget(el);if(animate&&next&&prev!==next)lerpMotion(next.querySelector('svg'),{transform:'translateY(2px) scale(.92)'},{transform:'translateY(0) scale(1)'},{duration:215});
}
function archivePane(pane,key){
 if(!pane||!key||!streams.has(key))return;
 const s=streams.get(key);
 cadence.feed.delete(key);cadence.feed.set(key,{pane,top:pane.scrollTop,rev:s.painting?-1:s.revision||0,local:cadence.localRevision,scrollOverride:null});
 while(cadence.feed.size>5)cadence.feed.delete(cadence.feed.keys().next().value);
}
function peekFeed(key){const e=cadence.feed.get(key),s=getStream();return e&&e.local===cadence.localRevision&&e.rev===(s.revision||0);}
function reusePane(key,top=null){
 cleanupGhost();
 const saved=cadence.feed.get(key),s=getStream();if(!saved)return null;
 cadence.feed.delete(key);
 if(saved.local!==cadence.localRevision||saved.rev!==(s.revision||0))return null;
 saved.pane.classList.remove('paper-ghost');saved.pane.removeAttribute('aria-hidden');saved.pane.removeAttribute('inert');
 saved.pane._paperTop=top??saved.top;
 return saved.pane;
}
function cleanupGhost(){
 const el=cadence.ghost;if(!el)return;
 cadence.ghost=null;stopMotion(el);el.remove();el.classList.remove('paper-ghost');el.id='streamPane';
 el.removeAttribute('aria-hidden');el.removeAttribute('inert');el.removeAttribute('style');
}
function retireScroll(el,dir,rect,offset=0){
 if(!el)return;
 if(!moving()||!el.animate){el.remove();return;}
 cleanupGhost();
 const outer=app.getBoundingClientRect();
 cadence.ghost=el;el.classList.add('paper-ghost');el.id='streamShadow';el.setAttribute('aria-hidden','true');el.setAttribute('inert','');
 el.style.top=(rect.top-outer.top)+'px';el.style.height=rect.height+'px';
 const opacity=getComputedStyle(el).opacity,oldTransform=getComputedStyle(el).transform;
 const a=lerpMotion(el,{opacity,transform:oldTransform==='none'?'translateX('+offset+'px)':oldTransform},{opacity:0,transform:'translateX('+(-dir*23)+'px)'},{duration:175});
 if(a)a.addEventListener('finish',()=>{if(cadence.ghost===el)cleanupGhost()},{once:true});
 else cleanupGhost();
}
function pageIn(el,dir=0,back=false){
 if(!el)return;const d=dir?'translateX('+(dir*(back?18:24))+'px)':'translateY(9px)';
 lerpMotion(el,{opacity:dir?.34:.58,transform:d},{opacity:1,transform:'translate(0,0)'},{duration:dir?245:225});
}
function requestFeedChoice(tab,cat,reason='tab'){
 if(rt.page!=='feed'||!tabs.includes(tab)||!L.channels.includes(cat))return;
 const prior=cadence.choice||rt;if(tab===prior.tab&&cat===prior.cat)return;
 cadence.choice={tab,cat,reason};
 markFeed(tab,cat,reason==='cat');
 if(!cadence.task)cadence.task=requestAnimationFrame(commitFeedChoice);
}
function commitFeedChoice(){
 cadence.task=0;const next=cadence.choice;cadence.choice=null;
 const old=flow.pane;if(!next||rt.page!=='feed'||!old||!old.isConnected||next.tab===rt.tab&&next.cat===rt.cat)return;
 const distance=next.tab===rt.tab?L.channels.indexOf(next.cat)-L.channels.indexOf(rt.cat):tabs.indexOf(next.tab)-tabs.indexOf(rt.tab);
 const dir=distance<0?-1:1,rect=old.getBoundingClientRect(),prev=keyFor();
 archivePane(old,prev);cadence.scrollX=app.querySelector('.cats').scrollLeft;
 rt.tab=next.tab;rt.cat=next.cat;rt.scroll=0;
 let pane=reusePane(keyFor());
 if(!pane){const t=document.createElement('template');t.innerHTML=feedPane();pane=t.content.firstElementChild;}
 old.after(pane);pane.scrollTop=pane._paperTop||0;delete pane._paperTop;cadence.mainKey=keyFor();cadence.lastFeed={tab:rt.tab,cat:rt.cat};
 retireScroll(old,dir,rect);
 startFeedPane();pageIn(pane,dir);
}
function startFeedPane(){
 const current=app.querySelector('#streamPane:not(.paper-ghost)');
 mountFlow(current);
 afterPage();watchCardCovers();
 if(current)bindSwipe(current);
}
function captureChrome(){
 if(cadence.task){cancelAnimationFrame(cadence.task);cadence.task=0;cadence.choice=null;}
 cleanupGhost();
 let p=app.querySelector('#streamPane'),catsEl=app.querySelector('.cats'),oldKey=cadence.mainKey;
 if(p&&oldKey){
  cadence.scrollX=catsEl?.scrollLeft||0;
  // A true route departure preserves the actual rendered cards + scroll state.
  if(rt.page!=='feed'||keyFor()!==oldKey)archivePane(p,oldKey);
 }
 const filters=app.querySelector('.filters'),oldPage=cadence.page;
 const dock=app.querySelector('.dock');if(dock)cadence.dock=dock;
 if(resizeGroups)for(const n of app.querySelectorAll('.middle,.cats,.filters'))resizeGroups.unobserve(n);
 return {oldPage,filters,oldKey,filter:filters?.querySelector('button.active')?.dataset.v||''};
}
function finishChrome(prior){
 const page=rt.page,prev=prior.oldPage,changed=prev&&prev!==page;cadence.page=page;
 const newly=app.querySelector('.dock');
 if(newly&&cadence.dock&&newly!==cadence.dock)newly.replaceWith(cadence.dock);
 else if(newly)cadence.dock=newly;
 const dock=app.querySelector('.pillnav');
 if(dock){initMark(dock);dockIcons(dock,page,!!changed);}
 if(page==='feed'){
  const fresh=app.querySelector('#streamPane'),key=keyFor(),ret=prev!==page?reusePane(key,rt.scroll||null):null;
  if(ret&&fresh)fresh.replaceWith(ret);
  const pane=ret||fresh;if(pane)pane.scrollTop=ret?ret._paperTop:(rt.scroll||0);if(ret)delete ret._paperTop;
  const g=app.querySelector('.cats');if(g)g.scrollLeft=cadence.scrollX;
  initMark(app.querySelector('.middle'));initMark(g);startFeedPane();cadence.mainKey=key;cadence.lastFeed={tab:rt.tab,cat:rt.cat};
 }else{
  cadence.mainKey='';mountFlow(null);afterPage();watchCardCovers();
  const sc=app.querySelector('.scroll');if(sc)sc.scrollTop=rt.scroll||0;
 }
 const filter=app.querySelector('.filters');
 let subdir=0;
 if(filter&&prior.filters&&prev===page){
  const all=[...filter.querySelectorAll('button')],old=[...prior.filters.querySelectorAll('button')];
  if(all.length===old.length&&all.every((b,i)=>b.dataset.v===old[i].dataset.v)){
   const active=all.findIndex(b=>b.classList.contains('active')),was=old.findIndex(b=>b.dataset.v===prior.filter);
   old.forEach((b,i)=>b.classList.toggle('active',i===active));filter.replaceWith(prior.filters);
   if(resizeGroups)resizeGroups.observe(prior.filters);drawMark(prior.filters,true);
   if(was!==active)subdir=active>was?1:-1;
  }else initMark(filter);
 }else if(filter)initMark(filter);
 if(changed||subdir){
  const base=['feed','rank','saves','mine'],from=base.indexOf(prev),to=base.indexOf(page);
  const enter=app.querySelector('.scroll,.welcome,.pubbox,.lightbox');
  const back=window.paperBack===true,dir=subdir||(from>=0&&to>=0?(to>from?1:-1):back?-1:1);
  pageIn(enter,dir,back);
  if(changed){const head=app.querySelector('header');lerpMotion(head,{opacity:.72,transform:'translateY(-3px)'},{opacity:1,transform:'translateY(0)'},{duration:170});}
 }
}
// One recognizer: perpendicular thresholds keep native vertical fling, channel
// scrolling and pinch independent from feed swipe / pull to refresh.
const swipeBound=new WeakSet();
function bindSwipe(pane){
 if(swipeBound.has(pane))return;swipeBound.add(pane);let touch=null,cancelClickUntil=0;
 function clear(){
  const line=pane.querySelector('.liveline');if(line){line.removeAttribute('data-pull');line.style.removeProperty('--pull');}
  touch=null;if(pane===flow.pane)feedback(getStream());
 }
 function lift(e){
  const g=touch,p=e.changedTouches[0];clear();if(!g||!p||g.id!==p.identifier||pane!==flow.pane)return;
  const dx=p.clientX-g.x,dy=p.clientY-g.y;
  if(g.axis==='x'&&Math.abs(dx)>=56&&Math.abs(dx)>1.5*Math.abs(dy)){
   const now=cadence.choice||rt,tab=tabs[tabs.indexOf(now.tab)+(dx<0?1:-1)];
   if(tab)requestFeedChoice(tab,now.cat,'swipe');cancelClickUntil=performance.now()+400;
  }else if(g.axis==='y'&&dy>78&&g.top&&pane.scrollTop<3&&Math.abs(dx)<Math.max(25,dy*.65)&&rt.tab!=='关注'){
   cancelClickUntil=performance.now()+400;refreshFeed(true);
  }
 }
 pane.addEventListener('touchstart',e=>{
  if(e.touches.length!==1||pane!==flow.pane||e.target.closest('button,input,a,textarea')){clear();return;}
  const p=e.touches[0];if(p.clientX<19||p.clientX>window.innerWidth-19){clear();return;}
  touch={id:p.identifier,x:p.clientX,y:p.clientY,axis:'',top:pane.scrollTop<2,tick:0};
 },{passive:true});
 pane.addEventListener('touchmove',e=>{
  const g=touch,p=e.touches[0];if(!g)return;if(e.touches.length!==1||!p||p.identifier!==g.id){clear();return;}
  const dx=p.clientX-g.x,dy=p.clientY-g.y,ax=Math.abs(dx),ay=Math.abs(dy);
  if(!g.axis&&Math.max(ax,ay)>12){if(ax>ay*1.48)g.axis='x';else if(ay>ax*1.22||pane.scrollTop>2&&g.top)g.axis='y';}
  if(g.axis==='y'&&g.top&&dy>5&&pane.scrollTop<2&&rt.tab!=='关注'&&performance.now()-g.tick>30){
   g.tick=performance.now();const line=pane.querySelector('.liveline');if(line&&!getStream().busy){
    line.dataset.pull=dy>78?'armed':'pull';line.style.setProperty('--pull',Math.min(1,dy/78));
    line.children[1].textContent=dy>78?'松手刷新':'继续下拉刷新';
   }
  }
 },{passive:true});
 pane.addEventListener('touchend',lift,{passive:true});pane.addEventListener('touchcancel',clear,{passive:true});
 pane.addEventListener('click',e=>{if(e.detail&&performance.now()<cancelClickUntil){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
}
document.addEventListener('keydown',event=>{
 const hit=event.target.closest('button[role="tab"]'),band=hit?.closest('[role="tablist"]');if(!band)return;
 const row=[...band.querySelectorAll('button[role="tab"]')],idx=row.indexOf(hit);
 const next=event.key==='ArrowLeft'?row[(idx+row.length-1)%row.length]:event.key==='ArrowRight'?row[(idx+1)%row.length]:event.key==='Home'?row[0]:event.key==='End'?row[row.length-1]:null;
 if(next){event.preventDefault();next.focus({preventScroll:true});next.click();}
});
document.addEventListener('paper-motion',()=>{if(!moving()){cleanupGhost();for(const e of [...cadence.motion.keys()])stopMotion(e);}});
function animateSheet(){
 const mask=shade.querySelector('.mask'),sheet=shade.querySelector('.sheet');if(!sheet)return;
 lerpMotion(mask,{opacity:0},{opacity:1},{duration:180});
 const a=lerpMotion(sheet,{transform:'translateY(38px) scale(.985)',opacity:.48},{transform:'translateY(0) scale(1)',opacity:1},{duration:295,easing:glide});
 if(a){[...sheet.querySelectorAll('.linebtn')].slice(0,6).forEach((item,i)=>lerpMotion(item,{transform:'translateY(6px)',opacity:.72},{transform:'translateY(0)',opacity:1},{duration:185,delay:35+12*i,fill:'backwards'}));}
}
function exitSheet(immediate){
 const seq=++cadence.sheet,sheet=shade.querySelector('.sheet'),mask=shade.querySelector('.mask');
 const finalize=()=>{if(seq!==cadence.sheet||dialog)return;shade.hidden=true;shade.innerHTML='';shade.removeAttribute('data-leaving');};
 if(immediate||!sheet||shade.hidden||!moving()){finalize();return;}
 shade.setAttribute('data-leaving','1');const m=getComputedStyle(mask).opacity,s=getComputedStyle(sheet);
 lerpMotion(mask,{opacity:m},{opacity:0},{duration:145,fill:'forwards'});
 const a=lerpMotion(sheet,{transform:s.transform,opacity:s.opacity},{transform:'translateY(28px)',opacity:0},{duration:155,fill:'forwards'});
 if(a)a.addEventListener('finish',finalize,{once:true});else finalize();
 setTimeout(finalize,220);
}
