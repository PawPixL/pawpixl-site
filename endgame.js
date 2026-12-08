/* PawPixl endgame schedule: one small engine shared by the website (homepage tracker), the Studio
   (Endgame Schedule Manager) and the tests.
   - Spiral Abyss and Imaginarium Theater follow the game's own monthly reset (a day of the month at a
     server-time hour), so their windows are worked out from that rule and never go stale.
   - Stygian Onslaught has no fixed cycle. Its windows are dated entries the owner confirmed. When none
     is current or upcoming the tracker says so; it never guesses the next one.
   - All times are stored as server-local wall time ("2026-11-11T10:00") and turned into real moments
     per region, because the same reset lands at a different moment on each server.
   Public file format: pawpixl-endgame/1. It holds no source links. */
(function(root){'use strict';
const FORMAT='pawpixl-endgame/1';
const REG={america:{t:'America',off:-5},europe:{t:'Europe',off:1},asia:{t:'Asia',off:8}};
const KEYS=['abyss','theatre','stygian'];
const NAME={abyss:'Spiral Abyss',theatre:'Imaginarium Theater',stygian:'Stygian Onslaught'};
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const H=36e5;
const pad=n=>String(n).padStart(2,'0');
const isLocal=s=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(s||''));
/* server-local wall time -> the real moment on that region's server */
function toUTC(local,off){if(!isLocal(local))return NaN;const m=local.match(/\d+/g).map(Number);const t=Date.UTC(m[0],m[1]-1,m[2],m[3],m[4]);const d=new Date(t);if(d.getUTCMonth()!==m[1]-1||d.getUTCDate()!==m[2]||m[3]>23||m[4]>59)return NaN;return t-off*H}
function toLocal(utc,off){const d=new Date(utc+off*H);return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())+'T'+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())}
function blank(){return{format:FORMAT,v:1,updated:'',items:{abyss:{mode:'rule',day:16,hour:4,windows:[]},theatre:{mode:'rule',day:1,hour:4,windows:[]},stygian:{mode:'dates',windows:[]}}}}
function okFile(f){return!!(f&&f.format===FORMAT&&f.items&&KEYS.every(k=>f.items[k]&&Array.isArray(f.items[k].windows||[])))}
/* the monthly window that contains "now" on one server */
function ruleWindow(day,hour,off,now){const L=new Date(now+off*H);let y=L.getUTCFullYear(),m=L.getUTCMonth();let s=Date.UTC(y,m,day,hour)-off*H;if(s>now){m--;s=Date.UTC(y,m,day,hour)-off*H}const e=Date.UTC(y,m+1,day,hour)-off*H;return{start:s,end:e,startLocal:toLocal(s,off),endLocal:toLocal(e,off)}}
/* a dated window on one server. An end written as HH:59 runs to the end of that minute. */
function span(w,off){const s=toUTC(w.start,off),e=toUTC(w.end,off);return{start:s,end:e+(/:59$/.test(w.end)?6e4:0)}}
function validWindow(w){const P=[];if(!w||!isLocal(w.start)||isNaN(toUTC(w.start,0)))P.push('The start is not a real date and time.');if(!w||!isLocal(w.end)||isNaN(toUTC(w.end,0)))P.push('The end is not a real date and time.');if(!P.length){const d=toUTC(w.end,0)-toUTC(w.start,0);if(d<=0)P.push('The end is not after the start.');else if(d>80*24*H)P.push('That is longer than 80 days, which no endgame cycle has been.')}return P}
/* where one mode stands right now on one server */
function status(file,key,region,now){const off=(REG[region]||REG.america).off,it=okFile(file)?file.items[key]:null,out={key,name:NAME[key],region:REG[region]?region:'america',state:'none',start:null,end:null,title:'',ver:'',conf:'',cycle:''};if(!it)return out;
 const W=(it.windows||[]).filter(w=>!validWindow(w).length).map(w=>Object.assign({},w,span(w,off))).sort((a,b)=>a.start-b.start);
 const live=W.find(w=>w.start<=now&&now<w.end),next=W.find(w=>w.start>now);
 const use=(w,state)=>{out.state=state;out.start=w.start;out.end=w.end;out.title=w.name||'';out.ver=w.ver||'';out.conf=w.conf==='estimate'?'estimate':'confirmed';out.cycle=w.name||(w.ver?'Version '+w.ver:'')};
 if(live){use(live,'live');return out}
 if(it.mode==='rule'){const r=ruleWindow(it.day,it.hour,off,now);
  /* an owner-entered window that starts before this monthly window ends wins over the rule for the time it covers */
  out.state='live';out.start=r.start;out.end=next&&next.start<r.end?next.start:r.end;out.conf='rule';const L=new Date(r.start+off*H);out.cycle=MON[L.getUTCMonth()]+' '+L.getUTCFullYear();return out}
 if(next){use(next,'soon');return out}
 return out}
