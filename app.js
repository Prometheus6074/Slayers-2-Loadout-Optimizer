/* The game merged Damage Reduction (flat) and Damage Reduction Factor into one stat, Armor = factor * 200 + flat * 8; damage taken is multiplied by 1 - Armor / (Armor + 120).
   Cooldown Reduction Factor is now shown as Haste = factor * 100 (cooldowns take 1 / (1 + factor) of their time).
   The data files keep the old stats the way the game stores them, so they are folded here once at load and a data update needs no edit. */
const ARMOR_K=120;
(()=>{const F='Damage Reduction Factor',L='Damage Reduction',C='Cooldown Reduction Factor',r4=x=>Math.round(x*1e4)/1e4,nm=k=>k===F||k===L?'Armor':k;
  const walk=o=>{
    if(Array.isArray(o)){let hit=false;o.forEach((x,i)=>{if(x===F||x===L||x===C){o[i]=x===C?'Haste':'Armor';hit=true}else walk(x)});
      if(hit){const u=[...new Set(o)];o.splice(0,o.length,...u)}}
    else if(o&&typeof o==='object'){
      if(typeof o[F]==='number'||typeof o[L]==='number'){o.Armor=r4((o.Armor||0)+(o[F]||0)*200+(o[L]||0)*8);delete o[F];delete o[L]}
      if(typeof o[C]==='number'){o.Haste=r4((o.Haste||0)+o[C]*100);delete o[C]}
      for(const k in o)if(k!=='si')walk(o[k])}};
  const R=DATA.runes;/* rune rolls: the factor's range x 200 (the flat roll only exists as Carapace's own line, which Armor now shares with its fixed one) */
  for(const t of[R.tops,R.lows]){if(F in t)t.Armor=r4(t[F]*200);delete t[F];delete t[L]}
  R.pool=[...new Set(R.pool.map(nm))];for(const k in R.kinds){const K=R.kinds[k];K.fixed=nm(K.fixed);if(K.own)K.own=nm(K.own)}
  const S=DATA.si;S.Armor=S.Armor||S[L]||S[F];S.Haste=S.Haste||S[C];delete S[C];delete S[F];delete S[L];/* the plain chestplate is the Armor icon the game shows */
  delete DATA.runes;[DATA,TREE,PROG,CLANS].forEach(walk);DATA.runes=R})();
const ST=DATA.stats,D=ST.length,I={};ST.forEach((k,i)=>I[k]=i);
const BOOL=new Set(['Sun Immunity','Cold Immunity']),HI=ST.map(k=>k==='Illumination');
const TM=[1,1.15,1.3],RM=[1,1.05,1.1,1.2,1.3,1.4,1.55,1.7,1.9,2,3];
/* the game's own rarity colours (ReplicatedStorage > CAM > Global > Rarities > Colors); Impossible is black in game, so it follows the page text colour here */
const RC=['#dfe6cc','#dfe6cc','#7fd677','#4fb9ff','#d94dd9','#ffca2c','#a10000','var(--ink)','#a68cff'],RN=['','Common','Uncommon','Rare','Epic','Legendary','Mythic','Impossible','Limited'],
  RO={Common:1,UnCommon:2,Uncommon:2,Rare:3,Epic:4,Legendary:5,Mythic:6,Impossible:7,Limited:8,'Impossible Limited':9};/* rarity order, rarest last */
const $=id=>document.getElementById(id);
const byName=Object.fromEntries(DATA.items.map(i=>[i.n,i]));
const OWN_KEY='ouwland-owned:'+DATA.owned.reduce((h,n)=>{for(let i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))>>>0;return h},7);
let ownedSet=new Set(DATA.owned);
try{const sv=JSON.parse(localStorage.getItem(OWN_KEY));if(Array.isArray(sv))ownedSet=new Set(sv)}catch(e){}
const saveOwned=()=>{try{localStorage.setItem(OWN_KEY,JSON.stringify([...ownedSet]))}catch(e){}};
/* items the user left out of the calculation (kept separate from "owned") */
const EX_KEY='ouwland-excluded';
let exSet=new Set();
try{const sv=JSON.parse(localStorage.getItem(EX_KEY));if(Array.isArray(sv))exSet=new Set(sv)}catch(e){}
const saveEx=()=>{try{localStorage.setItem(EX_KEY,JSON.stringify([...exSet]))}catch(e){}};
const nz=(id,d)=>{const v=parseFloat($(id).value);return isNaN(v)?d:v};
/* every goal the pickers offer: the metrics, then every stat total */
const GL=[['exp','Average damage'],['hit','Non-CRIT hit damage'],['crit','CRIT hit damage'],['def','Survivability'],['dr','Damage reduction'],['fish','Fishing value per minute']];
/* how the game writes a stat (CAM > Global > StatNames): Factor and Regen stats as multipliers (1.044x), the two crit chances as percent, the rest flat */
const MULT=k=>/Factor|Regen/.test(k),CHANCE=k=>k==='Crit Chance'||k==='Crit Resistance';
const R6d=x=>Math.round(x*1e6)/1e6,toVal=(k,v)=>k==='dr'?v/100:!k.startsWith('s:')?v:MULT(k.slice(2))?R6d(v-1):CHANCE(k.slice(2))?v/100:v;/* a typed minimum as a stat value */
const unit=k=>k==='dr'||(k.startsWith('s:')&&CHANCE(k.slice(2)))?'%':k.startsWith('s:')&&MULT(k.slice(2))?'x':'';
const GST=ST.filter(k=>!BOOL.has(k)&&k!=='Max Health Factor');
/* Both goals: a button that shows the choice and one modal to change it (gT = the one being edited); #goal / #goal2 (hidden) hold the values. Metrics borrow the icon of the stat they follow most */
const GI={exp:'Additional Damage',hit:'Additional Damage',crit:'Crit Damage Factor',def:'Armor',dr:'Armor',fish:'Fishing Luck Factor'};
const gLabel=v=>!v?'Nothing':v.startsWith('s:')?v.slice(2):GL.find(g=>g[0]===v)[1];
const gIcon=v=>{const id=v&&(DATA.si||{})[v.startsWith('s:')?v.slice(2):GI[v]];return`<span class="si">${id?`<img src="icons/${id}.webp" alt="" onerror="this.remove()">`:''}</span>`};
/* goals that were merged into a stat; saved settings still say the old name */
const OLDG={hp:'s:Max Health',spd:'s:Movement Speed Factor'};
const okGoal=v=>typeof v==='string'&&(v in OLDG||GL.some(g=>g[0]===v)||(v.startsWith('s:')&&GST.includes(v.slice(2))||v==='s:Sun Immunity'));/* Sun Immunity is offered for minimums only */
let gT;/* the hidden input the open modal edits; its button is the next element */
function setGoalV(el,v){if(typeof el==='string')el=$(el);v=OLDG[v]||v;if(v&&!okGoal(v))v='';if(!v&&el.id!=='goal2')v='exp';el.value=v;if(el.id==='goal2'){if(v)$('g2-on').checked=true;$('g2-wrap').hidden=!$('g2-on').checked}el.nextElementSibling.innerHTML=gIcon(v)+`<span>${gLabel(v)}</span>`}
const setGoal2=v=>setGoalV('goal2',v);
const g2Opt=(v,t)=>`<button type="button" class="btn g2-o${v===gT.value?' on':''}" data-g2="${v}">${gIcon(v)}<span>${t}</span></button>`;
const openGoal=el=>{gT=el;const two=el.id==='goal2';$('g2-title').textContent=two?'Secondary maximization':el.id==='goal'?'Maximize':'Minimum';$('g2-hint').hidden=!two;$('g2-body').innerHTML=`<div class="g2-l">${two?g2Opt('','Nothing'):''}<div class="g2-h">Metrics</div>${GL.map(([v,t])=>g2Opt(v,t)).join('')}<div class="g2-h">Stats</div>${(el.className==='fl-k'?[...GST,'Sun Immunity']:GST).map(k=>g2Opt('s:'+k,SHORT[k]||k)).join('')}</div>`;$('goal2-dlg').showModal()};
$('goal-btn').onclick=()=>openGoal($('goal'));$('goal2-btn').onclick=()=>openGoal($('goal2'));
/* Settings toggle: on shows the secondary button, off clears the secondary goal and hides it */
$('g2-on').onchange=()=>{if(!$('g2-on').checked)$('goal2').value='';setGoal2($('goal2').value)};
$('goal2-dlg').addEventListener('click',e=>{const b=e.target.closest('[data-g2]');
  if(b){setGoalV(gT,b.dataset.g2);if(gT.className==='fl-k')flUnit(gT.parentNode);saveSet();$('goal2-dlg').close()}else if(e.target===$('goal2-dlg')||e.target.closest('[data-dlg-close]'))$('goal2-dlg').close()});
setGoalV('goal','exp');setGoal2('');
/* a Sun Immunity row swaps the number box for a Yes / No switch; the box stays, hidden, holding 1 or 0 */
const flUnit=d=>{const k=d.querySelector('.fl-k').value,sun=k==='s:Sun Immunity',n=d.querySelector('.fl-v'),t=d.querySelector('.fl-t'),c=t.firstElementChild;
  if(sun&&n.value!=='0')n.value='1';else if(!sun&&d.dataset.sun)n.value='';d.dataset.sun=sun?'1':'';
  c.checked=n.value==='1';t.lastElementChild.textContent=c.checked?'Yes':'No';
  n.classList.toggle('hide',sun);t.classList.toggle('hide',!sun);d.querySelector('.fl-u').textContent=unit(k)};
function addFloor(k,v){const d=document.createElement('div');d.className='fl';
  d.innerHTML=`<input type="hidden" class="fl-k"><button type="button" class="btn sec-b fl-b"></button><input class="fl-v" type="number" step="any" placeholder="at least"><label class="fl-t hide"><input type="checkbox" aria-label="Sun Immunity"><span></span></label><span class="fl-u"></span><button type="button" class="btn fl-x" aria-label="Remove minimum">\u00d7</button>`;
  setGoalV(d.querySelector('.fl-k'),k);
  d.querySelector('.fl-v').value=v??'';flUnit(d);$('floors').append(d)}
const getMore=()=>({x:1,goal2:$('goal2').value,rows:[...document.querySelectorAll('#floors .fl')].map(d=>({k:d.querySelector('.fl-k').value,v:d.querySelector('.fl-v').value}))});
function setMore(o){setGoal2(o.goal2||'');
  const old=(k,v)=>!o.x&&k.startsWith('s:')&&MULT(k.slice(2))&&isFinite(parseFloat(v))?String(R6d(1+v/100)):v;/* saved when these were typed in percent */
  $('floors').innerHTML='';(o.rows||[]).filter(r=>r.k!=='spd').forEach(r=>addFloor(r.k,old(r.k,r.v)));if(o.sun)addFloor('s:Sun Immunity',o.sun==='Yes'?'1':'0')/* an old Movement speed minimum was in other units, so it is dropped */}
/* Sun Immunity "Yes" is an ordinary minimum of 1; "No" cannot be one (more pieces never remove it), so run() drops those pieces instead */
const moreParams=()=>{const m=getMore(),no=r=>r.k==='s:Sun Immunity'&&r.v==='0';
  return{goal2:m.goal2,fl:m.rows.filter(r=>!no(r)).map(r=>({k:r.k,min:toVal(r.k,parseFloat(r.v))})).filter(x=>isFinite(x.min)),noSun:m.rows.some(no)}};
const MIN_BTN='<button type="button" class="btn set-min">Set minimum<span class="badge hide" data-minn></span></button>';
const syncMin=()=>{const p=moreParams(),n=p.fl.length+(p.noSun?1:0);document.querySelectorAll('[data-minn]').forEach(b=>{b.textContent=n;b.classList.toggle('hide',!n)})};/* badge = minimums that have a number */
/* a minimum needs a number: closing (X, backdrop, Esc) and adding another are held back until the empty row is filled or removed */
const emptyFl=()=>[...document.querySelectorAll('#floors .fl-v')].find(i=>!isFinite(parseFloat(i.value)));
const holdEmpty=()=>{const e=emptyFl();if(e)e.setAttribute('aria-invalid','true'),e.focus();return!!e};
$('min-dlg').addEventListener('click',e=>{if((e.target===$('min-dlg')||e.target.closest('[data-dlg-close]'))&&!holdEmpty())$('min-dlg').close()});
$('min-dlg').addEventListener('cancel',e=>{if(holdEmpty())e.preventDefault()});
$('floors').addEventListener('input',e=>{const t=e.target;t.removeAttribute('aria-invalid');
  if(t.type==='checkbox'){const d=t.closest('.fl');d.querySelector('.fl-v').value=t.checked?'1':'0';flUnit(d);syncMin()}});
document.addEventListener('click',e=>{if(e.target.closest('.set-min'))$('min-dlg').showModal()});
$('fl-add').onclick=()=>{if(holdEmpty())return;addFloor();saveSet();syncMin();$('floors').lastElementChild.querySelector('.fl-v').focus()};
$('floors').addEventListener('click',e=>{const b=e.target.closest('.fl-b');if(b)openGoal(b.previousElementSibling);const x=e.target.closest('.fl-x');if(x){x.parentNode.remove();saveSet();syncMin()}});
function vec(it,tier,rl){
  const v=new Array(D).fill(0),tm=it.g?TM[tier-1]:1;
  for(const k in it.s){let x=it.s[k];
    if(!BOOL.has(k)){x*=tm;if(it.rf&&rl>0&&it.rf.st.includes(k)){const sh=it.rf.sh[k];x*=sh===undefined?1+(RM[rl]-1)/2:1+(RM[rl]-1)*sh}}
    v[I[k]]=x}
  return v}
/* tier and refine of every item. Edited on My items. Every owned item starts at tier 1 and +0 */
const TR_KEY='ouwland-tier-refine',isW=i=>i.k==='Toolbar';
let trS={};
try{const sv=JSON.parse(localStorage.getItem(TR_KEY));if(sv&&typeof sv==='object'&&!Array.isArray(sv))trS=sv}catch(e){}
const saveTr=()=>{try{localStorage.setItem(TR_KEY,JSON.stringify(trS))}catch(e){}};
/* an item that is not owned is read at its best (tier 3, refine +10) so the calculation shows what it could do once you have it */
const trOf=it=>{if(!ownedSet.has(it.n))return{t:it.g?3:1,rf:it.rf?10:0};const s0=(DATA.tr||{})[it.n]||{},u=trS[it.n]||{};
  return{t:it.g?Math.min(3,Math.max(1,+(u.t??s0.t??1)||1)):1,rf:it.rf?Math.min(10,Math.max(0,+(u.rf??s0.rf??0)||0)):0}};
const itv=it=>{const r=trOf(it);return vec(it,r.t,r.rf)};
function total(vs){const T=new Array(D).fill(0);for(const v of vs)for(let d=0;d<D;d++)T[d]=HI[d]?Math.max(T[d],v[d]):T[d]+v[d];return T}
/* titles: 3 boost slots (their buffs) + the collection bonus of every unlocked title (always on) */
const TT=DATA.titles||[],TSLOTS=3,tById=Object.fromEntries(TT.map(t=>[t.i,t]));
const TOWN_KEY='ouwland-titles-unlocked';
let TOWN=new Set(DATA.titlesOwned||[]);
try{const sv=JSON.parse(localStorage.getItem(TOWN_KEY));if(Array.isArray(sv))TOWN=new Set(sv.filter(i=>tById[i]))}catch(e){}
const saveTown=()=>{try{localStorage.setItem(TOWN_KEY,JSON.stringify([...TOWN]))}catch(e){}};
/* excluded entries: item names, or 't:'+title id for titles; drop ones the data no longer has */
for(const n of [...exSet])if(!(n.startsWith('t:')?tById[n.slice(2)]:byName[n]))exSet.delete(n);
const TR={Common:1,Rare:3,Epic:4,Legendary:5,Mythic:6,Impossible:7,'Impossible Limited':7};
const tvec=o=>{const v=new Array(D).fill(0);for(const k in o)if(I[k]!==undefined)v[I[k]]=o[k];return v};
const tadd=(a,b)=>{const o={...a};for(const k in b)o[k]=(o[k]||0)+b[k];return o};
const collVec=()=>total(TT.filter(t=>TOWN.has(t.i)).map(t=>tvec(t.cb)));
/* runes: every rune you own lives on My items. Each one rolls its own stats, so they are typed in: HP + the kind's fixed stat + the substats its rarity allows.
   With "Include runes" on, the optimizer picks the best 3 of them */
