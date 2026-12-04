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
const NAV=[['','WuWa'],['builds','Builds'],['weapons','Weapons'],['echoes','Echoes']];
function nav(cur){const n=document.getElementById('nav');if(!n)return;n.innerHTML=NAV.map(([k,t])=>'<a href="/wuwa'+(k?'/'+k:'')+'" data-link'+(cur===k?' aria-current="page"':'')+'>'+t+'</a>').join('')}
const pvNote=()=>pv()?'<p class="ww-pv" role="note">Private preview. Wuthering Waves isn’t switched on for visitors yet. <a href="/wuwa?preview=0" data-link>Leave preview</a></p>':'';
const missing=()=>{nav(null);H.meta('Not found');return'<section class="ww"><h1 class="disp">That page isn’t here</h1><p class="muted">Try the <a href="/wuwa/builds" data-link>Wuthering Waves builds</a>.</p></section>'};
let PAGE=null;

async function hub(){theme();nav('');H.meta('Wuthering Waves','Wuthering Waves Resonator build guides from PawPixl: weapons, Echoes, Sonata sets, teams and rotations.');
 const[G,A]=await Promise.all([guides(),art()]);
 return'<section class="ww">'+pvNote()+'<header class="ww-head"><span class="eyebrow">PawPixl · Wuthering Waves</span><h1 class="disp">Wuthering Waves</h1><p class="ww-tag">WuWa Builds Made Simple</p><p class="muted">Resonator builds written by PawPixl and checked against the current version.</p></header>'+
 '<div class="ww-go"><a class="panel ww-tile" href="/wuwa/builds" data-link><b>Builds</b><span>Weapons, Echoes and teams for each Resonator</span></a><a class="panel ww-tile" href="/wuwa/weapons" data-link><b>Weapons</b><span>Every released weapon by type</span></a><a class="panel ww-tile" href="/wuwa/echoes" data-link><b>Echoes</b><span>Cost and Sonata sets</span></a></div>'+
 (G.length?'<div class="eyebrow ww-h2">Newest guides</div><div class="ww-grid">'+G.slice(0,6).map(g=>gcard(g,A)).join('')+'</div>':'')+'</section>'}

const gcard=(g,A)=>'<a class="panel ww-card" href="/wuwa/builds/'+esc(g.id)+'" data-link data-el="'+esc(g.el)+'" style="--a:'+(WEL[g.el]||'#46e0b5')+'">'+head(g.id,A,g.n,g.el)+'<span class="ww-cn">'+esc(g.n)+'</span><span class="ww-cm">'+esc(g.el+' · '+g.wt)+'</span><span class="ww-cr">'+esc(g.role)+'</span>'+(g.status!=='published'?'<span class="chip ghost ww-draft">Draft</span>':'')+'</a>';

