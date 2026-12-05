/* PawPixl: Wuthering Waves pages. Loaded only when a /wuwa address is opened.
   Separate from the Genshin code on purpose: it reads only /content/wuwa/, never touches Genshin data, formulas or saved
   builds. It reuses the shared PawPixl page components (panel, chip, eyebrow, view/side, the "Why each pick works" list)
   and the shared design tokens; the WuWa look comes from html[data-game="wuwa"] token overrides in app.css. */
(()=>{
'use strict';
const H=window.PPHost;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const WEL={Glacio:'#3aa8ff',Fusion:'#ff6a3d',Electro:'#a066ff',Aero:'#2fd3a8',Spectro:'#e7c13c',Havoc:'#d0457f'};
const ELS=Object.keys(WEL),WT=['Broadblade','Sword','Pistols','Gauntlets','Rectifier'];
const theme=()=>{document.documentElement.dataset.game='wuwa';const r=document.documentElement.style;r.setProperty('--e0','#19c4b0');r.setProperty('--e1','#46e0b5');r.setProperty('--e2','#d8b56a')};
const pv=()=>{try{return localStorage.getItem('pp.wuwapv')==='1'}catch(e){return false}};
const C={};const B='/content/wuwa/';
const get=async p=>{if(C[p])return C[p];const r=await fetch(B+p,{cache:'no-cache'});if(!r.ok)throw new Error(r.status);return(C[p]=await r.json())};
const db=k=>get('db/'+k+'.json').then(d=>d.list).catch(()=>[]);
const map=L=>Object.fromEntries(L.map(x=>[x.id,x]));
const guides=()=>get('guides/index.json').then(d=>d.guides.filter(g=>g.status==='published'||pv())).catch(()=>[]);
const art=()=>get('art/index.json').then(d=>d.files||{}).catch(()=>({}));
const fmt=iso=>{const d=new Date(iso+'T12:00:00');return isNaN(d)?'':d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})};
const ICO={dl:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',share:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12.5 16 8M8 11.5l8 4.5" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="6.5" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="17.5" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',enl:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
const headSrc=(id,A)=>A['res/'+id]?B+'art/res/'+id+'.webp':A['res/'+id+'-head']?B+'art/res/'+id+'-head.webp':'';
const head=(id,A,n,el,cls)=>headSrc(id,A)?'<img class="ww-hd '+(cls||'')+'" src="'+headSrc(id,A)+'" alt="" loading="lazy" style="--a:'+(WEL[el]||'#46e0b5')+'">':'<span class="ww-hd ww-mono '+(cls||'')+'" aria-hidden="true" style="--a:'+(WEL[el]||'#46e0b5')+'">'+esc((n||'?').replace(/^Rover: /,'R')[0])+'</span>';

/* ---------- WuWa endgame tracker: Tower of Adversity, Whimpering Wastes, Endstate Matrix ----------
   Same panel and styles as the Genshin endgame tracker, with WuWa's own data and names (ids wwegt*), so the Genshin tracker is untouched.
   Rules (Kuro's schedule as reported by several guides, checked by the owner in-game before the Studio sends them):
   - Tower of Adversity (Hazard Zone) and Whimpering Wastes repeat every 28 days at 04:00 server time, from the next reset the owner confirmed.
   - The Endstate Matrix follows version updates, so it uses the phase dates the owner entered; without them it says the dates aren't announced.
   - Server time: America UTC-5, Europe UTC+1, Asia / HMT / SEA UTC+8. Nothing is guessed: a mode without confirmed dates says so. */
const WREG={america:{t:'America',off:-5},europe:{t:'Europe',off:1},asia:{t:'Asia',off:8},hmt:{t:'TW, HK, MO',off:8},sea:{t:'SEA',off:8}};
const WEGN={tower:'Tower of Adversity',wastes:'Whimpering Wastes',matrix:'Endstate Matrix'},WEGK=['tower','wastes','matrix'];
const wEg=()=>{const e=wh().endgame;return e&&e.on!==false?e:null};
const wEgAny=()=>{const e=wEg();return!!e&&WEGK.some(k=>e[k]&&(e[k].next||e[k].end))};
const wReg=()=>{try{const r=localStorage.getItem('pp-ww-region');if(WREG[r])return r}catch(x){}const o=-new Date().getTimezoneOffset()/60;return o<=-2?'america':o<=4?'europe':'asia'};
const wUtc=(wall,off)=>{const m=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(String(wall||''));return m?Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5])-off*36e5:NaN};
const wLeft=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),mi=Math.floor(ms%36e5/6e4);return d?d+'d '+h+'h':h?h+'h '+mi+'m':mi+'m'};
function wStatus(k,reg,now){const e=wEg()||{},x=e[k],off=WREG[reg].off;if(!x)return{state:'none'};
 if(k==='matrix'){const st=wUtc(x.start,off),en=wUtc(x.end,off);if(isNaN(en))return{state:'none'};if(!isNaN(st)&&now<st)return{state:'soon',start:st,end:en,cycle:x.label||''};if(now<en)return{state:'live',start:st,end:en,cycle:x.label||''};return{state:'none'}}
 const A=wUtc(x.next,off),P=(+x.days||28)*864e5;if(isNaN(A))return{state:'none'};const n=Math.floor((now-A)/P),start=A+n*P,end=start+P;return{state:'live',start,end,cycle:'',every:+x.days||28}}
function wGuide(k){const re={tower:/tower/i,wastes:/wastes|whiwa/i,matrix:/matrix/i}[k];const x=wwSecs().find(s=>s.status==='live'&&/^\/wuwa\/[a-z0-9\/-]+$/.test(s.href||'')&&(re.test(s.id||'')||re.test(s.title||'')));return x?x.href:''}
function wRows(){const reg=wReg(),now=Date.now(),when=t=>new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}),day=t=>new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric'});
 return WEGK.map(k=>{const st=wStatus(k,reg,now),live=st.state==='live',soon=st.state==='soon',g=wGuide(k);
  return'<div class="egt-r '+(live?'live':soon?'soon':'none')+'" role="listitem"><b class="egt-n">'+esc(WEGN[k])+'</b><span class="egt-st">'+(live?'Live now':soon?'Coming up':'No dates yet')+'</span>'
   +'<span class="egt-cy">'+(live||soon?(st.cycle?esc(st.cycle)+' · ':'')+(st.every?'Resets every '+st.every+' days · ':'')+(isNaN(st.start)?'':day(st.start)+' – ')+day(st.end):'Next dates not announced yet')+'</span>'
   +(live||soon?'<span class="egt-cd"><span>'+(live?(k==='matrix'?'Ends in':'Resets in'):'Starts in')+'</span> <strong>'+wLeft((live?st.end:st.start)-now)+'</strong><small>'+esc(when(live?st.end:st.start))+' your time</small></span>':'<span class="egt-cd"><small>Updates when the dates are confirmed</small></span>')
   +(g?'<a class="egt-go" href="'+esc(g)+'" data-link>Open guide <span aria-hidden="true">→</span></a>':'<span class="egt-go none">'+(live||soon?'Guide coming soon':'')+'</span>')+'</div>'}).join('')}
let WEGO=false,WEGT=0;
function wEgHost(){let b=document.getElementById('wwegt');if(b)return b;const sc=document.createElement('div');sc.className='egt-scrim';sc.id='wwegt-scrim';sc.hidden=true;b=document.createElement('div');b.className='egt egt-nav';b.id='wwegt';b.setAttribute('role','dialog');b.setAttribute('aria-label','WuWa endgame tracker');b.hidden=true;document.body.appendChild(sc);document.body.appendChild(b);
 sc.addEventListener('click',()=>wEgOpen(false));b.addEventListener('click',e=>{if(e.target.closest('a[data-link]'))wEgOpen(false)});
 document.addEventListener('pointerdown',e=>{if(WEGO&&!b.contains(e.target)&&!e.target.closest('#wwegt-btn,[data-wwegt-open]'))wEgOpen(false)},true);document.addEventListener('keydown',e=>{if(WEGO&&e.key==='Escape')wEgOpen(false)},true);
 addEventListener('resize',()=>{if(WEGO)wEgPlace()});return b}
function wEgPlace(){const box=document.getElementById('wwegt'),btn=document.getElementById('wwegt-btn');if(!box)return;if(innerWidth>820&&btn&&btn.getClientRects().length){const r=btn.getBoundingClientRect(),w=Math.min(500,innerWidth-16);box.style.width=w+'px';box.style.top=Math.round(r.bottom+8)+'px';box.style.left=Math.round(Math.max(8,Math.min(r.left,innerWidth-w-8)))+'px';box.style.maxHeight=Math.max(200,innerHeight-r.bottom-20)+'px'}else box.style.width=box.style.top=box.style.left=box.style.maxHeight=''}
function wEgDraw(){const box=wEgHost();if(!document.getElementById('wwegt-rows')){box.innerHTML='<div class="egt-hd"><b>Endgame Tracker</b><button type="button" class="egt-x" id="wwegt-x" aria-label="Close the endgame tracker">✕</button></div><div class="egt-rows" id="wwegt-rows" role="list"></div><div class="egt-ft"><label class="egt-rg">Server <select id="wwegt-reg" aria-label="Your server region">'+Object.keys(WREG).map(r=>'<option value="'+r+'">'+WREG[r].t+'</option>').join('')+'</select></label><span>Times are shown in your own time zone.</span></div>';
  document.getElementById('wwegt-reg').onchange=e=>{try{localStorage.setItem('pp-ww-region',e.target.value)}catch(x){}document.getElementById('wwegt-rows').innerHTML=wRows()};document.getElementById('wwegt-x').onclick=()=>wEgOpen(false)}
 document.getElementById('wwegt-reg').value=wReg();document.getElementById('wwegt-rows').innerHTML=wRows()}
function wEgOpen(on){const box=wEgHost(),sc=document.getElementById('wwegt-scrim'),btn=document.getElementById('wwegt-btn');WEGO=!!on;if(WEGO)wEgDraw();box.hidden=!WEGO;if(sc)sc.hidden=!WEGO;if(btn){btn.setAttribute('aria-expanded',WEGO);btn.classList.toggle('open',WEGO)}if(WEGO)wEgPlace();clearInterval(WEGT);if(WEGO)WEGT=setInterval(()=>{const r=document.getElementById('wwegt-rows');if(!WEGO||!r)return clearInterval(WEGT);r.innerHTML=wRows()},30000)}
function wEgWire(m){wEgOpen(false);const b=document.getElementById('wwegt-btn');if(b)b.onclick=()=>wEgOpen(!WEGO);(m||document).querySelectorAll('[data-wwegt-open]').forEach(x=>x.onclick=()=>wEgOpen(true))}

const NAV=[['','WuWa'],['builds','Builds'],['weapons','Weapons'],['echoes','Echoes'],['sonata','Sonata'],['materials','Materials'],['sources','Farming'],['roster','My Roster']];
/* the one PawPixl header (app.js nav) with WuWa's destinations: WuWa ▾ (game switcher) | Builds | My Companion ▾ | Endgame ▾ | Shop.
   Weapons, Echoes, Sonata sets, Materials and Farming live inside the WuWa pages (resNav), as Genshin keeps its resources in its pages. */
function nav(cur){const eg=true?'<button type="button" class="navdd navegt'+(cur==='endgame'?' on':'')+'" id="wwegt-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="wwegt">Endgame<span class="navcar" aria-hidden="true">▾</span></button>':'';
 if(H.nav)return H.nav(cur==='builds'?'builds':cur,{eg});const n=document.getElementById('nav');if(n)n.innerHTML='<a href="/wuwa/builds" data-link>Builds</a>'+eg}
/* the phone menu's Endgame Tracker button (the menu is drawn after the page, so it is wired here once) */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#mdr [data-wwegt-open]');if(!b)return;const x=document.getElementById('mdrX');if(x)x.click();setTimeout(()=>wEgOpen(true),50)});
/* resource navigation inside the WuWa pages, in the site's existing tab-row style (the same pp-tools row My Roster uses) */
const RES=[['weapons','Weapons'],['echoes','Echoes'],['sonata','Sonata sets'],['materials','Materials'],['sources','Farming'],['enemies','Enemies']];
const resNav=cur=>'<nav class="pp-tools ww-res" aria-label="WuWa database">'+RES.map(([k,t])=>'<a href="/wuwa/'+k+'" data-link'+(cur===k?' aria-current="page"':'')+'>'+t+'</a>').join('')+'</nav>';
const pvNote=()=>pv()?'<p class="ww-pv" role="note">Private preview. Wuthering Waves isn’t switched on for visitors yet. <a href="/wuwa?preview=0" data-link>Leave preview</a></p>':'';
const missing=()=>{nav(null);H.meta('Not found');return'<section class="ww"><h1 class="disp">That page isn’t here</h1><p class="muted">Try the <a href="/wuwa/builds" data-link>Wuthering Waves builds</a>.</p></section>'};
let PAGE=null;

/* WuWa landing page: same layout as the Genshin game page (section tiles, resource links, recently updated).
   Character Builds links to every Resonator; the other tiles (up to 3) are set in the Studio (Website › Your page ›
   Wuthering Waves page sections) and show "Coming soon" until you switch one on. No Build Lab or Team Lab yet. */
const WWSEC_DEF=[{id:'tower',title:'Tower of Adversity',label:'Tower',desc:'Floor guides and team picks for each Tower cycle.',status:'soon'}];
const wwSecs=()=>{const s=(H.site&&H.site())||{},L=Array.isArray(s.wuwaSections)?s.wuwaSections:WWSEC_DEF;return L.filter(x=>x&&x.title).slice(0,3)};
async function hub(){theme();nav('');H.meta('Wuthering Waves','Wuthering Waves Resonator build guides from PawPixl: weapons, Echoes, Sonata sets, teams and rotations.');
 const[G,A,R]=await Promise.all([guides(),art(),db('resonators')]);const top=G.slice().sort((a,b)=>String(b.reviewed||'').localeCompare(String(a.reviewed||'')))[0];
 const pub=G.filter(g=>g.status==='published').length||G.length,bart=top&&A['res/'+top.id+'-art']?'<span class="sart" aria-hidden="true"><img src="'+B+'art/res/'+esc(top.id)+'-art.webp" alt="" decoding="async" onerror="this.parentNode.remove()"></span>':'';
 const tile=(href,eyebrow,title,desc,foot,art,soon)=>(soon?'<div':'<a href="'+esc(href)+'" data-link')+' class="tile sect ww-sect'+(art?' hasart':'')+(soon?' soon':'')+'"'+(soon?' aria-disabled="true"':'')+'>'+(art||'')+'<div><div class="eyebrow">'+esc(eyebrow)+'</div><div class="disp" style="margin-top:10px">'+esc(title)+'</div><p class="muted" style="margin:8px 0 0;font-size:14px">'+esc(desc)+'</p></div><div class="row" style="margin-top:14px"><small class="muted" style="font-weight:600">'+esc(foot)+'</small><span class="sp"></span>'+(soon?'<span class="chip ghost">Coming soon</span>':'')+'</div>'+(soon?'</div>':'</a>');
 const secs=wwSecs().map(x=>{const live=x.status==='live'&&/^\/wuwa\/[a-z0-9\/-]+$/.test(x.href||'');return tile(x.href,x.label||x.title,x.title,x.desc||'',live?'Open':'',(b=>b&&!b.off?'<span class="sart" aria-hidden="true"><img src="/'+esc(b.img)+'" alt="" decoding="async" onerror="this.parentNode.remove()"></span>':null)(ownBg(String(x.id||'').replace(/[^a-z0-9-]/gi,'-'))),!live)});
 return'<section class="ww ww-hub">'+pvNote()+'<div class="shead"><div><div class="eyebrow">Wuthering Waves</div><h1 class="disp" style="font-size:clamp(44px,7vw,80px)">Guides &amp; builds</h1></div></div>'+
 '<div class="tiles">'+tile('/wuwa/builds','Builds','Character Builds','Weapons, Echoes, Sonata sets, stats and teams for each Resonator.',pub+' of '+R.length+' Resonators',(b=>!b?bart:b.off?'':'<span class="sart" aria-hidden="true"><img src="/'+esc(b.img)+'" alt="" decoding="async" onerror="this.parentNode.remove()"></span>')(ownBg('builds')),false)+secs.join('')+'</div>'+
 '<nav class="dblinks ww-links" aria-label="Wuthering Waves database">'+[['weapons','Weapons'],['echoes','Echoes'],['sonata','Sonata sets'],['materials','Materials'],['enemies','Enemies and bosses'],['sources','Farming']].map(([k,t2])=>'<a href="/wuwa/'+k+'" data-link><span>'+t2+'</span></a>').join('')+'</nav>'+
 (G.length?'<div class="shead" style="margin-top:22px"><div><div class="eyebrow">Recently updated</div></div></div><div class="ww-grid">'+G.slice(0,6).map(g=>gcard(g,A)).join('')+'</div>':'')+'</section>'}