const RUD=DATA.runes,RU_KEY='ouwland-runes-owned',RU_OLD='ouwland-runes',RSLOTS=RUD.slots;
const ruPct=CHANCE;
const ruRange=(k,rar)=>{const sc=RUD.rar[rar].scale,top=RUD.tops[k]*sc,low=(RUD.lows[k]??RUD.tops[k]/3)*sc;
  if(RUD.whole.includes(k)){const hi=Math.max(1,Math.round(top));return[Math.min(Math.max(Math.round(low),1),hi),hi]}
  return[Math.round(low*1000)/1000,Math.round(top*1000)/1000]};
const ruShow=(k,x)=>MULT(k)?Math.round((1+x)*1e4)/1e4:ruPct(k)?Math.round(x*1000)/10:x;
const ruNum=(k,t)=>{const v=parseFloat(t);return isNaN(v)?0:MULT(k)?Math.max(0,v-1):(ruPct(k)?v/100:v)};
const ruOpts=r=>{const K=RUD.kinds[r.kind];return[...RUD.pool,...(K.own?[K.own]:[])].filter((k,i,a)=>I[k]!==undefined&&a.indexOf(k)===i&&k!==RUD.main&&k!==K.fixed)};
function ruNormalize(r){const K=RUD.kinds[r.kind];if(!K.rar.includes(r.rar))r.rar=K.rar[K.rar.length-1];
  const n=RUD.rar[r.rar].lines;r.subs=r.subs.slice(0,n);while(r.subs.length<n)r.subs.push({s:'',v:''});
  const ok=ruOpts(r),seen=new Set();r.subs.forEach(x=>{if(!ok.includes(x.s)||seen.has(x.s))x.s='';if(x.s)seen.add(x.s)})}
const ruName=r=>RUD.rar[r.rar].n+' '+r.kind+' Rune';
const ruId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const ruMake=(o={})=>{const up=(k,v)=>!o.x&&MULT(k)&&k!=='Additional Damage Factor'&&k!=='Crit Damage Factor'&&parseFloat(v)?String(R6d(1+v/100)):v;/* saved when these were typed in percent */
  const r={x:1,id:String(o.id||ruId()),kind:RUD.kinds[o.kind]?o.kind:'Carapace',rar:+o.rar||6,hp:String(o.hp??''),fx:String(o.fx??''),
  subs:(Array.isArray(o.subs)?o.subs:[]).map(x=>{let s=String(x&&x.s||''),v=String((x&&x.v)??'');const m={'Damage Reduction Factor':2,'Damage Reduction':8}[s];/* saved before Armor: the factor was typed in percent, the flat one as is */if(m){s='Armor';v=String(Math.round((parseFloat(v)||0)*m*100)/100)}return{s,v:up(s,v)}})};r.fx=up(RUD.kinds[r.kind].fixed,r.fx);ruNormalize(r);return r};
const ruVec=r=>{const v=new Array(D).fill(0),K=RUD.kinds[r.kind],add=(k,t)=>{if(I[k]!==undefined)v[I[k]]+=ruNum(k,t)};
  add(RUD.main,r.hp);add(K.fixed,r.fx);r.subs.forEach(x=>{if(x.s)add(x.s,x.v)});return v};
let RUNES=[],RU_ON=false;
const ruSave=()=>{try{localStorage.setItem(RU_KEY,JSON.stringify({v:2,on:RU_ON,list:RUNES}))}catch(e){}};
const ruById=id=>RUNES.find(r=>r.id===id);
(function ruLoad(){
  try{const sv=JSON.parse(localStorage.getItem(RU_KEY));if(sv&&Array.isArray(sv.list)){RU_ON=!!sv.on;RUNES=sv.list.filter(o=>o&&RUD.kinds[o.kind]).map(ruMake);return}}catch(e){}
  /* runes typed into the old 3-slot panel carry over once: every slot that has something in it becomes an owned rune */
  try{const sv=JSON.parse(localStorage.getItem(RU_OLD));if(sv&&Array.isArray(sv.list)){RU_ON=!!sv.on;
    RUNES=sv.list.filter(o=>o&&RUD.kinds[o.kind]).map(o=>ruMake({...o,id:''})).filter(r=>r.hp!==''||r.fx!==''||r.subs.some(x=>x.s&&x.v!==''));ruSave()}}catch(e){}
})();
/* loadouts: what is "equipped" for the comparison column. Two empty loadouts to start with */
const LO_KEY='ouwland-loadouts';
let LO={sel:0,list:[{name:'Loadout 1',items:DATA.cur.map(c=>({n:c.n,t:c.t,rf:c.rf})),titles:[...(DATA.curTitles||[])],runes:[]},{name:'Loadout 2',items:[],titles:[],runes:[]}]};
try{const sv=JSON.parse(localStorage.getItem(LO_KEY));
  if(sv&&Array.isArray(sv.list)&&sv.list.length>=2){
    LO={sel:Math.min(Math.max(+sv.sel||0,0),sv.list.length-1),list:sv.list.map(l=>({name:String(l.name||'').slice(0,24),
      items:(l.items||[]).filter(c=>byName[c.n]).map(c=>({n:c.n,t:+c.t||1,rf:+c.rf||0})),titles:(l.titles||[]).filter(i=>tById[i]),runes:(Array.isArray(l.runes)?l.runes:[]).map(String).filter(ruById),set:l.set&&typeof l.set==='object'?l.set:undefined}))}}}catch(e){}
const saveLo=()=>{try{localStorage.setItem(LO_KEY,JSON.stringify(LO))}catch(e){}};
const loName=i=>LO.list[i].name.trim()||'Loadout '+(i+1);
/* skill tree (tab "Skill Tree"): the level of every node, starting empty. A node only counts while what it hangs off is unlocked */
const SK_KEY='ouwland-skilltree',TB=TREE.b,tBy=Object.fromEntries(TB.map(b=>[b.id,b])),R6=x=>Math.round(x*1e6)/1e6;
let SK={};
TB.forEach(b=>SK[b.id]=Math.min(b.st.length,Math.max(0,+TREE.save[b.id]||0)));
try{const sv=JSON.parse(localStorage.getItem(SK_KEY));if(sv&&typeof sv==='object'&&!Array.isArray(sv))TB.forEach(b=>{if(sv[b.id]!==undefined)SK[b.id]=Math.min(b.st.length,Math.max(0,Math.round(+sv[b.id])||0))})}catch(e){}
const skSave=()=>{try{localStorage.setItem(SK_KEY,JSON.stringify(SK))}catch(e){}};
const skNeeds=b=>{const r=[];if(b.par)r.push({id:b.par,at:b.at});if(b.j)r.push({id:b.j.id,at:b.j.at});return r};/* the branch it hangs off at a level, plus a second branch for a few nodes */
const skOk=b=>skNeeds(b).every(q=>SK[q.id]>=q.at);
function skFix(){for(let ch=true;ch;){ch=false;TB.forEach(b=>{if(SK[b.id]>0&&!skOk(b)){SK[b.id]=0;ch=true}})}}/* drop nodes that lost what they need; repeats because that can chain */
skFix();
function skStats(){const o={};TB.forEach(b=>{for(let i=0;i<SK[b.id];i++){const s=b.st[i].s;for(const k in s)o[k]=(o[k]||0)+s[k]}});for(const k in o)o[k]=R6(o[k]);return o}
/* Conditional skills: tree.js gives them no stats (the effect is only in the description), so what they add while their condition holds is listed here, where regenerating tree.js keeps it.
   With Settings > Conditional Calculation on, a skill that is On counts as if its condition were met (turn the skill Off to leave just it out): full Onslaught string, Sunder target exposed, Overwhelm vs a bigger target, Last Stand under 30% health, Keen Focus streak, Answer the Blow after a block.
   shortcut: the damage ones are added into Additional Damage Factor; the game may multiply them separately, so check against an in-game reading. Not modelled: skills that only change cooldowns, stamina cost, healing or damage taken. */
const COND={'Stats Keen Focus':{'Crit Chance':.04},'Stats Onslaught':{'Additional Damage Factor':.15},'Stats Sunder':{'Additional Damage Factor':.08},'Stats Overwhelm':{'Additional Damage Factor':.12},'Stats Last Stand':{'Additional Damage Factor':.1},'Stats Answer the Blow':{'Attack Speed Factor':.15}};
const condOn=()=>$('cond-on').checked;
function condStats(){const o={};if(!condOn())return o;for(const id in COND)if(SK[id]>0)for(const k in COND[id])o[k]=R6((o[k]||0)+COND[id][k]);return o}
/* Progress (Slayer / Demon) and weapon mastery, both set on the Skill Tree page and starting at level 1 and 0. Progress stats add up through the level you are on;
   a Slayer gets the Slayer side, a Demon the Demon side, a Hybrid both (PlayerProgression.SidesFor). */
const PR_KEY='ouwland-progress',MS_KEY='ouwland-mastery',PR_MAX=PROG.levels.length;
/* race: Human gets no Progress, a Slayer the Slayer side, a Demon the Demon side, a Hybrid both. It also decides which weapons can be used */
const RACES=['Human','Slayer','Demon','Hybrid'],RACE_KEY='ouwland-race';let RACE=RACES.includes(PROG.race)?PROG.race:'Human';
try{const sv=JSON.parse(localStorage.getItem(RACE_KEY));if(RACES.includes(sv))RACE=sv}catch(e){}
const raceSave=()=>{try{localStorage.setItem(RACE_KEY,JSON.stringify(RACE))}catch(e){}},prSides=()=>RACE==='Hybrid'?['Slayer','Demon']:RACE==='Demon'||RACE==='Slayer'?[RACE]:[];
let PR={Slayer:PROG.save.Slayer,Demon:PROG.save.Demon},MS={...MASTERY.save};
try{const sv=JSON.parse(localStorage.getItem(PR_KEY));if(sv&&typeof sv==='object')['Slayer','Demon'].forEach(s=>{if(sv[s]!==undefined)PR[s]=Math.min(PR_MAX,Math.max(1,Math.round(+sv[s])||1))})}catch(e){}
try{const sv=JSON.parse(localStorage.getItem(MS_KEY));if(sv&&typeof sv==='object')for(const k in MS)if(sv[k]!==undefined)MS[k]=Math.min(MASTERY.max,Math.max(0,Math.round(+sv[k])||0))}catch(e){}
const CL_KEY='ouwland-clan',clBy=Object.fromEntries(CLANS.list.map(c=>[c.n,c]));let CL=CLANS.save;
try{const sv=JSON.parse(localStorage.getItem(CL_KEY));if(typeof sv==='string'&&(sv===''||clBy[sv]))CL=sv}catch(e){}
const clSave=()=>{try{localStorage.setItem(CL_KEY,JSON.stringify(CL))}catch(e){}};
const prSave=()=>{try{localStorage.setItem(PR_KEY,JSON.stringify(PR))}catch(e){}},msSave=()=>{try{localStorage.setItem(MS_KEY,JSON.stringify(MS))}catch(e){}};
function prSide(s){const o={};for(let i=0;i<PR[s];i++){const x=PROG.levels[i][s==='Slayer'?'s':'d'];for(const k in x)o[k]=(o[k]||0)+x[k]}for(const k in o)o[k]=R6(o[k]);return o}
function prStats(){const o={};prSides().forEach(s=>{const x=prSide(s);for(const k in x)o[k]=(o[k]||0)+x[k]});for(const k in o)o[k]=R6(o[k]);return o}
function skAll(){const o=skStats();for(const x of[prStats(),CL&&clBy[CL]?clBy[CL].s:{},condStats()])for(const k in x)o[k]=R6((o[k]||0)+x[k]);return o}/* tree + Progress + Clan + conditional skills */
/* M1 damage = (M1BASE * mastery + Additional Damage) * (1 + Additional Damage Factor) * M1K. Fitted to three in-game readings (124.39, 88.88, 78.39 at sword mastery 400):
   M1BASE is gameSettings.BaseStats.M1Damage; mastery multiplies only that base, not Additional Damage; M1K is an unexplained constant +12% that matched all three readings. */
const M1BASE=3,M1K=1.12,CRITBASE=0.5;/* CRITBASE is gameSettings.CritDamageBonus: a crit is M1 * (1 + 0.5 + Crit Damage Factor). Matches an in-game crit of 247.78 on a 124.39 hit */
/* the weapon's mastery multiplier on the base M1 damage: the basic-attack multiplier 1 + level * m1 / div */
const msLv=n=>{const m=MASTERY.of[n];return m?Math.min(MASTERY.max,Math.max(0,Math.floor(+MS[m])||0)):0};
const msBasic=l=>1+l*MASTERY.m1/MASTERY.div,msSkill=l=>1+l/MASTERY.div,msMul=n=>msBasic(msLv(n));
const SKFOLD=['Additional Damage','Crit Chance','Crit Damage Factor','Max Health'];/* these four are folded into the four base fields; every other tree stat is added to each set */
function skBase(){const o=skAll(),B0=TREE.base;
  return{base:R6(B0.hit+(o['Additional Damage']||0)),cc:R6(B0.crit+(o['Crit Chance']||0)),cb:R6(B0.critBonus+(o['Crit Damage Factor']||0)),hp:R6(B0.hp+(o['Max Health']||0))}}
function skVecs(){const o=skAll(),fd=new Array(D).fill(0),rv=new Array(D).fill(0);
  for(const k in o){if(I[k]===undefined)continue;(SKFOLD.includes(k)?fd:rv)[I[k]]=o[k]}
  return{fd,rv}}
let last=null,lastEx=null;/* the suggestion on screen, so "Equip" knows what to save */
let brk=null;/* what the Stat totals on screen were built from, so a click on a stat can show where its number came from */
/* Fishing value per minute, in Wen, from the game's own tables (Angler Catch / Bite / Config / Profiles). Reference setup: Legendary Fishing Rod (luck .5, bite 3) + Golden Tentacle bait (luck .4, bite 1, tier 3), perfect reeling, no school or Angler-tree bonuses.
   Luck only scales the Legendary and Items weights; Bite Speed only shortens the 4 to 9 s bite wait, so the reel and recast time dilute it.
   shortcut: bait and rod are fixed, so a different rod or bait shifts the numbers; make them settings if that matters. */
const FISH_CATS=[/* [bait-table weight, Wen when sold (price x .44), reel seconds (1 / Gain x Rate), scaled by luck] */
  [6.22,.44*75*.75,1/.32],/* Common: a quarter of the pool (Metal Scraps, Silk Thread) cannot be sold */
  [35.41,.44*200*30/31.5,1/.2],/* Rare: Refinement Ore cannot be sold */
  [54.49,.44*650,1/.15,1],/* Legendary */
  [3.88,0,1/(.15*.6),1]];/* Items: gear and materials, not sellable fish */