let BF={el:'',q:''};
async function builds(){theme();nav('builds');H.meta('Wuthering Waves Builds','Wuthering Waves Resonator builds: best weapons, Echoes, Sonata sets, main stats, Forte priority and teams.');
 const[R,G,A]=await Promise.all([db('resonators'),guides(),art()]);const has=new Set(G.map(g=>g.id));
 const rest=R.filter(r=>!has.has(r.id)).sort((a,b)=>a.n.localeCompare(b.n));
 return'<section class="ww">'+pvNote()+'<header class="ww-head"><span class="eyebrow">Resonator directory</span><h1 class="disp">Wuthering Waves builds</h1><p class="muted">'+(G.length?G.length+' guide'+(G.length>1?'s':'')+' so far. More Resonators are on the way.':'The first guides are on the way.')+'</p></header>'+
 '<div class="ww-filters"><label class="ww-search"><span class="sr">Search Resonators</span><input type="search" id="wwq" placeholder="Search Resonators" value="'+esc(BF.q)+'" autocomplete="off"></label><div class="ww-seg" role="group" aria-label="Attribute"><button data-wwel=""'+(BF.el?'':' aria-pressed="true"')+'>All</button>'+ELS.map(e=>'<button data-wwel="'+e+'" style="--a:'+WEL[e]+'"'+(BF.el===e?' aria-pressed="true"':'')+'>'+e+'</button>').join('')+'</div></div>'+
 (G.length?'<div class="ww-grid" id="wwg">'+G.map(g=>gcard(g,A)).join('')+'</div>':'')+
 '<div class="eyebrow ww-h2">Coming later</div><ul class="ww-later" id="wwl">'+rest.map(r=>'<li data-el="'+esc(r.el)+'" data-n="'+esc(r.n.toLowerCase())+'">'+head(r.id,A,r.n,r.el)+'<span>'+esc(r.n)+'</span><small>'+esc((r.el||'')+' · '+(r.wt||''))+'</small></li>').join('')+'</ul><p class="muted ww-none" id="wwnone" hidden>No Resonators match.</p></section>'}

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
function weaponsHTML(D,b){const A=D.art.files;return rdList(b.weapons.map(w=>({n:icon(A,'weapons/'+w.weaponId,'ww-ri'),t:esc(nm(D.weapons,w.weaponId))+(w.tag?' <span class="chip ghost">'+esc(w.tag)+'</span>':''),p:esc(w.note||'')+(w.refine?' <i>'+esc(w.refine)+'.</i>':'')})))+(b.weaponNote?'<p class="muted rd-note">'+esc(b.weaponNote)+'</p>':'')}
const costRow=(lay,main)=>'<div class="ww-cost" aria-label="Echo cost layout '+lay.join('-')+'">'+lay.map((k,i)=>'<span class="'+(i===main?'main':'')+'">'+k+'</span>').join('')+'<small>Total cost '+lay.reduce((a,c)=>a+c,0)+' of 12</small></div>';
function echoHTML(D,b){const A=D.art.files;return b.echoBuilds.map(e=>'<div class="ww-cfg">'+(b.echoBuilds.length>1?'<div class="ww-cfg-h"><b>'+esc(e.label||'')+'</b></div>':'')+
  '<div class="ww-echo">'+icon(A,'echoes/'+e.mainEchoId,'ww-ei')+'<div><small>Main Echo</small><b>'+esc(nm(D.echoes,e.mainEchoId))+'</b>'+(e.mainEchoNote?'<p>'+esc(e.mainEchoNote)+'</p>':'')+((e.altMainEchoIds||[]).length?'<p class="muted">Also works: '+e.altMainEchoIds.map(a=>esc(nm(D.echoes,a))).join(', ')+'</p>':'')+'</div></div>'+
  '<div class="ww-son"><small>Sonata</small>'+e.sonataSets.map(s=>'<div><span class="chip">'+s.pieces+'-pc '+esc(nm(D.sonata,s.sonataId))+'</span>'+(s.note?' <span class="muted">'+esc(s.note)+'</span>':'')+'</div>').join('')+'</div>'+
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
 const por=(id,role,big)=>{const r=D.res[id]||{};return'<div class="ww-tm'+(big?' big':'')+'" style="--a:'+(WEL[r.el]||'#46e0b5')+'">'+(headSrc(id,A)?'<img src="'+headSrc(id,A)+'" alt="" loading="lazy">':'<span class="ww-mono">'+esc((r.n||id)[0])+'</span>')+'<b>'+esc(r.n||id)+'</b>'+(role?'<small>'+esc(role)+'</small>':'')+'</div>'};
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
  return'<li class="ww-mt q'+(m.q||1)+'" title="'+esc(m.n||x.id)+'">'+icon(A,'mats/'+x.id,'ww-mi')+'<b>'+(x.derived?'≈':'')+(x.q>=1e6?(x.q/1e6).toFixed(2).replace(/\.?0+$/,'')+'M':n0(x.q))+'</b><span>'+esc(m.n||x.id)+'</span><small class="ww-cat">'+esc(z.label)+'</small>'+(x.parts?'<ul class="ww-cr">'+x.parts.filter(p=>p.q).map(p=>'<li>'+esc(p.label)+' <b>'+n0(p.q)+'</b>'+(p.source!=='game data'?' <i>('+esc(p.source)+')</i>':'')+'</li>').join('')+'</ul>':'<small>'+[x.asc?n0(x.asc)+' ascension':'',x.forte?n0(x.forte)+' Forte':'',x.inh?n0(x.inh)+' Inherent':''].filter(Boolean).join(' · ')+'</small>')+(x.ov?'<small class="ww-ov">Corrected by PawPixl</small>':'')+(((G.materials||{}).farming||{})[x.id]?'<small class="ww-farm">'+esc(G.materials.farming[x.id])+'</small>':'')+'</li>'};
 const filled=R.slots.filter(z=>z.item&&z.group!=='build'),miss=R.slots.filter(z=>z.state==='missing'),bi=R.slots.filter(z=>z.item&&z.group==='build');
 return(M.supported?'':'<p class="ww-gap" role="note">Only the full goal (level 90, Forte 10) is available for this Resonator.</p>')+'<ul class="ww-mats">'+filled.map(tile).join('')+R.overflow.map(x=>tile({item:x,label:'Other',key:'other'})).join('')+'</ul>'+
  (bi.length?'<div class="ww-bi"><p class="ww-bi-h">Weapon / Echo</p><ul class="ww-mats">'+bi.map(z=>'<li class="ww-mt q'+((z.item.m||{}).q||5)+'" title="'+esc(z.item.m.n)+'">'+icon(A,'mats/'+z.item.id,'ww-mi')+(z.item.q!=null?'<b>'+(z.item.derived?'≈':'')+n0(z.item.q)+'</b>':'')+'<span>'+esc(z.item.m.n)+'</span><small>'+({'premium-energy-core':'Levels weapons','premium-sealed-tube':'Levels Echoes','premium-tuner':'Unlocks Echo sub-stats'})[z.item.id]+'</small>'+(z.item.basis?'<small>'+esc(z.item.basis)+'</small>':'')+'</li>').join('')+'</ul><p class="muted ww-small">From the game’s level tables, using only these Premium items. ≈ means an estimate: feeding spare Echoes or weapons gives EXP back, so you’ll usually need fewer. Tuners are exact (10 per sub-stat).</p></div>':'')+
  (miss.length?'<p class="ww-gap" role="note">Not available yet: '+miss.map(z=>z.label).join(', ')+'.</p>':'')+
  (M.inherentSkills.missing?'<p class="ww-gap" role="note">Not included: the two Inherent Skills. The game data has placeholder costs for them, so PawPixl won’t guess. Shell Credits above don’t include them either. They’re added once verified.</p>':M.inherentVerified?'<p class="muted rd-note">Inherent Skills included'+(((G.materials||{}).overrides||[]).some(o=>o.group==='inherentSkills')?' (checked in-game by PawPixl).':' (from game data).')+'</p>':'')+
  '<p class="muted ww-small">Character and Forte materials, plus Shell Credits for the whole build: the character, the main weapon (leveling and ascension) and 5 Echoes (to +25, fully tuned). Weapon ascension materials aren’t included. Character leveling credits use guide totals (0.35 per EXP) because the game files don’t list them; everything else comes from game data.</p>'+((G.materials&&G.materials.notes)||[]).map(n=>'<p class="muted rd-note">'+esc(n)+'</p>').join('')}