const gcard=(g,A)=>'<a class="panel ww-card" href="/wuwa/builds/'+esc(g.id)+'" data-link data-el="'+esc(g.el)+'" style="--a:'+(WEL[g.el]||'#46e0b5')+'">'+head(g.id,A,g.n,g.el)+'<span class="ww-cn">'+esc(g.n)+'</span><span class="ww-cm">'+esc(g.el+' · '+g.wt)+'</span><span class="ww-cr">'+esc(g.role)+'</span>'+(g.status!=='published'?'<span class="chip ghost ww-draft">Draft</span>':'')+'</a>';

let BF={el:'',q:''};

/* ---------- WuWa homepage (/wuwa) ----------
   Built by the same homepage builder as the original Genshin homepage (app.js pGameHome), with WuWa settings: same hero,
   search, news, featured cards, stream schedule, recently updated and footer, in the same places and sizes. Content comes only
   from /content/wuwa/ (the WuWa database, art and guides) and the owner's WuWa homepage settings (site.json "wuwaHome",
   edited in the Studio: Website › Your page › Wuthering Waves homepage). Nothing is invented: no quotes, no events,
   and Convene banners appear only after the owner enters them from the official announcement. */
const WHDEF={tagline:'',bio:'',buildsArt:'',spotlight:true,bannersOn:true,banners:{phases:[]}};
const wh=()=>{const s=(H.site&&H.site())||{};return Object.assign({},WHDEF,s.wuwaHome||{})};
const reviewedSort=G=>G.slice().sort((a,b)=>String(b.reviewed||'').localeCompare(String(a.reviewed||'')));
let HOME=null,SPOFF=0;
const artBg=(A,id,el)=>A['res/'+id+'-art']?'<span class="gbg" aria-hidden="true" style="opacity:.9" data-fx=".5" data-fy=".28" data-tx=".72" data-ty=".38" data-z="1"><img src="'+B+'art/res/'+esc(id)+'-art.webp" alt="" decoding="async" onload="ppFitBg(this)"></span>':'';
/* the owner's own button photos, set in the Studio's button photo editor (site.secBg["wuwa:builds"], ["wuwa:<section id>"]).
   No entry: the automatic picture. {off:true}: a plain button. Same placement fields as the Genshin buttons. */
const ownBg=k=>{const s=(H.site&&H.site())||{},b=(s.secBg||{})['wuwa:'+k];if(!b)return null;if(b.off)return{off:true};if(!b.img||!/^content\/games\/[a-z0-9._-]+\.(webp|jpg|jpeg|png)$/i.test(b.img))return null;return b};
const ownBgHTML=b=>'<span class="gbg" aria-hidden="true" style="opacity:'+(+b.op||.55)+'" data-fx="'+(+b.fx||.5)+'" data-fy="'+(+b.fy||.4)+'" data-tx="'+(+b.tx||.7)+'" data-ty="'+(+b.ty||.45)+'" data-z="'+(+b.z||1)+'"><img src="/'+esc(b.img)+'" alt="" decoding="async" onload="ppFitBg(this)"></span>';
const btnBg=(k,auto)=>{const b=ownBg(k);return b?(b.off?'':ownBgHTML(b)):(auto||'')};
const ICON_DB='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 4v10l-7 4-7-4V7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 3v18M5 7l7 4 7-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
const ICON_FARM='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8.5 14.5l2 2 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function findHTML(n){const t=H.tt||(x=>x);return'<div class="hfind"><div class="findc"><span class="hf-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5l5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></span><input class="search" id="findc" type="search" placeholder="Search Resonators" aria-label="Find a Resonator’s build" autocomplete="off" enterkeyhint="go"><div class="findr" id="findr"></div></div>'
 +'<a class="btn go hbrowse" href="/wuwa/builds" data-link><span>'+t('Browse all builds')+'</span>'+(n?' <em>'+n+'</em>':'')+'</a>'
 +'<nav class="htools" aria-label="Tools"><a class="htool" href="/wuwa/echoes" data-link><b>Echoes</b><small>Sets and main stats</small></a>'+(wEgAny()?'<a class="htool" href="/wuwa/enemies" data-link><b>Bosses</b><small>World and weekly</small></a><button type="button" class="htool" data-wwegt-open><b>Endgame</b><small>Tower, Wastes, Matrix</small></button>':'<a class="htool" href="/wuwa/materials" data-link><b>Materials</b><small>Ascension and Forte</small></a><a class="htool" href="/wuwa/enemies" data-link><b>Bosses</b><small>World and weekly</small></a>')+'</nav></div>'}
async function home(){
 const[G,A,R,M,REL,PX]=await Promise.all([guides(),art(),db('resonators'),db('materials'),rel(),fetch('/content/wuwa/index.json').then(r=>r.ok?r.json():null).catch(()=>null)]);
 const W=wh(),RG=reviewedSort(G),RM=map(R);HOME={G,A,R,M,REL,W};
 /* the published default build card (first card of the first build), as Genshin's feed tiles use their build cards */
 const PB=((PX&&PX.game==='wuwa'&&PX.posts)||{}).builds||{},pcard=id=>{const v=((PB[id]||{}).versions||[])[0];return v&&v.thumb?'/'+v.thumb:''};
 const host=(H.site&&H.site())||{},gw=(host.games||[]).find(x=>x.id==='wuwa')||{id:'wuwa'};
 const bid=(W.buildsArt&&RM[W.buildsArt]?W.buildsArt:(RG[0]&&RG[0].id))||'',bel=(RM[bid]||{}).el;
 const card=(href,chip,title,meta,bg,el,soon)=>{const c=WEL[el]||'#19c4b0';return(soon?'<div':'<a href="'+esc(href)+'" data-link')+' class="game'+(soon?' soon':'')+(bg?' hasbg':'')+'" style="--g0:'+c+';--g1:#d8b56a">'+bg+'<span class="chip'+(soon?' ghost':'')+'">'+esc(chip)+'</span><div class="disp">'+esc(title)+'</div><div class="meta">'+esc(meta)+'</div>'+(soon?'</div>':'</a>')};
 const cards=[card('/wuwa/builds','Builds','Character Builds',G.length+' Resonator guide'+(G.length===1?'':'s')+' · '+R.length+' Resonators',btnBg('builds',artBg(A,bid,bel)),bel,false)];
 /* the 1 to 3 WuWa page sections from the Studio (Tower of Adversity first) sit under the stream schedule, in the spot the
    Genshin homepage uses for its wide tile; each says "Coming soon" until it is switched on with a WuWa page address */
 const ICON_TOWER='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21V9l5-5 5 5v12M7 13h10M7 17h10M10 21v-3h4v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
 const side=wwSecs().map(x=>{const live=x.status==='live'&&/^\/wuwa\/[a-z0-9\/-]+$/.test(x.href||'');const sid=String(x.id||'').replace(/[^a-z0-9-]/gi,'-'),bg=sid?btnBg(sid,''):'';return(live?'<a class="labpromo ww-sec'+(bg?' hasbg':'')+'" href="'+esc(x.href)+'" data-link>':'<div class="labpromo ww-sec soon'+(bg?' hasbg':'')+'" aria-disabled="true">')+bg+ICON_TOWER+'<span><b>'+esc(x.title)+'</b><small>'+esc(x.desc||'')+'</small></span>'+(live?'<i aria-hidden="true">→</i></a>':'<span class="chip ghost">Coming soon</span></div>')}).join('');
 const tiles='<div class="ptiles"><a class="labpromo" href="/wuwa/weapons" data-link>'+ICON_DB+'<span><b>WuWa Database</b><small>Weapons, Echoes, Sonata sets &amp; materials</small></span><i aria-hidden="true">→</i></a><a class="labpromo" href="/wuwa/sources" data-link>'+ICON_FARM+'<span><b>Farming</b><small>Where every ascension and Forte material drops</small></span><i aria-hidden="true">→</i></a></div>';
 const tile=g=>{const d=g.reviewed?fmt(g.reviewed):'',pc=pcard(g.id),im=pc||(A['res/'+g.id+'-art']?B+'art/res/'+g.id+'-art.webp':'');return'<div class="tilew"><a class="tile" href="/wuwa/builds/'+esc(g.id)+'" data-link><div class="im'+(pc?'':' ww-tim')+'"'+(im?' style="background-image:url(\''+im+'\')"':'')+'><span class="chip">Build</span>'+(g.status!=='published'?'<span class="chip pvc">Preview</span>':'')+'</div><div class="tx"><b>'+esc(g.n)+'</b><small>'+esc(d)+'</small></div></a></div>'};
 const C={
  site:()=>{const s=(H.site&&H.site())||{};return Object.assign({},s,{tagline:W.tagline||(H.gTag?H.gTag(gw):'')||'WuWa Builds Made Simple',bio:W.bio?W.bio:String(s.bio||'').replace(/\bTravelers\b/g,'Rovers').replace(/\bTraveler\b/g,'Rover')})},
  start:()=>{theme();nav('');H.meta('Wuthering Waves','Wuthering Waves Resonator build guides from PawPixl: weapons, Echoes, Sonata sets, teams and rotations.')},
  /* same Stream Schedule card and upcoming streams in the news bar as Genshin: Ian's schedule is the same for both games */
  load:()=>H.loadSched?H.loadSched():Promise.resolve(),
  bnr:()=>W.bannersOn!==false&&((W.banners||{}).phases||[]).length>0,
  find:()=>findHTML(G.length),
  q:()=>W.spotlight!==false&&R.length>0,
  myc:()=>'',
  news:s=>H.newsBar(s),
  side:()=>side?'<div class="ptiles ww-side">'+side+'</div>':'',
  picks:()=>({grow:1,title:'Guides &amp; builds',cards:cards.join(''),tiles}),
  create:false,
  feed:()=>'<section><div class="shead"><div><div class="eyebrow">Latest</div><h2 class="disp">Recently updated</h2></div><span class="sp"></span></div>'+(RG.length?'<div class="feed f10">'+RG.slice(0,10).map(tile).join('')+'</div>':'<div class="panel empty"><b>No Resonator guides yet</b>New WuWa guides show up here the moment they’re published.</div>')+'</section>',
  stats:false};
 return(pvNote()?'<div class="ww-hpv">'+pvNote()+'</div>':'')+await H.gameHome(C)}

/* Resonator spotlight: the same panel as the Genshin homepage's line of the day, filled only from the WuWa database
   (name, rarity, attribute, weapon, release version, ascension and Forte materials). One Resonator a day; ↻ shows another. */
function spotlight(box){if(!box||!HOME)return;const{R,A,M,REL,G}=HOME,MM=map(M),GM=map(G);if(!R.length){box.remove();return}
 const day=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5),L=R.slice().sort((a,b)=>a.id.localeCompare(b.id)),r=L[((day+SPOFF)%L.length+L.length)%L.length];
 const mats=Object.entries(REL.matRes||{}).filter(([,v])=>v.some(([rid,k])=>rid===r.id&&k==='a')).map(([mid])=>MM[mid]).filter(Boolean).slice(0,2);
 const pic=A['res/'+r.id+'-head']?B+'art/res/'+r.id+'-head.webp':A['res/'+r.id]?B+'art/res/'+r.id+'.webp':A['res/'+r.id+'-art']?B+'art/res/'+r.id+'-art.webp':'';
 const st=(src,cls)=>'<span class="qst ww-qst'+(cls?' '+cls:'')+'">'+(src?'<img src="'+src+'" alt="" loading="lazy">':'<span>'+esc(r.n[0])+'</span>')+'</span>';
 const g=GM[r.id],href=g?'/wuwa/builds/'+esc(r.id):'/wuwa/builds';
 const facts=r.r+'★ '+r.el+' · '+r.wt+(r.ver?' · since '+r.ver:'');
 box.innerHTML='<div class="qotd ww-spot" style="--q0:'+(WEL[r.el]||'#19c4b0')+';--q1:#d8b56a"><div class="qh"><span class="eyebrow">Resonator spotlight</span><button class="qmore" type="button" aria-label="Show another Resonator" title="Another one">↻</button></div>'
  +'<div class="qrow">'+st(pic)+'<div class="qb"><a class="qn" href="'+href+'" data-link>'+esc(r.n)+(g?' · build guide':'')+'</a><p class="qt">'+esc(facts)+'</p></div></div>'
  +(mats.length?'<div class="qrow r"><div class="qb"><b class="qn">Ascends with</b><p class="qt">'+mats.map(m=>'<a href="/wuwa/materials/'+esc(m.id)+'" data-link>'+esc(m.n)+'</a>').join(' · ')+'</p></div>'+st(A['mats/'+mats[0].id]?B+'art/mats/'+mats[0].id+'.webp':'','mat')+'</div>':'')+'</div>';
 box.querySelector('.qmore').onclick=e=>{e.stopPropagation();SPOFF++;spotlight(box)}}

/* Resonator search: same behaviour as the Genshin homepage search (accents and spaces ignored, one or two wrong letters
   offered as "Did you mean"), over the WuWa Resonator list only. */