const FISH_LUCK0=.9,FISH_BITE0=4,FISH_GAP=3;/* rod + bait luck; rod + bait bite multiplier; seconds to collect and recast (the game's auto-recast delay) */
function metrics(T,p){
  const g=n=>T[I[n]];
  const hit=(M1BASE*(p.mm||1)+p.base+g('Additional Damage'))*(1+g('Additional Damage Factor'))*M1K;
  const cp=Math.min(1,Math.max(0,p.cc+g('Crit Chance'))),m=1+CRITBASE+p.cb+g('Crit Damage Factor');
  const hp=(p.hp+g('Max Health'))*(1+g('Max Health Factor'));
  const A=Math.max(0,g('Armor'));
  let s=g('Movement Speed Factor');if(s>.25)s=.25+(s-.25)*.4;
  const L=FISH_LUCK0+g('Fishing Luck Factor'),W=FISH_CATS.map(c=>c[0]*(c[3]?1+L:1)),WS=W.reduce((a,b)=>a+b),
    avg=i=>W.reduce((a,w,k)=>a+w*FISH_CATS[k][i],0)/WS,
    fish=60*avg(1)/(6.5/(FISH_BITE0*(1+g('Bite Speed Factor')))+FISH_GAP+avg(2));
  return{fish,hit,crit:hit*m,exp:hit*(1+cp*(m-1)),hp,def:hp*(1+A/ARMOR_K),sta:p.sta+g('Max Stamina'),bp:p.bp+g('Block Points'),spd:1+Math.min(s,.4),dr:A/(A+ARMOR_K),cp,m}}
function params(){const a=skBase();return{base:a.base,cc:a.cc,cb:a.cb,hp:a.hp,sta:TREE.base.sta,bp:TREE.base.block,goal:$('goal').value,
  fd:skVecs().fd,...moreParams()}}
/* the stats the Stat totals panel shows as final values (base and multipliers included); any other stat is its plain total plus the tree stats kept in the base fields */
const FINM={'Max Health':M=>M.hp,'Max Stamina':M=>M.sta,'Block Points':M=>M.bp,'Crit Chance':M=>M.cp,'Crit Damage Factor':M=>M.m-1-CRITBASE};
/* the game's Stats panel floors Max Health and Max Stamina and rounds Block Points (min 1); only the display does this, the search keeps the exact values */
const GRND={'Max Health':x=>Math.floor(x+1e-9),'Max Stamina':x=>Math.floor(x+1e-9),'Block Points':x=>Math.max(Math.round(x),1)};
function scorer(p,goal=p.goal){if(!goal.startsWith('s:'))return T=>metrics(T,p)[goal];
  const k=goal.slice(2),d=I[k];return FINM[k]?T=>FINM[k](metrics(T,p)):T=>T[d]+p.fd[d]}
/* ---------- Generate build: live percentage, spinner and a green tick when done ----------
   The search runs in short slices (GEN_SLICE ms) and hands the page back to the browser between them, so it can repaint and the number can move.
   GEN.p is how far the whole run has got (0..1). The button shows it eased, and it never goes backwards. GEN.tok numbers the runs: a newer run cancels an older one. */
const GEN={tok:0,p:0,a:0,b:1,due:0,on:false,fin:false,shown:0,raf:0,timer:0,n:null,
  scope(a,b){GEN.a=a;GEN.b=b},/* the part of the whole run (0..1) that the step now running covers */
  set(f){const p=GEN.a+(GEN.b-GEN.a)*f;if(p>GEN.p)GEN.p=p}};
const GEN_SLICE=12,GEN_DONE_MS=3500,GEN_CANCEL={};/* the tick stays 3.5 s */
const gfxBtn=$('gen-btn'),gfxSr=document.createElement('span');
const GEN_RUN='<span class="gfx-sp" aria-hidden="true"></span><span class="gfx-l">Generating\u2026</span><span class="gfx-n">0%</span>';
const GEN_OK='<svg class="gfx-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span class="gfx-l">Build ready</span>';
{const st=document.createElement('style');st.textContent=`
.gfx-btn{position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}
.gfx-btn::before{content:"";position:absolute;inset:0;background:#7b808a;transform:scaleX(var(--gp,0));transform-origin:left;opacity:0;pointer-events:none;transition:opacity .15s}
.gfx-btn.gfx-run::before{opacity:1}
.gfx-btn>*{position:relative}
#gen-btn.gfx-run[disabled]{opacity:1;cursor:progress}
.gfx-sp{width:14px;height:14px;flex:none;box-sizing:border-box;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:gfx-spin .75s linear infinite}
.gfx-n{min-width:4ch;text-align:left;font-variant-numeric:tabular-nums}
.gfx-ck{width:16px;height:16px;flex:none}
.gfx-ck path{fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:24;stroke-dashoffset:24;animation:gfx-draw .3s ease-out forwards}
.gfx-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes gfx-spin{to{transform:rotate(360deg)}}
@keyframes gfx-draw{to{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.gfx-sp{animation-duration:2s}.gfx-ck path{animation:none;stroke-dashoffset:0}}`;
document.head.appendChild(st)}
gfxBtn.classList.add('gfx-btn');gfxSr.className='gfx-sr';gfxSr.setAttribute('role','status');document.body.appendChild(gfxSr);
function gfxLock(){/* the button keeps one width through idle / generating / done, so nothing next to it shifts */
  gfxBtn.style.minWidth='';const w=gfxBtn.offsetWidth;if(!w)return;
  const c=gfxBtn.cloneNode(false);c.removeAttribute('id');c.className+=' gfx-run';c.innerHTML=GEN_RUN.replace('0%','100%');
  c.style.cssText='position:absolute;visibility:hidden;left:0;top:0;min-width:0';gfxBtn.parentNode.appendChild(c);
  const m=Math.max(w,c.offsetWidth);c.remove();gfxBtn.style.minWidth=m+'px'}
gfxLock();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(gfxLock);
const yieldUI=(()=>{let q=[],ch=null;try{ch=new MessageChannel();ch.port1.onmessage=()=>{const a=q;q=[];a.forEach(r=>r())}}catch(e){}
  return()=>new Promise(r=>{if(ch){q.push(r);ch.port2.postMessage(0)}else setTimeout(r,0)})})();/* a macrotask, so the browser gets to paint (and it is not throttled in a background tab) */
const paintFrame=()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;r()}};requestAnimationFrame(()=>setTimeout(f,0));setTimeout(f,60)});/* resolves once "0%" has really been drawn */
async function genYield(tok){await yieldUI();if(GEN.tok!==tok)throw GEN_CANCEL;GEN.due=performance.now()+GEN_SLICE}
function genFrame(){
  if(!GEN.on)return;
  const goal=GEN.fin?100:Math.min(99,GEN.p*100),k=GEN.fin?.35:.2;/* never shows 100% until the build is really done */
  GEN.shown=goal-GEN.shown<.4?Math.max(GEN.shown,goal):GEN.shown+(goal-GEN.shown)*k;
  if(GEN.n)GEN.n.textContent=Math.round(GEN.shown)+'%';
  gfxBtn.style.setProperty('--gp',(GEN.shown/100).toFixed(3));
  GEN.raf=requestAnimationFrame(genFrame)}
function genStart(){
  clearTimeout(GEN.timer);cancelAnimationFrame(GEN.raf);
  if(!gfxBtn.style.minWidth)gfxLock();
  Object.assign(GEN,{p:0,a:0,b:1,shown:0,fin:false,on:true,due:performance.now()+GEN_SLICE});
  gfxBtn.disabled=true;gfxBtn.classList.remove('gfx-done');gfxBtn.classList.add('gfx-run');gfxBtn.setAttribute('aria-busy','true');
  $('gen-cancel').classList.remove('hide');gfxBtn.innerHTML=GEN_RUN;GEN.n=gfxBtn.querySelector('.gfx-n');gfxBtn.style.setProperty('--gp',0);gfxSr.textContent='Generating build';
  GEN.raf=requestAnimationFrame(genFrame)}
function genIdle(){$('gen-cancel').classList.add('hide');clearTimeout(GEN.timer);gfxBtn.classList.remove('gfx-run','gfx-done');gfxBtn.removeAttribute('aria-busy');gfxBtn.disabled=false;gfxBtn.textContent='Generate build'}
function genEnd(ok){$('gen-cancel').classList.add('hide');/* ok: a build was drawn. If not (nothing matched, or an error) the button just goes back to normal */
  if(!ok){GEN.on=false;cancelAnimationFrame(GEN.raf);genIdle();return}
  GEN.fin=true;/* ease up to 100%, hold a moment, then the green tick for GEN_DONE_MS */
  GEN.timer=setTimeout(()=>{GEN.on=false;cancelAnimationFrame(GEN.raf);
    gfxBtn.classList.remove('gfx-run');gfxBtn.classList.add('gfx-done');gfxBtn.disabled=false;gfxBtn.removeAttribute('aria-busy');
    gfxBtn.innerHTML=GEN_OK;gfxSr.textContent='Build ready';GEN.timer=setTimeout(genIdle,GEN_DONE_MS)},450)}
/* Cancel: a newer token stops the search at its next slice; the screen goes back to the last finished build */
$('gen-cancel').onclick=()=>{GEN.tok++;GEN.on=false;cancelAnimationFrame(GEN.raf);genIdle();run('restore')};
/* what an item clashes on: its exclusivity key (a coat and a belt share the Haori category but fit together) or, without one, its category */
const ck=c=>c.x||'c:'+c.k;
async function solve(C,f,S,fs,base,TQ,lb,RQ,ok){
  const tok=GEN.tok;if(performance.now()>GEN.due)await genYield(tok);/* many short searches in a row still give the page a turn */
  base=base||new Array(D).fill(0);TQ=TQ||0;RQ=RQ||0;
  const N=C.length,gp=c=>c.R?2:c.T?1:0,KS=[5,TSLOTS,Math.max(1,RQ)];/* group 0 = items, 1 = titles, 2 = runes */
  C.forEach(c=>c.sc=f(total([base,c.v])));C.sort((a,b)=>b.sc-a.sc);
  /* per group: best values per stat in each suffix, and how many candidates are left */
  const mk=g=>{const t=new Array(N+1);t[N]=ST.map(()=>[]);
    for(let i=N-1;i>=0;i--)t[i]=gp(C[i])===g?t[i+1].map((a,d)=>{const b=a.slice(),x=C[i].v[d];if(x>0){b.push(x);b.sort((p,q)=>q-p);if(b.length>KS[g])b.pop()}return b}):t[i+1];
    return t};
  const tops=[0,1,2].map(mk),cnt=[0,1,2].map(g=>{const a=new Array(N+1).fill(0);for(let i=N-1;i>=0;i--)a[i]=a[i+1]+(gp(C[i])===g?1:0);return a});
  const ub=(T,i,r)=>{const U=T.slice();for(let d=0;d<D;d++)for(let g=0;g<3;g++){const t=tops[g][i][d];if(HI[d]){if(t.length&&t[0]>U[d])U[d]=t[0]}else for(let q=0;q<r[g]&&q<t.length;q++)U[d]+=t[q]}return ok&&!ok(U)?-Infinity:f(U)};
  let best=lb===undefined?-Infinity:lb,bs=null,nodes=0,cut=false;const used=new Set();
  const keys=c=>[ck(c)];
  if(fs)keys(fs).forEach(k=>used.add(k));
  const set=fs?[fs]:[],r=[S-(fs?1:0),TQ,RQ];/* r = slots still to fill in each group */
  /* progress: [a,b] is the share of this search that the branch being walked stands for. Branch j of n holds (n-j)^k - (n-j-1)^k of the n^k ways to pick k more,
     so the share is split that way (the first branches are the big ones). pa only ever rises. */
  let pa=0;
  function* dfs(i,T,a,b){
    if(!r[0]&&!r[1]&&!r[2]){if(ok&&!ok(T))return;const s=f(T);if(s>best){best=s;bs=set.slice()}return}
    const n=N-i,k=r[0]+r[1]+r[2];
    for(let j=i;j<N;j++){
      if(cnt[0][j]<r[0]||cnt[1][j]<r[1]||cnt[2][j]<r[2])break;
      if(++nodes>3e6){cut=true;return}
      if((nodes&255)===0&&performance.now()>GEN.due){GEN.set(pa);yield}/* out of time for this slice: let the page paint, then carry on */
      if(ub(T,j,r)<=best+1e-12)break;
      const c=C[j],g=gp(c);
      if(g){if(!r[g])continue;const lo=a+(b-a)*(1-Math.pow((N-j)/n,k)),hi=a+(b-a)*(1-Math.pow((N-j-1)/n,k));pa=lo;r[g]--;set.push(c);yield*dfs(j+1,total([T,c.v]),lo,hi);set.pop();r[g]++}
      else{if(!r[0])continue;const ks=keys(c);if(ks.some(k=>used.has(k)))continue;
        const lo=a+(b-a)*(1-Math.pow((N-j)/n,k)),hi=a+(b-a)*(1-Math.pow((N-j-1)/n,k));pa=lo;
        ks.forEach(k=>used.add(k));r[0]--;set.push(c);yield*dfs(j+1,total([T,c.v]),lo,hi);set.pop();r[0]++;ks.forEach(k=>used.delete(k))}
      if(cut)return}
  }
  const it=dfs(0,total(fs?[base,fs.v]:[base]),0,1);
  while(!it.next().done)await genYield(tok);
  GEN.set(1);
  return{set:bs,cut}}
const fmt=(k,v)=>{if(BOOL.has(k))return'Yes';if(MULT(k))return R6d(Math.round((1+v)*1e4)/1e4)+'x';
  const c=CHANCE(k),x=c?Math.round(v*1000)/10:Math.round(v*100)/100;return(x>0?'+':'')+x+(c?'%':'')};
/* a change or a bonus: always signed, so a multiplier stat reads +0.044x */
const fmtD=(k,v)=>{if(!MULT(k))return fmt(k,v);const x=Math.round(v*1e4)/1e4;return(x>0?'+':'')+x+'x'};
/* order of the Stat totals list, the same as the game's stat screen read left to right, top to bottom; stats not listed follow in their usual order and Sun Immunity is last */
const SORD=['Max Health','Armor','Block Points','Block Regen','Additional Damage','Additional Damage Factor','Crit Chance','Crit Damage Factor','Armor Penetration Factor','Breathing Damage Factor','Max Stamina','Stamina Regen Speed','Movement Speed Factor','Run Speed Factor','Breath Duration Factor'];
const sRank=k=>k==='Sun Immunity'?1e3:SORD.includes(k)?SORD.indexOf(k):SORD.length;
const n2=(x,d=1)=>(Math.round(x*10**d)/10**d).toLocaleString('en',{maximumFractionDigits:d});
const GOALS={exp:['Average damage',v=>n2(v,2)],hit:['Non-CRIT hit damage',v=>n2(v,2)],crit:['CRIT hit damage',v=>n2(v,2)],def:['Survivability (hits you can take, any hit size)',v=>n2(v,2)],dr:['Damage reduction',v=>n2(v*100,1)+'%'],fish:['Fishing value per minute',v=>n2(v,0)]};
const gInfo=v=>v.startsWith('s:')?[v.slice(2),x=>fmt(v.slice(2),x)]:GOALS[v];
const LAST_KEY='s2lo-last-build';/* the last suggested build, kept so a refresh shows it again without searching */
function lastSave(set,tis,rus,wch,p){try{localStorage.setItem(LAST_KEY,JSON.stringify({goal:p.goal,dlo:$('dlo').value,dhi:$('dhi').value,more:getMore(),items:set.map(c=>c.n),titles:tis.map(c=>c.i),runes:rus.map(c=>c.id),weapon:wch?wch.n:null}))}catch(e){}}
function lastLoad(){try{const o=JSON.parse(localStorage.getItem(LAST_KEY));return o&&Array.isArray(o.items)&&Array.isArray(o.titles)&&Array.isArray(o.runes)?o:null}catch(e){return null}}
/* run(true) = make a build, with the button showing progress; anything else (lists refresh, 'restore') is instant, as before */
async function run(force){
  if(force!==true)return runCore(force);
  const tok=++GEN.tok;genStart();await paintFrame();
  if(GEN.tok!==tok)return;/* a newer run took over while "0%" was being drawn */
  try{const ok=await runCore(true);if(GEN.tok===tok)genEnd(ok===true)}
  catch(e){if(e===GEN_CANCEL)return;if(GEN.tok===tok)genEnd(false);throw e}}