function left(ms){if(!(ms>0))return'0m';const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/H),m=Math.floor(ms%H/6e4);return d>0?d+'d '+h+'h':h>0?h+'h '+m+'m':Math.max(1,m)+'m'}
/* which server a visitor is most likely on, from their own clock. They can always change it. */
function guessRegion(offsetMinutesEastOfUTC){const h=offsetMinutesEastOfUTC/60;return h<=-2.5?'america':h<=4?'europe':'asia'}
/* ---------- reading dates out of pasted announcement text (nothing is fetched) ---------- */
const MIX=MON.map(m=>m.slice(0,3).toLowerCase());
function parse(text){const out=[],seen=new Set(),T=String(text||'').replace(/[–—→〜~]/g,'-');
 const add=(s,e,timed)=>{const k=s+'|'+e;if(seen.has(k)||!isLocal(s)||!isLocal(e)||validWindow({start:s,end:e}).length)return;seen.add(k);out.push({start:s,end:e,timeAssumed:!timed})};
 let m;const A=/(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*(?:-|to|until)\s*(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})\s+(\d{1,2}):(\d{2})/g;
 while((m=A.exec(T)))add(m[1]+'-'+pad(m[2])+'-'+pad(m[3])+'T'+pad(m[4])+':'+m[5],m[6]+'-'+pad(m[7])+'-'+pad(m[8])+'T'+pad(m[9])+':'+m[10],true);
 const mon='(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?',one=mon+'\\s+(\\d{1,2})(?:st|nd|rd|th)?,?(?:\\s+(\\d{4}))?(?:,?\\s+(?:at\\s+)?(\\d{1,2}):(\\d{2}))?';
 const B=new RegExp(one+'\\s*(?:-|to|until|through)\\s*'+one,'gi');
 while((m=B.exec(T))){const y2=m[8]||m[3],y1=m[3]||y2;if(!y1||!y2)continue;const mi=x=>MIX.indexOf(x.slice(0,3).toLowerCase())+1,timed=!!(m[4]&&m[9]);
  add(y1+'-'+pad(mi(m[1]))+'-'+pad(m[2])+'T'+(m[4]?pad(m[4])+':'+m[5]:'10:00'),y2+'-'+pad(mi(m[6]))+'-'+pad(m[7])+'T'+(m[9]?pad(m[9])+':'+m[10]:'03:59'),timed)}
 return out}