function homeFindWire(m){const i=m.querySelector('#findc'),out=m.querySelector('#findr');if(!i||!out||!HOME)return;const{R,A,G}=HOME,GM=map(G);
 const nz=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'');
 const lev=(a,b)=>{if(Math.abs(a.length-b.length)>2)return 9;let p=[];for(let j=0;j<=b.length;j++)p[j]=j;for(let x=1;x<=a.length;x++){const c=[x];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[x-1]===b[j-1]?0:1));p=c}return p[b.length]};
 const rank=(r,q)=>{const n=nz(r.n);if(n.indexOf(q)===0)return 0;if(n.includes(q))return 1;const lim=q.length>=7?2:q.length>=4?1:0;if(!lim)return 9;let best=9;r.n.toLowerCase().split(/[\s:-]+/).map(nz).concat(n).forEach(t=>{if(!t)return;const d=Math.min(lev(q,t),t.length>q.length?lev(q,t.slice(0,q.length)):9);if(d<best)best=d});return best<=lim?2+best:9};
 const L0=R.slice().sort((a,b)=>a.n.localeCompare(b.n));
 const show=()=>{const q=nz(i.value);if(!q){out.innerHTML='';i.setAttribute('aria-expanded','false');return}const SC=L0.map(r=>[rank(r,q),r]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||a[1].n.localeCompare(b[1].n)),fuzzy=SC.length>0&&SC[0][0]>=2,L=SC.slice(0,8).map(x=>x[1]);i.setAttribute('aria-expanded','true');
  out.innerHTML=L.length?L.map(r=>{const g=GM[r.id],src=headSrc(r.id,A)||(A['res/'+r.id+'-art']?B+'art/res/'+r.id+'-art.webp':'');return'<a href="/wuwa/builds/'+esc(r.id)+'" data-link class="'+(g?'':'off')+'"><span class="pic"'+(src?' style="background-image:url(\''+src+'\')"':'')+'></span><b>'+esc(r.n)+'</b><small>'+(g&&g.status!=='published'?'<span class="chip pvc">Preview</span> ':'')+(g?'Build guide':'No guide yet')+' · '+esc(r.el+' · '+r.wt)+'</small></a>'}).join(''):'<div class="findn" role="status"><b>No Resonator matches “'+esc(i.value.trim().slice(0,40))+'”.</b><span>Check the spelling, or look through the full list.</span><a class="btn" href="/wuwa/builds" data-link>Browse all builds</a></div>';
  if(L.length&&fuzzy)out.insertAdjacentHTML('afterbegin','<p class="findh" role="status">Did you mean</p>');
  out.querySelectorAll('a.off').forEach(a=>a.removeAttribute('href'))};
 i.setAttribute('role','combobox');i.setAttribute('aria-controls','findr');i.setAttribute('aria-expanded','false');i.setAttribute('aria-autocomplete','list');
 out.onkeydown=e=>{const L=[...out.querySelectorAll('a[href]')],k=L.indexOf(document.activeElement);if(e.key==='ArrowDown'){e.preventDefault();(L[k+1]||L[0]).focus()}else if(e.key==='ArrowUp'){e.preventDefault();if(k<=0)i.focus();else L[k-1].focus()}else if(e.key==='Escape'){e.preventDefault();out.innerHTML='';i.setAttribute('aria-expanded','false');i.focus()}};
 i.oninput=show;i.onkeydown=e=>{if(e.key==='ArrowDown'){const a=out.querySelector('a[href]');if(a){e.preventDefault();a.focus()}return}if(e.key==='Escape'&&out.innerHTML){e.preventDefault();out.innerHTML='';i.setAttribute('aria-expanded','false');return}if(e.key==='Enter'){e.preventDefault();const a=out.querySelector('a[href]');if(a)a.click();else if(i.value.trim()){BF.q=i.value.trim();history.pushState(null,'','/wuwa/builds');window.scrollTo(0,0);dispatchEvent(new PopStateEvent('popstate'))}}};
 if(!window.__wwfcx){window.__wwfcx=1;document.addEventListener('click',e=>{if(!e.target.closest('.findc')){const o=document.getElementById('findr');if(o&&document.documentElement.dataset.game==='wuwa')o.innerHTML=''}})}}

