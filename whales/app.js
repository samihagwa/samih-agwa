const ORDER=['fb','ig','yt','tt','tg'];
const PL={fb:['ti-brand-facebook','فيسبوك'],ig:['ti-brand-instagram','انستجرام'],yt:['ti-brand-youtube','يوتيوب'],tt:['ti-brand-tiktok','تيك توك'],tg:['ti-brand-telegram','تيليجرام']};
const DOW=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const GOALS=['الأبلكيشن','كورس المبتدئين','كورس التحليل الفني','الوكالة','قنوات التوصيات','مؤشر ويلز زون'];
const GCOL=['#FFFFFF','#0092CF','#A8CCE4','#5FB8E6','#7F9FD1','#D7E6F4'];
const NOGOAL='من غير هدف';
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const ico=n=>{const i=el('i','ti '+n);i.setAttribute('aria-hidden','true');return i};
const pad=n=>String(n).padStart(2,'0');
const todayStr=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo'}).format(new Date());
const cairoToUtc=(date,time)=>{const u=Date.parse(`${date}T${time}:00Z`);
  const off=ts=>{const p=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date(ts)).reduce((a,x)=>(a[x.type]=x.value,a),{});
    return Date.UTC(+p.year,p.month-1,+p.day,p.hour%24,+p.minute)-ts};
  return new Date(u-off(u-2*36e5)).toISOString()};

let base=[],news=[],over=new Map(),items=[],authed=false,dbState='wait',started=false;
let showOld=false,filter='all',goalF=null,query='',sel=null,formOpen=false,view=window.innerWidth<=620?'list':'cal';
const t0=todayStr();let ym=t0.slice(0,7);

const now=()=>Date.now();
const past=it=>it.atD<now();
const isDone=it=>it.status!=='req'&&past(it);
const dayOf=it=>+it.date.slice(8);
const fmtS=t=>{if(!t)return '';let[h,m]=t.split(':').map(Number);const s=h>=12?'م':'ص';h=h%12||12;return m?`${h}:${pad(m)} ${s}`:`${h} ${s}`};
const fmtT=t=>{if(!t)return '';let[h,m]=t.split(':').map(Number);const s=h>=12?'م':'ص';h=h%12||12;return `${h}:${pad(m)} ${s}`};
const kind=k=>k==='reel'?'ريل':'بوست';
const left=it=>{let s=Math.max(0,Math.floor((it.atD-now())/1000));return{d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60}};
const leftTxt=it=>{const l=left(it);return l.d?`فاضل ${l.d} يوم و${l.h} ساعة`:l.h?`فاضل ${l.h} ساعة و${l.m} دقيقة`:`فاضل ${l.m} دقيقة`};
const stOf=(it,p)=>{const s=(it.pl||{})[p]||'na';return s==='sch'&&isDone(it)?'pub':s};
const hasMiss=it=>!isDone(it)&&ORDER.some(p=>stOf(it,p)==='miss');
const uses=(it,p)=>{const s=(it.pl||{})[p]||'na';return s!=='na'};
const conflicts=it=>{if(isDone(it))return [];const out=[];
  items.forEach(o=>{if(o.id!==it.id&&o.date===it.date&&Math.abs(o.atD-it.atD)<36e5&&ORDER.some(p=>uses(it,p)&&uses(o,p)))out.push(`أقل من ساعة بينه وبين «${o.n}»`)});
  news.forEach(n=>{if(Math.abs(Date.parse(n.at)-it.atD)<18e5)out.push(`خبر قوي في نفس الوقت: ${n.title}`)});return out};
const thumbOf=it=>{const u=it.thumb;return typeof u==='string'&&(/^thumbs\/[\w.-]+$/.test(u)||u.startsWith('https://'))?u:''};
const prevReel=it=>{const r=items.filter(x=>x.k==='reel').sort((a,b)=>a.atD-b.atD),i=r.findIndex(x=>x.id===it.id);return i>0?r[i-1]:null};
const sameOutfit=it=>{if(it.k!=='reel'||!it.outfit)return null;const p=prevReel(it);return p&&p.outfit===it.outfit?p:null};
const outfitRep=it=>it.outfitOk?null:sameOutfit(it);
const dLab=it=>`${dayOf(it)} ${MON[+it.date.slice(5,7)-1]}`;
const needs=it=>hasMiss(it)||it.status==='req'||conflicts(it).length>0||(!isDone(it)&&!!outfitRep(it));
const thumbEl=(it,c)=>{const u=thumbOf(it),s=el('span','th '+(c||'')+(u?'':' ph '+(isDone(it)?'done':it.k)));
  if(u){const im=el('img');im.src=u;im.alt='';im.loading='lazy';s.appendChild(im)}else s.appendChild(ico(it.k==='reel'?'ti-movie':'ti-photo'));return s};