/* ---------- the Studio's side: proposals, the review queue, applying, checking ---------- */
function blankStore(){return{v:1,file:blank(),sources:[],queue:[],log:[],lastCheck:'',auto:{apply:false},owner:{}}}
const overlap=(a,b)=>toUTC(a.start,0)<toUTC(b.end,0)&&toUTC(b.start,0)<toUTC(a.end,0);
const same=(a,b)=>a.start===b.start&&a.end===b.end;
const note=(st,what,at)=>{st.log.unshift({at,what});st.log=st.log.slice(0,200)};
/* decide what a newly found window is: nothing new, new, changed dates, a clash with the owner's own entry, or unusable */
function classify(st,key,win){const P=KEYS.includes(key)?validWindow(win):['Unknown event.'];if(P.length)return{kind:'invalid',problems:P};const W=st.file.items[key].windows||[];
 const dup=W.find(w=>same(w,win));if(dup)return{kind:'same',hit:dup};const hit=W.filter(w=>overlap(w,win));if(!hit.length)return{kind:'new'};
 return hit.some(w=>st.owner[key+'|'+w.start])?{kind:'conflict',hit:hit[0]}:{kind:'changed',hit:hit[0]}}
function put(st,key,win,at,by){const it=st.file.items[key];const gone=(it.windows||[]).filter(w=>overlap(w,win)&&!same(w,win));gone.forEach(w=>delete st.owner[key+'|'+w.start]);
 it.windows=(it.windows||[]).filter(w=>!overlap(w,win)).concat([{start:win.start,end:win.end,name:String(win.name||'').slice(0,80),ver:String(win.ver||'').slice(0,12),conf:win.conf==='estimate'?'estimate':'confirmed',verified:at,srcs:(win.srcs||[]).slice(0,6)}]).sort((a,b)=>a.start.localeCompare(b.start));
 if(by==='owner')st.owner[key+'|'+win.start]=true;st.file.updated=at;note(st,(by==='owner'?'Owner set ':by==='auto'?'Applied automatically: ':'Approved: ')+NAME[key]+' '+win.start+' to '+win.end+(gone.length?' (replaced '+gone.map(w=>w.start+' to '+w.end).join(', ')+')':''),at)}