function homeAfter(m){if(!HOME)return;homeFindWire(m);const q=m.querySelector('#qbox');if(q){if(HOME.W.spotlight!==false)spotlight(q);else q.remove()}
 try{H.wireNews&&H.wireNews()}catch(e){}
 if(m.querySelector('#bnr')&&H.bnrShow){const{R,A,G}=HOME,ph=((HOME.W.banners||{}).phases||[]).filter(p=>p&&p.confirmed!==false);
  H.bnrShow({gid:'wuwa',file:{format:'pawpixl-banners/1',v:1,updated:'',phases:ph},
   R:R.map(r=>({id:r.id,name:r.n,el:'',col:[WEL[r.el]||'#19c4b0',WEL[r.el]||'#46e0b5','#dfe6ff'],icon:(headSrc(r.id,A)||(A['res/'+r.id+'-art']?B+'art/res/'+r.id+'-art.webp':'')).replace(/^\//,'')})),
   Bd:Object.fromEntries(G.map(g=>[g.id,{pv:g.status!=='published'}]))})}}

async function builds(){theme();nav('builds');H.meta('Wuthering Waves Builds','Wuthering Waves Resonator builds: best weapons, Echoes, Sonata sets, main stats, Forte priority and teams.');
 /* Same layout and classes as the Genshin character builds page: attribute tabs, search, a group per attribute with
    "N of N with builds", portrait tiles. A Resonator stays greyed out until their build is published. */
 const[R,G,A]=await Promise.all([db('resonators'),guides(),art()]);const GM=map(G);
 const C2={Glacio:['#3aa8ff','#a9dcff'],Fusion:['#ff6a3d','#ffb08a'],Electro:['#a066ff','#d3b6ff'],Aero:['#2fd3a8','#9ff0d8'],Spectro:['#e7c13c','#fff0a8'],Havoc:['#d0457f','#f2a0c4']};
 const pic=id=>headSrc(id,A)||(A['res/'+id+'-art']?B+'art/res/'+id+'-art.webp':'');
 const card=r=>{const c=C2[r.el]||['#556','#99a'],g=GM[r.id],src=pic(r.id),isHead=!!headSrc(r.id,A);
  return(g?'<a href="/wuwa/builds/'+esc(r.id)+'" data-link':'<div title="Build coming soon"')+' class="char'+(g?'':' off')+'" data-el="'+esc(r.el)+'" data-n="'+esc(r.n.toLowerCase())+'" style="--c0:'+c[0]+';--c1:'+c[1]+'"><div class="pic'+(src&&!isHead?' ww-art':'')+'"'+(src?' style="background-image:url(\''+src+'\')"':'')+'>'+(src?'':'<span class="ini">'+esc(r.n.replace(/^Rover: /,'R')[0])+'</span>')+'</div><b>'+esc(r.n)+'</b>'+(g&&g.status!=='published'?'<span class="chip pvc">Draft</span>':'')+(g?'</a>':'</div>')};
 const L0=R.slice().sort((a,b)=>a.n.localeCompare(b.n));
 const groups=ELS.map(el=>{const L=L0.filter(r=>r.el===el);if(!L.length)return'';const c=C2[el];return'<div class="elgroup" data-elg="'+el+'" style="--c2:'+c[1]+'"><h2>'+el+' <small>'+L.filter(r=>GM[r.id]).length+' of '+L.length+' with builds</small></h2><div class="chars">'+L.map(card).join('')+'</div></div>'}).join('');
 return'<section class="ww-dir">'+pvNote()+'<div class="shead"><div><div class="eyebrow">Wuthering Waves</div><h1 class="disp" style="font-size:clamp(40px,6vw,64px)">Character builds</h1><p class="muted" style="margin:6px 0 0">'+G.length+' of '+R.length+' Resonators have a build. Greyed-out Resonators are on the way.</p><div class="anyacct"><b>Builds for every account</b><span>These aren’t just for meta teams or maxed-out accounts. Every build is made for all kinds of players, from free-to-play to whales, with options at every level. Use what you have, and enjoy the characters you love.</span></div></div></div>'
  +'<div class="etabs" role="group" aria-label="Filter by attribute"><button class="etab" data-wwel="" aria-pressed="'+(!BF.el)+'" style="--c0:#3a4366;--c1:#6d7aa8">All</button>'+ELS.map(e=>'<button class="etab" data-wwel="'+e+'" aria-pressed="'+(BF.el===e)+'" style="--c0:'+C2[e][0]+';--c1:'+C2[e][1]+'"><i></i>'+e+'</button>').join('')+'</div>'
  +'<div class="row" style="margin-bottom:18px"><input class="search" id="wwq" type="search" placeholder="Search Resonators" value="'+esc(BF.q)+'" aria-label="Search Resonators" autocomplete="off"></div>'
  +groups+'<p class="muted" id="wwnone" hidden>No Resonators match.</p></section>'}

/* ---------- the guide ---------- */
const nm=(M,id)=>(M[id]&&M[id].n)||id;
const rdList=items=>'<div class="rd-list">'+items.map((it,i)=>'<div class="rd-item"><span class="rd-n" aria-hidden="true">'+(it.n||i+1)+'</span><div class="rd-b"><div class="rd-t">'+it.t+'</div>'+(it.p?'<p>'+it.p+'</p>':'')+'</div></div>').join('')+'</div>';
const sec=(id,title,count,body,open)=>'<details class="bvar rd-sec" id="'+id+'"'+(open?' open':'')+'><summary><b>'+esc(title)+'</b>'+(count!=null?'<span class="rd-c">'+count+'</span>':'')+'</summary>'+body+'</details>';
const icon=(A,p,cls,alt)=>A[p]?'<img class="'+(cls||'')+'" src="'+B+'art/'+p+'.webp" alt="'+esc(alt||'')+'" loading="lazy">':'<span class="'+(cls||'')+' ww-noimg" aria-hidden="true"></span>';
const GL=()=>window.PPWuwaGuide;
const SL=k=>GL()?GL().statLabel(k):k;
const n0=v=>Number(v).toLocaleString('en-US');
const tval=t=>{const u=t.unit==='%'?'%':'';return t.exact!=null?n0(t.exact)+u:(t.minimum!=null&&t.maximum!=null?n0(t.minimum)+u+' to '+n0(t.maximum)+u:t.minimum!=null?n0(t.minimum)+u+'+':'up to '+n0(t.maximum)+u)};
const PRIL={high:'High',medium:'Medium',situational:'Situational',low:'Low'};
const buildOf=(G,id)=>G.builds.find(b=>b.id===id)||G.builds.find(b=>b.default)||G.builds[0];
/* WuWa systems in the PawPixl section style */
function weaponsHTML(D,b){const A=D.art.files;return rdList(b.weapons.map(w=>({n:icon(A,'weapons/'+w.weaponId,'ww-ri'),t:'<a href="/wuwa/weapons/'+esc(w.weaponId)+'" data-link>'+esc(nm(D.weapons,w.weaponId))+'</a>'+(w.tag?' <span class="chip ghost">'+esc(w.tag)+'</span>':''),p:esc(w.note||'')+(w.refine?' <i>'+esc(w.refine)+'.</i>':'')})))+(b.weaponNote?'<p class="muted rd-note">'+esc(b.weaponNote)+'</p>':'')}
const costRow=(lay,main)=>'<div class="ww-cost" aria-label="Echo cost layout '+lay.join('-')+'">'+lay.map((k,i)=>'<span class="'+(i===main?'main':'')+'">'+k+'</span>').join('')+'<small>Total cost '+lay.reduce((a,c)=>a+c,0)+' of 12</small></div>';
function echoHTML(D,b){const A=D.art.files;return b.echoBuilds.map(e=>'<div class="ww-cfg">'+(b.echoBuilds.length>1?'<div class="ww-cfg-h"><b>'+esc(e.label||'')+'</b></div>':'')+
  '<div class="ww-echo">'+icon(A,'echoes/'+e.mainEchoId,'ww-ei')+'<div><small>Main Echo</small><b><a href="/wuwa/echoes/'+esc(e.mainEchoId)+'" data-link>'+esc(nm(D.echoes,e.mainEchoId))+'</a></b>'+(e.mainEchoNote?'<p>'+esc(e.mainEchoNote)+'</p>':'')+((e.altMainEchoIds||[]).length?'<p class="muted">Also works: '+e.altMainEchoIds.map(a=>esc(nm(D.echoes,a))).join(', ')+'</p>':'')+'</div></div>'+
  '<div class="ww-son"><small>Sonata</small>'+e.sonataSets.map(s=>'<div><a class="chip" href="/wuwa/sonata/'+esc(s.sonataId)+'" data-link>'+s.pieces+'-pc '+esc(nm(D.sonata,s.sonataId))+'</a>'+(s.note?' <span class="muted">'+esc(s.note)+'</span>':'')+'</div>').join('')+'</div>'+
  costRow(e.costLayout,e.mainEchoSlot||0)+(e.costLayoutAlt?'<p class="muted">Or '+e.costLayoutAlt.join('-')+'.</p>':'')+
  ((e.alternatives||[]).length?'<div class="ww-alt"><small>Alternative set</small>'+e.alternatives.map(a=>'<div><b>'+esc(a.label||'')+'</b> '+(a.sonataSets||[]).map(s=>'<span class="chip ghost">'+s.pieces+'-pc '+esc(nm(D.sonata,s.sonataId))+'</span>').join(' ')+(a.mainEchoId?' <span class="muted">Main Echo '+esc(nm(D.echoes,a.mainEchoId))+'</span>':'')+(a.notes?'<p class="muted">'+esc(a.notes)+'</p>':'')+'</div>').join('')+'</div>':'')+
  (e.notes?'<p class="muted rd-note">'+esc(e.notes)+'</p>':'')+'</div>').join('')}
function mainsHTML(b){const M=b.echoMainStats||{};return'<table class="ww-ms"><tbody>'+[['cost4','4-cost'],['cost3','3-cost'],['cost1','1-cost']].filter(([k])=>M[k]).map(([k,l])=>{const g=M[k];return'<tr><th>'+l+'</th><td><b>'+(g.recommended||[]).map(s=>esc(SL(s))).join(g.ordered?' › ':' / ')+'</b>'+((g.alternatives||[]).length?' <span class="muted">or '+g.alternatives.map(s=>esc(SL(s))).join(' / ')+'</span>':'')+(g.note?'<br><small class="muted">'+esc(g.note)+'</small>':'')+'</td></tr>'}).join('')+
  ((b.substatPriorities||[]).length?'<tr><th>Substats</th><td>'+b.substatPriorities.map(s=>esc(SL(s))).join(' › ')+'</td></tr>':'')+'</tbody></table>'}
function targetsHTML(b){const T=(b.statTargets||[]).filter(t=>t.enabled!==false);if(!T.length)return'<p class="muted">No stat targets for this build.</p>';
 return'<table class="ww-st"><tbody>'+T.map(t=>'<tr><th>'+esc(t.stat==='custom'?t.label:(t.label||SL(t.stat)))+'</th><td class="ww-stv">'+esc(tval(t))+'</td><td>'+(t.priority?'<span class="chip ghost ww-p-'+esc(t.priority)+'">'+esc(PRIL[t.priority]||t.priority)+'</span>':'')+'</td></tr>'+(t.note?'<tr class="ww-stn"><td colspan="3">'+esc(t.note)+'</td></tr>':'')).join('')+'</tbody></table>'}
/* the Forte graph: five levelable branches in the in-game arrangement, drawn with PawPixl parts. Markers show priority only. */
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z" fill="currentColor"/></svg>';
const THUMB='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v10H3V10zm2 10h8.6a2 2 0 0 0 2-1.6l1.3-6.5A2 2 0 0 0 19 9.5h-5l.8-4a1.8 1.8 0 0 0-3.3-1.3L9 9.2z" fill="currentColor"/></svg>';
const SKT={basic_attack:'Basic Attack',resonance_skill:'Resonance Skill',forte_circuit:'Forte Circuit',resonance_liberation:'Resonance Liberation',intro_skill:'Intro Skill'};
function skIcon(D,F,type){const A=D.art.files,s=(F.skills||[]).find(x=>x.type===type);if(!s||!s.icon)return'';const k=Object.keys(A).find(p=>p.startsWith('skills/'+F.id+'/')&&('SP_Icon'+p.split('/').pop()===s.icon||p.split('/').pop()===s.icon));return k?'<img src="'+B+'art/'+k+'.webp" alt="" loading="lazy">':''}
function forteGraph(D,G,F){const P=G.fortePriority||{},order=['basic_attack','resonance_skill','forte_circuit','resonance_liberation','intro_skill'];
 const col=k=>{const x=P[k]||{},p=x.priority||'normal',mk=p==='primary'?'<span class="ww-fm star" title="Main priority">'+STAR+'<span class="sr">Main priority</span></span>':p==='secondary'?'<span class="ww-fm thumb" title="Also important">'+THUMB+'<span class="sr">Also important</span></span>':'';
  return'<li class="ww-fb'+(k==='forte_circuit'?' mid':'')+' p-'+p+'"><span class="ww-fn s" aria-hidden="true"></span><span class="ww-fn s" aria-hidden="true"></span><span class="ww-fn big">'+(skIcon(D,F,SKT[k])||'<i></i>')+mk+'</span><b>'+esc(SKT[k])+'</b>'+(x.targetLevel?'<small>Aim for Lv. '+x.targetLevel+'</small>':'')+'</li>'};
 const outro=(F.skills||[]).find(s=>s.type==='Outro Skill');
 return'<div class="ww-forte"><ol class="ww-fg" aria-label="Forte priority">'+order.map(col).join('')+'</ol>'+(outro?'<p class="ww-fo"><small>Outro Skill</small> '+esc(outro.n)+' <span class="muted">(not levelled)</span></p>':'')+
  '<p class="ww-fl"><span class="ww-fm star">'+STAR+'</span> Main priority <span class="ww-fm thumb">'+THUMB+'</span> Also important <span class="ww-fm none"></span> Lower priority</p>'+
  (G.forteSummary?'<p><small class="ww-take">Leveling order</small> '+esc(G.forteSummary)+'</p>':'')+
  rdList(order.filter(k=>P[k]&&P[k].note).map(k=>({t:esc(SKT[k]),p:esc(P[k].note)})))+(G.forteNote?'<p class="muted rd-note">'+esc(G.forteNote)+'</p>':'')+'<p class="muted ww-small">The graph shows what to level first. It doesn’t show which nodes you’ve unlocked.</p></div>'}
function teamsHTML(D,G){const A=D.art.files,T=(G.recommendedTeams||[]).filter(t=>t&&t.reviewed);if(!T.length)return'<p class="muted">Teams are still being checked.</p>';
 const por=(id,role,big)=>{const r=D.res[id]||{};return'<a href="/wuwa/builds/'+esc(id)+'" data-link class="ww-tm'+(big?' big':'')+'" style="--a:'+(WEL[r.el]||'#46e0b5')+'">'+(headSrc(id,A)?'<img src="'+headSrc(id,A)+'" alt="" loading="lazy">':'<span class="ww-mono">'+esc((r.n||id)[0])+'</span>')+'<b>'+esc(r.n||id)+'</b>'+(role?'<small>'+esc(role)+'</small>':'')+'</a>'};
 return'<div class="ww-teams">'+T.map(t=>'<article class="ww-team" id="team-'+esc(t.id)+'"><div class="ww-team-h"><b>'+esc(t.title)+'</b>'+(t.labels||[]).map(l=>'<span class="chip ghost">'+esc(l)+'</span>').join('')+(t.purpose?'<span class="muted">'+esc(t.purpose)+'</span>':'')+'</div>'+
  '<div class="ww-team-m">'+por(t.featuredResonatorId,t.featuredRole,true)+'<div class="ww-team-s">'+t.teammates.map(m=>por(m.resonatorId,m.role)).join('')+'</div></div>'+
  '<p>'+esc(t.description)+'</p>'+((t.buffs||[]).length?'<p><small class="ww-take">Key buffs</small> '+t.buffs.map(esc).join(' · ')+'</p>':'')+
  (t.rotationNotes?'<ol class="ww-rot">'+t.rotationNotes.split('\n').filter(Boolean).map(r=>'<li>'+esc(r)+'</li>').join('')+'</ol>':'')+
  ((t.substitutes||[]).length?'<p><small class="ww-take">Swap-ins</small> '+t.substitutes.map(s=>esc(nm(D.res,s.forResonatorId))+' → '+s.resonatorIds.map(r=>esc(nm(D.res,r))).join(', ')+(s.note?' ('+esc(s.note)+')':'')).join(' · ')+'</p>':'')+
  ((t.strengths||[]).length||(t.limitations||[]).length?'<ul class="ww-pc">'+(t.strengths||[]).map(x=>'<li class="ok">'+esc(x)+'</li>').join('')+(t.limitations||[]).map(x=>'<li class="no">'+esc(x)+'</li>').join('')+'</ul>':'')+'</article>').join('')+'</div>'}
const MG=[['boss','Boss'],['weekly','Weekly boss'],['collectible','Collectible'],['enemy','Enemy drop'],['forte','Forte material'],['currency','Currency'],['other','Other']];
const GOALL=q=>'Lv '+q.level+' · Forte '+q.forte+(q.nodes==='none'?' · no nodes':q.nodes==='tier1'?' · first nodes':'');
function matsBody(D,G,F,q){const A=D.art.files,I={materials:{get:id=>D.mats[id],values:()=>Object.values(D.mats)},weapons:{get:id=>D.weapons[id]},upgrade:D.upgrade};if(!GL())return'';const R=GL().slots(G,F,I,q),M=R.M;
 const tile=(z)=>{const x=z.item,m=x.m||{};if(z.key==='exp'){return'<li class="ww-mt q5" title="'+esc(m.n)+'">'+icon(A,'mats/'+x.id,'ww-mi')+'<b>'+n0(x.exp)+'</b><span>Character EXP</span><small class="ww-cat">EXP</small><small>≈ '+n0(x.q)+' '+esc(m.n)+'s ('+n0(m.exp)+' EXP each)</small></li>'}
  return'<li class="ww-mt q'+(m.q||1)+'" title="'+esc(m.n||x.id)+'"><a class="ww-ml" href="/wuwa/materials/'+esc(x.id)+'" data-link aria-label="'+esc(m.n||x.id)+'">'+icon(A,'mats/'+x.id,'ww-mi')+'</a><b>'+(x.derived?'≈':'')+(x.q>=1e6?(x.q/1e6).toFixed(2).replace(/\.?0+$/,'')+'M':n0(x.q))+'</b><span>'+esc(m.n||x.id)+'</span><small class="ww-cat">'+esc(z.label)+'</small>'+(x.parts?'<ul class="ww-cr">'+x.parts.filter(p=>p.q).map(p=>'<li>'+esc(p.label)+' <b>'+n0(p.q)+'</b>'+(p.source!=='game data'?' <i>('+esc(p.source)+')</i>':'')+'</li>').join('')+'</ul>':'<small>'+[x.asc?n0(x.asc)+' ascension':'',x.forte?n0(x.forte)+' Forte':'',x.inh?n0(x.inh)+' Inherent':''].filter(Boolean).join(' · ')+'</small>')+(x.ov?'<small class="ww-ov">Corrected by PawPixl</small>':'')+(((G.materials||{}).farming||{})[x.id]?'<small class="ww-farm">'+esc(G.materials.farming[x.id])+'</small>':'')+'</li>'};
 const filled=R.slots.filter(z=>z.item&&z.group!=='build'),miss=R.slots.filter(z=>z.state==='missing'),bi=R.slots.filter(z=>z.item&&z.group==='build');
 return(M.supported?'':'<p class="ww-gap" role="note">Only the full goal (level 90, Forte 10) is available for this Resonator.</p>')+'<ul class="ww-mats">'+filled.map(tile).join('')+R.overflow.map(x=>tile({item:x,label:'Other',key:'other'})).join('')+'</ul>'+
  (bi.length?'<div class="ww-bi"><p class="ww-bi-h">Weapon / Echo</p><ul class="ww-mats">'+bi.map(z=>'<li class="ww-mt q'+((z.item.m||{}).q||5)+'" title="'+esc(z.item.m.n)+'">'+icon(A,'mats/'+z.item.id,'ww-mi')+(z.item.q!=null?'<b>'+(z.item.derived?'≈':'')+n0(z.item.q)+'</b>':'')+'<span>'+esc(z.item.m.n)+'</span><small>'+({'premium-energy-core':'Levels weapons','premium-sealed-tube':'Levels Echoes','premium-tuner':'Unlocks Echo sub-stats'})[z.item.id]+'</small>'+(z.item.basis?'<small>'+esc(z.item.basis)+'</small>':'')+'</li>').join('')+'</ul><p class="muted ww-small">From the game’s level tables, using only these Premium items. ≈ means an estimate: feeding spare Echoes or weapons gives EXP back, so you’ll usually need fewer. Tuners are exact (10 per sub-stat).</p></div>':'')+
  (miss.length?'<p class="ww-gap" role="note">Not available yet: '+miss.map(z=>z.label).join(', ')+'.</p>':'')+
  (M.inherentSkills.missing?'<p class="ww-gap" role="note">Not included: the two Inherent Skills. The game data has placeholder costs for them, so PawPixl won’t guess. Shell Credits above don’t include them either. They’re added once verified.</p>':M.inherentVerified?'<p class="muted rd-note">Inherent Skills included'+(((G.materials||{}).overrides||[]).some(o=>o.group==='inherentSkills')?' (checked in-game by PawPixl).':M.inherentWeb?' (the standard cost, cross-checked on three guide sites; the game files hold a stand-in).':' (from game data).')+'</p>':'')+
  '<p class="muted ww-small">Character and Forte materials, plus Shell Credits for the whole build: the character, the main weapon (leveling and ascension) and 5 Echoes (to +25, fully tuned). Weapon ascension materials aren’t included. Character leveling credits use guide totals (0.35 per EXP) because the game files don’t list them; everything else comes from game data.</p>'+((G.materials&&G.materials.notes)||[]).map(n=>'<p class="muted rd-note">'+esc(n)+'</p>').join('')}
function matsHTML(D,G,F){const q=GL()?GL().goalOf(G):{level:90,forte:10,nodes:'all'};PAGE.goal=q;
 const opt=(v,L,f)=>L.map(n=>'<option value="'+n+'"'+(String(n)===String(v)?' selected':'')+'>'+f(n)+'</option>').join('');
 return'<div class="ww-goal" role="group" aria-label="Leveling goal"><label>Level <select data-wwgoal="level">'+opt(q.level,[20,40,50,60,70,80,90],n=>n)+'</select></label><label>Forte <select data-wwgoal="forte">'+opt(q.forte,[1,2,3,4,5,6,7,8,9,10],n=>n)+'</select></label><label>Stat nodes <select data-wwgoal="nodes">'+opt(q.nodes||'all',['all','tier1','none'],n=>({all:'All 8',tier1:'First 4',none:'None'})[n])+'</select></label></div><div id="wwmats">'+matsBody(D,G,F,q)+'</div>'}
function buildSecs(D,G,b){return sec('why-weapons','Weapons',b.weapons.length,weaponsHTML(D,b))+sec('why-echoes','Echoes',b.echoBuilds.length,echoHTML(D,b))+sec('why-mains','Main stats',3,mainsHTML(b))+sec('why-targets','Stat targets',(b.statTargets||[]).filter(t=>t.enabled!==false).length,targetsHTML(b))}
/* /wuwa/farm/<id>: the "Materials needed" page the guide links to (the same place Genshin's guide links to /genshin/farm/<id>).
   The materials list and leveling goal are the guide page's own (matsHTML), from the published guide and game data. */
async function farm(id){if(!/^[a-z0-9-]{1,40}$/.test(id))return missing();const GI=await guides();const gi=GI.find(g=>g.id===id);if(!gi)return missing();
 let G,F;try{G=await get('guides/'+id+'.json');F=await get('db/resonators/'+G.resonatorId+'.json')}catch(e){return missing()}if(G.game!=='wuwa'||F.game!=='wuwa')return missing();theme();nav('builds');await loadGuideLib();
 const[R,W,E,S,MT,A]=await Promise.all([db('resonators'),db('weapons'),db('echoes'),db('sonata'),db('materials'),art()]);const D={guide:G,facts:F,res:map(R),weapons:map(W),echoes:map(E),sonata:map(S),mats:map(MT),art:{files:A}};try{D.upgrade=(await get('db/echo-rules.json')).upgrade||null}catch(e){D.upgrade=null}
 PAGE={D,cfg:buildOf(G).id,def:buildOf(G).id,cards:[],fmt:'full',farm:true};const name=F.n;H.meta(name+' Materials (Wuthering Waves)','Every ascension and Forte material '+name+' needs in Wuthering Waves, and where to farm it.');
 return'<section class="ww"><a href="/wuwa/builds/'+esc(id)+'" data-link class="muted" style="font-weight:600;text-decoration:none">← '+esc(name)+' build guide</a><header class="ww-head"><span class="eyebrow">Materials needed</span><h1 class="disp">'+esc(name)+'</h1><p class="muted">Ascension and Forte materials, and where to farm them. Pick a leveling goal to change the totals.</p></header><div class="panel">'+matsHTML(D,G,F)+'</div></section>'}
async function guide(id){if(!/^[a-z0-9-]{1,40}$/.test(id))return missing();
 const GI=await guides();const gi=GI.find(g=>g.id===id);if(!gi)return missing();
 let G,F;try{G=await get('guides/'+id+'.json');F=await get('db/resonators/'+G.resonatorId+'.json')}catch(e){return missing()}let ED={entries:[]};try{ED=await get('editorial/resonator/'+G.resonatorId+'.json')}catch(e){}const EDP={};(ED.entries||[]).forEach(e=>EDP[e.part]=e);
 if(G.game!=='wuwa'||F.game!=='wuwa'||G.schemaVersion!=='1.0')return missing();theme();nav('builds');await loadGuideLib();
 const[R,W,E,S,MT,A]=await Promise.all([db('resonators'),db('weapons'),db('echoes'),db('sonata'),db('materials'),art()]);const D={guide:G,facts:F,res:map(R),weapons:map(W),echoes:map(E),sonata:map(S),mats:map(MT),art:{files:A}};try{D.upgrade=(await get('db/echo-rules.json')).upgrade||null}catch(e){D.upgrade=null}
 const b0=buildOf(G);PAGE={D,cfg:b0.id,def:b0.id,cards:gi.cards||[],fmt:'full'};const name=F.n;
 const e0=b0.echoBuilds[0]||{};H.meta(name+' Build Guide (Wuthering Waves '+G.gameVersion+')','Best '+name+' build in Wuthering Waves '+G.gameVersion+': '+(b0.weapons[0]?nm(D.weapons,b0.weapons[0].weaponId)+', ':'')+((e0.sonataSets||[])[0]?nm(D.sonata,e0.sonataSets[0].sonataId)+', ':'')+(e0.mainEchoId?nm(D.echoes,e0.mainEchoId)+', ':'')+'Echo main stats, Forte priority and teams.');
 const draft=G.status!=='published'?'<p class="ww-pv" role="note">Draft guide. Visitors can’t see it until it’s published.</p>':'';
 const chips='<span class="chip" style="background:'+(WEL[F.el]||'')+'">'+esc(F.el)+'</span><span class="chip ghost">'+esc(F.wt)+'</span><span class="chip ghost">'+'★'.repeat(F.r||5)+'</span>';
 const nT=(G.recommendedTeams||[]).filter(t=>t&&t.reviewed).length;
 const gmh='<nav class="gmh" aria-label="On this page"><div class="gmh-t"><b>'+esc(name)+'</b><span class="gmh-c"><span class="chip">'+esc(F.el)+'</span><span class="chip ghost">'+esc(G.role||'')+'</span><span class="chip ghost">'+G.builds.length+' builds</span></span></div><div class="gmh-j"><a href="#why-echoes" data-jump="why-echoes">Build</a><a href="#why-forte" data-jump="why-forte">Forte</a><a href="#why-teams" data-jump="why-teams">Teams</a><a href="#why-materials" data-jump="why-materials">Materials</a></div><div class="gmh-a"><button type="button" class="btn ghost" data-wwenl>'+ICO.enl+'Enlarge card</button></div></nav>';
 const fmts=[['full','Website card'],['story','Vertical'],['square','Square'],['thumb','Thumbnail'],['team','Team'],['mats','Materials']];
 const CK=[['build','Build card'],['items','Item guide'],['why','Companion']].filter(([k])=>k==='build'||(gi.cards||[]).includes(k));
 const cardTabs=CK.length>1?'<div class="ww-seg ww-cards" role="tablist" aria-label="Cards">'+CK.map(([k,t2],i)=>'<button type="button" role="tab" data-wwcard="'+k+'" aria-selected="'+(i===0)+'"'+(i===0?' aria-pressed="true"':'')+'>'+t2+'</button>').join('')+'</div>':'';
 const modeSel=G.builds.length>1?'<div class="ww-mode"><label for="wwmode">Mode</label><select id="wwmode">'+G.builds.map(c=>'<option value="'+esc(c.id)+'"'+(c.id===PAGE.cfg?' selected':'')+'>'+esc(c.name)+(c.role?' · '+esc(c.role):'')+'</option>').join('')+'</select></div>':'';
 const left='<div>'+modeSel+cardTabs+'<div class="stage ww-stage" id="wwstage"><canvas id="wwcard" role="img" aria-label="'+esc(name)+' build card"></canvas><img id="wwimg" alt="" hidden data-base="'+B+'guides/'+esc(id)+'/" data-v="'+esc(gi.cardsAt||'')+'"></div>'+
  '<div class="ww-cardbar">'+
  '<div class="ww-seg ww-fmts" role="group" aria-label="Card format">'+fmts.map(([k,t])=>'<button data-wwfmt="'+k+'"'+(k==='full'?' aria-pressed="true"':'')+'>'+t+'</button>').join('')+'</div></div>'+
  '<p class="muted ww-fmtnote" id="wwfn">1080 × 1350 · website and Instagram</p>'+
  '<div class="panel ww-quick"><div class="eyebrow">Quick summary</div><p>'+esc(G.summary)+'</p><ul class="ww-pc">'+(G.pros||[]).map(x=>'<li class="ok">'+esc(x)+'</li>').join('')+(G.cons||[]).map(x=>'<li class="no">'+esc(x)+'</li>').join('')+'</ul></div></div>';
 /* the kit and chain in PawPixl's own words: only reviewed explanations are published; the game's own text is never shown */
 const facts=e=>(e.facts||[]).length?'<ul class="ww-facts">'+e.facts.map(x=>'<li><b>'+esc(x.label)+'</b> '+esc(String(x.value))+(x.condition?' <small>('+esc(x.condition)+')</small>':'')+'</li>').join('')+'</ul>':'';
 const expl=(part)=>{const e=EDP[part];return e?'<p>'+esc(e.summary)+'</p>'+facts(e)+(e.take?'<p><small class="ww-take">PawPixl take</small> '+esc(e.take)+'</p>':''):'<p class="muted ww-pending">PawPixl’s explanation is on the way.</p>'};
 const chain=(F.chain||[]).map(c=>{const pick=((G.chain||{}).stop||[]).includes(c.i);return'<div class="ww-ch'+(pick?' pick':'')+'"><div class="ww-ch-h"><span class="ww-ch-n">S'+c.i+'</span><b>'+esc(c.n)+'</b>'+(pick?'<span class="chip">PawPixl pick</span>':'')+'</div>'+expl('chain:'+c.i)+((G.chain||{}).analysis&&G.chain.analysis[c.i]?'<p><small class="ww-take">PawPixl take</small> '+esc(G.chain.analysis[c.i])+'</p>':'')+'</div>'}).join('');
 const SKK={'Basic Attack':'basic_attack','Resonance Skill':'resonance_skill','Forte Circuit':'forte_circuit','Resonance Liberation':'resonance_liberation','Intro Skill':'intro_skill','Outro Skill':'outro_skill','Tune Break':'tune_break'};let inh=0;
 const kit='<details class="ww-kit"><summary>How '+esc(F.n)+'’s kit works</summary><p class="muted ww-small">Explained by PawPixl. Numbers are checked against the game data'+(ED.entries&&ED.entries.length?' (version '+esc(ED.entries[0].checked)+')':'')+'.</p>'+(F.skills||[]).filter(s=>s.type!=='Tune Break').map(s=>{const k=s.type==='Inherent Skill'?'inherent_'+(++inh):SKK[s.type];return'<div class="ww-sk"><b>'+esc(s.type)+' · '+esc(s.n)+'</b>'+expl('skill:'+k)+'</div>'}).join('')+'</details>';
 const side='<div class="side"><div class="panel"><div class="row" style="gap:8px">'+chips+'<span class="chip ghost">Version '+esc(G.gameVersion)+'</span></div><h1 class="disp" style="margin-top:14px">'+esc(name)+'</h1><p class="muted" style="margin:6px 0 4px">'+(G.lastReviewed?'Reviewed '+esc(fmt(G.lastReviewed))+' · ':'')+esc(G.role||'')+'</p><p class="ww-labels">'+(G.tags||[]).map(l=>'<span class="chip ghost">'+esc(l)+'</span>').join(' ')+'</p>'+
  '<div class="row"><button class="btn go" id="wwdl">'+ICO.dl+'Download card</button><button class="btn" id="wwshare">'+ICO.share+'Share</button></div><p class="acctline"><span>Build with what you have: every pick lists a cheaper option.</span></p></div>'+
  '<div class="panel bvars whyfull rd"><div class="eyebrow rd-h">Why each pick works</div><div id="wwbuild">'+buildSecs(D,G,b0)+'</div>'+
  sec('why-forte','Forte priority',5,forteGraph(D,G,F)+kit)+
  sec('why-chain','Resonance Chain',(F.chain||[]).length,'<p class="muted rd-note">'+esc((G.chain||{}).stopWhy||'')+'</p>'+chain)+
  sec('why-teams','Teams',nT,teamsHTML(D,G))+
  sec('why-materials','Materials',null,matsHTML(D,G,F))+
  '</div><p class="muted ww-src">Game facts from the released '+esc(G.gameVersion)+' game data. Build advice written by PawPixl and checked against current guides. Wuthering Waves and its art belong to Kuro Games; PawPixl is a fan site.</p></div>';
 return'<section class="ww-guide">'+pvNote()+draft+'<a class="muted" href="/wuwa/builds" data-link>← All Resonators</a>'+gmh+'<div class="view">'+left+side+'</div></section>'}
function loadGuideLib(){return window.PPWuwaGuide?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='/wuwaguide.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}

/* Reference directories: the Genshin library component (dbtabs, shead, etabs, search, rarity buttons, dbgrid of dbcard with a
   rarity-framed picture), fed with WuWa data. Same classes and markup as pWeapons / pArtifacts / pMaterials in app.js, so every
   WuWa directory looks and behaves like its Genshin counterpart. Only facts the data holds are shown; the game's own text never is. */
const DFS={};const dfs=k=>DFS[k]||(DFS[k]={t:'',r:0,q:''});
const dirHead=(title,sub)=>'<div class="shead"><div><div class="eyebrow">Wuthering Waves</div><h1 class="disp" style="font-size:clamp(40px,6vw,64px)">'+esc(title)+'</h1><p class="muted" style="margin:6px 0 0">'+sub+'</p></div></div>';
const etab=(attr,val,on,label,c0,c1)=>'<button class="etab'+(attr==='data-r'?' dbr':'')+'" '+attr+'="'+esc(val)+'" aria-pressed="'+(on?'true':'false')+'" style="--c0:'+(c0||'#3a4366')+';--c1:'+(c1||'#6d7aa8')+'">'+esc(label)+'</button>';
/* o: key, title, sub, what (search word), typeLabel, types [[value,label]], ranks [5,4,3] or null, searchFirst, cards [{href,ic,n,small,t,r}] */
function dirHTML(o){const F=dfs(o.key);const types=(o.types||[]).length?'<div class="etabs" role="group" aria-label="'+esc(o.typeLabel||'Type')+'">'+etab('data-wt','',!F.t,'All')+o.types.map(([v,l])=>etab('data-wt',v,F.t===v,l)).join('')+'</div>':'';
 const search='<div class="row" style="margin-bottom:'+(o.searchFirst&&types?12:18)+'px;gap:8px;flex-wrap:wrap"><input class="search" id="dbq" type="search" placeholder="Search '+esc(o.what)+'" value="'+esc(F.q)+'" aria-label="Search '+esc(o.what)+'">'+(o.ranks||[]).map(r=>etab('data-r',r,F.r===r,r+'★',RAR[r][0],RAR[r][1])).join('')+'</div>';
 return'<section>'+pvNote()+libTabs(o.key)+dirHead(o.title,o.sub)+(o.searchFirst?search+types:types+search)
 +'<div class="dbgrid" id="dbgrid" data-dir="'+esc(o.key)+'">'+o.cards.map(c=>'<a class="dbcard" href="'+esc(c.href)+'" data-link data-t="'+esc(c.t==null?'':c.t)+'" data-r="'+(c.r||0)+'" data-n="'+esc(String(c.n).toLowerCase())+'">'+c.ic+'<b>'+esc(c.n)+'</b><small><span>'+esc(c.small||'')+'</span></small></a>').join('')
 +'<div class="panel empty" id="dbnone" hidden><b>No matches</b>Try another '+(types?'type or ':'')+'name.</div></div></section>'}
async function weapons(){theme();nav('weapons');H.meta('Wuthering Waves Weapons','Every released Wuthering Waves weapon, by type and rarity.');
 const[W0,A]=await Promise.all([db('weapons'),art()]);const W=W0.slice().sort((a,b)=>(b.r||0)-(a.r||0)||a.n.localeCompare(b.n));
 return dirHTML({key:'weapons',title:'Weapons',what:'weapons',typeLabel:'Weapon type',sub:'<span>'+W.length+'</span> <span>weapons. Tap one for its upgrade materials and how to get it.</span>',types:WT.filter(t=>W.some(w=>w.wt===t)).map(t=>[t,t]),ranks:[5,4,3],
  cards:W.map(w=>({href:'/wuwa/weapons/'+w.id,ic:dbic(A,'weapons/'+w.id,w.r,''),n:w.n,small:w.wt||'',t:w.wt||'',r:w.r||0}))})}
/* the same filters as the Genshin libraries: group, rarity (3★ means 3★ and below), name */
function dirWire(m){const grid=m.querySelector('#dbgrid[data-dir]');if(!grid)return;const F=dfs(grid.dataset.dir),cards=[...grid.querySelectorAll('.dbcard')],none=grid.querySelector('#dbnone');
 const draw=()=>{const q=F.q.trim().toLowerCase();let n=0;cards.forEach(c=>{const r=+c.dataset.r,ok=(!F.t||c.dataset.t.split(' ').includes(F.t))&&(!F.r||(F.r===3?r<=3:r===F.r))&&(!q||c.dataset.n.includes(q));c.hidden=!ok;if(ok)n++});if(none)none.hidden=n>0};draw();
 m.querySelectorAll('[data-wt]').forEach(b=>b.onclick=()=>{F.t=b.dataset.wt;m.querySelectorAll('[data-wt]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));draw()});
 m.querySelectorAll('.dbr').forEach(b=>b.onclick=()=>{const r=+b.dataset.r;F.r=F.r===r?0:r;m.querySelectorAll('.dbr').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.r===F.r)));draw()});
 const q=m.querySelector('#dbq');if(q)q.oninput=()=>{F.q=q.value;draw()}}

async function echoes(){theme();nav('echoes');H.meta('Wuthering Waves Echoes','Wuthering Waves Echoes: cost and Sonata sets, checked by PawPixl.');
 const[E,S,A]=await Promise.all([db('echoes'),db('sonata'),art()]);const SN=map(S);const L=E.slice().sort((a,b)=>(b.cost||0)-(a.cost||0)||a.n.localeCompare(b.n));
 return dirHTML({key:'echoes',title:'Echoes',what:'Echoes',typeLabel:'Echo cost',sub:'<span>'+E.length+'</span> <span>Echoes. Tap one for its Sonata sets and where it comes from.</span>',types:[4,3,1].filter(c=>E.some(e=>e.cost===c)).map(c=>[String(c),c+'-cost']),
  cards:L.map(e=>{const st=e.sets||[];return{href:'/wuwa/echoes/'+e.id,ic:dbic(A,'echoes/'+e.id,e.cost===4?5:e.cost===3?4:3,''),n:e.n,small:(e.cost?e.cost+'-cost':'cost being checked')+(st.length?' · '+nm(SN,st[0])+(st.length>1?' +'+(st.length-1):''):''),t:String(e.cost||''),r:0}})})}

async function page(parts){const h=await page0(parts),k=({shops:'sources'})[parts[1]]||parts[1];return typeof h==='string'&&RES.some(([x])=>x===k)&&!/That page isn’t here/.test(h)&&!/class="dbtabs"/.test(h)?resNav(k)+h:h}
async function page0(parts){const p=parts.slice(1);PAGE=null;
 if(!p.length)return home();
 if((p[0]==='roster'||p[0]==='teams')&&p.length===1)return roster(p[0]);
 if(p[0]==='guides'&&p.length===1)return hub();
 if(p[0]==='builds'&&p.length===1)return builds();
 if(p[0]==='builds'&&p.length===2)return guide(p[1]);
 if(p[0]==='farm'&&p.length===2)return farm(p[1]);
 if(p[0]==='weapons'&&p.length===1)return weapons();
 if(p[0]==='echoes'&&p.length===1)return echoes();
 if(p.length===2&&/^[a-z0-9-]{1,60}$/.test(p[1])){if(p[0]==='weapons')return weapon(p[1]);if(p[0]==='echoes')return echo(p[1]);if(p[0]==='sonata')return sonataPage(p[1]);if(p[0]==='materials')return material(p[1]);if(p[0]==='sources')return source(p[1]);if(p[0]==='enemies')return enemy(p[1]);if(p[0]==='shops')return shop(p[1])}
 if(p.length===1){if(p[0]==='sonata')return sonatas();if(p[0]==='materials')return materials();if(p[0]==='sources')return sources();if(p[0]==='enemies')return enemies()}
 return missing()}

/* ---------- the item library: every weapon, Echo, Sonata set, material and farming source has its own page ----------
   Same layout and classes as the Genshin item pages (dbtabs, dbhero, dbhead, mchip, pop-c). Relationships come from
   precomputed files (db/relations.json, db/sources.json, db/material-sources.json) and from the published guides index
   (each guide lists what it recommends), so nothing is scanned at page time. Only verified links are shown; anything
   not known yet says so. */
const RAR={5:['#a8692f','#e0a54e'],4:['#6b4f9e','#a681d6'],3:['#3d6c99','#6aa6d6'],2:['#3f7a5b','#6fb48d'],1:['#5c636e','#8b939e']};
const dbic=(A,p,r,cls)=>{const R=RAR[r]||RAR[3];return'<span class="dbic'+(cls?' '+cls:'')+'" style="--r0:'+R[0]+';--r1:'+R[1]+'">'+(A[p]?'<img src="'+B+'art/'+p+'.webp" alt="" loading="lazy">':'')+'</span>'};
const mchip=(href,A,p,r,n)=>'<a class="mchip" href="'+href+'" data-link>'+dbic(A,p,r,'xs')+'<span>'+esc(n)+'</span></a>';
const rel=()=>get('db/relations.json').catch(()=>({matRes:{},setEchoes:{},srcRes:{}}));
const srcList=()=>get('db/sources.json').then(d=>d.list).catch(()=>[]);
const matSrc=()=>get('db/material-sources.json').then(d=>Object.fromEntries(d.list.map(x=>[x.id,x.sources]))).catch(()=>({}));
const SKN={weekly:'Weekly bosses',boss:'Bosses',forgery:'Forgery Challenges',tacet:'Tacet Fields',enemy:'Enemies',region:'Regions',collect:'Collection',shop:'Shops',synthesis:'Synthesis',other:'Other'};
const SK1={weekly:'Weekly boss',boss:'Boss',forgery:'Forgery Challenge',tacet:'Tacet Field',enemy:'Enemy family',region:'Region',collect:'Collection',shop:'Shop',synthesis:'Synthesis',other:'Other'};
const GRP={forte:'Forte materials',boss:'Boss materials',weekly:'Weekly boss materials',enemy:'Enemy drops',collectible:'Collectibles',exp:'Resonator EXP','weapon-exp':'Weapon EXP','echo-upgrade':'Echo upgrades',currency:'Currency'};
const libTabs=cur=>'<div class="dbtabs">'+[['weapons','Weapons'],['echoes','Echoes'],['sonata','Sonata sets'],['materials','Materials'],['enemies','Enemies'],['sources','Farming']].map(([k,t2])=>'<a href="/wuwa/'+k+'" data-link'+(cur===k?' aria-current="page"':'')+'>'+t2+'</a>').join('')+'</div>';
const backBtn=()=>history.length>1?'<button class="btn ghost ww-back" type="button" data-wwback>← Back</button>':'';
const faces=(A,RM,list)=>'<div class="pop-g">'+list.map(([id,sub])=>{const r=RM[id]||{};return'<a href="/wuwa/builds/'+esc(id)+'" data-link class="pop-c" title="'+esc(r.n||id)+'">'+head(id,A,r.n,r.el,'sm')+'<span><b>'+esc(r.n||id)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span></a>'}).join('')+'</div>';
const recBy=(GI,kind,id)=>GI.filter(g=>((g.refs||{})[kind]||[]).includes(id));
const emptyP=t2=>'<p class="muted" style="margin:0">'+esc(t2)+'</p>';
const pnl=(t2,body,cls)=>'<div class="panel'+(cls?' '+cls:'')+'"><div class="eyebrow" style="margin-bottom:10px">'+esc(t2)+'</div>'+body+'</div>';
const headP=(st,chips,name,p2)=>'<div class="row" style="gap:8px;flex-wrap:wrap">'+(st?'<span class="dbst" aria-label="'+st+' star">'+'★'.repeat(st)+'</span>':'')+chips.filter(Boolean).map((c,i)=>'<span class="chip'+(i?' ghost':'')+'">'+esc(c)+'</span>').join('')+'</div><h1 class="disp" style="margin-top:12px">'+esc(name)+'</h1>'+(p2?'<p class="muted" style="margin:0;line-height:1.6">'+p2+'</p>':'');
const detail=o=>'<section class="ww ww-lib">'+pvNote()+libTabs(o.tab)+'<div class="row" style="gap:10px;align-items:center;flex-wrap:wrap"><a class="muted" style="font-weight:600;text-decoration:none" href="/wuwa/'+o.tab+'" data-link>← '+esc(o.all)+'</a>'+backBtn()+'</div><div class="view dbview" style="margin-top:14px"><div class="side"><div class="panel dbhero dbtop">'+o.hero+'</div>'+(o.left||[]).join('')+'</div><div class="side"><div class="panel dbhead">'+o.head+'</div>'+(o.right||[]).join('')+'</div></div>'+((o.below||[]).length?'<div class="dbbelow">'+o.below.join('')+'</div>':'')+'</section>';
const edSum=async(k,rk)=>{try{const f=await get('editorial/'+k+'.json');const L=(f.entries||[]).filter(e=>e&&e.summary);if(!L.length)return'';const R=Array.isArray(rk)&&rk.some(Boolean)&&L.length===1&&(L[0].facts||[]).length===rk.length?rk:null;return L.map(e=>(L.length>1&&e.label?'<p class="ww-edl"><b>'+esc(e.label)+'</b></p>':'')+(R?'<div class="ww-rk" role="group" aria-label="Weapon rank">'+[1,2,3,4,5].map(n=>'<button type="button" data-wwrk="'+n+'" aria-pressed="'+(n===1)+'">R'+n+'</button>').join('')+'</div>':'')+'<p>'+esc(R?e.summary.replace(/ ?Numbers are for Rank 1\.$/,''):e.summary)+'</p>'+((e.facts||[]).length?'<ul class="ww-facts">'+e.facts.map((x,i)=>'<li><b>'+esc(x.label)+'</b> <span'+(R&&R[i]?' data-wwv="'+esc(R[i].join('|'))+'"':'')+'>'+esc(String(x.value))+'</span>'+(x.condition?' <small>('+esc(x.condition)+')</small>':'')+'</li>').join('')+'</ul>':'')+(e.take?'<p><small class="ww-take">PawPixl take</small> '+esc(e.take)+'</p>':'')).join('')}catch(e){return''}};
if(typeof document!=='undefined'&&!window.__wwrk){window.__wwrk=1;document.addEventListener('click',ev=>{const b=ev.target&&ev.target.closest&&ev.target.closest('[data-wwrk]');if(!b)return;const p=b.closest('.panel');if(!p)return;const n=+b.dataset.wwrk;p.querySelectorAll('[data-wwrk]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));p.querySelectorAll('[data-wwv]').forEach(x=>{const v=x.dataset.wwv.split('|');x.textContent=v[n-1]||v[0]})})}
/* ---------- how to get it (Acquisition Registry: db/acquisition.json holds only verified records; uncertain ones stay in the Studio) ---------- */
let ACQ=null;const acq=()=>ACQ||(ACQ=get('db/acquisition.json').catch(()=>null));
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dt=s=>{if(!s)return'';const[y,m,d]=s.split('-').map(Number);return d+' '+MON[m-1]+' '+y};
const span=r=>r.start&&r.end?dt(r.start)+' to '+dt(r.end):'';
function acqSrc(A2,list){const ids=[...new Set(list.flatMap(x=>x.src||[]))],web=ids.filter(i=>i!=='game'&&i!=='owner'&&A2.sources[i]);
 return'<p class="muted ww-acqsrc">Checked '+esc(dt(A2.at))+(ids.includes('game')?' against the game’s own data ('+esc(A2.gameVersion||(A2.game!=='wuwa'&&A2.game)||'')+')':'')+(ids.includes('owner')?', confirmed by PawPixl':'')+(web.length?'. Dates and events cross-checked with: '+web.map(i=>'<a href="'+esc(A2.sources[i].u)+'" rel="noopener nofollow" target="_blank">'+esc(A2.sources[i].t)+'</a>').join(', '):'')+'.</p>'}
const ingr=(A,MM,list)=>'<div class="mchips">'+list.map(i=>i.k==='material'&&i.id&&MM[i.id]?mchip('/wuwa/materials/'+esc(i.id),A,'mats/'+i.id,MM[i.id].q||3,String(MM[i.id].n).replace(/^"|"$/g,'')+' × '+n0(i.q)):'<span class="mchip nolink"><span>'+esc(i.n||'?')+(i.q?' × '+n0(i.q):'')+'</span></span>').join('')+'</div>';
async function howToGet(kind,id,o){const A2=await acq();if(!A2)return'';const list=(A2.items[kind]||{})[id]||[];
 if(!list.length)return pnl('How to get it',emptyP((A2.pending[kind]||[]).includes(id)?'PawPixl is still checking how to get this, so nothing is shown until it’s confirmed.':'PawPixl hasn’t confirmed a way to get this yet.'),'ww-acq');
 const av=list.some(x=>x.now===true||x.permanent)?'now':list.every(x=>x.now===false)?'not-now':null,A=o.A,MM=o.MM||{},EN=o.EN||{};
 const badge=av==='now'?'<p class="ww-av ok">You can get it now.</p>':av==='not-now'?'<p class="ww-av no">Not obtainable right now. '+(kind==='weapon'?'It isn’t on any banner or reward at the moment.':'')+'</p>':'';
 const row=x=>{let b='<li><b>'+esc(x.label)+'</b>';
  if(x.runs&&x.runs.length){const d=x.runs.find(r=>r.debut),now=x.runs.find(r=>r.now),past=x.runs.filter(r=>!r.debut&&!r.now);
   b+='<div class="muted">'+[d?'Debuted in '+esc(d.ver)+' ('+esc(span(d))+')':'',now?'<span class="ww-now">On a banner now, until '+esc(dt(now.end))+'</span>':'',past.length?'Also featured in '+past.map(r=>esc(r.ver)).join(', '):''].filter(Boolean).join('. ')+'.</div>'}
  else if(x.m==='event'||x.m==='quest')b+='<div class="muted">'+esc(x.where.n||'')+(x.ver?' (version '+esc(x.ver)+')':'')+(x.end&&x.now===false?'. Ended '+esc(dt(x.end)):'')+'.</div>';
  if(x.m==='chest'&&(x.where.from||[]).length)b+='<div class="muted">Get the chest: '+esc(x.where.from.join('; '))+'.</div>';
  if(x.m==='crafting'&&x.recipe){b+=ingr(A,MM,x.recipe.in);if(x.recipe.needs)b+='<div class="muted">Needs the '+esc(x.recipe.needs)+(x.recipe.from?' ('+esc(x.recipe.from)+')':'')+'.</div>'}
  if(x.m==='synthesis'&&x.recipe)b+='<div class="muted">Made from:</div>'+ingr(A,MM,x.recipe.in);
  if(x.m==='enemy-drop'&&x.where.enemies)b+='<div class="mchips">'+x.where.enemies.map(e=>'<a class="mchip" href="/wuwa/enemies/'+esc(e)+'" data-link><span>'+esc((EN[e]||{}).n||e)+'</span></a>').join('')+'</div>';
  if(x.m==='enemy-drop'&&x.where.kind==='enemy')b+='<div class="mchips"><a class="mchip" href="/wuwa/enemies/'+esc(x.where.id)+'" data-link><span>'+esc(x.where.n)+(x.where.class?' · '+esc(x.where.class):'')+'</span></a></div>'+((x.where.loc||[]).length?'<div class="muted">Where: '+esc(x.where.loc.join('; '))+(x.where.how?'. '+esc(x.where.how.replace(/^[^;]*;\s*/,'')):'')+'.</div>':'');
  if(x.m==='boss-drop'&&x.where.id)b+='<div class="mchips"><a class="mchip" href="/wuwa/enemies/'+esc(x.where.id)+'" data-link><span>'+esc(x.where.n)+'</span></a></div>';
  if(x.m==='shop'&&x.price)b+='<div class="muted">'+(x.price.map(p=>n0(p.q)+' '+esc(p.n||'')).join(' + ')||'')+(typeof x.limit==='number'&&x.limit>0?', up to '+n0(x.limit):'')+'.</div>';
  if(['forgery','weekly','collect','boss-drop','shop'].includes(x.m)&&x.where.id&&/^(boss|forgery|weekly|region|enemy|shop|tacet|collect)-/.test(x.where.id))b+='<div class="mchips"><a class="mchip" href="/wuwa/sources/'+esc(x.where.id)+'" data-link><span>'+esc(x.where.n)+'</span></a></div>';
  return b+'</li>'};
 return pnl('How to get it',badge+'<ul class="ww-acql">'+list.map(row).join('')+'</ul>'+acqSrc(A2,list),'ww-acq')}
const useL=u=>u==='af'?'Ascension and Forte':u==='a'?'Ascension':'Forte';
async function weapon(id){const[W,R,A,GI,MT]=await Promise.all([db('weapons'),db('resonators'),art(),guides(),db('materials'),acq()]);const MM=map(MT);const w=W.find(x=>x.id===id);if(!w)return missing();theme();nav('weapons');const RM=map(R);
 H.meta(w.n+' · Wuthering Waves weapon',w.n+': '+(w.r||'')+'★ '+w.wt+'. Which Resonators can equip it and who PawPixl recommends it for.');
 const rec=recBy(GI,'w',id),can=R.filter(r=>r.wt===w.wt).sort((a,b)=>(b.r||0)-(a.r||0)||a.n.localeCompare(b.n)),ex=await edSum('weapon/'+id,w.rk);
 return detail({tab:'weapons',all:'All weapons',hero:dbic(A,'weapons/'+id,w.r,'big'),head:headP(w.r,[w.wt,'Weapon'],w.n,''),
  left:[(w.st||[]).length?pnl('Stats at Lv 90','<div class="ww-stats">'+w.st.map(x=>'<div class="ww-stat"><small>'+esc(x[0]==='ATK'&&/%$/.test(x[2])?'ATK %':x[0]==='ATK'?'Base ATK':x[0])+'</small><b>'+esc(x[2])+'</b><span>Lv 1: '+esc(x[1])+'</span></div>').join('')+'</div>'):'',pnl('Ascension materials (Lv 1 to 90)',(w.asc||[]).length?'<div class="mchips">'+w.asc.map(x=>{const m=MM[x.id]||{};return mchip('/wuwa/materials/'+esc(x.id),A,'mats/'+x.id,m.q||3,String(m.n||x.id).replace(/^"|"$/g,'')+' × '+n0(x.q))}).join('')+'</div>':emptyP('No ascension materials are listed for this weapon in the game data.'))],
  right:[await howToGet('weapon',id,{A,MM}),ex?pnl('PawPixl’s explanation',ex):'',pnl('Recommended by PawPixl for',rec.length?faces(A,RM,rec.map(g=>[g.resonatorId,'Build guide'])):emptyP('No published PawPixl guide recommends this weapon yet.'))],
  below:[pnl('Can be equipped by ('+can.length+')',faces(A,RM,can.map(r=>[r.id,r.el]))+'<p class="muted" style="font-size:12.5px;margin:10px 0 0">Every '+esc(w.wt)+' Resonator can equip it. That alone isn’t a recommendation.</p>','popw')]})}
async function echo(id){const[E,S,R,A,GI,EL]=await Promise.all([db('echoes'),db('sonata'),db('resonators'),art(),guides(),db('enemies').catch(()=>[])]);const EN=map(EL);const e=E.find(x=>x.id===id);if(!e)return missing();theme();nav('echoes');const SM=map(S),RM=map(R);
 H.meta(e.n+' · Wuthering Waves Echo',e.n+': '+(e.cost||'?')+'-cost Echo. Sonata sets and the PawPixl builds that use it.');
 const rec=recBy(GI,'e',id),ex=await edSum('echo/'+id);
 return detail({tab:'echoes',all:'All Echoes',hero:dbic(A,'echoes/'+id,e.cost===4?5:e.cost===3?4:3,'big'),head:headP(0,[(e.cost||'?')+'-cost','Echo'],e.n,''),
  left:[pnl('Sonata sets it counts for',(e.sets||[]).length?'<div class="mchips">'+e.sets.map(s=>mchip('/wuwa/sonata/'+esc(s),A,'sonata/'+s,5,(SM[s]||{}).n||s)).join('')+'</div>':emptyP('This Echo isn’t part of a Sonata set in the game data.'))],
  right:[await howToGet('echo',id,{A,EN}),!(((await acq())||{items:{echo:{}}}).items.echo[id])&&(e.loc||[]).length?pnl('Where to find it','<ul class="mlist">'+e.loc.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul><p class="muted" style="font-size:12.5px;margin:8px 0 0">From the game’s own map.</p>'):'',pnl('PawPixl’s explanation',ex||emptyP('PawPixl’s explanation of this Echo is on the way.')),pnl('Main Echo in PawPixl builds',rec.length?faces(A,RM,rec.map(g=>[g.resonatorId,'Build guide'])):emptyP('No published PawPixl guide uses this Echo yet.'))]})}
async function sonataPage(id){const[S,E,R,A,GI,X]=await Promise.all([db('sonata'),db('echoes'),db('resonators'),art(),guides(),rel()]);const s=S.find(x=>x.id===id);if(!s)return missing();theme();nav('sonata');const EM=map(E),RM=map(R);
 H.meta(s.n+' · Wuthering Waves Sonata set',s.n+': '+(s.pc||[]).join(' and ')+'-piece Sonata set. Its Echoes and the PawPixl builds that use it.');
 const L=((X.setEchoes||{})[id]||[]).map(i=>EM[i]).filter(Boolean).sort((a,b)=>(b.cost||0)-(a.cost||0)||a.n.localeCompare(b.n)),rec=recBy(GI,'s',id),ex=await edSum('sonata/'+id);
 return detail({tab:'sonata',all:'All Sonata sets',hero:dbic(A,'sonata/'+id,5,'big'),head:headP(0,[(s.pc||[]).join(' / ')+' pieces','Sonata set'],s.n,''),
  left:[pnl('Recommended by PawPixl for',rec.length?faces(A,RM,rec.map(g=>[g.resonatorId,'Build guide'])):emptyP('No published PawPixl guide uses this set yet.'))],
  right:[pnl('What it does',ex||emptyP('PawPixl’s explanation of this set is on the way.'))],
  below:[pnl('Echoes in this set ('+L.length+')',L.length?'<div class="mchips">'+L.map(e=>mchip('/wuwa/echoes/'+esc(e.id),A,'echoes/'+e.id,e.cost===4?5:e.cost===3?4:3,e.n+' · '+e.cost+'-cost')).join('')+'</div>':emptyP('No Echoes are listed for this set in the game data.'))]})}
async function sonatas(){theme();nav('sonata');H.meta('Wuthering Waves Sonata sets','Every Wuthering Waves Sonata set with its Echoes.');const[S,A,X]=await Promise.all([db('sonata'),art(),rel()]);
 return dirHTML({key:'sonata',title:'Sonata sets',what:'Sonata sets',sub:'<span>'+S.length+'</span> <span>Sonata sets. Tap one to see its Echoes.</span>',
  cards:S.slice().sort((a,b)=>a.n.localeCompare(b.n)).map(x=>{const n=((X.setEchoes||{})[x.id]||[]).length;return{href:'/wuwa/sonata/'+x.id,ic:dbic(A,'sonata/'+x.id,5,''),n:x.n,small:n+' Echo'+(n===1?'':'es'),t:'',r:0}})})}
async function material(id){const[M,R,A,X,MS,WL,EL,A2]=await Promise.all([db('materials'),db('resonators'),art(),rel(),matSrc(),db('weapons'),db('enemies').catch(()=>[]),acq()]);const WM=map(WL),EN=map(EL);const m=M.find(x=>x.id===id);if(!m)return missing();theme();nav('materials');const RM=map(R),MM0=map(M),n=m.n.replace(/^"|"$/g,'');
 H.meta(n+' · Wuthering Waves material',n+': where to get it and which Resonators need it.');
 const src=MS[id]||[],by={};src.forEach(z=>(by[z.k]=by[z.k]||[]).push(z));const use=((X.matRes||{})[id]||[]).slice().sort((a,b)=>((RM[a[0]]||{}).n||'').localeCompare((RM[b[0]]||{}).n||''));
 return detail({tab:'materials',all:'All materials',hero:dbic(A,'mats/'+id,m.q,'big'),head:headP(m.q,[(GRP[m.group]||m.group||'').replace(/s$/,'')],n,''),
  left:[A2&&(A2.items.material[id]||[]).length?await howToGet('material',id,{A,MM:map(M),EN}):pnl('Where to get it',src.length?Object.keys(SKN).filter(k=>by[k]).map(k=>'<div class="msub">'+esc(SKN[k])+'</div><div class="mchips">'+by[k].map(z=>'<a class="mchip" href="/wuwa/sources/'+esc(z.id)+'" data-link><span>'+esc(z.n)+'</span></a>').join('')+'</div>').join(''):emptyP('No source is listed for this item in the game data.'))],
  right:[((X.convert||{})[id]||[]).length?pnl('Conversion','<p style="margin:0 0 10px">In the Synthesizer’s Conversion tab, this material can be swapped with:</p><div class="mchips">'+X.convert[id].map(i=>MM0[i]).filter(Boolean).map(z=>mchip('/wuwa/materials/'+esc(z.id),A,'mats/'+z.id,z.q,z.n.replace(/^"|"$/g,''))).join('')+'</div>'):'',pnl('Used for',use.length||((X.matWeap||{})[id]||[]).length?'<p style="margin:0">'+esc(['Resonator Ascension','Forte upgrades','Weapon Ascension'].filter((x,i)=>i===2?((X.matWeap||{})[id]||[]).length:use.some(u=>u[1].includes(i?'f':'a'))).join(', ').replace(/, ([^,]*)$/,' and $1'))+'.</p>':emptyP(/exp|weapon-exp|echo-upgrade/.test(m.group)?'Levelling weapons, Echoes or Resonators.':'No Resonator needs it for Ascension or Forte.'))],
  below:[use.length?pnl('Resonators who need it ('+use.length+')',faces(A,RM,use.map(([r,u])=>[r,useL(u)])),'popw'):'',((X.matWeap||{})[id]||[]).length?pnl('Weapons that need it ('+X.matWeap[id].length+')','<div class="mchips">'+X.matWeap[id].map(w=>WM[w]).filter(Boolean).sort((a,b)=>(b.r||0)-(a.r||0)||a.n.localeCompare(b.n)).map(w=>mchip('/wuwa/weapons/'+esc(w.id),A,'weapons/'+w.id,w.r,w.n)).join('')+'</div>'):'']})}
const srcEn=(SL,EL)=>{const bySrc={},byEn={},ids=map(EL),lc=t=>String(t||'').toLowerCase();SL.forEach(x=>{if(x.k!=='weekly'&&x.k!=='boss')return;let e=ids[x.id.replace(/^(weekly|boss)-/,'')];if(!e){const n=lc(x.n),c=EL.filter(z=>lc(z.n).split(/[:\s]+/).includes(n)||n.split(/[:\s]+/).includes(lc(z.n))||lc(z.n).startsWith(n+':'));if(c.length===1)e=c[0]}if(e){bySrc[x.id]=e;if(!byEn[e.id])byEn[e.id]=x}});return{bySrc,byEn}};
const enPic=(A,e,cls)=>{const r=e.cls==='Calamity'||e.cls==='Overlord'?5:e.cls==='Elite'?4:3;return A['enemies/'+e.id]?dbic(A,'enemies/'+e.id,r,cls||''):e.echo?dbic(A,'echoes/'+e.echo,r,cls||''):'<span class="dbic'+(cls?' '+cls:'')+'" style="--r0:#16514c;--r1:#2c8f84"><span class="ww-srcic" aria-hidden="true">'+esc(e.n[0])+'</span></span>'};
async function enemy(id){const[EL,M,R,A,X,E,SL]=await Promise.all([db('enemies'),db('materials'),db('resonators'),art(),rel(),db('echoes'),srcList().catch(()=>[])]);const e=EL.find(x=>x.id===id);if(!e)return missing();theme();nav('materials');const MM=map(M),RM=map(R),EM=map(E);
 H.meta(e.n+' · Wuthering Waves enemy',e.n+': what it drops, its Echo, and which Resonators need its materials.');const ec=e.echo&&EM[e.echo],fs=srcEn(SL,EL).byEn[e.id];
 return detail({tab:'enemies',all:'All enemies',hero:A['enemies/'+e.id]?dbic(A,'enemies/'+e.id,e.cls==='Calamity'||e.cls==='Overlord'?5:e.cls==='Elite'?4:3,'big'):ec?dbic(A,'echoes/'+ec.id,ec.cost===4?5:ec.cost===3?4:3,'big'):'<span class="dbic big" style="--r0:#16514c;--r1:#2c8f84"><span class="ww-srcic" aria-hidden="true">'+esc(e.n[0])+'</span></span>',head:headP(0,(e.cls?[e.cls+' class']:[]).concat([fs?(fs.k==='weekly'?'Weekly boss':'Boss'):'Enemy']),e.n,''),
  left:[pnl('Drops',e.drops.length?'<div class="mchips">'+e.drops.map(i=>MM[i]).filter(Boolean).map(m=>mchip('/wuwa/materials/'+esc(m.id),A,'mats/'+m.id,m.q,m.n.replace(/^"|"$/g,''))).join('')+'</div><p class="muted" style="font-size:12.5px;margin:8px 0 0">From the game’s own reward preview for this enemy.</p>':emptyP('The game lists no upgrade materials for this enemy.'))],
  right:[fs?pnl('Where to fight it','<div class="mchips"><a class="mchip" href="/wuwa/sources/'+esc(fs.id)+'" data-link><span>'+esc(fs.n)+' · '+(fs.k==='weekly'?'Weekly boss':'Boss')+'</span></a></div>'+((fs.loc||[]).length?'<ul class="mlist">'+fs.loc.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul><p class="muted" style="font-size:12.5px;margin:8px 0 0">From the game’s own map.</p>':fs.k==='weekly'?'<p class="muted" style="margin:8px 0 0">A weekly boss: you fight it from its challenge, not in the open world.</p>':'')):'',pnl('Its Echo',ec?'<div class="mchips">'+mchip('/wuwa/echoes/'+esc(ec.id),A,'echoes/'+ec.id,ec.cost===4?5:ec.cost===3?4:3,ec.n+' · '+(ec.cost||'?')+'-cost')+'</div>'+((ec.loc||[]).length?'<p class="muted" style="margin:8px 0 0">Where: '+esc(ec.loc.join('; '))+'</p>':''):emptyP('No Echo of this enemy is listed in the game data.'))],
  below:[(e.res||[]).length?pnl('Resonators who need its materials ('+e.res.length+')',faces(A,RM,e.res.map(r=>[r,''])),'popw'):'']})}
async function enemies(){theme();nav('materials');H.meta('Wuthering Waves enemies','Wuthering Waves enemies and bosses: what each drops and its Echo.');const[EL,A,SL]=await Promise.all([db('enemies'),art(),srcList()]);
 /* the class (Standard, Elite, Overlord, Calamity) is the game's own; Weekly boss and Boss come from the game's source list (a source named after the enemy) */
 const cls={};SL.forEach(x=>{if(x.k==='weekly'||x.k==='boss')cls[x.id.replace(/^(weekly|boss)-/,'')]=x.k});/* a source can be named a little differently from its enemy ("Scar" for "Scar: Aberrant Nightmare"): match those by name when exactly one enemy fits */{const ids=new Set(EL.map(e=>e.id)),lc=t=>String(t||'').toLowerCase();SL.forEach(x=>{if(x.k!=='weekly'&&x.k!=='boss')return;if(ids.has(x.id.replace(/^(weekly|boss)-/,'')))return;const n=lc(x.n),c=EL.filter(e=>!cls[e.id]&&(lc(e.n).split(/[:\s]+/).includes(n)||n.split(/[:\s]+/).includes(lc(e.n))||lc(e.n).startsWith(n+':')));if(c.length===1)cls[c[0].id]=x.k})}const ord={weekly:0,boss:1,'':2},lab={weekly:'Weekly boss',boss:'Boss','':'Enemy'};
 const CO={Calamity:0,Overlord:1,Elite:2,Standard:3},hasC=EL.some(e=>e.cls);
 if(hasC){const L=EL.slice().sort((a,b)=>(CO[a.cls]??9)-(CO[b.cls]??9)||a.n.localeCompare(b.n));
  return dirHTML({key:'enemies',title:'Enemies',what:'enemies',typeLabel:'Enemy class',sub:'<span>'+EL.length+'</span> <span>enemies and bosses from the game’s Adventure Guide. Tap one to see its drops and Echo.</span>',types:['Calamity','Overlord','Elite','Standard'].filter(k=>EL.some(e=>e.cls===k)).map(k=>[k.toLowerCase(),k]),
   cards:L.map(e=>{const k=cls[e.id]||'',d=(e.drops||[]).length;return{href:'/wuwa/enemies/'+e.id,ic:A['enemies/'+e.id]||e.echo?dbic(A,A['enemies/'+e.id]?'enemies/'+e.id:'echoes/'+e.echo,e.cls==='Calamity'||e.cls==='Overlord'?5:e.cls==='Elite'?4:3,''):'<span class="dbic" style="--r0:#16514c;--r1:#2c8f84"><span class="ww-srcic" aria-hidden="true">'+esc(e.n[0])+'</span></span>',n:e.n,small:(e.cls||'Enemy')+(k?' · '+lab[k]:'')+(d?' · '+d+' drop'+(d===1?'':'s'):''),t:(e.cls||'').toLowerCase(),r:0}})})}
 const L=EL.slice().sort((a,b)=>ord[cls[a.id]||'']-ord[cls[b.id]||'']||a.n.localeCompare(b.n));const has=k=>EL.some(e=>(cls[e.id]||'')===k);
 return dirHTML({key:'enemies',title:'Enemies',what:'enemies',typeLabel:'Enemy group',sub:'<span>'+EL.length+'</span> <span>enemies and bosses from the game’s Adventure Guide. Tap one to see its drops and Echo.</span>',types:[['weekly','Weekly bosses'],['boss','Bosses'],['enemy','Other enemies']].filter(([k])=>has(k==='enemy'?'':k)),
  cards:L.map(e=>{const k=cls[e.id]||'',d=(e.drops||[]).length;return{href:'/wuwa/enemies/'+e.id,ic:dbic(A,A['enemies/'+e.id]?'enemies/'+e.id:e.echo?'echoes/'+e.echo:'',k==='weekly'?5:k==='boss'?4:3,''),n:e.n,small:lab[k]+(d?' · '+d+' drop'+(d===1?'':'s'):''),t:k||'enemy',r:0}})})}
async function shop(id){const[SH,M,W,A]=await Promise.all([db('shops'),db('materials'),db('weapons'),art()]);const s=SH.find(x=>x.id===id);if(!s)return missing();theme();nav('sources');const MM=map(M),WM=map(W);
 H.meta(s.n+' · Wuthering Waves shop',s.n+': what it sells and for how much.');
 return detail({tab:'sources',all:'All farming spots',hero:'<span class="dbic big" style="--r0:#16514c;--r1:#2c8f84"><span class="ww-srcic" aria-hidden="true">'+esc(s.n[0])+'</span></span>',head:headP(0,['Shop'],s.n,''),
  left:[pnl('Sells ('+s.items.length+')','<ul class="ww-acql">'+s.items.map(i=>{const x=i.k==='material'?MM[i.id]:WM[i.id];return'<li>'+(x&&i.id?mchip('/wuwa/'+(i.k==='material'?'materials':'weapons')+'/'+esc(i.id),A,(i.k==='material'?'mats/':'weapons/')+i.id,x.q||x.r||3,String(x.n).replace(/^"|"$/g,'')+(i.q>1?' × '+n0(i.q):'')):esc(i.n))+'<div class="muted">'+i.price.map(p=>n0(p.q)+' '+esc(p.n||'')).join(' + ')+(typeof i.limit==='number'&&i.limit>0?', up to '+n0(i.limit):'')+'</div></li>'}).join('')+'</ul><p class="muted" style="font-size:12.5px;margin:8px 0 0">Prices and limits from the game data.</p>')],right:[]})}
async function materials(){theme();nav('materials');H.meta('Wuthering Waves materials','Every Wuthering Waves upgrade material: where to farm it and who needs it.');const[M,A]=await Promise.all([db('materials'),art()]);
 const G2=Object.keys(GRP).filter(g=>M.some(m=>m.group===g)),go=g=>{const i=G2.indexOf(g);return i<0?99:i};
 return dirHTML({key:'materials',title:'Materials',what:'materials',typeLabel:'Material group',searchFirst:true,sub:'<span>'+M.length+'</span> <span>materials. Tap one to see where to get it and who needs it.</span>',types:G2.map(g=>[g,GRP[g]]),
  cards:M.slice().sort((a,b)=>go(a.group)-go(b.group)||(b.q||0)-(a.q||0)||a.n.localeCompare(b.n)).map(m=>({href:'/wuwa/materials/'+m.id,ic:dbic(A,'mats/'+m.id,m.q,''),n:m.n.replace(/^"|"$/g,''),small:(GRP[m.group]||m.group||'').replace(/s$/,''),t:m.group||'',r:0}))})}
async function source(id){const[SL,M,R,A,X,EL]=await Promise.all([srcList(),db('materials'),db('resonators'),art(),rel(),db('enemies').catch(()=>[])]);const s=SL.find(x=>x.id===id);if(!s)return missing();theme();nav('sources');const MM=map(M),RM=map(R);
 H.meta(s.n+' · Wuthering Waves farming',s.n+': what you get there and which Resonators need it.');const who=((X.srcRes||{})[id]||[]).slice().sort((a,b)=>((RM[a]||{}).n||'').localeCompare((RM[b]||{}).n||''));
 const se=srcEn(SL,EL).bySrc[id];
 return detail({tab:'sources',all:'All farming spots',hero:se?enPic(A,se,'big'):'<span class="dbic big" style="--r0:#16514c;--r1:#2c8f84"><span class="ww-srcic" aria-hidden="true">'+esc(s.n.replace(/^(Forgery Challenge|Tacet Field|Synthesis)\s*[:-]\s*/,'')[0]||'?')+'</span></span>',head:headP(0,[SK1[s.k]||s.k],s.n,''),
  left:[pnl('What you get here ('+s.mats.length+')','<div class="mchips">'+s.mats.map(i=>MM[i]).filter(Boolean).map(m=>mchip('/wuwa/materials/'+esc(m.id),A,'mats/'+m.id,m.q,m.n.replace(/^"|"$/g,''))).join('')+'</div>')],
  right:[se?pnl('The enemy','<div class="mchips"><a class="mchip" href="/wuwa/enemies/'+esc(se.id)+'" data-link>'+enPic(A,se,'xs')+'<span>'+esc(se.n)+(se.cls?' · '+esc(se.cls)+' class':'')+'</span></a></div>'):'',pnl('Where it is',(s.loc||[]).length?'<ul class="mlist">'+s.loc.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul><p class="muted" style="font-size:12.5px;margin:8px 0 0">From the game’s own map.</p>':emptyP(s.k==='weekly'?'A weekly boss: you fight it from its challenge, not in the open world.':s.k==='synthesis'?'Made at any Synthesis station.':s.k==='enemy'?'These enemies appear in many places.':'The game’s map doesn’t list one place for this.'))],
  below:[who.length?pnl('Resonators who need these materials ('+who.length+')',faces(A,RM,who.map(r=>[r,''])),'popw'):'']})}
async function sources(){theme();nav('sources');H.meta('Wuthering Waves farming spots','Where to farm every Wuthering Waves material: bosses, Forgery Challenges, enemies, regions and shops.');const[SL,M,A,EL]=await Promise.all([srcList(),db('materials'),art(),db('enemies').catch(()=>[])]);const MM=map(M),SE=srcEn(SL,EL).bySrc;
 const K=Object.keys(SKN).filter(k=>SL.some(x=>x.k===k)),ko=k=>{const i=K.indexOf(k);return i<0?99:i};
 /* like the Genshin domain cards, a farming spot is pictured by the best material it gives */
 const top=x=>(x.mats||[]).map(i=>MM[i]).filter(Boolean).sort((a,b)=>(b.q||0)-(a.q||0))[0];
 return dirHTML({key:'sources',title:'Farming',what:'farming spots',typeLabel:'Kind of source',searchFirst:true,sub:'<span>'+SL.length+'</span> <span>places to get materials, from the game’s own list. Tap one to see what it gives and who needs it.</span>',types:K.map(k=>[k,SKN[k]]),
  cards:SL.slice().sort((a,b)=>ko(a.k)-ko(b.k)||a.n.localeCompare(b.n)).map(x=>{const m=top(x),n=(x.mats||[]).length;return{href:'/wuwa/sources/'+x.id,ic:SE[x.id]?enPic(A,SE[x.id],''):dbic(A,m?'mats/'+m.id:'',m?m.q:3,''),n:x.n,small:(SK1[x.k]||x.k)+' · '+n+' material'+(n===1?'':'s'),t:x.k,r:0}})})}

/* ---------- after render ---------- */
const FN={full:'1080 × 1350 · website and Instagram',story:'1080 × 1920 · TikTok and Shorts',square:'1080 × 1080 · quick reference',thumb:'1280 × 720 · guide thumbnail',team:'1080 × 1080 · team card',mats:'1080 × 1350 · materials card'};
let IMGS=null;
async function card(){const cv=document.getElementById('wwcard');if(!cv||!PAGE||!window.PPWuwaCard)return;await PPWuwaCard.fonts();if(GL()){const q=PAGE.goal||GL().goalOf(PAGE.D.guide),I0={materials:{get:id=>PAGE.D.mats[id],values:()=>Object.values(PAGE.D.mats)},weapons:{get:id=>PAGE.D.weapons[id]},upgrade:PAGE.D.upgrade};PAGE.D.matsList=GL().matList(PAGE.D.guide,PAGE.D.facts,I0,q).list;PAGE.D.slots=GL().slots(PAGE.D.guide,PAGE.D.facts,I0,q);PAGE.D.statLabel=GL().statLabel;PAGE.D.goalLabel=GOALL(q).toUpperCase()}if(!IMGS)IMGS=await PPWuwaCard.images(B,PAGE.D);PPWuwaCard.draw(cv,PAGE.fmt,PAGE.D,IMGS,PAGE.cfg);WWMARK(cv,PAGE.D.guide&&PAGE.D.guide.mark);const n=document.getElementById('wwfn');if(n)n.textContent=FN[PAGE.fmt]}
/* website mark: the card is drawn here, so the hidden PawPixl mark is added here too (the published guide carries its ID, made by the Studio
   when it was published). It survives screenshots and downloads; PawPixl Studio > Maintenance > Check a file reads it. Same method as the
   Studio's export marks (wm.js), with the website's own key. */
const WWMARK=(()=>{const NB=48,KEY=0x57575743,COLS=128,LAY={};
 const crc16=by=>{let c=0xFFFF;for(const b of by){c^=b<<8;for(let k=0;k<8;k++)c=c&0x8000?((c<<1)^0x1021)&0xffff:(c<<1)&0xffff}return c};
 const mul=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}};
 const lay=(c,r)=>{const k=c+'x'+r;if(LAY[k])return LAY[k];const R=mul((KEY^Math.imul(c,73856093)^Math.imul(r,19349663))>>>0),n=c*r,bit=new Uint8Array(n),sg=new Int8Array(n);for(let j=0;j<n;j++){bit[j]=Math.floor(R()*NB);sg[j]=R()<.5?-1:1}return LAY[k]={bit,sg}};
 const bits=id=>{const by=[id>>>24&255,id>>>16&255,id>>>8&255,id&255],c=crc16(by),b=[];for(let i=0;i<32;i++)b.push(id>>>(31-i)&1);for(let i=0;i<16;i++)b.push(c>>(15-i)&1);return b};
 return(cv,lab)=>{try{const m=/^PP-([0-9A-F]{8})$/.exec(lab||'');if(!m||!cv.width)return;const id=parseInt(m[1],16),w=cv.width,h=cv.height,c=COLS,r=Math.max(8,Math.round(COLS*h/w)),{bit,sg}=lay(c,r),b=bits(id);
  const C=document.createElement('canvas');C.width=c;C.height=r;const ci=C.getContext('2d'),im=ci.createImageData(c,r);for(let j=0;j<c*r;j++){const v=sg[j]*(2*b[bit[j]]-1)>0?255:0,o=j*4;im.data[o]=im.data[o+1]=im.data[o+2]=v;im.data[o+3]=255}ci.putImageData(im,0,0);
  const U=document.createElement('canvas');U.width=w;U.height=h;const u=U.getContext('2d',{willReadFrequently:true});u.imageSmoothingEnabled=true;u.imageSmoothingQuality='low';u.drawImage(C,0,0,w,h);const P=u.getImageData(0,0,w,h).data;
  const ctx=cv.getContext('2d',{willReadFrequently:true}),px=ctx.getImageData(0,0,w,h),d=px.data,R=mul(id^0x9E3779B9);
  for(let o=0;o<d.length;o+=4){const L=(.299*d[o]+.587*d[o+1]+.114*d[o+2])/255,amp=.8+3.2*4*L*(1-L),z=amp*(P[o]/127.5-1)+R()-.5;d[o]+=z;d[o+1]+=z;d[o+2]+=z}ctx.putImageData(px,0,0)}catch(e){}}})();
function loadCard(){return window.PPWuwaCard?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='/wuwacard.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function after(m){dirWire(m);

 const q=m.querySelector('#wwq');const filt=()=>{const s=BF.q.trim().toLowerCase();let shown=0;m.querySelectorAll('#wwg .ww-card,#wwl li,.ww-dir .char').forEach(e=>{const n=(e.dataset.n||e.textContent).toLowerCase();const ok=(!BF.el||e.dataset.el===BF.el)&&(!s||n.includes(s));e.hidden=!ok;if(ok)shown++});m.querySelectorAll('.ww-dir .elgroup').forEach(gr=>{gr.hidden=!gr.querySelector('.char:not([hidden])')});const none=m.querySelector('#wwnone');if(none)none.hidden=shown>0};
 if(q){q.oninput=()=>{BF.q=q.value;filt()};m.querySelectorAll('[data-wwel]').forEach(b=>b.onclick=()=>{BF.el=b.dataset.wwel;m.querySelectorAll('[data-wwel]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));filt()});filt()}
 if(PAGE){IMGS=null;IMGS=null;loadCard().then(card).catch(()=>{});
  m.querySelectorAll('[data-wwfmt]').forEach(b=>b.onclick=()=>{PAGE.fmt=b.dataset.wwfmt;m.querySelectorAll('[data-wwfmt]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));card()});
  {const ms=m.querySelector('#wwmode');if(ms)ms.onchange=()=>{PAGE.cfg=ms.value;const w=document.getElementById('wwbuild');if(w){const open=[...w.querySelectorAll('details[open]')].map(d=>d.id);w.innerHTML=buildSecs(PAGE.D,PAGE.D.guide,buildOf(PAGE.D.guide,PAGE.cfg));open.forEach(i=>{const d=document.getElementById(i);if(d)d.open=true})}card();if(PAGE.pic)PAGE.pic()}}
  m.querySelectorAll('[data-wwgoal]').forEach(sel=>sel.onchange=()=>{const q=Object.assign({},PAGE.goal);q[sel.dataset.wwgoal]=sel.dataset.wwgoal==='nodes'?sel.value:+sel.value;PAGE.goal=q;const box=document.getElementById('wwmats');if(box)box.innerHTML=matsBody(PAGE.D,PAGE.D.guide,PAGE.D.facts,q);IMGS=null;card()});
  const dl=m.querySelector('#wwdl');if(dl)dl.onclick=()=>{const cv=document.getElementById('wwcard');cv.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='PawPixl-'+PAGE.D.guide.slug+'-'+PAGE.cfg+'-'+PAGE.fmt+'.png';document.body.appendChild(a);a.click();a.remove()},'image/png')};
  const sh=m.querySelector('#wwshare');if(sh)sh.onclick=async()=>{const u=location.origin+location.pathname;try{if(navigator.share)await navigator.share({title:PAGE.D.facts.n+' build · PawPixl',url:u});else{await navigator.clipboard.writeText(u);sh.lastChild.textContent='Link copied'}}catch(e){}};
  const en=m.querySelector('[data-wwenl]');if(en)en.onclick=()=>{const st=document.getElementById('wwstage');st.classList.toggle('big');en.lastChild.textContent=st.classList.contains('big')?'Smaller card':'Enlarge card'}}}
/* the set's cards: build card drawn live, the item guide and companion as published pictures (the intro card is for social media only); tap, keys or swipe */
function cardTabs(m){const T=[...m.querySelectorAll('[data-wwcard]')];if(!T.length)return;const st=document.getElementById('wwstage'),img=document.getElementById('wwimg'),cv=document.getElementById('wwcard'),bar=m.querySelector('.ww-cardbar'),fn=document.getElementById('wwfn');
 const show=b=>{const k=b.dataset.wwcard;T.forEach(x=>{x.setAttribute('aria-selected',x===b);x.setAttribute('aria-pressed',x===b?'true':'false')});const live=k==='build';cv.hidden=!live;img.hidden=live;if(bar)bar.hidden=!live;if(fn)fn.hidden=!live;if(!live){const vk=PAGE.cfg!==PAGE.def&&(PAGE.cards||[]).includes(k+'-'+PAGE.cfg)?k+'-'+PAGE.cfg:k;img.src=img.dataset.base+vk+'.webp'+(img.dataset.v?'?v='+encodeURIComponent(img.dataset.v):'');img.alt=PAGE.D.facts.n+' '+b.textContent}};
 PAGE.pic=()=>{const b=T.find(x=>x.getAttribute('aria-selected')==='true');if(b&&b.dataset.wwcard!=='build')show(b)};
 T.forEach(b=>{b.onclick=()=>show(b);b.onkeydown=e=>{const i=T.indexOf(b);if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const n=T[(i+(e.key==='ArrowRight'?1:T.length-1))%T.length];n.focus();show(n)}}});
 let x0=null;st.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')x0=e.clientX});st.addEventListener('pointerup',e=>{if(x0==null)return;const dx=e.clientX-x0;x0=null;if(Math.abs(dx)<60)return;const i=T.findIndex(x=>x.getAttribute('aria-selected')==='true');show(T[(i+(dx<0?1:T.length-1))%T.length])});
 const dl=m.querySelector('#wwdl');if(dl){const old=dl.onclick;dl.onclick=e=>{if(!img.hidden&&img.src){const a=document.createElement('a');a.href=img.src;a.download='PawPixl-'+PAGE.D.guide.slug+'-'+(T.find(x=>x.getAttribute('aria-selected')==='true')||{}).dataset.wwcard+'.webp';document.body.appendChild(a);a.click();a.remove()}else if(old)old(e)}}}

/* My WuWa Roster / My Teams: loaded only on those pages (wuwa-roster-core.js rules + wuwa-roster.js UI). */
const lsrc=src=>new Promise((ok,no)=>{if(document.querySelector('script[data-src="'+src+'"]'))return ok();const s=document.createElement('script');s.src=src+'?v=rc55';s.dataset.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
let ROS=null;
async function roster(k){try{if(!window.PPWuwaRoster)await lsrc('/wuwa-roster-core.js');if(!window.PPWuwaRosterUI)await lsrc('/wuwa-roster.js')}catch(e){nav('roster');return'<section class="ww"><h1 class="disp">My Roster couldn’t load</h1><p class="muted">Check your connection and reload the page.</p></section>'}
 ROS=k;const ctx={theme,nav,meta:(t,d)=>H.meta(t,d),db,get,guides,art,headSrc,ELS,WEL,B};return k==='teams'?PPWuwaRosterUI.teams(ctx):PPWuwaRosterUI.page(ctx)}
const _after=after;function after2(m,parts){_after(m,parts);try{wEgWire(m)}catch(e){}if(parts.length===1)try{homeAfter(m)}catch(e){}m.querySelectorAll('[data-wwback]').forEach(b=>b.onclick=()=>history.back());try{cardTabs(m)}catch(e){}if(ROS&&parts[1]===ROS&&window.PPWuwaRosterUI){try{ROS==='teams'?PPWuwaRosterUI.afterTeams(m):PPWuwaRosterUI.after(m)}catch(e){console.error(e)}}ROS=null}
const egBtn=()=>'<button type="button" class="navdd navegt" id="wwegt-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="wwegt">Endgame<span class="navcar" aria-hidden="true">▾</span></button>';
window.PPWuwa={page,after:after2,elements:ELS,theme,egBtn};
})();