async function runCore(force){/* without force only the setting lists are refreshed; a build is made only when the person asks for one */
  const p=params();let G=p.goal,XT,f=scorer(p),F=f;const fOf=w=>scorer({...p,mm:w?msMul(w.n):1},G);
  /* minimums: the ones the person set, plus (second pass only) the main goal staying within the allowed loss; scored with the weapon being tried */
  const okOf=w=>{const q={...p,mm:w?msMul(w.n):1},fl=p.fl.map(x=>[scorer(q,x.k),x.min]);if(XT!==undefined)fl.push([scorer(q,p.goal),XT]);return fl.length?T=>fl.every(([g,m])=>g(T)>=m-1e-9):null};
  let OK=okOf(null);const setG=g=>{G=g;F=f=scorer(p,g);OK=okOf(null)};/* F scores with the mastery of the weapon being tried; f (no mastery) only decides which stats matter */
  for(const[id,sh]of[['f-hp',[]]])$(id).classList.toggle('hide',!sh.includes(p.goal));/* base damage / crit / HP come from the Skill Tree, so only the Defense and custom-weight fields ever show */
  $('f-rng').classList.add('hide');/* Smallest / Biggest hit are hidden; the defaults (5 and 500) always apply */
  let base0=DATA.items.filter(i=>!isW(i)),wb0=DATA.items.filter(i=>isW(i)&&(!i.rq||i.rq.includes(RACE)));
  if(exSet.size){base0=base0.filter(i=>!exSet.has(i.n));wb0=wb0.filter(i=>!exSet.has(i.n))}
  if(p.noSun){base0=base0.filter(i=>!i.s['Sun Immunity']);wb0=wb0.filter(i=>!i.s['Sun Immunity'])}
  const items=$('owned').checked?base0.filter(i=>ownedSet.has(i.n)):base0;
  let C=items.map(i=>({...i,v:itv(i)})),fi=null,L=[];
  const on=$('lant').checked,auto=on&&$('lcalc').checked,sel=$('lantern');
  if(!on)$('lcalc').checked=false;/* a child toggle follows its parent: parent off means child off and hidden */
  $('l-calc').classList.toggle('hide',!on);$('l-lant').classList.toggle('hide',!on||auto);
  if(on){
    L=items.filter(i=>i.s.Illumination>0).sort((a,b)=>b.s.Illumination-a.s.Illumination||a.n.localeCompare(b.n));
    const sig=L.map(i=>i.n).join('|');
    if(sig!==sel.dataset.sig){const keep=sel.value;sel.dataset.sig=sig;sel.innerHTML='';
      L.forEach(i=>sel.add(new Option(i.n+' · '+i.k+' · light '+i.s.Illumination,i.n)));
      if(!L.length)sel.add(new Option('No lantern matches the filters',''));
      if(L.some(i=>i.n===keep))sel.value=keep}
    if(!auto){fi=C.find(c=>c.n===sel.value)||null;if(fi)C=C.filter(c=>c!==fi)}}
  /* toolbar weapon: one choice outside the 5 item slots, picked by hand or by the calculation */
  const wOn=$('wpn').checked,wAuto=wOn&&$('wcalc').checked,wsel=$('wsel'),wv=i=>({...i,v:itv(i)}),
    wl=wOn?($('owned').checked?wb0.filter(i=>ownedSet.has(i.n)):wb0).slice().sort((a,b)=>b.r-a.r||a.n.localeCompare(b.n)):[];
  if(!wOn)$('wcalc').checked=false;
  $('l-wcalc').classList.toggle('hide',!wOn);$('l-wsel').classList.toggle('hide',!wOn||wAuto);
  let fw=null;
  if(wOn){const sig=wl.map(i=>i.n).join('|');
    if(sig!==wsel.dataset.sig){const keep=wsel.value;wsel.dataset.sig=sig;wsel.innerHTML='';
      wl.forEach(i=>wsel.add(new Option(i.n+' · '+i.c,i.n)));
      if(!wl.length)wsel.add(new Option('No weapon matches the filters',''));
      if(wl.some(i=>i.n===keep))wsel.value=keep}
    if(!wAuto){const x=wl.find(i=>i.n===wsel.value);fw=x?wv(x):null}}
  if(!$('tit').checked)$('town').checked=false;
  $('l-town').classList.toggle('hide',!$('tit').checked);
  if(!force){syncLoBar();return}
  last=null;
  const mw=i=>msMul(i.n),pruneW=a=>a.filter((x,i)=>!a.some((y,j)=>j!==i&&mw(y)>=mw(x)&&y.v.every((q,d)=>q>=x.v[d])&&(mw(y)>mw(x)||y.v.some((q,d)=>q>x.v[d])||j<i)));
  const tOn=$('tit').checked,rOn=$('runes-on').checked,SKV=skVecs(),BASE=total([tOn?collVec():new Array(D).fill(0),SKV.rv]);let TP=[],RP=[];
  if(tOn){const own=$('town').checked;
    const cand=TT.filter(t=>Object.keys(t.b).length&&!exSet.has('t:'+t.i)&&(!own||TOWN.has(t.i))).map(t=>({T:1,i:t.i,n:t.n,k:'Title',r:TR[t.r]||1,rar:t.r,lock:!TOWN.has(t.i),v:tvec(TOWN.has(t.i)?t.b:tadd(t.b,t.cb))}));
    TP=p.noSun?cand.filter(c=>!c.v[I['Sun Immunity']]):cand}
  if(rOn)RP=RUNES.map(r=>({R:1,id:r.id,n:ruName(r),k:'Rune',r:r.rar,rune:r,v:ruVec(r)})).filter(c=>c.v.some(x=>x>0));
  /* run('restore'): rebuild the saved build from the same candidate lists instead of searching; if any piece is gone (excluded, no longer owned) leave the screen as it is */
  let restored=null;
  if(force==='restore'){const LB=lastLoad(),pool=C.concat(fi?[fi]:[]);
    if(LB){const its=LB.items.map(n=>pool.find(c=>c.n===n)),tis=LB.titles.map(i=>TP.find(c=>c.i===i)),rps=LB.runes.map(id=>RP.find(c=>c.id===id)),w=LB.weapon==null?null:wl.find(i=>i.n===LB.weapon);
      if(its.every(Boolean)&&tis.every(Boolean)&&rps.every(Boolean)&&(LB.weapon==null||w)&&(!LB.titles.length||tOn)&&(!LB.runes.length||rOn))
        restored={res:{set:[...its,...tis,...(rps.length?[{R:1,id:rps.map(c=>c.id).join('+'),parts:rps,v:total(rps.map(c=>c.v)),k:'Rune'}]:[])]},wch:w?wv(w):null}}
    if(!restored)return}
  /* titles and runes have a few slots and no category rules, so a candidate that enough others match or beat on every stat the goal reads can never be needed
     (a stat counts as read when adding some of it to the base, or to a well stocked base, changes the score) */
  if(!restored){const all=[...TP,...RP,...C],mx=new Array(D).fill(0),top=new Array(D).fill(0);
    all.forEach(c=>c.v.forEach((x,d)=>{if(x>mx[d])mx[d]=x}));
    for(let d=0;d<D;d++)top[d]=[...C,...TP,...RP].map(c=>c.v[d]).sort((a,b)=>b-a).slice(0,5).reduce((a,x)=>a+x,0);
    const rich=total([BASE,top]),rdr=[f,...(p.goal2?[scorer(p,p.goal2)]:[]),...p.fl.map(x=>scorer(p,x.k))],f0=rdr.map(g=>g(BASE)),f1=rdr.map(g=>g(rich)),rel=mx.map((m,d)=>{if(!m)return false;
      const up=(B,v)=>{const U=B.slice();U[d]+=m;return rdr.some((g,i)=>g(U)>v[i]+1e-9*(1+Math.abs(v[i])))};return up(BASE,f0)||up(rich,f1)});
    const thin=(cand,K)=>cand.filter((a,x)=>cand.filter((b,y)=>y!==x&&rel.every((r,d)=>!r||b.v[d]>=a.v[d])&&(rel.some((r,d)=>r&&b.v[d]>a.v[d])||y<x)).length<K);
    TP=thin(TP,TSLOTS);RP=thin(RP,RSLOTS);
    /* items: an item is never needed when another item with the same clash key matches or beats it on every stat the goal reads. Lanterns are kept for the lantern choice */
    C=C.filter((a,x)=>a.s.Illumination>0||!C.some((b,y)=>y!==x&&ck(b)===ck(a)&&rel.every((r,d)=>!r||b.v[d]>=a.v[d])&&(rel.some((r,d)=>r&&b.v[d]>a.v[d])||y<x)));
    /* the rune slots are filled as one unit: every trio of the remaining runes, keeping only trios no other trio beats on every stat the goal reads */
    if(RP.length){const k=Math.min(RSLOTS,RP.length),tr=[],rd=rel.map((r,d)=>r?d:-1).filter(d=>d>=0);
      (function mk(from,acc){if(acc.length===k){const v=total(acc.map(c=>c.v));tr.push({R:1,id:acc.map(c=>c.id).join('+'),parts:acc,v,k:'Rune',z:rd.reduce((a,d)=>a+v[d],0)});return}
        for(let j=from;j<RP.length;j++)mk(j+1,acc.concat(RP[j]))})(0,[]);
      tr.sort((a,b)=>b.z-a.z);const sky=[];
      tr.forEach(a=>{if(!sky.some(b=>rd.every(d=>b.v[d]>=a.v[d])))sky.push(a)});
      RP=sky}}
  /* B = what is already counted (titles, the weapon); lb = a score the search has to beat */
  const pick=async(pool,one,B,lb)=>{let r={set:null};for(let S=5;S>0&&!r.set;S--)r=await solve(pool.concat(TP,RP),F,S,one,B||BASE,Math.min(TSLOTS,TP.length),lb,RP.length?1:0,OK);return r};
  const lanternSearch=async(B,lb)=>{
    if(auto&&L.length){
      let res={set:null},bs=lb===undefined?-Infinity:lb,cut=false;const s0=GEN.a,s1=GEN.b;
      for(const [li,l] of L.entries()){const one=C.find(c=>c.n===l.n);if(!one)continue;
        GEN.scope(s0+(s1-s0)*li/L.length,s0+(s1-s0)*(li+1)/L.length);/* each lantern gets an equal share of this step */
        const r=await pick(C.filter(c=>c!==one),one,B,bs>-Infinity?bs:undefined);cut=cut||r.cut;
        if(r.set){const sc=F(total([B,...r.set.map(c=>c.v)]));if(sc>bs+1e-12){bs=sc;res=r}}}
      GEN.scope(s0,s1);GEN.set(1);res.cut=cut;return res}
    return pick(C,fi,B,lb)};
  /* with a weapon: try each one (those another weapon beats on every stat are skipped) and keep the best result */
  const weaponSearch=async(ws,search)=>{let res={set:null},wb=null,bs=-Infinity,cut=false;
    const order=ws.slice().sort((a,b)=>fOf(b)(total([BASE,b.v]))-fOf(a)(total([BASE,a.v]))),s0=GEN.a,s1=GEN.b;
    for(const [wi,w] of order.entries()){GEN.scope(s0+(s1-s0)*wi/order.length,s0+(s1-s0)*(wi+1)/order.length);/* each weapon gets an equal share */
      F=fOf(w);OK=okOf(w);const B=total([BASE,w.v]),r=await search(B,bs>-Infinity?bs:undefined);cut=cut||r.cut;
      if(r.set){const sc=F(total([B,...r.set.map(c=>c.v)]));if(sc>bs+1e-12){bs=sc;res=r;wb=w}}}
    GEN.scope(s0,s1);GEN.set(1);F=f;OK=okOf(null);res.cut=cut;return{res,wb}};
  const wcands=wOn?(wAuto?pruneW(wl.map(wv)):(fw?[fw]:[])):[];
  let res,wch=null;
  const search=async()=>{if(wcands.length){const x=await weaponSearch(wcands,lanternSearch);wch=x.wb;return x.res}return lanternSearch(BASE)};
  if(restored){res=restored.res;wch=restored.wch}
  else{const two=!!p.goal2;if(two)GEN.scope(0,.5);res=await search();
    /* second goal: the best the main goal can do is the yardstick; then the second goal is maximized among builds that still reach it (ties on the main goal) */
    if(two&&res.set){const w1=wch,P=fOf(wch)(total([BASE,...(wch?[wch.v]:[]),...res.set.map(c=>c.v)]));
      XT=P;setG(p.goal2);GEN.scope(.5,1);const r2=await search();XT=undefined;setG(p.goal);GEN.scope(0,1);
      if(r2.set)res=r2;else wch=w1}}
  $('o-res').classList.remove('sk-on');/* the first-visit skeleton goes away with the first real render */
  const out=$('out');$('lo-park').append($('lo-menu'));/* park the picker so the redraw below cannot delete it */
  if(!res.set){out.innerHTML='<div class="empty">'+(p.fl.length||p.noSun?'No build reaches these minimums. '+MIN_BTN:'No items match these filters.')+'</div>';$('o-res').innerHTML='';$('o-score').innerHTML='';brk=null;$('o-body').classList.remove('has-res');syncLoBar();return false}
  const set=res.set.filter(c=>!c.T&&!c.R).sort((a,b)=>a.c.localeCompare(b.c)||a.k.localeCompare(b.k)),tis=res.set.filter(c=>c.T).sort((a,b)=>a.n.localeCompare(b.n)),rus=res.set.filter(c=>c.R).flatMap(c=>c.parts).sort((a,b)=>b.r-a.r||a.n.localeCompare(b.n));
  last={set:set.slice(),tis:tis.slice(),rus:rus.slice(),wch};
  const lo=LO.list[LO.sel],cur=lo.items.filter(c=>wOn||!isW(byName[c.n])).map(c=>vec(byName[c.n],c.t,c.rf)),
    ctv=tOn?lo.titles.map(i=>tById[i]).map(t=>tvec(TOWN.has(t.i)?t.b:tadd(t.b,t.cb))):[],crv=rOn?(lo.runes||[]).map(ruById).filter(Boolean).map(ruVec):[],emp=!cur.length&&!ctv.length&&!crv.length;
  const T=total([BASE,...set.map(c=>c.v),...tis.map(c=>c.v),...rus.map(c=>c.v),...(wch?[wch.v]:[])]),TC=total([BASE,...cur,...ctv,...crv]);
  const g=gInfo(p.goal);
  const sc=fOf(wch)(T);
  const qx=k=>`<label class="qx"><input type="checkbox" data-qx="${esc(k).replace(/"/g,'&quot;')}">Exclude</label>`;
  /* each card carries its own stats (stats are read at the tier and refine chosen on the left) */
  const cst=c=>{if(c.T){const t=tById[c.i];return stList(t.b)+(Object.keys(t.cb).some(k=>t.cb[k])?`<div class="cb"><div class="cb-h">Collection bonus</div>${stList(t.cb)}</div>`:'')}
    const o={};ST.forEach((k,d)=>{if(c.v[d])o[k]=c.v[d]});return stList(o)};
  const otile=(c,key,on,pic)=>`<div class="row r${c.r}${on?' on':''}${pic===null?' tt':''}" style="--rc:${RC[c.r]||RC[1]}"><span class="kd">${esc(c.k)}</span>${pic===null?'':`<span class="pic">${pic}</span>`}<span class="nm">${esc(c.n)}</span>${cst(c)}${key==null?'':qx(key)}</div>`;
  if(lastEx&&!exSet.has(lastEx.k))lastEx=null;
  const exNote=lastEx?`<p class="hint exnote">Excluded <b>${esc(lastEx.name)}</b> from the calculation. <button type="button" class="btn" data-undo>Undo</button></p>`:'';
  const card=c=>otile(c,c.n,ownedSet.has(c.n),ico(c));
  const tcard=c=>otile(c,'t:'+c.i,!c.lock,null);
  /* Titles (3 cards) and the Weapon (1 card) sit side by side, lined up with the item grid above; they stack when the panel is too narrow (see .tw-row in style.css) */
  const tsec=tOn?`<section class="b-t"><h2 class="sub">Titles</h2>${tis.length?`<div class="slots cat-grid">${tis.map(tcard).join('')}</div>`:'<p class="hint">No title adds anything for this goal.</p>'}</section>`:'';
  const wsec=wch?`<section class="b-w"><h2 class="sub">Weapon</h2><div class="slots cat-grid">${card(wch)}</div></section>`:'';
  const rcard=c=>otile(c,null,true,ruImg(c.rune.kind));
  const rsec=rOn?`<section class="b-r"><h2 class="sub">Runes</h2>${rus.length?`<div class="slots cat-grid">${rus.map(rcard).join('')}</div>`:`<p class="hint">${RUNES.length?'No rune adds anything for this goal.':'You have no runes yet. Add the ones you own on My items.'}</p>`}</section>`:'';
  const twrow=tsec||wsec?`<div class="tw-row${tsec&&wsec&&tis.length?' side n'+tis.length:''}">${tsec}${wsec}</div>`:'';
  const dl=(t,c)=>`<em class="num ${c}">(${t})</em>`;
  const li=(l,v,d,key,ic,at)=>`<li class="${key?'key':''}"${at||''}><span class="rn">${ic||''}${l}</span><span class="rv"><b class="num">${v}</b>${d}</span></li>`;
  const sd=(k,v)=>{const s=fmt(k,v);return BOOL.has(k)||/^[+-]/.test(s)?s:'+'+s};
  const TD=T.map((x,d)=>x+SKV.fd[d]),TCD=TC.map((x,d)=>x+SKV.fd[d]);/* totals shown include the tree stats that sit in the base fields */
  const mT=metrics(T,p),mC=metrics(TC,p);
  /* Stat totals show what the game shows. Max Health, Max Stamina, Block Points, Crit Chance and Crit Damage Factor are the final values (base and multipliers included, as in metrics());
     every other stat is the plain total of its sources. Changes against the current loadout are in the same units. */
  const FIN=M=>{const o={};for(const k in FINM)o[k]=GRND[k]?GRND[k](FINM[k](M)):FINM[k](M);return o},
    fpct=k=>k==='Crit Chance'||k==='Crit Damage Factor',
    fv=(k,d,A,M)=>k in FIN(M)?(fpct(k)?fmt(k,FIN(M)[k]):n2(FIN(M)[k],2)):k==='Armor'?n2(A[d],0)+' ('+Math.round(100*Math.max(0,A[d])/(Math.max(0,A[d])+ARMOR_K))+'%)':k==='Haste'?fmt(k,A[d])+' ('+Math.round(100*(1-(A[d]>=0?100/(100+A[d]):1-A[d]/100)))+'%)':fmt(k,A[d]),
    fdl=(k,d,A,C,M,MC)=>{if(emp)return'';const fin=k in FIN(M),x=fin?FIN(M)[k]:A[d],y=fin?FIN(MC)[k]:C[d],t=x-y;
      if(Math.abs(t)<(fin?(fpct(k)?5e-4:5e-3):1e-9))return'';
      const s=fin&&!fpct(k)?n2(t,2):fmtD(k,t);return dl(/^[+-]/.test(s)||BOOL.has(k)?s:'+'+s,t>0?'up':'dn')};
  const sr=ST.map((k,d)=>[k,d]).sort((a,b)=>sRank(a[0])-sRank(b[0])).filter(([k,d])=>k!=='Max Health Factor'&&(TD[d]||(!emp&&TCD[d]))).map(([k,d])=>li(esc(k),fv(k,d,TD,mT),fdl(k,d,TD,TCD,mT,mC),false,`<span class="si">${DATA.si&&DATA.si[k]?`<img src="icons/${DATA.si[k]}.webp" alt="" onerror="this.remove()">`:''}</span>`,` data-stat="${attr(k)}" role="button" tabindex="0" title="Show where this comes from"`)).join('');
  out.innerHTML=`<div class="head"><h2>Suggested build</h2><div class="head-r"><span id="lo-slot"></span><button type="button" class="btn pri" id="lo-equip" title="Equip suggested set to ${attr(loName(LO.sel))}">Equip to ${esc(loName(LO.sel))}</button></div></div>
  ${exNote}${res.cut?'<p class="warn">Search hit its time limit, so this may not be the exact best set.</p>':''}
  <div class="bld"><section class="b-g"><h2 class="sub">Gear</h2><div class="slots cat-grid">${set.map(card).join('')}</div></section>${wsec}${tsec}${rsec}</div>`;
  $('lo-slot').append($('lo-menu'));
  $('o-res').innerHTML=`<div class="res-h"><h2 class="sub">Stat totals</h2>${MIN_BTN}</div><ul class="rs">${sr}</ul>`;
  {const mW=metrics(T,{...p,mm:wch?msMul(wch.n):1});/* the weapon's own mastery counts here, as in the score */
  $('o-score').innerHTML=`<b class="sc-n num">${g[1](sc)}</b><span class="sc-x" style="display:flex;flex-direction:column;align-items:flex-start;gap:2px">${[['exp','Avg DMG',mW.exp],['crit','Crit hit DMG',mW.crit],['hit','M1 DMG',mW.hit]].filter(r=>['exp','crit','hit'].includes(p.goal)?r[0]!==p.goal:r[0]!=='exp').map(r=>`<span style="display:block">${r[1]} <b class="num">${n2(r[2],2)}</b></span>`).join('')}</span>`}
  brk={set,tis,rus,wch,tOn,TD};if(force===true)lastSave(set,tis,rus,wch,p);
  $('o-body').classList.add('has-res');syncLoBar();return true}