const go=it=>{ym=it.date.slice(0,7);pick(dayOf(it),true)};
const sorted=()=>items.slice().sort((a,b)=>a.atD-b.atD);
const inMonth=()=>sorted().filter(it=>it.date.startsWith(ym));
const upcoming=()=>sorted().find(it=>!past(it));
const ofDay=d=>inMonth().filter(x=>dayOf(x)===d);
const goalsOf=it=>(it.goals&&it.goals.length)?it.goals:[NOGOAL];
const hit=it=>{if(filter==='reel'&&it.k!=='reel')return false;if(filter==='post'&&it.k!=='post')return false;if(filter==='miss'&&!needs(it))return false;
  if(goalF&&!goalsOf(it).includes(goalF))return false;
  if(query){const q=query.toLowerCase();return [it.n,it.title,it.cap,it.kw,it.note,it.outfit].some(x=>(x||'').toLowerCase().includes(q))}return true};
const active=()=>filter!=='all'||!!query||!!goalF;

function merge(){
  const seen=new Set(),out=[];
  base.forEach(b=>{seen.add(b.id);const o=over.get(b.id);out.push(o?Object.assign({},b,o):Object.assign({},b))});
  over.forEach((o,id)=>{if(!seen.has(id)&&o&&o.n&&o.date)out.push(Object.assign({id},o))});
  items=out.filter(it=>!it.deleted&&it.date&&it.n).map(it=>{it.atD=Date.parse(it.at||cairoToUtc(it.date,it.t||'22:00'));return it});
}

function counts(){const m=inMonth();$('cAll').textContent=m.length;$('cReel').textContent=m.filter(i=>i.k==='reel').length;$('cPost').textContent=m.filter(i=>i.k==='post').length;$('cMiss').textContent=m.filter(needs).length}

function drawGoals(){
  const m=inMonth(),tally=new Map();
  m.forEach(it=>goalsOf(it).forEach(g=>tally.set(g,(tally.get(g)||0)+1)));
  const names=[...GOALS.filter(g=>tally.has(g)),...[...tally.keys()].filter(g=>!GOALS.includes(g)&&g!==NOGOAL)];
  if(tally.has(NOGOAL))names.push(NOGOAL);
  const col=g=>g===NOGOAL?'rgba(255,255,255,.22)':GCOL[(GOALS.indexOf(g)+GCOL.length)%GCOL.length];
  const bar=$('gbar'),ch=$('gchips');bar.innerHTML='';ch.innerHTML='';
  const no=tally.get(NOGOAL)||0;
  $('gSub').textContent=m.length?(no?`${no} من ${m.length} من غير هدف محدد`:'كل المحتوى له هدف'):'مفيش محتوى في الشهر ده';
  names.forEach(g=>{const seg=el('i');seg.style.flex=tally.get(g);seg.style.background=col(g);seg.title=`${g}: ${tally.get(g)}`;bar.appendChild(seg);
    const b=el('button');const dot=el('i');dot.style.background=col(g);b.appendChild(dot);b.appendChild(document.createTextNode(g));b.appendChild(el('b','',tally.get(g)));
    b.setAttribute('aria-pressed',goalF===g);b.onclick=()=>{goalF=goalF===g?null:g;redraw(false)};ch.appendChild(b)});
}

function drawGrid(){
  const g=$('grid');g.innerHTML='';
  const[y,mo]=ym.split('-').map(Number),first=(new Date(Date.UTC(y,mo-1,1)).getUTCDay()+1)%7,days=new Date(Date.UTC(y,mo,0)).getUTCDate();
  const today=todayStr(),tD=today.startsWith(ym)?+today.slice(8):(today<ym?0:99);
  $('mName').textContent=MON[mo-1];
  for(let i=0;i<first;i++)g.appendChild(el('div','day blank'));
  let gaps=0;
  for(let d=1;d<=days;d++){
    const list=ofDay(d),it=list[0],b=el('button'),multi=list.length>1;
    let c='day';
    if(it){c+=' '+(multi?'multi':isDone(it)?'done':it.k);if(active()&&!list.some(hit))c+=' dim'}
    else{if(d>=tD)gaps++;if(active())c+=' dim'}
    if(d===tD)c+=' today';if(sel===d)c+=' sel';
    const red=list.some(x=>conflicts(x).length),amb=list.some(x=>hasMiss(x)||x.status==='req'||(!isDone(x)&&outfitRep(x)));
    if(red)c+=' wred';else if(amb)c+=' wamb';
    b.className=c;
    b.setAttribute('aria-label',it?`${d} ${MON[mo-1]}، ${list.map(x=>`${kind(x.k)}: ${x.n}`).join('، ')}`:`${d} ${MON[mo-1]}، فاضي`);
    const top=el('span','dtop');top.appendChild(el('span','n',d));
    if(d===tD)top.appendChild(el('span','tdy','النهارده'));
    if(red||amb){const w=el('span','w'+(red?' red':''));w.appendChild(ico('ti-alert-triangle'));w.title=red?'تعارض مواعيد':list.some(x=>!isDone(x)&&outfitRep(x))?'نفس الطقم ورا بعض':'محتاج انتباه';top.appendChild(w)}
    b.appendChild(top);
    if(multi){
      const sl=el('span','slots');
      list.slice(0,3).forEach(x=>{const r=el('span','slot '+(isDone(x)?'done':x.k));r.title=`${kind(x.k)} · ${fmtT(x.t)}`;r.appendChild(el('b','',isDone(x)?'نزل':fmtS(x.t)));r.appendChild(el('span','',x.n));sl.appendChild(r)});
      if(list.length>3)sl.appendChild(el('span','more',`و${list.length-3} كمان`));
      b.appendChild(sl);
    }else if(it){
      b.appendChild(el('span','t',it.n));
      const h=el('span','h');h.appendChild(ico(isDone(it)?'ti-check':it.k==='reel'?'ti-movie':'ti-photo'));
      h.appendChild(el('span','',isDone(it)?'نزل':fmtS(it.t)));
      if(thumbOf(it))h.appendChild(thumbEl(it,'xs'));
      b.appendChild(h);
    }
    if(it){const dots=el('span','dots');list.forEach(x=>dots.appendChild(el('i',isDone(x)?'done':x.k)));b.appendChild(dots)}
    b.onclick=()=>pick(d,true);
    g.appendChild(b);
  }
  $('gaps').textContent=tD===99?'':gaps?`أيام فاضية لآخر الشهر: ${gaps}`:'مفيش أيام فاضية لآخر الشهر';
}