/* a window found in a source or pasted text. Applied on its own only when everything is certain and the owner allowed it. */
function propose(st,key,win,at){const c=classify(st,key,win),srcs=(win.srcs||[]).filter(u=>/^https:\/\//i.test(u));
 if(c.kind==='same'){c.hit.verified=at;c.hit.srcs=[...new Set((c.hit.srcs||[]).concat(srcs))].slice(0,6);note(st,'Checked again, no change: '+NAME[key]+' '+win.start+' to '+win.end,at);return{action:'none',kind:'same'}}
 const sure=c.kind==='new'&&win.conf!=='estimate'&&!win.timeAssumed&&new Set(srcs).size>=2;
 if(sure&&st.auto&&st.auto.apply){put(st,key,Object.assign({},win,{srcs}),at,'auto');return{action:'applied',kind:'new'}}
 const why=c.kind==='invalid'?c.problems.join(' '):c.kind==='conflict'?'These dates clash with dates you entered yourself ('+c.hit.start+' to '+c.hit.end+'). Your entry is kept unless you approve this.':c.kind==='changed'?'These dates differ from the current ones ('+c.hit.start+' to '+c.hit.end+').':win.conf==='estimate'?'Marked as an estimate, not confirmed.':win.timeAssumed?'The text gave days but no times, so the usual start and end times were filled in. Please check them.':new Set(srcs).size<2?'Fewer than two sources are recorded for these dates.':'Automatic updates are off.';
 if(st.queue.some(q=>q.key===key&&same(q.win,win)))return{action:'queued',kind:c.kind,why,already:true};
 st.queue.push({id:key+'|'+win.start+'|'+win.end,key,win:Object.assign({},win,{srcs}),kind:c.kind,why,at});note(st,'Sent to review: '+NAME[key]+' '+win.start+' to '+win.end+'. '+why,at);return{action:'queued',kind:c.kind,why}}
function approve(st,id,at){const q=st.queue.find(x=>x.id===id);if(!q)return false;if(q.kind==='invalid')return false;put(st,q.key,q.win,at,'review');st.queue=st.queue.filter(x=>x.id!==id);return true}
function reject(st,id,at){const q=st.queue.find(x=>x.id===id);if(!q)return false;st.queue=st.queue.filter(x=>x.id!==id);note(st,'Rejected: '+NAME[q.key]+' '+q.win.start+' to '+q.win.end,at);return true}
function setOwner(st,key,win,at){const P=KEYS.includes(key)?validWindow(win):['Unknown event.'];if(P.length)return P;put(st,key,win,at,'owner');st.queue=st.queue.filter(q=>!(q.key===key&&overlap(q.win,win)));return[]}
function removeWindow(st,key,start,at){const it=st.file.items[key];if(!it)return false;const n=(it.windows||[]).length;it.windows=(it.windows||[]).filter(w=>w.start!==start);delete st.owner[key+'|'+start];if(it.windows.length===n)return false;st.file.updated=at;note(st,'Removed: '+NAME[key]+' '+start,at);return true}
/* the routine check: nothing is fetched. It reports what needs the owner and tidies long-finished windows. */
function check(st,now,at){const need=[],rows=[];KEYS.forEach(k=>{const per=Object.keys(REG).map(r=>status(st.file,k,r,now));rows.push({key:k,per});
  if(per.every(s=>s.state==='none'))need.push({key:k,what:NAME[k]+' has no current or upcoming dates. The website shows "dates not announced yet" until you add them.'});
  else if(st.file.items[k].mode==='dates'&&per.some(s=>s.state==='live'&&s.end-now<7*864e5)&&!(st.file.items[k].windows||[]).some(w=>toUTC(w.start,0)>now))need.push({key:k,what:NAME[k]+' ends within a week and the next dates are not entered yet.'});
  if(per.some(s=>s.conf==='estimate'))need.push({key:k,what:NAME[k]+' is showing estimated dates. Confirm them when the official dates are out.'})});
 KEYS.forEach(k=>{const it=st.file.items[k];it.windows=(it.windows||[]).filter(w=>toUTC(w.end,-12)>now-60*864e5)});st.lastCheck=at;note(st,'Checked the schedule. '+(need.length?need.length+' thing'+(need.length>1?'s need':' needs')+' you.':'Everything is current.'),at);return{need,rows}}
/* what goes on the website: dates only, no source links, no review queue */
function publicFile(st,at){const f=blank();KEYS.forEach(k=>{const it=st.file.items[k];f.items[k]=it.mode==='rule'?{mode:'rule',day:it.day,hour:it.hour,windows:[]}:{mode:'dates',windows:[]};f.items[k].windows=(it.windows||[]).filter(w=>!validWindow(w).length).map(w=>({start:w.start,end:w.end,name:w.name||'',ver:w.ver||'',conf:w.conf==='estimate'?'estimate':'confirmed'}))});f.updated=at;return f}
/* ---------- character banners (wishes): the same dated-window idea, for the homepage banner strip ----------
   A banner phase is a start, an end and the characters on it, entered by the owner from the official announcement.
   - Times are server-local wall time, like everything above. A phase that opens with a version update starts at the same
     moment on every server: it is marked "sync" and its start is the Asia server's time. Every other start, and every end,
     is each server's own time.
   - Whether a phase is upcoming, current or over is worked out from the clock, per server. Nothing has to be switched by hand,
     and a phase that is over is simply no longer shown.
   - Only phases the owner marked as officially confirmed ever leave the Studio. Public file format: pawpixl-banners/1.
   Task 08 (both games, one engine): a phase may also say its kind ("character" or "weapon"; character when absent), the game
   version and phase, each featured character's star rating, and its featured weapons. A published file may carry "on" (the
   owner's switch for the homepage box) and "game". Private fields (source, notes, archived) never leave the Studio.
   Each game has its own server list (REGIONS). A phase that opens with a version update starts at the same moment on every
   server, set by the UTC+8 server (Genshin: Asia; Wuthering Waves: Asia, SEA and HMT are all UTC+8). Every other start and
   every end is each server's own time. Both games keep their servers on fixed offsets with no daylight saving. */
const REGIONS={genshin:{america:{t:'America',off:-5},europe:{t:'Europe',off:1},asia:{t:'Asia',off:8},tw:{t:'TW, HK, MO',off:8}},
 wuwa:{america:{t:'America',off:-5},europe:{t:'Europe',off:1},asia:{t:'Asia',off:8},sea:{t:'SEA',off:8},hmt:{t:'HMT',off:8}}};
const BFORMAT='pawpixl-banners/1';
function bBlank(){return{format:BFORMAT,v:1,updated:'',phases:[]}}
function bOk(f){return!!(f&&f.format===BFORMAT&&Array.isArray(f.phases))}
function bSpan(p,off){const s=toUTC(p.start,p.sync?REG.asia.off:off),e=toUTC(p.end,off);return{start:s,end:e+(/:59$/.test(String(p.end))?6e4:0)}}
function bState(p,off,now){const x=bSpan(p||{},off);if(isNaN(x.start)||isNaN(x.end))return'bad';return now<x.start?'upcoming':now<x.end?'current':'ended'}
function bChars(p){return((p&&p.chars)||[]).filter(c=>c&&String(c.name||'').trim())}
const bKind=p=>p&&p.kind==='weapon'?'weapon':'character';
const bWeps=p=>((p&&p.weapons)||[]).filter(w=>w&&String(w.name||'').trim());
function bValid(p){const P=[];if(!p||!isLocal(p.start)||isNaN(toUTC(p.start,0)))P.push('The start is not a real date and time.');if(!p||!isLocal(p.end)||isNaN(toUTC(p.end,0)))P.push('The end is not a real date and time.');
 if(!P.length){const d=toUTC(p.end,0)-toUTC(p.start,0);if(d<=0)P.push('The end is not after the start.');else if(d>60*24*H)P.push('That is longer than 60 days, which no banner has been.')}
 if(bKind(p)==='weapon'){if(!bWeps(p).length)P.push('Add at least one featured weapon.')}else if(!bChars(p).length)P.push('Add at least one character.');return P}
/* "Varesa, Xilonen (rerun)" -> [{name:'Varesa',rerun:false},{name:'Xilonen',rerun:true}] */
function bParse(text){const seen=new Set();return String(text||'').split(/[,\n;]+/).map(t=>t.trim()).filter(Boolean).map(t=>{const rerun=/\(\s*re-?run\s*\)|\bre-?run\b/i.test(t);const name=t.replace(/\(\s*re-?run\s*\)|\bre-?run\b|\(\s*new\s*\)/ig,'').replace(/\s+/g,' ').trim();return{name,rerun}}).filter(c=>{const k=c.name.toLowerCase();if(!c.name||seen.has(k))return false;seen.add(k);return true})}
const bText=chars=>bChars({chars}).map(c=>c.name+(c.rerun?' (rerun)':'')).join(', ');
/* what goes to the website: confirmed, valid, and not yet over on the last server to finish (America) */
function bPublic(store,at,now,opt){opt=opt||{};const f=bBlank();f.updated=at;if(opt.game)f.game=String(opt.game);if(typeof opt.on==='boolean')f.on=opt.on;
 f.phases=((store&&store.phases)||[]).filter(p=>p&&p.confirmed&&!p.archived&&!bValid(p).length&&bState(p,REG.america.off,now)!=='ended').map(p=>{const o={id:String(p.id||''),label:String(p.label||'').trim().slice(0,60),start:p.start,end:p.end,sync:!!p.sync,chars:bChars(p).slice(0,8).map(c=>Object.assign({id:String(c.id||''),name:String(c.name).trim().slice(0,40),rerun:!!c.rerun},c.star===4||c.star===5?{star:c.star}:{}))};
  /* optional public fields; source, notes, archive state and anything else stay in the Studio */
  if(bKind(p)==='weapon')o.kind='weapon';if(/^\d+\.\d+$/.test(String(p.ver||'')))o.ver=String(p.ver);if(p.phase===1||p.phase===2||p.phase===3)o.phase=p.phase;
  const W=bWeps(p).slice(0,8).map(w=>Object.assign({id:String(w.id||''),name:String(w.name).trim().slice(0,60)},w.star===4||w.star===5?{star:w.star}:{}));if(W.length)o.weapons=W;return o}).sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:0);return f}