function matsHTML(D,G,F){const q=GL()?GL().goalOf(G):{level:90,forte:10,nodes:'all'};PAGE.goal=q;
 const opt=(v,L,f)=>L.map(n=>'<option value="'+n+'"'+(String(n)===String(v)?' selected':'')+'>'+f(n)+'</option>').join('');
 return'<div class="ww-goal" role="group" aria-label="Leveling goal"><label>Level <select data-wwgoal="level">'+opt(q.level,[20,40,50,60,70,80,90],n=>n)+'</select></label><label>Forte <select data-wwgoal="forte">'+opt(q.forte,[1,2,3,4,5,6,7,8,9,10],n=>n)+'</select></label><label>Stat nodes <select data-wwgoal="nodes">'+opt(q.nodes||'all',['all','tier1','none'],n=>({all:'All 8',tier1:'First 4',none:'None'})[n])+'</select></label></div><div id="wwmats">'+matsBody(D,G,F,q)+'</div>'}
function buildSecs(D,G,b){return sec('why-weapons','Weapons',b.weapons.length,weaponsHTML(D,b))+sec('why-echoes','Echoes',b.echoBuilds.length,echoHTML(D,b))+sec('why-mains','Main stats',3,mainsHTML(b))+sec('why-targets','Stat targets',(b.statTargets||[]).filter(t=>t.enabled!==false).length,targetsHTML(b))}
async function guide(id){if(!/^[a-z0-9-]{1,40}$/.test(id))return missing();
 const GI=await guides();const gi=GI.find(g=>g.id===id);if(!gi)return missing();
 let G,F;try{G=await get('guides/'+id+'.json');F=await get('db/resonators/'+G.resonatorId+'.json')}catch(e){return missing()}let ED={entries:[]};try{ED=await get('editorial/resonator/'+G.resonatorId+'.json')}catch(e){}const EDP={};(ED.entries||[]).forEach(e=>EDP[e.part]=e);
 if(G.game!=='wuwa'||F.game!=='wuwa'||G.schemaVersion!=='1.0')return missing();theme();nav('builds');await loadGuideLib();
 const[R,W,E,S,MT,A]=await Promise.all([db('resonators'),db('weapons'),db('echoes'),db('sonata'),db('materials'),art()]);const D={guide:G,facts:F,res:map(R),weapons:map(W),echoes:map(E),sonata:map(S),mats:map(MT),art:{files:A}};try{D.upgrade=(await get('db/echo-rules.json')).upgrade||null}catch(e){D.upgrade=null}
 const b0=buildOf(G);PAGE={D,cfg:b0.id,fmt:'full'};const name=F.n;
 const e0=b0.echoBuilds[0]||{};H.meta(name+' Build Guide (Wuthering Waves '+G.gameVersion+')','Best '+name+' build in Wuthering Waves '+G.gameVersion+': '+(b0.weapons[0]?nm(D.weapons,b0.weapons[0].weaponId)+', ':'')+((e0.sonataSets||[])[0]?nm(D.sonata,e0.sonataSets[0].sonataId)+', ':'')+(e0.mainEchoId?nm(D.echoes,e0.mainEchoId)+', ':'')+'Echo main stats, Forte priority and teams.');
 const draft=G.status!=='published'?'<p class="ww-pv" role="note">Draft guide. Visitors can’t see it until it’s published.</p>':'';
 const chips='<span class="chip" style="background:'+(WEL[F.el]||'')+'">'+esc(F.el)+'</span><span class="chip ghost">'+esc(F.wt)+'</span><span class="chip ghost">'+'★'.repeat(F.r||5)+'</span>';
 const nT=(G.recommendedTeams||[]).filter(t=>t&&t.reviewed).length;
 const gmh='<nav class="gmh" aria-label="On this page"><div class="gmh-t"><b>'+esc(name)+'</b><span class="gmh-c"><span class="chip">'+esc(F.el)+'</span><span class="chip ghost">'+esc(G.role||'')+'</span><span class="chip ghost">'+G.builds.length+' builds</span></span></div><div class="gmh-j"><a href="#why-echoes" data-jump="why-echoes">Build</a><a href="#why-forte" data-jump="why-forte">Forte</a><a href="#why-teams" data-jump="why-teams">Teams</a><a href="#why-materials" data-jump="why-materials">Materials</a></div><div class="gmh-a"><button type="button" class="btn ghost" data-wwenl>'+ICO.enl+'Enlarge card</button></div></nav>';
 const fmts=[['full','Website card'],['story','Vertical'],['square','Square'],['thumb','Thumbnail'],['team','Team'],['mats','Materials']];
 const left='<div><div class="stage ww-stage" id="wwstage"><canvas id="wwcard" role="img" aria-label="'+esc(name)+' build card"></canvas></div>'+
  '<div class="ww-cardbar"><div class="ww-seg" role="group" aria-label="Build">'+G.builds.map(c=>'<button data-wwcfg="'+esc(c.id)+'"'+(c.id===PAGE.cfg?' aria-pressed="true"':'')+'>'+esc(c.name)+'</button>').join('')+'</div>'+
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

let WF='';
async function weapons(){theme();nav('weapons');H.meta('Wuthering Waves Weapons','Every released Wuthering Waves weapon, by type and rarity.');
 const W=(await db('weapons')).sort((a,b)=>(b.r||0)-(a.r||0)||a.n.localeCompare(b.n));const types=WT.filter(t=>W.some(w=>w.wt===t));
 return'<section class="ww">'+pvNote()+'<header class="ww-head"><span class="eyebrow">Reference</span><h1 class="disp">Weapons</h1><p class="muted">'+W.length+' released weapons.</p></header>'+
 '<div class="ww-seg" role="group" aria-label="Weapon type"><button data-wwf=""'+(WF?'':' aria-pressed="true"')+'>All</button>'+types.map(t=>'<button data-wwf="'+t+'"'+(WF===t?' aria-pressed="true"':'')+'>'+t+'</button>').join('')+'</div>'+
 '<ul class="ww-list" id="wwl">'+W.map(w=>'<li data-wt="'+esc(w.wt)+'"'+(WF&&w.wt!==WF?' hidden':'')+' class="r'+(w.r||3)+'"><b>'+esc(w.n)+'</b><small>'+esc((w.r||'?')+'★ '+(w.wt||''))+'</small></li>').join('')+'</ul></section>'}

async function echoes(){theme();nav('echoes');H.meta('Wuthering Waves Echoes','Wuthering Waves Echoes: cost and Sonata sets, checked by PawPixl.');
 const[E,S]=await Promise.all([db('echoes'),db('sonata')]);const SN=map(S);
 return'<section class="ww">'+pvNote()+'<header class="ww-head"><span class="eyebrow">Reference</span><h1 class="disp">Echoes and Sonata sets</h1><p class="muted">'+E.length+' Echoes · '+S.length+' Sonata sets.</p></header>'+
 '<ul class="ww-list">'+E.sort((a,b)=>a.n.localeCompare(b.n)).map(e=>'<li><b>'+esc(e.n)+'</b><small>'+(e.cost?e.cost+'-cost':'cost being checked')+(e.sets&&e.sets.length?' · '+esc(e.sets.map(x=>nm(SN,x)).join(', ')):'')+'</small></li>').join('')+'</ul></section>'}

async function page(parts){const p=parts.slice(1);PAGE=null;
 if(!p.length)return hub();
 if(p[0]==='builds'&&p.length===1)return builds();
 if(p[0]==='builds'&&p.length===2)return guide(p[1]);
 if(p[0]==='weapons'&&p.length===1)return weapons();
 if(p[0]==='echoes'&&p.length===1)return echoes();
 return missing()}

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
function after(m){
 m.querySelectorAll('[data-wwf]').forEach(b=>b.onclick=()=>{WF=b.dataset.wwf;m.querySelectorAll('[data-wwf]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));m.querySelectorAll('#wwl li').forEach(li=>li.hidden=!!WF&&li.dataset.wt!==WF)});
 const q=m.querySelector('#wwq');const filt=()=>{const s=BF.q.trim().toLowerCase();let shown=0;m.querySelectorAll('#wwg .ww-card,#wwl li').forEach(e=>{const n=(e.dataset.n||e.textContent).toLowerCase();const ok=(!BF.el||e.dataset.el===BF.el)&&(!s||n.includes(s));e.hidden=!ok;if(ok)shown++});const none=m.querySelector('#wwnone');if(none)none.hidden=shown>0};
 if(q){q.oninput=()=>{BF.q=q.value;filt()};m.querySelectorAll('[data-wwel]').forEach(b=>b.onclick=()=>{BF.el=b.dataset.wwel;m.querySelectorAll('[data-wwel]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));filt()});filt()}
 if(PAGE){IMGS=null;IMGS=null;loadCard().then(card).catch(()=>{});
  m.querySelectorAll('[data-wwfmt]').forEach(b=>b.onclick=()=>{PAGE.fmt=b.dataset.wwfmt;m.querySelectorAll('[data-wwfmt]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));card()});
  m.querySelectorAll('[data-wwcfg]').forEach(b=>b.onclick=()=>{PAGE.cfg=b.dataset.wwcfg;m.querySelectorAll('[data-wwcfg]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));const w=document.getElementById('wwbuild');if(w){const open=[...w.querySelectorAll('details[open]')].map(d=>d.id);w.innerHTML=buildSecs(PAGE.D,PAGE.D.guide,buildOf(PAGE.D.guide,PAGE.cfg));open.forEach(i=>{const d=document.getElementById(i);if(d)d.open=true})}card()});
  m.querySelectorAll('[data-wwgoal]').forEach(sel=>sel.onchange=()=>{const q=Object.assign({},PAGE.goal);q[sel.dataset.wwgoal]=sel.dataset.wwgoal==='nodes'?sel.value:+sel.value;PAGE.goal=q;const box=document.getElementById('wwmats');if(box)box.innerHTML=matsBody(PAGE.D,PAGE.D.guide,PAGE.D.facts,q);IMGS=null;card()});
  const dl=m.querySelector('#wwdl');if(dl)dl.onclick=()=>{const cv=document.getElementById('wwcard');cv.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='PawPixl-'+PAGE.D.guide.slug+'-'+PAGE.cfg+'-'+PAGE.fmt+'.png';document.body.appendChild(a);a.click();a.remove()},'image/png')};
  const sh=m.querySelector('#wwshare');if(sh)sh.onclick=async()=>{const u=location.origin+location.pathname;try{if(navigator.share)await navigator.share({title:PAGE.D.facts.n+' build · PawPixl',url:u});else{await navigator.clipboard.writeText(u);sh.lastChild.textContent='Link copied'}}catch(e){}};
  const en=m.querySelector('[data-wwenl]');if(en)en.onclick=()=>{const st=document.getElementById('wwstage');st.classList.toggle('big');en.lastChild.textContent=st.classList.contains('big')?'Smaller card':'Enlarge card'}}}
window.PPWuwa={page,after,elements:ELS};
})();