/* the Optimizer recalculates when a field is committed (focus lost or Enter), not on every keystroke, so typing never lags */
let tm,built=false;/* built: a build is on screen, so clicks on it (exclude, loadout) may redo it */
document.addEventListener('change',()=>{clearTimeout(tm);tm=setTimeout(run,120)});
$('gen-btn').onclick=()=>{clearTimeout(tm);built=true;run(true)};/* run(true) shows the spinner, the percentage and the tick on the button itself */

const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');
/* item picture from icons/<id>.webp (made by tools/download_icons.py); removed again if the file is missing */
const ico=it=>it&&it.ic?`<img class="ic" src="icons/${it.ic}.webp" alt="" loading="lazy" onerror="this.remove()">`:'';
const dot=it=>`<span style="color:${RC[it.r]||RC[1]}" aria-hidden="true">●</span>`;
let dirty=true,view='opt',exOnly=false;
const ownAgain=()=>{clearTimeout(tm);tm=setTimeout(run,120)};
const rerun=()=>{view==='opt'?ownAgain():dirty=true};
/* My items page: one section per item category plus one for titles. ENT = every row on the page (items first, then titles) */
const ENT=[...DATA.items.map(it=>({T:0,it,key:it.n,cat:it.c})),...TT.map(t=>({T:1,it:t,key:'t:'+t.i,cat:'Titles'}))];
const EI=Object.fromEntries(ENT.map((e,i)=>[e.key,i]));/* entry index by item name or 't:'+title id */
const isOwn=e=>e.T?TOWN.has(e.it.i):ownedSet.has(e.it.n);
const CATS=[...new Set(ENT.map(e=>e.cat))],TCATS=[...new Set(TT.map(t=>t.c))].sort((a,b)=>a.localeCompare(b,'en'));/* title category filter (inside the Titles section only) */
let tCat='';
let curCat='',sel=-1,dT=3,dR=0;/* sel = item shown in the detail window; dT / dR = tier and refine shown there *//* My items shows every category until a chip is picked (curCat); picking the same chip again, or searching, shows all again */
const bf=o=>Object.keys(o).map(k=>k+' '+fmt(k,o[k])).join(', ');
const rowHtml=i=>{const e=ENT[i],it=e.it,r=e.T?(TR[it.r]||1):it.r;
  return`<button type="button" class="row r${r}${e.T?' tt':''}" data-i="${i}" style="--rc:${RC[r]||RC[1]}" aria-pressed="false">${e.T?'':`<span class="pic">${ico(it)}</span>`}<span class="nm">${esc(it.n)}</span></button>`};
$('items-cats').innerHTML=CATS.map(c=>{const ix=ENT.map((_,i)=>i).filter(i=>ENT[i].cat===c);
  return`<section class="cat" data-c="${esc(c)}"><div class="cat-head"><h2>${esc(c)}<span class="num" data-cc></span></h2></div>${c==='Titles'?`<div class="tt-f">${['',...TCATS].map(x=>`<button type="button" class="btn${x?'':' active'}" data-tf="${esc(x)}">${x?esc(x):'All'}</button>`).join('')}</div>`:''}<div class="cat-grid">${ix.map(rowHtml).join('')}</div></section>`}).join('');
$('pg-chips').innerHTML='<button type="button" class="btn hide" id="pg-exchip" aria-pressed="false" data-exchip>Unincluded <span class="num" id="pg-exnum"></span></button>'+[...CATS,'Runes'].map(c=>`<button type="button" class="btn" data-chip="${esc(c)}">${esc(c)} <span class="num"></span></button>`).join('');
const pgRows=[];document.querySelectorAll('#items-cats .row').forEach(l=>{pgRows[+l.dataset.i]=l});
const pgSecs=[...document.querySelectorAll('#items-cats .cat')];
/* detail window: shown only while an item is selected, laid out like the game's item tooltip */
const gfmt=fmt;
/* short stat names, shown on the Suggested build cards only; a stat not listed here falls back to its full name */
const SHORT={'Max Health':'HP','Block Points':'Block','Block Regen':'Block Regen','Additional Damage':'DMG','Additional Damage Factor':'DMG%','Crit Chance':'Crit Rate','Crit Damage Factor':'Crit DMG','Armor Penetration Factor':'Armor PEN','Breathing Damage Factor':'Breathing DMG%','Max Stamina':'Stamina','Stamina Regen Speed':'Stamina Regen','Movement Speed Factor':'Movement SPD','Run Speed Factor':'Run SPD','Breath Duration Factor':'Lung Capacity','Sun Immunity':'Sun Immune','Max Health Factor':'Health%','Health Regen Speed':'Health Regen','Crit Resistance':'Crit Resist','Illumination':'Illuminate','Fishing Luck Factor':'Fish Luck%','Bite Speed Factor':'Bite SPD%','Cold Immunity':'Cold Immune','Evil Art Damage Factor':'Evil Art DMG%','Attack Speed Factor':'ATK SPD%','Quest Exp Factor':'Quest EXP%'};
const stRow=(k,v)=>`<li title="${attr(k)}"><span class="si">${DATA.si&&DATA.si[k]?`<img src="icons/${DATA.si[k]}.webp" alt="" onerror="this.remove()">`:''}</span><b>${gfmt(k,v)}</b> <i><span class="fn">(${esc(k)})</span><span class="sn">${esc(SHORT[k]||k)}</span></i></li>`;
const stList=o=>{const ks=Object.keys(o).filter(k=>o[k]);return ks.length?`<ul class="d-st">${ks.map(k=>stRow(k,o[k])).join('')}</ul>`:'<p class="hint">No stats.</p>'};
const opts=(a,v)=>a.map(x=>`<option value="${x[0]}"${x[0]===v?' selected':''}>${x[1]}</option>`).join('');
function selectItem(i){sel=i===sel?-1:i;if(sel>=0&&!ENT[sel].T){const r=trOf(ENT[sel].it);dT=r.t;dR=r.rf}renderDetail()}
function setTR(it,patch){trS[it.n]={...trOf(it),...patch};saveTr();rerun()}
const curSel=()=>view==='items'?sel:-1,curBox=()=>$('i-detail');
function closeDetail(){sel=-1;renderDetail()}
function syncDetail(){const s=curSel();if(s<0)return;const e=ENT[s],b=curBox(),p=b.querySelector('[data-dp]'),x=b.querySelector('[data-dx]');if(p)p.checked=isOwn(e);if(x)x.checked=exSet.has(e.key)}
function renderDetail(){
  const isI=view==='items',s=curSel(),box=curBox();
  if(isI)pgRows.forEach((r,i)=>{if(r){r.classList.toggle('sel',i===sel);r.setAttribute('aria-pressed',i===sel)}});
  $(isI?'i-body':'o-body').classList.toggle('has-sel',s>=0);box.classList.toggle('hide',s<0);
  if(s<0){box.innerHTML='';return}
  const e=ENT[s],it=e.it,r=e.T?(TR[it.r]||1):it.r,rw=e.T?it.r:(RN[it.r]||'');let body;
  if(e.T)body=`<dl class="d-meta"><dt>Type</dt><dd>${esc(it.c)}</dd></dl><h4>Stats (when equipped)</h4>${stList(it.b)}<h4>Collection bonus</h4>${stList(it.cb)}`;
  else{const P=DATA.pass||{},pa=it.ser&&P.items?[P.items[it.ser],['Top','Bottom'].includes(it.k)?P.outfit[it.ser]:null].filter(Boolean):[];
    const rows=[it.g?['Tier',`<div class="rad" role="radiogroup" aria-label="Tier">${[1,2,3].map(x=>`<label><input type="radio" name="dt" value="${x}" data-dt${x===dT?' checked':''}>Tier ${x}</label>`).join('')}</div>`]:null,
      it.rf?['Refine',`<select data-dr aria-label="Refine level">${opts(Array.from({length:11},(_,x)=>[x,'+'+x]),dR)}</select>`]:null,
      it.cl?['Class',esc(it.cl)]:null,['Slot',esc(it.k)],it.ser?['Set',esc(it.ser)]:null,it.rq||it.br||it.da?['Requires',esc([it.rq&&it.rq.join(' / '),it.br,it.da].filter(Boolean).join(' · '))]:null,it.fl?['Availability',esc(it.fl)]:null,it.pr?['Cost',esc(Object.keys(it.pr).map(k=>k+' ×'+it.pr[k]).join(', '))]:null].filter(Boolean);
    body=`<dl class="d-meta">${rows.map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>
    ${pa.map(x=>`<div class="d-pas${dT<P.tier?' off':''}"><h4>Tier ${P.tier} Passive: ${esc(x.n)}${dT<P.tier?' <span class="hint">(inactive at tier '+dT+')</span>':''}</h4><p class="d-desc">${esc(x.d)}</p></div>`).join('')}
    <h4>Stats</h4>${(()=>{const v=vec(it,dT,dR),o={};ST.forEach((k,d)=>{if(v[d])o[k]=v[d]});return stList(o)})()}`}
  box.innerHTML=`<div class="d-head"><h3>${esc(it.n)}</h3><button type="button" class="btn" data-close>Close</button></div>
  <div class="d-rar" style="--rc:${RC[r]||RC[1]}">${esc(rw)}</div>
  <div class="d-sw"><label><input type="checkbox" data-dp>Owned</label><label><input type="checkbox" data-dx>Exclude from the calculation</label></div>
  ${it.d?`<p class="d-desc">${esc(it.d)}</p>`:''}${body}`;
  syncDetail()}
/* tile order: owned, then not owned, then excluded; inside each, rarest first, then A to Z */
function pgSort(){
  const fa=document.activeElement,key=i=>{const e=ENT[i];return[exSet.has(e.key)?2:isOwn(e)?0:1,-(e.T?RO[e.it.r]||1:e.it.r||1),e.it.n]};
  document.querySelectorAll('#items-cats .cat-grid').forEach(g=>{
    const rows=[...g.children].map(el=>({el,k:key(+el.dataset.i)}));
    const sorted=rows.slice().sort((a,b)=>a.k[0]-b.k[0]||a.k[1]-b.k[1]||a.k[2].localeCompare(b.k[2],'en'));
    if(sorted.some((r,x)=>r!==rows[x]))sorted.forEach(r=>g.appendChild(r.el))});
  if(fa&&fa.matches&&fa.matches('#items-cats .row'))fa.focus({preventScroll:true})}