/* for one visitor: what is running now and what is still to come, on their server, soonest first */
function bView(file,off,now,kind){const out={current:[],upcoming:[]};if(!bOk(file))return out;file.phases.forEach(p=>{if(!p||bValid(p).length||bKind(p)!==(kind||'character'))return;const st=bState(p,off,now);if(st==='current'||st==='upcoming')out[st].push(Object.assign({},p,bSpan(p,off)))});out.current.sort((a,b)=>a.end-b.end);out.upcoming.sort((a,b)=>a.start-b.start);return out}
/* the homepage box's switch: the published file says (Task 08); older files leave it to the site setting */
const bOn=(file,fallback)=>bOk(file)&&typeof file.on==='boolean'?file.on:!!fallback;
const banners={FORMAT:BFORMAT,REGIONS,blank:bBlank,okFile:bOk,span:bSpan,state:bState,valid:bValid,parse:bParse,text:bText,publicFile:bPublic,view:bView,kind:bKind,on:bOn};
/* Task 12B: published endgame guides (Spiral Abyss, Stygian Onslaught, Imaginarium Theater). Publishing a guide and running
   its event are separate things: a guide is a Preview before its event starts, Current while it runs and Ended afterwards,
   worked out from the guide's own dates on the visitor's server at the moment the page is drawn. Nothing has to be published
   again for a guide to move on. A guide's dates come from its schedule (when: {a, at, b, bt} in server time, set in the
   Studio) or, for guides published before Task 12B, from its date line ("VERSION 7.3 · DEC 23, 2026 – JAN 26, 2027").
   Date-only handling (documented): without a time, an event counts from the start of its first day to the end of its last
   day, server time; no reset hour is assumed. No dates, or dates that don't make sense, give "unconfirmed", never Current. */