function platIcons(it){const s=el('span','lp');ORDER.forEach(k=>{const st=stOf(it,k);if(st==='na')return;const i=ico(PL[k][0]);i.className+=' '+st;i.title=`${PL[k][1]}: ${st==='miss'?'مش متجدول':st==='pub'?'نزل':'متجدول'}`;s.appendChild(i)});return s}
function drawList(){
  const L=$('list');L.innerHTML='';const m=inMonth().filter(x=>!active()||hit(x)),today=todayStr();
  if(!m.length){L.appendChild(el('p','lempty',active()?'مفيش حاجة بالفلتر ده في الشهر ده.':'مفيش محتوى في الشهر ده.'));return}
  const olds=m.filter(x=>x.date<today),shown=showOld||active()?m:m.filter(x=>x.date>=today);
  if(olds.length&&!active()){const t=el('button','lold',showOld?'خبّي اللي نزل':`ورّيني اللي نزل قبل النهارده (${olds.length})`);t.onclick=()=>{showOld=!showOld;drawList()};L.appendChild(t)}
  if(!shown.length)L.appendChild(el('p','lempty','مفيش حاجة جاية في باقي الشهر.'));
  let cur='';
  shown.forEach(it=>{
    if(it.date!==cur){cur=it.date;const[y,mo,dd]=cur.split('-').map(Number),n=m.filter(x=>x.date===cur).length;
      const h=el('div','lday'+(cur===today?' now':''));h.appendChild(el('b','',`${DOW[new Date(Date.UTC(y,mo-1,dd)).getUTCDay()]} ${dd} ${MON[mo-1]}`));
      if(cur===today)h.appendChild(el('span','','النهارده'));else if(n>1)h.appendChild(el('span','',`${n} حاجات`));L.appendChild(h)}
    const done=isDone(it),r=el('button','lrow'+(done?' done':'')+(sel===dayOf(it)?' sel':''));
    r.appendChild(thumbEl(it,'md'));
    const x=el('span','lx');x.appendChild(el('b','',it.n));
    x.appendChild(el('small','',[kind(it.k),done?'نزل':fmtT(it.t),it.outfit].filter(Boolean).join(' · ')));
    const w=el('span','lw');
    conflicts(it).forEach(c=>w.appendChild(el('em','red',c)));
    const rp=!done&&outfitRep(it);if(rp)w.appendChild(el('em','','نفس طقم الريل اللي قبله'));
    if(it.status==='req')w.appendChild(el('em','','مطلوب جدولته'));
    if(w.childNodes.length)x.appendChild(w);
    r.appendChild(x);r.appendChild(platIcons(it));
    r.onclick=()=>pick(dayOf(it),true);L.appendChild(r)});
}
function drawFeed(){
  const F=$('feed');F.innerHTML='';
  const all=sorted().filter(it=>uses(it,'ig')&&it.status!=='req').reverse(),fut=all.filter(x=>!isDone(x)),old=all.filter(isDone).slice(0,15),list=[...fut,...old];
  F.appendChild(el('p','fnote',`ده ترتيب البروفايل على انستجرام بعد ما كل المتجدول ينزل، الأحدث فوق. ${fut.length} لسه هينزلوا. المثبّت واللي نزل من برّه الجدول مش محسوبين.`));
  const g=el('div','fgrid');
  list.forEach(it=>{const done=isDone(it),t=el('button','tile'+(done?'':' soon'));
    const u=thumbOf(it);if(u){const im=el('img');im.src=u;im.alt='';im.loading='lazy';t.appendChild(im)}else{t.className+=' ph';t.appendChild(el('span','tt',it.n))}
    const top=el('span','ttop');top.appendChild(el('b','',dLab(it)));if(!done)top.appendChild(ico('ti-clock'));if(it.k==='reel')top.appendChild(ico('ti-movie'));t.appendChild(top);
    const rp=sameOutfit(it);
    if(it.k==='reel'&&it.outfit){const o=el('span','tout'+(rp&&!it.outfitOk?' rep':''));if(rp&&!it.outfitOk)o.appendChild(ico('ti-alert-triangle'));o.appendChild(document.createTextNode(it.outfit));t.appendChild(o)}
    t.setAttribute('aria-label',`${dLab(it)}، ${kind(it.k)}: ${it.n}${done?'، نزل':'، لسه'}`);
    t.onclick=()=>go(it);g.appendChild(t)});
  F.appendChild(g);
}
function drawAlerts(){
  const A=$('alist'),up=sorted().filter(x=>!isDone(x)),rows=[];A.innerHTML='';
  const add=(lvl,icon,txt,it)=>rows.push({lvl,icon,txt,it});
  up.forEach(it=>conflicts(it).forEach(c=>add('red','ti-clock-exclamation',`«${it.n}» (${dLab(it)}): ${c}`,it)));
  up.forEach(it=>{const p=outfitRep(it);if(p)add('amb','ti-shirt',`نفس الطقم ورا بعض: «${p.n}» (${dLab(p)}) وبعده «${it.n}» (${dLab(it)})`,it)});
  const rq=up.filter(x=>x.status==='req');if(rq.length)add('amb','ti-calendar-plus',rq.length===1?`«${rq[0].n}» مطلوب جدولته (${dLab(rq[0])})`:`${rq.length} حاجات مطلوب جدولتها، أولها «${rq[0].n}»`,rq[0]);
  ORDER.forEach(k=>{const ms=up.filter(x=>x.status!=='req'&&stOf(x,k)==='miss'&&!(k==='tg'&&x.k==='reel'));if(ms.length)add('amb',PL[k][0],`${ms.length===1?'محتوى واحد':ms.length+' محتوى'} لسه مش متجدول على ${PL[k][1]}، أولهم «${ms[0].n}» (${dLab(ms[0])})`,ms[0])});
  const rs=items.filter(x=>x.k==='reel'&&x.cat).sort((a,b)=>a.atD-b.atD);
  for(let i=2;i<rs.length;i++){const a=rs[i-2],b=rs[i-1],c=rs[i];if(!isDone(c)&&a.cat===b.cat&&b.cat===c.cat&&(i<3||rs[i-3].cat!==c.cat))add('tip','ti-repeat',`3 ريلز «${c.cat}» ورا بعض، آخرهم «${c.n}» (${dLab(c)})`,c)}
  const today=todayStr(),dates=new Set(items.map(x=>x.date)),last=up.length?up[up.length-1].date:today;
  const nx=s=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)};
  let run=[],n7=0,e7=0,d=today;
  const flush=()=>{if(run.length>=3)add('tip','ti-calendar-off',`${run.length} أيام فاضية ورا بعض: من ${+run[0].slice(8)} ${MON[+run[0].slice(5,7)-1]} لـ ${+run[run.length-1].slice(8)} ${MON[+run[run.length-1].slice(5,7)-1]}`,{date:run[0],first:true});run=[]};
  for(let i=0;d<=last&&i<120;i++,d=nx(d)){if(dates.has(d))flush();else run.push(d);if(i<7&&!dates.has(d))e7++}
  flush();
  const lim=Date.now()+7*864e5,wk=up.filter(x=>x.atD<lim);
  $('aSub').textContent=`الـ7 أيام الجاية: ${wk.filter(x=>x.k==='reel').length} ريل و${wk.filter(x=>x.k==='post').length} بوست${e7?`، و${e7} ${e7===1?'يوم فاضي':'أيام فاضية'}`:''}`;
  if(!rows.length){const ok=el('p','aok');ok.appendChild(ico('ti-circle-check'));ok.appendChild(document.createTextNode('مفيش حاجة محتاجة انتباه دلوقتي.'));A.appendChild(ok);return}
  rows.sort((a,b)=>({red:0,amb:1,tip:2})[a.lvl]-({red:0,amb:1,tip:2})[b.lvl]);
  rows.forEach(r=>{const b=el('button','arow '+r.lvl);b.appendChild(ico(r.icon));b.appendChild(el('span','',r.txt));b.appendChild(ico('ti-chevron-left'));
    b.onclick=()=>{ym=r.it.date.slice(0,7);pick(+r.it.date.slice(8),true)};A.appendChild(b)});
}
function drawMain(){
  $('vCal').hidden=view!=='cal';$('list').hidden=view!=='list';$('feed').hidden=view!=='feed';
  document.querySelectorAll('.views button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===view));
  if(view==='cal')drawGrid();else if(view==='list')drawList();else drawFeed();
  const dl=$('outfits');dl.innerHTML='';[...new Set(items.map(x=>x.outfit).filter(Boolean))].forEach(o=>{const op=el('option');op.value=o;dl.appendChild(op)});
}
function drawResults(){
  const r=$('results');r.innerHTML='';if(!query)return;
  const list=sorted().filter(hit);
  if(!list.length){r.appendChild(el('span','','مفيش حاجة بالكلمة دي. جرّب كلمة تانية.'));return}
  list.slice(0,30).forEach(it=>{const b=el('button');b.appendChild(el('b','',`${dayOf(it)} ${MON[+it.date.slice(5,7)-1]}`));b.appendChild(document.createTextNode(it.n));
    b.onclick=()=>{ym=it.date.slice(0,7);pick(dayOf(it),true)};r.appendChild(b)});
}

const fmtN=n=>n>=1e6?(n/1e6).toFixed(1)+' مليون':n>=1e3?(n/1e3).toFixed(1)+' ألف':String(Math.round(n));
const safeUrl=u=>typeof u==='string'&&u.startsWith('https://')?u:'';
const strip=it=>{const o=Object.assign({},it);delete o.id;delete o.atD;return o};
async function saveDoc(id,data){if(!authed)throw new Error('off');const{error}=await sb.from('whales_content').upsert({id,data});if(error)throw error;base=base.filter(b=>b.id!==id);base.push(Object.assign({id},data))}
async function delDoc(id){const{error}=await sb.from('whales_content').delete().eq('id',id);if(error)throw error;base=base.filter(b=>b.id!==id);merge();redraw(true)}

function itemBlock(it){
  const w=el('div','item'),done=isDone(it),manual=it.by==='samih';
  const hd=el('div','ihead');if(thumbOf(it)){const a=el('a','th lg');a.href=thumbOf(it);a.target='_blank';a.rel='noopener';a.setAttribute('aria-label','افتح الغلاف');const im=el('img');im.src=thumbOf(it);im.alt='';a.appendChild(im);hd.appendChild(a)}
  hd.appendChild(el('h2','',it.n));w.appendChild(hd);
  const p=el('div','pills');
  p.appendChild(el('span','pill',kind(it.k)));
  if(it.t)p.appendChild(el('span','pill',fmtT(it.t)));
  if(it.status==='req')p.appendChild(el('span','pill bad','مطلوب جدولته'));
  else p.appendChild(el('span','pill '+(done?'ok':'on'),done?'نزل':'متجدول'));
  if(!past(it))p.appendChild(el('span','pill',leftTxt(it)));
  if(manual)p.appendChild(el('span','pill off','إنت اللي ضفته'));
  conflicts(it).forEach(c=>p.appendChild(el('span','pill red',c)));
  if(it.outfitOk&&sameOutfit(it))p.appendChild(el('span','pill off','تكرار الطقم مقصود'));
  w.appendChild(p);
  const patch=async(ch,msgEl)=>{try{const cur=Object.assign(strip(it),ch);Object.keys(cur).forEach(k=>cur[k]===undefined&&delete cur[k]);await saveDoc(it.id,cur);merge();counts();drawGoals();drawAlerts();drawMain();drawCard()}catch(e){if(msgEl)msgEl.textContent='متحفظش. جرّب تاني.'}};
  const rp=!done&&outfitRep(it);
  if(rp){const wb=el('div','warnbox');wb.appendChild(ico('ti-shirt'));wb.appendChild(el('span','',`نفس طقم «${rp.n}» اللي نازل قبله (${dLab(rp)}). بدّل ترتيبه مع ريل بطقم تاني، أو علّم إنه مقصود.`));
    const okb=el('button','mini','مقصود');okb.onclick=()=>patch({outfitOk:true});wb.appendChild(okb);w.appendChild(wb)}
  if(it.k==='reel'){const os=el('div');os.appendChild(el('p','lab','الطقم'));const row=el('div','orow'),oi=el('input');oi.type='text';oi.value=it.outfit||'';oi.placeholder='اكتب اسم الطقم';oi.setAttribute('list','outfits');oi.setAttribute('aria-label','الطقم');
    const ob=el('button','mini','احفظ'),om=el('span','note');ob.onclick=()=>{const v=oi.value.trim();if(v===(it.outfit||''))return;patch({outfit:v||undefined,outfitOk:undefined},om)};
    row.appendChild(oi);row.appendChild(ob);os.appendChild(row);os.appendChild(om);w.appendChild(os)}
  const sec=(lab,val)=>{const s=el('div');s.appendChild(el('p','lab',lab));s.appendChild(el('p','val',val));w.appendChild(s)};
  if(it.title)sec('عنوان النشر',it.title);
  if(it.kw)sec('المطلوب من المتابع',it.kw);
  if(it.goals&&it.goals.length)sec('بيخدم',it.goals.join('، '));
  const cs=el('div'),cr=el('div','caprow');cr.appendChild(el('p','lab','الكابشن'));
  if(it.cap){const cp=el('button','mini','انسخ');cp.onclick=()=>{navigator.clipboard.writeText(it.cap).then(()=>cp.textContent='اتنسخ',()=>cp.textContent='حدّد النص وانسخه')};cr.appendChild(cp)}
  cs.appendChild(cr);cs.appendChild(el('p','capbox'+(it.cap?'':' none'),it.cap||'الكابشن مش متسجل لسه.'));w.appendChild(cs);
  const ps=el('div'),pl=el('div','plats');ps.appendChild(el('p','lab','المنصات'));
  const LB={sch:['on','متجدول'],pub:['ok','نزل'],miss:['bad','مش متجدول'],na:['off','مش مطلوب'],unk:['off','مش متسجل'],req:['bad','مطلوب']};
  let total=0;
  ORDER.forEach(k=>{let s=stOf(it,k);if(it.status==='req'&&s!=='na')s='req';
    const row=el('div','plat '+(s==='miss'||s==='req'?'miss':s==='na'?'na':''));
    row.appendChild(ico(s==='miss'?'ti-alert-triangle':PL[k][0]));row.appendChild(el('span','nm',PL[k][1]));
    const st=(it.stats||{})[k];if(st&&typeof st.v==='number'){total+=st.v;row.appendChild(el('span','stat',fmtN(st.v)+' مشاهدة'))}
    row.appendChild(el('span','pill '+(LB[s]||LB.unk)[0],(LB[s]||LB.unk)[1]));
    const u=safeUrl((it.links||{})[k]);if(u){const a=el('a','mini','افتح');a.href=u;a.target='_blank';a.rel='noopener';row.appendChild(a)}
    pl.appendChild(row)});
  ps.appendChild(pl);
  if(done)ps.appendChild(el('p','note',total?`إجمالي المشاهدات: ${fmtN(total)}`:'أرقام المشاهدات لسه متسحبتش.'));
  w.appendChild(ps);
  const d=safeUrl(it.drive),n=safeUrl(it.notion);
  if(d||n){const l=el('div','links');
    if(d){const a=el('a');a.href=d;a.target='_blank';a.rel='noopener';a.appendChild(ico('ti-folder'));a.appendChild(document.createTextNode('ملفات الدرايف'));l.appendChild(a)}
    if(n){const a=el('a');a.href=n;a.target='_blank';a.rel='noopener';a.appendChild(ico('ti-file-text'));a.appendChild(document.createTextNode('الاسكريبت'));l.appendChild(a)}
    w.appendChild(l)}
  const nb=el('div','notebox');nb.appendChild(el('p','lab','ملاحظة لكلود'));
  const ta=el('textarea');ta.rows=2;ta.id='note_'+it.id;ta.placeholder='غيّر الميعاد لـ 9 م';ta.value=it.note||'';ta.setAttribute('aria-label','ملاحظة لكلود');nb.appendChild(ta);
  const rb=el('div','rowbtns'),sv=el('button','mini','احفظ الملاحظة'),msg=el('span','note');rb.appendChild(sv);
  sv.onclick=async()=>{const v=ta.value.trim();if(v===(it.note||''))return;sv.disabled=true;
    try{const cur=strip(it);cur.note=v;cur.noteAt=new Date().toISOString();await saveDoc(it.id,cur);it.note=v;msg.textContent='اتحفظت.'}
    catch(e){msg.textContent='الملاحظة متحفظتش. جرّب تاني.'}sv.disabled=false};
  if(manual){const ed=el('button','mini','عدّل');ed.onclick=()=>form(dayOf(it),it);rb.appendChild(ed);
    const del=el('button','mini','امسح');let armed=false;del.onclick=async()=>{if(!armed){armed=true;del.textContent='متأكد؟ دوس تاني';return}
      try{await delDoc(it.id)}catch(e){msg.textContent='متمسحش. جرّب تاني.'}};rb.appendChild(del)}
  rb.appendChild(msg);nb.appendChild(rb);w.appendChild(nb);
  return w;
}

function head(d){const[y,mo]=ym.split('-').map(Number),h=el('div','chead'),b=el('div','big');b.appendChild(el('b','',d));b.appendChild(el('span','',MON[mo-1]));h.appendChild(b);
  const t=el('div');t.appendChild(el('p','',DOW[new Date(Date.UTC(y,mo-1,d)).getUTCDay()]));h.appendChild(t);return h}
function navRow(d){const n=el('div','nav'),pv=el('button','','السابق'),nx=el('button','','التالي');pv.id='pv';nx.id='nx';
  const cur=`${ym}-${pad(d)}`,days=[...new Set(sorted().map(x=>x.date))];
  const go=s=>{if(s){ym=s.slice(0,7);pick(+s.slice(8),true)}};
  pv.onclick=()=>go(days.filter(x=>x<cur).pop());nx.onclick=()=>go(days.find(x=>x>cur));
  n.appendChild(pv);n.appendChild(nx);return n}
function flash(){const c=$('card');c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop')}
function toCard(){if(window.innerWidth<=960)$('card').scrollIntoView({behavior:'smooth',block:'nearest'})}

function drawCard(){
  const d=sel,card=$('card'),list=ofDay(d);card.innerHTML='';card.appendChild(head(d));
  if(!list.length){const cur=`${ym}-${pad(d)}`,nxt=sorted().find(x=>x.date>cur);
    card.appendChild(el('p','empty','مفيش حاجة متجدولة في اليوم ده.'+(nxt?` أقرب حاجة بعده يوم ${dayOf(nxt)} ${MON[+nxt.date.slice(5,7)-1]}.`:'')))}
  list.forEach(it=>card.appendChild(itemBlock(it)));
  const a=el('button','btn ghost','ضيف محتوى في اليوم ده');a.onclick=()=>form(d);card.appendChild(a);
  card.appendChild(navRow(d));
}
function pick(d,scroll){sel=d;formOpen=false;counts();drawGoals();drawAlerts();drawMain();drawCard();flash();if(scroll)toCard()}

function form(d,edit){
  sel=d;formOpen=true;drawMain();
  const card=$('card');card.innerHTML='';card.appendChild(head(d));
  const f=el('form','form');f.noValidate=true;
  const lab=(txt,node)=>{const l=el('label','',txt);l.appendChild(node);return l};
  const inp=(type,id,val)=>{const i=el('input');i.type=type;i.id=id;if(val!=null)i.value=val;return i};
  const fN=inp('text','fN',edit?edit.n:'');fN.placeholder='لو الدعم اتكسر';f.appendChild(lab('العنوان',fN));
  const two=el('div','two'),fK=el('select');fK.id='fK';[['reel','ريل'],['post','بوست']].forEach(([v,t])=>{const o=el('option','',t);o.value=v;fK.appendChild(o)});if(edit)fK.value=edit.k;
  const fW=el('select');fW.id='fW';[['req','كلود يجدوله'],['sch','أنا جدولته بنفسي']].forEach(([v,t])=>{const o=el('option','',t);o.value=v;fW.appendChild(o)});if(edit)fW.value=edit.status==='req'?'req':'sch';
  two.appendChild(lab('النوع',fK));two.appendChild(lab('مين هيجدول',fW));f.appendChild(two);
  const two2=el('div','two');const fD=inp('date','fD',edit?edit.date:`${ym}-${pad(d)}`),fT=inp('time','fT',edit?edit.t:'22:00');
  two2.appendChild(lab('اليوم',fD));two2.appendChild(lab('الساعة',fT));f.appendChild(two2);
  const mk=(title,list,prefix,on)=>{const w=el('div');w.appendChild(el('p','lab',title));const c=el('div','checks');
    list.forEach(([v,t],i)=>{const l=el('label'),x=inp('checkbox',prefix+i);x.value=v;x.checked=on(v);l.appendChild(x);l.appendChild(document.createTextNode(t));c.appendChild(l)});w.appendChild(c);f.appendChild(w);return c};
  const cP=mk('المنصات',ORDER.map(k=>[k,PL[k][1]]),'fP',v=>edit?((edit.pl||{})[v]||'na')!=='na':true);
  const cG=mk('بيخدم',GOALS.map(g=>[g,g]),'fG',v=>edit?(edit.goals||[]).includes(v):false);
  const fO=inp('text','fO',edit?(edit.outfit||''):'');fO.placeholder='بلوفر غامق بخطين';fO.setAttribute('list','outfits');const lO=lab('الطقم (للريلز)',fO);f.appendChild(lO);
  const syncO=()=>{lO.hidden=fK.value!=='reel'};fK.onchange=syncO;syncO();
  const fC=el('textarea');fC.id='fC';fC.rows=3;fC.placeholder='اكتب الكابشن هنا';if(edit)fC.value=edit.cap||'';f.appendChild(lab('الكابشن',fC));
  const err=el('p','err');err.id='fE';err.setAttribute('role','alert');f.appendChild(err);
  const nav=el('div','nav'),ok=el('button','',edit?'احفظ التعديل':'ضيف للجدول');ok.type='submit';const x=el('button','btn ghost','إلغاء');x.type='button';
  nav.appendChild(ok);nav.appendChild(x);f.appendChild(nav);card.appendChild(f);flash();
  fN.oninput=()=>{err.textContent=''};
  x.onclick=()=>pick(d,false);
  f.onsubmit=async e=>{e.preventDefault();
    const n=fN.value.trim(),t=fT.value,date=fD.value,pls=[...cP.querySelectorAll('input:checked')].map(i=>i.value);
    if(!n){err.textContent='اكتب عنوان الأول.';fN.focus();return}
    if(!date){err.textContent='اختار اليوم.';return}
    if(!t){err.textContent='اختار الساعة.';return}
    if(!pls.length){err.textContent='اختار منصة واحدة على الأقل.';return}
    if(!authed){err.textContent='الحفظ مش متاح دلوقتي. اعمل تحديث للصفحة وادخل تاني.';return}
    const st=fW.value,pl={};ORDER.forEach(k=>{pl[k]=pls.includes(k)?'sch':'na'});
    let doc={date,t,at:cairoToUtc(date,t),k:fK.value,n,cap:fC.value.trim(),goals:[...cG.querySelectorAll('input:checked')].map(i=>i.value),pl,status:st,by:'samih',note:edit?(edit.note||''):'',savedAt:new Date().toISOString()};
    if(edit)doc=Object.assign(strip(edit),doc);if(doc.k==='reel'&&fO.value.trim())doc.outfit=fO.value.trim();else delete doc.outfit;
    const id=edit?edit.id:'m'+Date.now().toString(36);
    ok.disabled=true;
    try{await saveDoc(id,doc);merge();ym=date.slice(0,7);pick(+date.slice(8),true)}
    catch(e2){ok.disabled=false;err.textContent='متحفظش. جرّب تاني.'}};
  toCard();fN.focus();
}

function tick(){
  const it=upcoming(),t=$('nextTtl');t.innerHTML='';
  if(!it){t.appendChild(el('span','','مفيش محتوى جاي متجدول'));$('count').innerHTML='';return}
  const l=left(it),mo=+it.date.slice(5,7),y=+it.date.slice(0,4);
  t.appendChild(el('span','',it.n));t.appendChild(el('small','',`${DOW[new Date(Date.UTC(y,mo-1,dayOf(it))).getUTCDay()]} ${dayOf(it)} ${MON[mo-1]} · ${fmtT(it.t)} · ${kind(it.k)}`));
  $('count').innerHTML=[['d','يوم'],['h','ساعة'],['m','دقيقة'],['s','ثانية']].map(([k,n])=>`<div><b>${pad(l[k])}</b><i>${n}</i></div>`).join('');
}

function redraw(card){
  counts();drawGoals();drawAlerts();drawMain();drawResults();
  const a=document.activeElement,busy=formOpen||(a&&$('card').contains(a)&&/TEXTAREA|INPUT|SELECT/.test(a.tagName));
  if(card&&!busy&&sel)drawCard();
}
function foot(){$('foot').textContent=dbState==='on'?'متصل: اللي تضيفه أو تكتبه هنا بيتحفظ وبيوصل لكلود.':dbState==='off'?'العرض شغال، بس الحفظ مش متاح دلوقتي.':'بحمّل البيانات.'}

document.querySelectorAll('.filters button').forEach(b=>b.onclick=()=>{filter=b.dataset.f;document.querySelectorAll('.filters button').forEach(x=>x.setAttribute('aria-pressed',x===b));redraw(false)});
document.querySelectorAll('.views button').forEach(b=>b.onclick=()=>{view=b.dataset.v;drawMain()});
$('q').oninput=e=>{query=e.target.value.trim();redraw(false)};
$('next').onclick=()=>{const it=upcoming();if(it){ym=it.date.slice(0,7);pick(dayOf(it),true)}};
$('addTop').onclick=()=>form(sel||1);
const shift=n=>{let[y,m]=ym.split('-').map(Number);m+=n;if(m<1){m=12;y--}if(m>12){m=1;y++}ym=`${y}-${pad(m)}`;const t=todayStr();pick(t.startsWith(ym)?+t.slice(8):1,false)};
$('mPrev').onclick=()=>shift(-1);$('mNext').onclick=()=>shift(1);
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowLeft'&&$('nx'))$('nx').click();if(e.key==='ArrowRight'&&$('pv'))$('pv').click()});

const SB_URL='https://xmnqwcevqahtoixvcdya.supabase.co',SB_KEY='sb_publishable_vF2_0SLGBBIWSrljzwfEwg_xKEu8b9l';
const sb=window.supabase.createClient(SB_URL,SB_KEY);
const show=on=>{$('app').hidden=!on;$('gate').hidden=on};
const gmsg=t=>{$('gErr').textContent=t||''};
async function load(){
  const{data,error}=await sb.from('whales_content').select('id,data');
  if(error){dbState='off';foot();if(!started){show(false);gmsg('البيانات محملتش. جرّب تاني بعد شوية.')}return}
  if(!data.length){authed=false;show(false);gmsg('الحساب ده مالوش صلاحية على الصفحة.');await sb.auth.signOut();return}
  authed=true;dbState='on';
  const meta=data.find(r=>r.id==='_meta');news=(meta&&meta.data&&meta.data.news)||[];
  base=data.filter(r=>r.id!=='_meta').map(r=>Object.assign({id:r.id},r.data));merge();show(true);foot();
  if(!started){started=true;const it=upcoming();if(it)ym=it.date.slice(0,7);pick(it?dayOf(it):+todayStr().slice(8),false);tick();setInterval(tick,1000)}
  else redraw(true);
}
sb.auth.onAuthStateChange((ev,session)=>{if(session){if(!authed)setTimeout(load,0)}else{authed=false;started=started;show(false)}});
sb.auth.getSession().then(({data})=>{if(!data.session)show(false)});
$('gGoogle').onclick=async()=>{gmsg('');const{error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)gmsg('الدخول بجوجل مش متاح دلوقتي.')};
$('gForm').onsubmit=async e=>{e.preventDefault();gmsg('');const email=$('gEmail').value.trim(),password=$('gPass').value;
  if(!email||!password){gmsg('اكتب الإيميل وكلمة السر.');return}
  $('gBtn').disabled=true;const{error}=await sb.auth.signInWithPassword({email,password});$('gBtn').disabled=false;
  if(error)gmsg('الإيميل أو كلمة السر مش صح.')};
$('out').onclick=()=>sb.auth.signOut().then(()=>location.reload());
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&authed)load()});
setInterval(()=>{if(authed&&!document.hidden)load()},60000);