function syncOwn(){
  $('pg-total').textContent=ownText();
  pgRows.forEach((r,i)=>{const o=isOwn(ENT[i]);r.classList.toggle('on',o)});
  pgSecs.forEach(sec=>{const ix=[...sec.querySelectorAll('.row')].map(l=>+l.dataset.i),o=ix.filter(i=>isOwn(ENT[i])).length,fx=ix.filter(i=>!ENT[i].T||!tCat||ENT[i].it.c===tCat);/* heading follows the title filter, the sidebar chip keeps the full total */
    sec.querySelector('[data-cc]').textContent=fx.filter(i=>isOwn(ENT[i])).length+' of '+fx.length+(sec.dataset.c==='Titles'?' unlocked':' owned');
    document.querySelector(`#pg-chips [data-chip="${sec.dataset.c}"] .num`).textContent=o+'/'+ix.length});pgSort();syncDetail()}
function syncEx(){
  const n=exSet.size;
  if(!n)exOnly=false;
  pgRows.forEach((r,i)=>{const x=exSet.has(ENT[i].key);r.classList.toggle('ex-on',x)});
  $('nav-badge').textContent=n;$('nav-badge').classList.toggle('hide',!n);
  $('nav-items').setAttribute('aria-label',n?'My items, '+n+' left out of the calculation':'My items');
  $('pg-exnum').textContent=n;$('pg-exchip').classList.toggle('hide',!n);
  $('pg-exchip').classList.toggle('active',exOnly);$('pg-exchip').setAttribute('aria-pressed',exOnly);
  $('pg-exclear').classList.toggle('hide',!n);pgSort();syncDetail()}
function pgFilter(){
  const w=$('pg-q').value.trim().toLowerCase().split(/\s+/);
  ENT.forEach((e,i)=>{const it=e.it,
    t=(e.T?[it.n,'title',it.c,it.r,...Object.keys(it.b),...Object.keys(it.cb)]:[it.n,it.c,it.k,it.cl,it.fl,it.ser]).filter(Boolean).join(' ').toLowerCase();
    const ok=w.every(x=>t.includes(x))&&(!exOnly||exSet.has(e.key))&&(!e.T||!tCat||it.c===tCat);
    pgRows[i].classList.toggle('hide',!ok)});
  const srch=w.join('')!==''||exOnly;
  pgSecs.forEach(sec=>sec.classList.toggle('hide',!sec.querySelector('.row:not(.hide)')||(curCat&&!srch&&sec.dataset.c!==curCat)));
  document.querySelectorAll('#pg-chips [data-chip]').forEach(b=>b.classList.toggle('active',!srch&&b.dataset.chip===curCat));
  const rn=ruFilter(w);$('ru-cat').classList.toggle('hide',!!(srch?!rn:curCat&&curCat!=='Runes'));/* Runes show on their own chip, or among search results when they match */
  const shown=pgRows.filter(r=>r&&!r.classList.contains('hide')&&!r.closest('.cat').classList.contains('hide')).length+($('ru-cat').classList.contains('hide')?0:rn);
  $('pg-empty').classList.toggle('hide',shown>0||(!srch&&curCat==='Runes'))}
function setMany(ixs,on){ixs.forEach(i=>{const e=ENT[i],set=e.T?TOWN:ownedSet,n=e.T?e.it.i:e.it.n;on?set.add(n):set.delete(n)});saveOwned();saveTown();syncOwn();rerun()}
function setEx(ixs,on){ixs.forEach(i=>{const k=ENT[i].key;on?exSet.add(k):exSet.delete(k)});saveEx();syncEx();pgFilter();rerun()}
function clearEx(){exSet.clear();saveEx();syncEx();pgFilter();rerun()}
function resetOwn(){if(!confirm('Clear your owned items, unlocked titles and tier / refine changes?'))return;ownedSet=new Set(DATA.owned);TOWN=new Set(DATA.titlesOwned||[]);trS={};try{localStorage.removeItem(OWN_KEY);localStorage.removeItem(TOWN_KEY);localStorage.removeItem(TR_KEY)}catch(e){}if(sel>=0&&!ENT[sel].T){const r=trOf(ENT[sel].it);dT=r.t;dR=r.rf;renderDetail()}syncOwn();pgFilter();rerun()}
/* events */
$('items-page').addEventListener('input',e=>e.stopPropagation());$('items-page').addEventListener('change',e=>e.stopPropagation());
$('items-cats').addEventListener('click',e=>{const f=e.target.closest('[data-tf]');if(f){tCat=f.dataset.tf;document.querySelectorAll('[data-tf]').forEach(x=>x.classList.toggle('active',x===f));syncOwn();pgFilter();return}const t=e.target.closest('.row');if(t)selectItem(+t.dataset.i)});
for(const id of['i-detail']){const bx=$(id);
  bx.addEventListener('change',e=>{const t=e.target,s=curSel();if(s<0)return;
    if(t.matches('[data-dp]'))setMany([s],t.checked);else if(t.matches('[data-dx]'))setEx([s],t.checked);
    else if(t.matches('[data-dt]')){dT=+t.value;setTR(ENT[s].it,{t:dT});renderDetail();const c=bx.querySelector('[data-dt]:checked');if(c)c.focus()}else if(t.matches('[data-dr]')){dR=+t.value;setTR(ENT[s].it,{rf:dR});renderDetail()}});
  bx.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeDetail()})}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&curSel()>=0)closeDetail()});
$('pg-chips').addEventListener('click',e=>{if(e.target.closest('[data-exchip]')){exOnly=!exOnly;syncEx();pgFilter();return}
  const b=e.target.closest('[data-chip]');if(!b)return;
  curCat=curCat===b.dataset.chip&&!$('pg-q').value&&!exOnly?'':b.dataset.chip;exOnly=false;$('pg-q').value='';syncEx();pgFilter();window.scrollTo(0,0)});