const GMON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const ymdOk=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))&&!isNaN(toUTC(s+'T00:00',0));
const hmOk=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(String(s||''));
const ymd=(y,m,d)=>{const t=Date.UTC(y,m-1,d),x=new Date(t);return x.getUTCMonth()===m-1&&x.getUTCDate()===d?y+'-'+pad(m)+'-'+pad(d):''};
function gParse(text){const T=String(text||'').replace(/[–—~〜]/g,'-'),M='(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+(\\d{1,2})(?!\\d)';
 let m=new RegExp(M+'(?:,\\s*(\\d{4}))?\\s*-\\s*'+M+',?\\s*(\\d{4})','i').exec(T);
 if(m){const y2=+m[6],m1=GMON[m[1].toLowerCase()],m2=GMON[m[4].toLowerCase()],y1=m[3]?+m[3]:(m1>m2?y2-1:y2),a=ymd(y1,m1,+m[2]),b=ymd(y2,m2,+m[5]);return a&&b?{a,b}:null}
 m=new RegExp(M+',?\\s*(\\d{4})','i').exec(T);if(m){const a=ymd(+m[3],GMON[m[1].toLowerCase()],+m[2]);return a?{a}:null}return null}
function gWhen(p){const w=p&&p.when;let o=null;
 if(w&&ymdOk(w.a))o={a:w.a,at:hmOk(w.at)?w.at:'',b:ymdOk(w.b)?w.b:'',bt:hmOk(w.bt)?w.bt:'',src:'schedule'};else{const x=gParse(p&&p.dateText);if(x)o={a:x.a,at:'',b:x.b||'',bt:'',src:'date line'}}
 if(!o)return null;o.start=o.a+'T'+(o.at||'00:00');o.end=o.b?o.b+'T'+(o.bt||'23:59'):'';return o}
function gSpan(p,off){const w=gWhen(p);if(!w)return null;const s=toUTC(w.start,off),e=w.end?toUTC(w.end,off)+(/:59$/.test(w.end)?6e4:0):NaN;return{start:s,end:e,w}}
function gState(p,off,now){const x=gSpan(p,off);if(!x||isNaN(x.start))return'unconfirmed';if(now<x.start)return'preview';if(isNaN(x.end)||x.end<=x.start)return'unconfirmed';return now<x.end?'current':'ended'}
/* one section's guides for one visitor: the guide to open (the running event; if several claim it, the latest start, then the
   most recently published, so every page agrees), the next preview, the last finished one, and whether two guides overlap */
function gPick(list,off,now){const by={current:[],preview:[],ended:[],unconfirmed:[]},S=new Map();(list||[]).forEach(p=>{if(!p)return;const st=gState(p,off,now),x=gSpan(p,off);S.set(p,st);by[st].push({p,x})});
 const pub=q=>String(q.p.date||''),desc=(a,b)=>(b.x.start-a.x.start)||pub(b).localeCompare(pub(a));
 by.current.sort(desc);by.ended.sort((a,b)=>(b.x.end-a.x.end)||pub(b).localeCompare(pub(a)));by.preview.sort((a,b)=>(a.x.start-b.x.start)||pub(b).localeCompare(pub(a)));
 return{state:p=>S.get(p)||gState(p,off,now),main:(by.current[0]||{}).p||null,next:(by.preview[0]||{}).p||null,last:(by.ended[0]||{}).p||null,current:by.current.map(q=>q.p),preview:by.preview.map(q=>q.p),ended:by.ended.map(q=>q.p),unconfirmed:by.unconfirmed.map(q=>q.p),conflict:by.current.length>1}}
/* the next moment any of these guides changes state (for pages left open), or NaN */
function gNext(list,off,now){let t=NaN;(list||[]).forEach(p=>{const x=gSpan(p,off);if(!x)return;[x.start,x.end].forEach(v=>{if(v>now&&!(v>=t))t=v})});return t}
/* two guides of one section whose dates overlap (for the Studio): pairs of ids */
function gOverlaps(list,off){const L=(list||[]).map(p=>({p,x:gSpan(p,off)})).filter(q=>q.x&&!isNaN(q.x.start)&&!isNaN(q.x.end)),out=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(L[i].x.start<L[j].x.end&&L[j].x.start<L[i].x.end)out.push([L[i].p,L[j].p]);return out}
/* a schedule from the Studio's editor fields: {a, at, b, bt} (date and optional time, server time); problems in plain words */
function gCheck(w){const P=[];if(!w||!ymdOk(w.a))return['Add the start date.'];if(w.at&&!hmOk(w.at))P.push('The start time is not a real time.');if(!w.b||!ymdOk(w.b))P.push('Add the end date: without it the website can’t tell when the event is over.');else if(toUTC(w.b+'T'+(w.bt||'23:59'),0)<=toUTC(w.a+'T'+(w.at||'00:00'),0))P.push('The end is not after the start.');if(w.bt&&!hmOk(w.bt))P.push('The end time is not a real time.');return P}
const guides={parse:gParse,when:gWhen,span:gSpan,state:gState,pick:gPick,next:gNext,overlaps:gOverlaps,check:gCheck,LABEL:{preview:'Preview',current:'Current',ended:'Ended',unconfirmed:'Dates not confirmed'}};
const api={FORMAT,REG,KEYS,NAME,toUTC,toLocal,blank,okFile,ruleWindow,validWindow,status,left,guessRegion,parse,blankStore,classify,propose,approve,reject,setOwner,removeWindow,check,publicFile,banners,guides};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.PPEndgame=api;
})(typeof window!=='undefined'?window:globalThis);