$('pg-q').addEventListener('input',pgFilter);$('pg-q').addEventListener('keydown',e=>{if(e.key==='Enter')pgFilter()});
$('pg-reset').onclick=resetOwn;$('pg-exclear').onclick=clearEx;
/* quick exclude from the suggestion cards (plus undo) */
function quickEx(k){exSet.add(k);saveEx();lastEx={k,name:k.startsWith('t:')?tById[k.slice(2)].n:k};syncEx();pgFilter();clearTimeout(tm);run(built)}
$('out').addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.qx;if(k!=null)quickEx(k)});
$('out').addEventListener('click',e=>{if(e.target.closest('[data-undo]')&&lastEx){exSet.delete(lastEx.k);lastEx=null;saveEx();syncEx();pgFilter();clearTimeout(tm);run(built)}});
/* loadout bar */
let renaming=-1;/* index of the loadout being renamed inline, or -1 */
const attr=t=>esc(t).replace(/"/g,'&quot;');
function renderLoBar(){
  const many=LO.list.length>2;
  $('lo-tabs').innerHTML=LO.list.map((l,i)=>`<div class="lo-tab${i===LO.sel?' on':''}">${i===renaming
    ?`<input type="text" class="lo-edit" data-lo-edit="${i}" maxlength="24" autocomplete="off" value="${attr(l.name)}" placeholder="Loadout ${i+1}" aria-label="Rename ${attr(loName(i))}">`
    :`<button type="button" class="lo-pick" data-lo="${i}" aria-pressed="${i===LO.sel}">${esc(loName(i))}</button><span class="lo-opts"><button type="button" class="btn lo-ren" data-lo-ren="${i}">Rename</button>${many?`<button type="button" class="lo-x" data-lo-del="${i}" aria-label="Delete ${attr(loName(i))}">×</button>`:''}</span>`}</div>`).join('');
  $('lo-n').textContent=LO.list.length;
  const ed=$('lo-tabs').querySelector('[data-lo-edit]');if(ed){ed.focus();ed.select()}
  syncLoBar()}
function endRename(i,val){if(renaming!==i)return;renaming=-1;if(val!==null){LO.list[i].name=val.slice(0,24);saveLo()}renderLoBar()}
$('lo-tabs').addEventListener('input',e=>e.stopPropagation());$('lo-tabs').addEventListener('change',e=>e.stopPropagation());
$('lo-tabs').addEventListener('keydown',e=>{const t=e.target.closest('[data-lo-edit]');if(!t)return;
  if(e.key==='Enter')endRename(+t.dataset.loEdit,t.value);else if(e.key==='Escape')endRename(+t.dataset.loEdit,null)});
$('lo-tabs').addEventListener('focusout',e=>{const t=e.target.closest&&e.target.closest('[data-lo-edit]');if(t)endRename(+t.dataset.loEdit,t.value)});
function syncLoBar(){
  syncMin();
  $('lo-cur').textContent=loName(LO.sel);
  const b=$('lo-equip');if(!b)return;/* the button is drawn with the results */
  b.disabled=!last;b.textContent='Equip to '+loName(LO.sel);b.title='Equip suggested set to '+loName(LO.sel)}
function pickLo(i){$('lo-menu').open=false;saveSet();LO.sel=i;useLoSet();renderLoBar();clearTimeout(tm);run(built?"restore":!1)}
$('lo-tabs').addEventListener('click',e=>{
  const x=e.target.closest('[data-lo-del]'),b=e.target.closest('[data-lo]'),r=e.target.closest('[data-lo-ren]');
  if(r){renaming=+r.dataset.loRen;renderLoBar();return}
  if(x){renaming=-1;if(LO.list.length<=2)return;const i=+x.dataset.loDel;
    if(!confirm('Delete "'+loName(i)+'"?'))return;
    LO.list.splice(i,1);if(i<LO.sel)LO.sel--;LO.sel=Math.min(LO.sel,LO.list.length-1);useLoSet();renderLoBar();clearTimeout(tm);run(built?"restore":!1)}
  else if(b)pickLo(+b.dataset.lo)});
document.addEventListener('click',e=>{if(!e.composedPath().includes($('lo-menu')))$('lo-menu').open=false});
$('lo-add').onclick=()=>{let k=LO.list.length+1;while(LO.list.some(l=>l.name.trim()==='Loadout '+k))k++;
  LO.list.push({name:'Loadout '+k,items:[],titles:[],runes:[]});pickLo(LO.list.length-1)};
$('out').addEventListener('click',e=>{if(!e.target.closest('#lo-equip')||!last)return;const lo=LO.list[LO.sel];
  lo.items=last.set.concat(last.wch?[last.wch]:[]).map(c=>{const r=trOf(c);return{n:c.n,t:r.t,rf:r.rf}});lo.titles=last.tis.map(c=>c.i);lo.runes=last.rus.map(c=>c.id);saveLo();clearTimeout(tm);run(built?"restore":!1)});
/* Skill Tree page: a slider for every stat that has levels, a switch for every single node. Built once, then updated in place so dragging a slider is not interrupted */
const skBuilt={};
const skRoman=n=>['','I','II','III'][n]||'';
const skAmt=(b,x)=>b.pc?fmt(b.t,x):'+'+R6(Math.round(x*100)/100);
const skLvl=(b,n)=>b.st.slice(0,n).reduce((a,s)=>a+(s.s[Object.keys(b.st[0].s)[0]]||0),0);
const skGrps=()=>[...new Set(TB.map(b=>b.grp))];
const SK_TITLE={'Stats Vitality':'Health','Stats Endurance':'Stamina','Stats Guard':'Block','Stats Might':'Damage','Stats Technique':'Crit'};/* panel headings and the "Needs … Lv n" lines */
function skCardHtml(b){
  const tog=b.st.length===1&&!b.asc,n=b.st.length,pic=`<span class="tr-pic"><b aria-hidden="true">${esc(b.n[0])}</b>${b.ic?`<img class="tr-ic" src="icons/${b.ic}.webp" alt="" loading="lazy" onload="this.previousElementSibling.remove()" onerror="this.remove()">`:''}</span>`;
  /* one-level nodes: an On/Off switch in the header row, level with the skill name. Others: a thin grey line with a thin vertical mark for every step */
  const sw=tog?`<label class="row tr-sw"><span data-sw></span><input type="checkbox" data-sk="${attr(b.id)}" aria-label="${attr(b.n)}"></label>`:'';
  const rng=tog?'':`<div class="tr-rng"><span class="tr-ticks" aria-hidden="true">${Array.from({length:n+1},(_,k)=>`<i style="left:${k/n*100}%"></i>`).join('')}</span><input type="range" min="0" max="${n}" step="1" value="0" data-sk="${attr(b.id)}" aria-label="${attr(b.n)} level"></div>`;
  /* the unlock requirement is its own footer, pinned to the bottom of the card */
  return`<div class="tr-card" data-b="${attr(b.id)}"><div class="tr-top">${pic}<div class="tr-bd"><div class="tr-hd"><b class="tr-t" data-t></b><span class="tr-lv num" data-lv></span>${sw}</div><p class="tr-sub" data-sub></p>${rng}</div></div><p class="tr-need" data-need></p></div>`}
/* Progress and Weapon mastery panels on the Skill Tree page */
const prAmt=(k,v)=>fmt(k,v)+' '+k.replace(/ Factor$/,''),msNames=Object.keys(MASTERY.save).sort();
const clAmt=(k,v)=>BOOL.has(k)?k:fmt(k,v)+' '+k;
const clHtml=()=>`<div class="pr-side"><label>Clan<select data-cl><option value="">None</option>${[...new Set(CLANS.list.map(c=>c.g))].map(g=>`<optgroup label="${g}">${CLANS.list.filter(c=>c.g===g).map(c=>`<option value="${attr(c.n)}">${esc(c.n)}${c.a?' · '+esc(c.a):''}</option>`).join('')}</optgroup>`).join('')}</select></label><p class="hint" data-cls></p></div>`;
function clRefresh(){const s=document.querySelector('[data-cl]'),h=document.querySelector('[data-cls]'),c=clBy[CL];if(s.value!==CL)s.value=CL;
  h.textContent=c?Object.keys(c.s).map(k=>clAmt(k,c.s[k])).join(' · '):'No clan bonus'}
const prHtml=()=>`<section class="panel" id="pr-panel"><div class="head"><h2>Progress &amp; Clan</h2><span class="cat-btns"><button type="button" class="btn" id="pr-save">Reset</button></span></div>
<div class="pr-grid"><div class="pr-side"><label>Race<select data-race>${RACES.map(r=>`<option value="${r}">${r==='Human'?'Human (no progress)':r}</option>`).join('')}</select></label></div>${['Slayer','Demon'].map(s=>`<div class="pr-side" data-side="${s}"><label>${s} progress<select data-pr="${s}">${PROG.levels.map((_,i)=>`<option value="${i+1}">Level ${i+1}${i===0?' (no bonus)':i===PR_MAX-1?' (final)':''}</option>`).join('')}</select></label><p class="hint" data-prs="${s}"></p></div>`).join('')}${clHtml()}</div>
</section>`;
const msHtml=()=>`<section class="panel" id="ms-panel"><div class="head"><h2>Weapon mastery</h2><span class="cat-btns"><button type="button" class="btn" id="ms-save">Reset</button></span></div>
<div class="pr-grid">${msNames.map(n=>`<label>${esc(n)}<input type="number" min="0" max="${MASTERY.max}" step="1" data-ms="${attr(n)}"><span class="hint" data-msr="${attr(n)}"></span></label>`).join('')}</div>
</section>`;
function prRefresh(){const rs=document.querySelector('[data-race]');if(rs.value!==RACE)rs.value=RACE;
  ['Slayer','Demon'].forEach(s=>{const on=prSides().includes(s),sel=document.querySelector(`[data-pr="${s}"]`),h=document.querySelector(`[data-prs="${s}"]`);
    if(+sel.value!==PR[s])sel.value=PR[s];sel.disabled=!on;sel.closest('.pr-side').classList.toggle('lock',!on);
    const x=prSide(s),l=Object.keys(x).map(k=>prAmt(k,x[k]));if(s==='Slayer'&&PR[s]>=PR_MAX)l.push('Breathing Boost skill');
    h.textContent=on?(l.join(' · ')||'No bonus yet'):'Not counted, your race is '+RACE});}
function msRefresh(){msNames.forEach(n=>{const i=document.querySelector(`[data-ms="${CSS.escape(n)}"]`),r=document.querySelector(`[data-msr="${CSS.escape(n)}"]`);
    if(+i.value!==MS[n])i.value=MS[n];r.textContent='Basic ×'+n2(msBasic(MS[n]),2)+' · Skills ×'+n2(msSkill(MS[n]),2)});}
function skBuild(){
  const gs=skGrps();
  $('tree-page').innerHTML=prHtml()+msHtml()+gs.map(g=>`<section class="panel"><div class="head"><h2>${SK_TITLE[g]||esc(tBy[g].n)}</h2></div><div class="tr-grid">${TB.filter(b=>b.grp===g).map(skCardHtml).join('')}</div></section>`).join('');
  document.querySelectorAll('#tree-page .tr-card').forEach(c=>skBuilt[c.dataset.b]=c)}
function skRefresh(){
  TB.forEach(b=>{const c=skBuilt[b.id],lv=SK[b.id],ok=skOk(b),n=b.st.length,tog=n===1&&!b.asc,inp=c.querySelector('[data-sk]');
    c.classList.toggle('on',lv>0);c.classList.toggle('lock',!ok);inp.disabled=!ok;
    if(tog){inp.checked=lv>0;c.querySelector('[data-t]').textContent=b.n;c.querySelector('[data-sub]').textContent=b.d+(COND[b.id]?(condOn()?' Counts as '+Object.keys(COND[b.id]).map(k=>fmt(k,COND[b.id][k])+' '+k.replace(/ Factor$/,'')).join(', ')+' in your stat totals while On.':' Not counted: Conditional Calculation is off in Settings.'):'');c.querySelector('[data-sw]').textContent=lv>0?'On':'Off';c.querySelector('[data-lv]').textContent=''}
    else{if(+inp.value!==lv)inp.value=lv;c.querySelector('[data-lv]').textContent='Lv '+lv+' / '+n;
      if(b.asc){c.querySelector('[data-t]').textContent=b.n+(lv?' '+skRoman(lv):'');c.querySelector('[data-sub]').textContent=b.d[Math.max(lv,1)-1]+' You can follow only one Ascension.'}
      else{c.querySelector('[data-t]').textContent=skAmt(b,skLvl(b,lv))+' '+b.t;c.querySelector('[data-sub]').textContent=b.n}}
    const need=skNeeds(b).map(q=>`<span class="${SK[q.id]>=q.at?'yes':'no'}">${SK_TITLE[q.id]||esc(tBy[q.id].n)} Lv ${q.at}</span>`),g=b.st[Math.max(lv,1)-1].g;
    c.querySelector('[data-need]').innerHTML=(need.length?'Needs '+need.join(' + '):'')+(g?(need.length?' · ':'')+'<span class="mute">Character Lv '+g+'</span>':'')});
  prRefresh();clRefresh();msRefresh()}
function skRender(){if(!$('pr-panel'))skBuild();skRefresh()}
$('tree-page').addEventListener('change',e=>e.stopPropagation());
$('tree-page').addEventListener('input',e=>{e.stopPropagation();const t=e.target,id=t.dataset&&t.dataset.sk;if(!id)return;
  const b=tBy[id];let v=t.type==='checkbox'?(t.checked?1:0):+t.value;if(!skOk(b))v=0;SK[id]=v;
  if(b.asc&&v>0)TB.forEach(o=>{if(o.asc&&o!==b)SK[o.id]=0});/* only one Ascension */
  skFix();skSave();skRefresh();rerun()});
$('tree-page').addEventListener('input',e=>{const t=e.target,d=t.dataset||{};
  if(d.pr){PR[d.pr]=Math.min(PR_MAX,Math.max(1,Math.round(+t.value)||1));prSave();skRefresh();rerun()}
  else if(t.matches('[data-cl]')){CL=t.value;clSave();skRefresh();rerun()}
  else if(t.matches('[data-race]')&&RACES.includes(t.value)){RACE=t.value;raceSave();skRefresh();rerun()}
  else if(d.ms){MS[d.ms]=Math.min(MASTERY.max,Math.max(0,Math.floor(+t.value)||0));msSave();skRefresh();rerun()}});
$('tree-page').addEventListener('click',e=>{
  if(e.target.closest('#pr-save')){PR={Slayer:PROG.save.Slayer,Demon:PROG.save.Demon};RACE=RACES.includes(PROG.race)?PROG.race:'Human';raceSave();prSave();CL=CLANS.save;clSave();skRefresh();rerun()}
  else if(e.target.closest('#ms-save')){MS={...MASTERY.save};msSave();skRefresh();rerun()}});
/* page routing: #optimizer (default), #my-items and #skill-tree */
function route(){const h=location.hash,pg=h==='#my-items',tr=h==='#skill-tree',op=!pg&&!tr;view=pg?'items':tr?'tree':'opt';
  $('opt-page').classList.toggle('hide',!op);$('items-page').classList.toggle('hide',!pg);$('tree-page').classList.toggle('hide',!tr);
  [['nav-opt',op],['nav-items',pg],['nav-tree',tr]].forEach(([id,on])=>$(id).setAttribute('aria-current',on?'page':'false'));
  if(tr)skRender();
  if(op&&dirty){dirty=false;run()}}
window.addEventListener('hashchange',()=>{route();window.scrollTo(0,0)});
/* Runes on My items: a tile for every owned rune, an Add rune button, and a window to type a rune's stats in (styled like Genshin Optimizer's stat rows: icon + name, then the value) */
const siImg=k=>DATA.si&&DATA.si[k]?`<img src="icons/${DATA.si[k]}.webp" alt="" onerror="this.remove()">`:'';
const ruImg=kind=>{const K=RUD.kinds[kind];return K&&K.ic?`<img class="ic" src="icons/${K.ic}.webp" alt="" loading="lazy" onerror="this.remove()">`:''};
const ruRg=(k,rar)=>{const[x,y]=ruRange(k,rar);return ruShow(k,x)+' – '+ruShow(k,y)};
const ownText=()=>DATA.items.filter(i=>ownedSet.has(i.n)).length+' of '+DATA.items.length+' items owned · '+TT.filter(t=>TOWN.has(t.i)).length+' of '+TT.length+' titles unlocked · '+RUNES.length+' rune'+(RUNES.length===1?'':'s');
const ruTile=r=>{const v=ruVec(r),o={};ST.forEach((k,d)=>{if(v[d])o[k]=v[d]});
  const q=[ruName(r),r.kind,RUD.rar[r.rar].n,'rune',...Object.keys(o)].join(' ').toLowerCase();
  return`<button type="button" class="row rt r${r.rar} on" data-r="${attr(r.id)}" data-q="${attr(q)}" style="--rc:${RC[r.rar]||RC[1]}" title="Edit this rune"><span class="pic">${ruImg(r.kind)}</span><span class="nm">${esc(ruName(r))}</span>${stList(o)}</button>`};
function ruPage(){
  const rs=RUNES.slice().sort((a,b)=>b.rar-a.rar||a.kind.localeCompare(b.kind));
  $('ru-cat').innerHTML=`<div class="cat-head"><h2>Runes<span class="num">${RUNES.length} owned</span></h2><div class="cat-btns"><button type="button" class="btn pri" id="ru-add">Add rune</button></div></div>
  ${rs.length?`<div class="cat-grid">${rs.map(ruTile).join('')}</div>`:'<p class="empty">No runes yet. Press Add rune and type in the ones you own. With Include runes on in Settings, the Optimizer picks the best 3.</p>'}`;
  const c=document.querySelector('#pg-chips [data-chip="Runes"] .num');if(c)c.textContent=RUNES.length;
  $('pg-total').textContent=ownText();pgFilter()}
/* search / filter of the Runes section; returns how many rune tiles match */
function ruFilter(w){let n=0;$('ru-cat').querySelectorAll('[data-r]').forEach(t=>{const ok=!exOnly&&w.every(x=>t.dataset.q.includes(x));t.classList.toggle('hide',!ok);if(ok)n++});return n}
$('ru-cat').addEventListener('click',e=>{if(e.target.closest('#ru-add')){rdOpen('');return}const t=e.target.closest('[data-r]');if(t)rdOpen(t.dataset.r)});
/* the window: RD = {id: the rune's id, or '' while adding, r: a working copy that is only kept on Save} */
const rdlg=$('rune-dlg');let RD=null;
function rdRow(k,val,f,j,ops){
  const nm=`<span class="sr-ic">${k?siImg(k):''}</span><span class="sr-nm">${k?esc(k)+(MULT(k)?' (x)':ruPct(k)?' (%)':''):'Pick a substat'}</span>`,
    left=ops?`<label class="sr-n sel${k?'':' empty'}">${nm}<svg class="sr-cv" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><select data-rd="ss" data-j="${j}" aria-label="Substat ${j+1}"><option value="">None</option>${ops.map(o=>`<option value="${attr(o)}"${o===k?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`:`<div class="sr-n">${nm}</div>`;
  return`<div class="sr">${left}<input type="number" step="any" min="0" inputmode="decimal" value="${attr(val)}" placeholder="${k?ruRg(k,RD.r.rar):''}" aria-label="${attr(k||'Substat')} value" ${k?'':'disabled '}data-rd="${f}"${j===undefined?'':` data-j="${j}"`}></div>`}
function rdRender(){
  const r=RD.r,K=RUD.kinds[r.kind],ok=ruOpts(r);
  $('rd-body').style.setProperty('--rc',RC[r.rar]||RC[1]);
  $('rd-body').innerHTML=`<div class="dlg-head"><h2 id="rd-title">${RD.id?'Edit rune':'Add rune'}</h2><button type="button" class="icon-btn" data-rd-x aria-label="Close" title="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <div class="rd-top"><span class="rd-pic">${ruImg(r.kind)}</span><div class="rd-id"><b class="rd-nm">${esc(ruName(r))}</b><span class="hint">${esc(K.passive)} passive</span></div></div>
  <fieldset><legend>Rune</legend><div class="rd-kinds">${Object.keys(RUD.kinds).map(k=>`<button type="button" class="rd-k${k===r.kind?' on':''}" data-rd-kind="${k}" aria-pressed="${k===r.kind}"><span class="rd-kp">${ruImg(k)}</span>${k}</button>`).join('')}</div></fieldset>
  <fieldset><legend>Rarity</legend><div class="rd-rar">${K.rar.map(x=>`<button type="button" class="rd-r${x===r.rar?' on':''}" data-rd-rar="${x}" aria-pressed="${x===r.rar}" style="--rc:${RC[x]||RC[1]}">${RUD.rar[x].n}</button>`).join('')}</div></fieldset>
  <fieldset><legend>Passive</legend><div class="d-pas${r.rar<RUD.pr?' off':''}"><b>${esc(K.passive)}</b>${r.rar<RUD.pr?' <span class="hint">(inactive below '+RUD.rar[RUD.pr].n+')</span>':''}<p class="d-desc">${esc(K.pd)}</p></div></fieldset>
  <fieldset><legend>Stats</legend><div class="sr-list">${rdRow(RUD.main,r.hp,'hp')}${rdRow(K.fixed,r.fx,'fx')}${r.subs.map((x,j)=>rdRow(x.s,x.v,'sv',j,ok.filter(k=>k===x.s||!r.subs.some(y=>y.s===k)))).join('')}</div></fieldset>
  <div class="dlg-foot rd-foot">${RD.id?'<button type="button" class="btn del" data-rd-del>Delete</button>':''}<span class="sp"></span><button type="button" class="btn" data-rd-x>Cancel</button><button type="button" class="btn pri" data-rd-save>${RD.id?'Save':'Add rune'}</button></div>`}
function rdOpen(id){const src=id&&ruById(id);RD={id:src?src.id:'',r:ruMake(src?JSON.parse(JSON.stringify(src)):{kind:'Carapace',rar:6})};rdRender();rdlg.showModal()}
function rdSave(){const r=RD.r;ruNormalize(r);const i=RUNES.findIndex(x=>x.id===r.id);if(i>=0)RUNES[i]=r;else RUNES.push(r);ruSave();rdlg.close();ruPage();rerun()}
function rdDelete(){if(!confirm('Delete '+ruName(RD.r)+'?'))return;const id=RD.r.id;RUNES=RUNES.filter(x=>x.id!==id);LO.list.forEach(l=>{l.runes=(l.runes||[]).filter(x=>x!==id)});saveLo();ruSave();rdlg.close();ruPage();rerun()}
rdlg.addEventListener('click',e=>{
  if(e.target===rdlg||e.target.closest('[data-rd-x]')){rdlg.close();return}
  const k=e.target.closest('[data-rd-kind]'),x=e.target.closest('[data-rd-rar]');
  if(k){const r=RD.r;if(r.kind!==k.dataset.rdKind){r.kind=k.dataset.rdKind;r.fx='';ruNormalize(r);rdRender()}return}
  if(x){RD.r.rar=+x.dataset.rdRar;ruNormalize(RD.r);rdRender();return}
  if(e.target.closest('[data-rd-save]'))rdSave();else if(e.target.closest('[data-rd-del]'))rdDelete()});
/* typing only fills the working copy: nothing is calculated or redrawn until Save, so the fields never lag */
rdlg.addEventListener('input',e=>{e.stopPropagation();const t=e.target,f=t.dataset&&t.dataset.rd;if(!f)return;const r=RD.r;
  if(f==='hp')r.hp=t.value;else if(f==='fx')r.fx=t.value;else if(f==='sv')r.subs[+t.dataset.j].v=t.value});
rdlg.addEventListener('change',e=>{e.stopPropagation();const t=e.target;
  if(t.dataset&&t.dataset.rd==='ss'){const x=RD.r.subs[+t.dataset.j];if(x.s!==t.value){x.s=t.value;x.v=''}ruNormalize(RD.r);rdRender()}});
rdlg.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();rdSave()}});
/* "Include runes" lives in Settings */
$('runes-on').checked=RU_ON;
$('runes-on').addEventListener('change',()=>{RU_ON=$('runes-on').checked;ruSave()});
/* settings modal: the rule switches live in a <dialog>; their ids and the "input" listener above are unchanged */
const setDlg=$('settings');
/* Stat totals: click a stat to see where its number comes from (modelled on the game's own stat tooltip).
   Sources are read from the same pieces run() added up (skill tree, clan, Progress, gear, weapon, titles, runes), so the rows always add up to the number in the list.
   Max Health, Max Stamina, Block Points and Crit Chance also get their base value, and Max Health its multiplier, like the game shows. Additional Damage and Crit Damage Factor have no base and no multiplier step. */
const sdlg=$('stat-dlg');
const CHAIN={'Max Health':{base:()=>TREE.base.hp,fac:'Max Health Factor'},
  'Max Stamina':{base:()=>TREE.base.sta},
  'Block Points':{base:()=>TREE.base.block},
  'Crit Chance':{base:()=>TREE.base.crit,cap:1}};

const sdNum=(k,v,sign)=>{if(BOOL.has(k))return'Yes';if(MULT(k)||CHANCE(k))return fmt(k,v);const x=n2(v,2);return sign&&v>0?'+'+x:x};
function sdRows(k){
  const d=I[k],B=brk,hi=HI[d],rows=[];
  const agg=a=>hi?a.reduce((m,x)=>Math.max(m,x),0):R6(a.reduce((s,x)=>s+x,0));
  const add=(l,det,v,sub)=>{if(v)rows.push({l,det:det||'',v,sub:(sub||[]).filter(x=>x.v)})};
  const hasCl=CL&&clBy[CL];
  add('Skill Tree','',skStats()[k]||0);
  add('Conditional skills','if their conditions are met',condStats()[k]||0);
  add('Clan',hasCl?CL:'',hasCl?(clBy[CL].s[k]||0):0);
  add('Progress','',prStats()[k]||0);
  const gear=B.set.map(c=>({l:c.n,v:c.v[d]}));
  add('Gear',B.set.length+(B.set.length===1?' piece':' pieces'),agg(gear.map(x=>x.v)),gear);
  if(B.wch)add('Weapon',B.wch.n,B.wch.v[d]);
  const coll=B.tOn?TT.filter(t=>TOWN.has(t.i)):[],cv=agg(coll.map(t=>t.cb[k]||0)),boosts=B.tis.map(c=>({l:c.n,v:c.v[d]}));
  add('Titles','',agg([cv,...boosts.map(x=>x.v)]),[{l:'Collection bonus ('+coll.length+' unlocked)',v:cv},...boosts]);
  const runes=B.rus.map(c=>({l:c.n,v:c.v[d]}));
  add('Runes','',agg(runes.map(x=>x.v)),runes);
  return rows}
function sdList(k,rows,hi){
  const mx=Math.max(1e-9,...rows.map(r=>Math.abs(r.v)));
  return`<ul class="sd-rows">${rows.map(r=>`<li><span class="sd-l">${esc(r.l)}${r.det?`<small>${esc(r.det)}</small>`:''}</span><b class="num">${sdNum(k,r.v,1)}</b><span class="sd-bar"><i style="width:${Math.max(3,Math.round(Math.abs(r.v)/mx*100))}%"></i></span></li>`
    +r.sub.map(s=>`<li class="sd-sub"><span>${esc(s.l)}</span><b class="num">${sdNum(k,s.v,1)}</b><span></span></li>`).join('')).join('')}</ul>`}
function sdHtml(k){
  const d=I[k],B=brk,ch=CHAIN[k],hi=HI[d],ic=DATA.si&&DATA.si[k]?`<img src="icons/${DATA.si[k]}.webp" alt="" onerror="this.remove()">`:'';
  let rows=sdRows(k);const baseV=ch?ch.base():0;
  if(baseV)rows=[{l:'Base',det:'',v:baseV,sub:[]},...rows];
  const added=hi?rows.reduce((m,r)=>Math.max(m,r.v),0):R6(rows.reduce((s,r)=>s+r.v,0));
  let final=added,mul='',note='';
  if(ch&&ch.fac){
    const fr=sdRows(ch.fac),fs=R6(fr.reduce((s,r)=>s+r.v,0)),mult=1+fs;
    final=added*mult;
    if(fr.length)mul=`<section><h3 class="sd-sec">Then multiplied</h3>${sdList(ch.fac,fr)}
      <div class="sd-eq"><span class="num">${n2(added,2)} x ${n2(mult,4)}</span><b class="num">${n2(final,2)}</b></div></section>`}
  if(ch&&ch.cap&&added>ch.cap){final=ch.cap;note='Capped at '+sdNum(k,ch.cap)+'.'}
  if(GRND[k])final=GRND[k](final);
  const hint='';
  return`<div class="sd-head"><span class="sd-ic">${ic}</span><div class="sd-ttl"><h2 id="sd-title">${esc(k)}</h2><span class="sd-tot num">${sdNum(k,final)} total</span></div>
    <button type="button" class="icon-btn" data-sd-x aria-label="Close" title="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <section><h3 class="sd-sec">Where it comes from<small>${hi?'highest one counts':'added first'}</small></h3>
    ${rows.length?sdList(k,rows):'<p class="hint">Nothing in the suggested set gives this stat.</p>'}
    <div class="sd-sum"><span>${hi?'Highest':'Added up'}</span><b class="num">${sdNum(k,added)}</b></div></section>
    ${mul}${note?`<p class="sd-note">${note}</p>`:''}${hint?`<p class="sd-note">${hint}</p>`:''}`}
function sdOpen(k){if(!brk||I[k]===undefined)return;$('sd-body').innerHTML=sdHtml(k);sdlg.showModal()}
$('o-res').addEventListener('click',e=>{const r=e.target.closest('[data-stat]');if(r)sdOpen(r.dataset.stat)});
$('o-res').addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const r=e.target.closest('[data-stat]');if(r){e.preventDefault();sdOpen(r.dataset.stat)}});
sdlg.addEventListener('click',e=>{if(e.target===sdlg||e.target.closest('[data-sd-x]'))sdlg.close()});
$('set-btn').onclick=()=>setDlg.showModal();
/* Export: everything the person has set up, as one .json file */
/* the Settings checkboxes and the goal / lantern / weapon drop-downs as one object: saved on every change, and part of Export */
const SET_KEY='ouwland-settings';
function curSettings(){const s={};
  ['owned','runes-on','tit','town','lant','lcalc','wpn','wcalc','cond-on'].forEach(i=>s[i]=$(i).checked);['goal','lantern','wsel'].forEach(i=>s[i]=$(i).value);s.more=getMore();s.g2on=$('g2-on').checked;return s}
const saveSet=()=>{try{const s=curSettings(),l=LO.list[LO.sel];if(l){l.set=s;saveLo()}localStorage.setItem(SET_KEY,JSON.stringify(s))}catch(e){}};
/* put a settings snapshot on screen (the rule switches, goal, secondary goal with its minimums); the lantern and weapon lists only exist after a run, so run twice */
function applySet(s){
  ['owned','tit','town','lant','lcalc','wpn','wcalc','cond-on'].forEach(i=>{if(typeof s[i]==='boolean')$(i).checked=s[i]});if($('pr-panel'))skRefresh();/* the skill cards say whether they count */
  if(typeof s['runes-on']==='boolean'){$('runes-on').checked=RU_ON=s['runes-on'];ruSave()}
  if(okGoal(s.goal))setGoalV('goal',s.goal);
  if(s.more){setMore(s.more);$('g2-on').checked=!!s.g2on||!!s.more.goal2;$('g2-wrap').hidden=!$('g2-on').checked}
  run();/* fills the lantern and weapon lists */
  ['lantern','wsel'].forEach(i=>{if(typeof s[i]==='string'&&[...$(i).options].some(o=>o.value===s[i]))$(i).value=s[i]});
  run()}
/* each loadout remembers its own settings; one that has none yet starts from what is on screen */
const useLoSet=()=>{const s=LO.list[LO.sel].set;if(s)applySet(s);saveSet()};
$('cond-on').addEventListener('change',()=>{if($('pr-panel'))skRefresh();if(last)run('restore')});/* same build, new totals; no new search */setDlg.addEventListener('change',saveSet);$('rules').addEventListener('change',saveSet);$('f-more').addEventListener('change',saveSet);$('f-more').addEventListener('input',saveSet);/* typing counts too, so a refresh before leaving the field keeps it */
function exportData(){
  const settings=curSettings();
  const data={app:'Slayers 2 Loadout Optimizer',exported:new Date().toISOString(),
    settings,ownedItems:[...ownedSet].sort(),excluded:[...exSet].sort(),
    tierRefine:Object.fromEntries(DATA.items.filter(i=>ownedSet.has(i.n)).map(i=>[i.n,trOf(i)])),
    titlesUnlocked:[...TOWN].sort(),runes:RUNES,loadouts:LO,skillTree:SK,progress:PR,weaponMastery:MS,clan:CL,race:RACE};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='slayers-2-loadout-data-'+new Date().toLocaleDateString('sv-SE')+'.json';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('export-json').addEventListener('click',exportData);
/* Import: reads a file made by Export, writes each section it holds into the browser's saved data, then reloads so every page starts from it.
   Sections the file does not have are left as they are. The loaders at the top of this file still clean up anything out of range. */
const IMP_KEY='ouwland-import-settings';
function importData(txt){
  let d;try{d=JSON.parse(txt)}catch(e){return alert('That file is not valid JSON.')}
  if(!d||typeof d!=='object'||d.app!=='Slayers 2 Loadout Optimizer')return alert('That file was not made by Export on this site.');
  const arr=x=>Array.isArray(x)?x:null,obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:null,put=[];
  const own=arr(d.ownedItems);if(own)put.push([OWN_KEY,own.filter(n=>byName[n])]);
  const ex=arr(d.excluded);if(ex)put.push([EX_KEY,ex.filter(n=>typeof n==='string'&&(n.startsWith('t:')?tById[n.slice(2)]:byName[n]))]);
  const tr=obj(d.tierRefine);if(tr){const o={};for(const n in tr)if(byName[n]&&obj(tr[n]))o[n]={t:+tr[n].t||1,rf:+tr[n].rf||0};put.push([TR_KEY,o])}
  const tw=arr(d.titlesUnlocked);if(tw)put.push([TOWN_KEY,tw.filter(i=>tById[i])]);
  const ru=arr(d.runes);if(ru)put.push([RU_KEY,{v:2,on:!!(obj(d.settings)&&d.settings['runes-on']),list:ru.filter(o=>o&&RUD.kinds[o.kind])}]);
  const lo=obj(d.loadouts);if(lo&&arr(lo.list)&&lo.list.length>=2)put.push([LO_KEY,lo]);
  const sk=obj(d.skillTree);if(sk)put.push([SK_KEY,sk]);
  const pr=obj(d.progress);if(pr)put.push([PR_KEY,pr]);
  const ms=obj(d.weaponMastery);if(ms)put.push([MS_KEY,ms]);
  if(typeof d.clan==='string')put.push([CL_KEY,d.clan]);
  if(RACES.includes(d.race))put.push([RACE_KEY,d.race]);
  if(!put.length)return alert('That file has no data this site can use.');
  if(!confirm("Import replaces the data saved in this browser with the file's. Continue?"))return;
  try{put.forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)));
    if(obj(d.settings))sessionStorage.setItem(IMP_KEY,JSON.stringify(d.settings))}catch(e){return alert('Could not save the imported data in this browser.')}
  location.reload()}
$('import-json').addEventListener('click',()=>$('import-file').click());
$('import-file').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  const r=new FileReader();r.onload=()=>importData(String(r.result));r.onerror=()=>alert('Could not read that file.');r.readAsText(f)});
/* Profiles: the live data stays in the normal keys; every other profile is parked here as raw strings. Switching swaps the keys and reloads, so nothing else in the app needs to know.
   shortcut: parked profiles share one localStorage entry (~5 MB for all), move to one key per profile if that fills up. Export / Import act on the active profile only. */
const PF_KEY='ouwland-profiles',PF_DATA=[OWN_KEY,EX_KEY,TR_KEY,TOWN_KEY,RU_KEY,RU_OLD,LO_KEY,SK_KEY,PR_KEY,MS_KEY,RACE_KEY,CL_KEY,LAST_KEY,SET_KEY];
let PF={cur:'Default',list:['Default'],data:{}};
try{const sv=JSON.parse(localStorage.getItem(PF_KEY));if(sv&&Array.isArray(sv.list)&&sv.list.includes(sv.cur)&&sv.data&&typeof sv.data==='object')PF=sv}catch(e){}
function pfGo(name,drop,add){
  try{saveSet();
    const data={...PF.data},list=PF.list.filter(n=>!(drop&&n===PF.cur));
    if(drop)delete data[PF.cur];else{const s={};PF_DATA.forEach(k=>{const v=localStorage.getItem(k);if(v!=null)s[k]=v});data[PF.cur]=s}
    if(add)list.push(name);
    const nf={cur:name,list,data};
    localStorage.setItem(PF_KEY,JSON.stringify(nf));/* written first: if this throws, the live keys are untouched */
    PF_DATA.forEach(k=>localStorage.removeItem(k));
    const nx=data[name]||{};for(const k in nx)localStorage.setItem(k,nx[k]);/* a new profile has nothing, so it starts like a first visit */
    delete data[name];localStorage.setItem(PF_KEY,JSON.stringify(nf))}
  catch(e){return alert('Could not switch profile: browser storage is full or blocked.')}
  try{sessionStorage.removeItem(IMP_KEY)}catch(e){}
  location.reload()}
const pfMenu=$('pf-menu'),pfList=$('pf-list');let pfRen=null;/* pfRen: the profile whose name is being edited */
const pfSave=()=>{try{localStorage.setItem(PF_KEY,JSON.stringify(PF))}catch(e){alert('Could not save the profiles: browser storage is full or blocked.')}};
function pfRender(){
  $('pf-cur').textContent=PF.cur;$('pf-sum').title='Profile: '+PF.cur;
  pfList.innerHTML=PF.list.map(n=>`<div class="lo-tab${n===PF.cur?' on':''}">${n===pfRen
    ?`<input type="text" class="lo-edit" data-pf-edit="${attr(n)}" maxlength="24" autocomplete="off" value="${attr(n)}" aria-label="Rename ${attr(n)}">`
    :`<button type="button" class="lo-pick" data-pf="${attr(n)}" aria-pressed="${n===PF.cur}">${esc(n)}</button><span class="lo-opts"><button type="button" class="btn lo-ren" data-pf-ren="${attr(n)}">Rename</button>${PF.list.length>1?`<button type="button" class="lo-x" data-pf-del="${attr(n)}" aria-label="Delete ${attr(n)}">×</button>`:''}</span>`}</div>`).join('');
  const ed=pfList.querySelector('[data-pf-edit]');if(ed){ed.focus();ed.select()}}
function pfEnd(old,val){/* an empty, unchanged or already used name keeps the old one: names are the storage keys */
  if(pfRen!==old)return;pfRen=null;const n=(val||'').trim().slice(0,24);
  if(n&&n!==old&&!PF.list.includes(n)){PF.list=PF.list.map(x=>x===old?n:x);if(PF.data[old]){PF.data[n]=PF.data[old];delete PF.data[old]}if(PF.cur===old)PF.cur=n;pfSave()}
  pfRender()}
function pfDelete(n){
  if(PF.list.length<2||!confirm('Delete profile "'+n+'" and everything saved in it?'))return;
  if(n===PF.cur)return pfGo(PF.list.find(x=>x!==n),true);
  PF.list=PF.list.filter(x=>x!==n);delete PF.data[n];pfSave();pfRender()}
pfList.addEventListener('click',e=>{const r=e.target.closest('[data-pf-ren]'),x=e.target.closest('[data-pf-del]'),b=e.target.closest('[data-pf]');
  if(r){pfRen=r.dataset.pfRen;pfRender()}else if(x)pfDelete(x.dataset.pfDel);
  else if(b){pfMenu.open=false;if(b.dataset.pf!==PF.cur)pfGo(b.dataset.pf)}});
pfList.addEventListener('keydown',e=>{const t=e.target.closest('[data-pf-edit]');if(!t)return;
  if(e.key==='Enter')pfEnd(t.dataset.pfEdit,t.value);else if(e.key==='Escape')pfEnd(t.dataset.pfEdit,null)});
pfList.addEventListener('focusout',e=>{const t=e.target.closest&&e.target.closest('[data-pf-edit]');if(t)pfEnd(t.dataset.pfEdit,t.value)});
document.addEventListener('click',e=>{if(!e.composedPath().includes(pfMenu))pfMenu.open=false});
$('pf-add').onclick=()=>{let k=PF.list.length+1;while(PF.list.includes('Profile '+k))k++;pfGo('Profile '+k,false,true)};
pfRender();
setDlg.addEventListener('click',e=>{if(e.target===setDlg||e.target.closest('[data-dlg-close]'))setDlg.close()});
syncOwn();syncEx();ruPage();renderLoBar();route();
/* put back the settings saved on the last visit, or the ones an import passed over for this start; the lantern and weapon lists only exist after a run */
try{const s=JSON.parse(sessionStorage.getItem(IMP_KEY)||localStorage.getItem(SET_KEY));sessionStorage.removeItem(IMP_KEY);
  if(s&&typeof s==='object'){applySet(s);saveSet()}}catch(e){}
/* show the last suggested build again (no search); a first visit keeps the skeleton until Generate build is pressed */
try{const LB=lastLoad();if(LB&&okGoal(LB.goal)){
  if(LB.dlo)$('dlo').value=LB.dlo;if(LB.dhi)$('dhi').value=LB.dhi;
  run('restore');built=!!last;saveSet()}}catch(e){}
