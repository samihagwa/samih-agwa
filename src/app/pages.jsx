import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, IconButton, TextArea, TextField, Select, Switch } from '@radix-ui/themes';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, ArrowSquareOut, Check, CheckCircle, Copy, MagnifyingGlass, PaperPlaneTilt, PencilSimple, Plus, WarningCircle, XCircle } from '@phosphor-icons/react';
import { call, warm } from './api.js';
import { CHANNEL, CLIENTS, FILTERS, PATH, STAGE, ago, clock, country, day, explain, has, heat, needs, num, plural, rank as weight, since, stamp } from './util.js';
import { useApp } from './ctx.js';
import { LINES } from './Metro.jsx';
import { Msgs, useChat } from './Panel.jsx';

/* ---------- دور سميح: قرار قرار ---------- */
const KIND = { complaint: ['شكوى', 'k-red'], money: ['فلوس', 'k-ink'], leaving: ['عميل بيسيبنا', 'k-ink'], stuck: ['عميل واقف', 'k-orange'], objection: ['اعتراض من التيم', 'k-violet'], big: ['عميل كبير', 'k-navy'], reply: ['سؤال من غير رد معتمد', 'k-yellow'], price: ['سعر', 'k-blue'], partner: ['شراكة', 'k-blue'], info: ['للعلم', 'k-blue'] };
export function Deck({ data, openPerson, openAgency }) {
  const { act } = useApp(), L = data.decisions || [], [skip, setSkip] = useState([]), busy = false, Q = [...L.filter((d) => !skip.includes(d.id)), ...L.filter((d) => skip.includes(d.id))], d = Q[0], [txt, setTxt] = useState('');
  useEffect(() => setTxt(d?.draft || ''), [d?.id]);
  const go = (yes) => act('/decide', { id: d.id, yes, text: d.kind === 'reply' ? txt : '' }, yes ? 'تمام، القرار اتنفذ' : ['reply', 'stuck', 'price'].includes(d.kind) ? 'هيرجعلك بكرة' : 'تمام، اتسجل', (x) => ({ ...x, decisions: x.decisions.filter((y) => y.id !== d.id) }));
  const person = d?.contact && data.contacts.find((p) => p.id === d.contact), acc = d?.uid && Object.entries(data.agency || {}).flatMap(([stage, x]) => (x.top || []).filter((a) => a.uid === d.uid).map((a) => ({ ...a, stage })))[0], wait = data.contacts.filter((p) => has(p, 'reply')).length, done = data.tasks.filter((t) => t.status === 'done').length;
  if (!d) return <div className="page"><header><h1>مفيش حاجة مستنية قرارك.</h1><p>{wait ? plural(wait, CLIENTS) + (wait === 1 ? ' مستني رد من التيم، ومرزوق متابعه.' : ' مستنيين رد من التيم، ومرزوق متابعهم.') : 'كل العملاء اترد عليهم.'} {done ? 'النهارده اتقفل ' + plural(done, ['تاسك واحد', 'تاسكين', 'تاسكات', 'تاسك']) + '.' : ''}</p></header></div>;
  const [label, cls] = KIND[d.kind] || KIND.info;
  return (
    <div className="deck">
      <AnimatePresence mode="popLayout">
        <motion.section key={d.id} className={'card ' + cls} initial={{ y: 60, opacity: 0, rotate: 1.5 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ x: 500, opacity: 0, rotate: -6 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
          <div className="ct"><span>{label}</span><span>{L.length > 1 ? 'فاضل ' + plural(L.length, ['قرار', 'قرارين', 'قرارات', 'قرار']) : 'آخر قرار'}</span></div>
          <h1 dir="auto">{d.title}</h1><p className="cb" dir="auto">{d.body}</p>
          {d.kind === 'reply' && <form id="rf" onSubmit={(e) => { e.preventDefault(); go(true); }}><label htmlFor="rep">الرد اللي التيم هيمشي عليه</label><TextArea id="rep" size="3" rows={4} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="اكتب الرد زي ما بتقوله لعميل" /></form>}
          <div className="cacts">
            <button className="yes" disabled={busy || (d.kind === 'reply' && txt.trim().length < 5)} onClick={() => go(true)}>{d.yes || 'موافق'}</button><button className="no" disabled={busy} onClick={() => go(false)}>{d.no || 'لأ'}</button>
            {person && <button className="see" onClick={() => openPerson(person)}>افتح المحادثة</button>}{!person && acc && <button className="see" onClick={() => openAgency(acc)}>افتح بياناته</button>}{L.length > 1 && <button className="see" onClick={() => setSkip([...skip.filter((x) => x !== d.id), d.id])}>اللي بعده</button>}
          </div>
        </motion.section>
      </AnimatePresence>
      {Q.length > 1 && <ol className="next">{Q.slice(1, 5).map((x) => <li key={x.id} className={(KIND[x.kind] || KIND.info)[1]}><b>{(KIND[x.kind] || KIND.info)[0]}</b><span dir="auto">{x.title}</span></li>)}</ol>}
    </div>
  );
}

/* ---------- كل العملاء ---------- */
export function Clients({ data, openPerson, openAgency }) {
  const { me, name, team } = useApp(), [src, setSrc] = useState('chat'), [q, setQ] = useState(''), [f, setF] = useState(null), [h, setH] = useState(null), [who, setWho] = useState('all'), [ch, setCh] = useState('all'), [st, setSt] = useState('all'), [n, setN] = useState(50), owner = me.role === 'owner', s = q.trim().toLowerCase();
  useEffect(() => setN(50), [src, q, f, h, who, ch, st]);
  const list = useMemo(() => data.contacts.filter((p) => (!f || has(p, f)) && (!h || heat(p.heat)[1] === h) && (who === 'all' || (who === 'none' ? !p.owner : p.owner === who)) && (ch === 'all' || p.ch === ch) && (st === 'all' || p.stage === st) && (!s || p.name.toLowerCase().includes(s) || String(p.acc || '').includes(s) || String(p.why || '').toLowerCase().includes(s))).sort(f === 'step' || f === 'follow' ? (a, b) => weight(b) - weight(a) : f === 'reply' ? (a, b) => Date.parse(a.in) - Date.parse(b.in) : () => 0), [data, f, h, who, ch, st, s]);
  const ag = useMemo(() => (owner && data.agency ? Object.entries(data.agency).flatMap(([stage, x]) => x.top.map((a) => ({ ...a, stage }))) : []).sort((a, b) => b.usd - a.usd), [data, owner]), al = ag.filter((a) => (st === 'all' || a.stage === st) && (!s || String(a.acc || '').includes(s) || String(a.name || '').toLowerCase().includes(s))), sales = team.filter((m) => m.role === 'sales');
  return (
    <div className="page wide clients">
      <header><h1>{src === 'chat' ? plural(list.length, CLIENTS) + (f ? ' ' + FILTERS.find((x) => x.id === f)[list.length > 2 ? 'many' : 'label'] : ' في المحادثات') : plural(al.length, CLIENTS) + ' تحت الوكالة'}</h1><p>{src === 'chat' ? 'كل عميل بمحادثته ورقم حسابه والمطلوب معاه.' : 'من إكسنس مباشرة، بآخر تداول وعمولة كل واحد.'}</p></header>
      <div className="tools">
        {owner && <div className="sw" role="group" aria-label="مصدر العملاء"><button className={src === 'chat' ? 'on' : ''} aria-pressed={src === 'chat'} onClick={() => { setSrc('chat'); setSt('all'); }}>المحادثات</button><button className={src === 'agency' ? 'on' : ''} aria-pressed={src === 'agency'} onClick={() => { setSrc('agency'); setSt('all'); }}>الوكالة</button></div>}
        <TextField.Root size="3" className="grow" value={q} onChange={(e) => setQ(e.target.value)} placeholder="الاسم أو رقم الحساب" aria-label="دوّر على عميل"><TextField.Slot><MagnifyingGlass size={18} /></TextField.Slot></TextField.Root>
        <Pick label="المحطة" value={st} set={setSt} opts={[['all', 'كل المحطات'], ...Object.entries(STAGE).filter(([k]) => (src === 'agency' ? ['registered', 'deposit', 'trading', 'asleep', 'left'].includes(k) : k !== 'left'))]} />
        {src === 'chat' && <Pick label="القناة" value={ch} set={setCh} opts={[['all', 'كل القنوات'], ['ms', 'ماسنجر'], ['ig', 'إنستجرام'], ['wa', 'واتساب']]} />}
        {src === 'chat' && me.role !== 'sales' && <Pick label="مع مين" value={who} set={setWho} opts={[['all', 'كل السيلز'], ...sales.map((m) => [m.id, m.name]), ['none', 'من غير حد']]} />}
      </div>
      {src === 'chat' && <div className="chips">{FILTERS.map((x) => <button key={x.id} className={f === x.id ? 'on' : ''} aria-pressed={f === x.id} onClick={() => setF(f === x.id ? null : x.id)}>{x.label} <b>{data.contacts.filter((p) => has(p, x.id)).length}</b></button>)}<i />{[['h3', 'سخن'], ['h2', 'دافي'], ['h1', 'بارد']].map(([k, t]) => <button key={k} className={k + (h && h !== k ? ' dimh' : '')} aria-pressed={h === k} onClick={() => setH(h === k ? null : k)}>{t}</button>)}</div>}
      <div className="tbl">
        {src === 'chat' ? list.slice(0, n).map((p) => (
          <div key={p.id} className="cl" onPointerEnter={() => warm(p.id)}>
            <button className="cm" onClick={() => openPerson(p)}><span className={'av' + (has(p, 'reply') ? ' hot' : '')}>{p.name.trim()[0]}</span><span className="rt"><b><bdi>{p.name}</bdi></b><span className="cut" dir="auto">{p.why}</span></span></button>
            <span className="c1"><i style={{ background: LINES[p.path] || '#11141b' }} title={PATH[p.path]} />{STAGE[p.stage]}</span>
            <span className={'heat ' + heat(p.heat)[1]}>{heat(p.heat)[0]} {p.heat}</span>
            <span className="c2">{p.acc ? <span dir="ltr">{p.acc}</span> : <em>{needs(p)}</em>}</span>
            <span className="c3">{p.owner && me.role !== 'sales' ? name(p.owner) : CHANNEL[p.ch]}</span>
            <span className={'w' + (has(p, 'reply') ? ' hot' : '')}>{has(p, 'reply') ? 'مستني ' + ago(p.in) : p.at ? since(p.at) : ''}</span>
            {p.url ? <a className="go" href={p.url} target="_blank" rel="noreferrer noopener" aria-label={'افتح شات ' + p.name}><ArrowSquareOut size={20} /></a> : <span />}
          </div>)) : al.slice(0, n).map((a) => (
          <button key={a.uid} className="cl ag" onClick={() => openAgency(a)}>
            <span className="cm"><span className="rt"><b dir="ltr">{a.acc || 'من غير حساب'}{a.more ? ' +' + a.more : ''}</b><span>{a.name ? <bdi>{a.name}</bdi> : country(a.country)}</span></span></span>
            <span className="c1"><i style={{ background: a.stage === 'left' ? '#c22a1c' : a.stage === 'asleep' ? '#6b7180' : '#00418b' }} />{STAGE[a.stage]}</span><span className="c2">سجل {day(a.reg)}</span><span className="c3">{a.last ? 'آخر تداول ' + day(a.last) : 'ما اتداولش'}</span><span className="usd" dir="ltr">${num(Math.round(a.usd))}</span>
          </button>))}
        {(src === 'chat' ? list : al).length > n && <button className="morebtn" onClick={() => setN(n + 100)}>اعرض كمان</button>}
        {!(src === 'chat' ? list : al).length && <p className="empty">مفيش حد بالمواصفات دي.</p>}
      </div>
    </div>
  );
}
function Pick({ label, value, set, opts }) { return <Select.Root size="3" value={value} onValueChange={set} dir="rtl"><Select.Trigger aria-label={label} /><Select.Content position="popper">{opts.map(([v, t]) => <Select.Item key={v} value={v}>{t}</Select.Item>)}</Select.Content></Select.Root>; }

/* ---------- يوم السيلز ---------- */
function Stop({ t, p, on, toggle }) {
  const { act, toast } = useApp(), s = useChat(on && p ? p.id : null), c = s.c, [proof, setProof] = useState(null), ok = t.status === 'done', late = !ok && Date.parse(t.due) < Date.now();
  return (
    <li className={(on ? 'on' : '') + (ok ? ' ok' : '')} style={{ '--c': p ? LINES[p.path] || '#00418b' : '#11141b' }}>
      <button className="st" onClick={toggle} aria-expanded={on}><span className="k">{ok && <Check size={18} weight="bold" />}</span><span className="tt"><b>{p ? <bdi>{p.name}</bdi> : t.title}</b><span>{ok ? t.proof : p ? t.title : 'تاسك من ' + (t.by === 'samih' ? 'سميح' : 'الإدارة')}</span></span>{!ok && <span className={'w' + (late ? ' hot' : '')}>{t.status === 'claimed' ? 'مستني يظهر في الشات' : late ? 'متأخر ' + ago(t.due) : 'الساعة ' + clock(t.due)}</span>}</button>
      <AnimatePresence initial={false}>{on && !ok && (
        <motion.div className="open" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
          <div className={'in' + (p ? '' : ' one')}>
            {p && (c ? <Msgs list={c.msgs.slice(-4)} /> : <p className="empty">{s.error || 'بفتح المحادثة…'}</p>)}
            <div className="sug">{c?.reply && <><b>الرد المقترح</b><p dir="auto" className="pre">{c.reply}</p></>}
              {proof === null ? <div className="acts">
                {p?.url && <Button size="3" highContrast asChild><a href={p.url} target="_blank" rel="noreferrer noopener" onClick={() => { if (c?.reply) navigator.clipboard?.writeText(c.reply).then(() => toast('الرد اتنسخ. الزقيه في الشات.'), () => {}); }}><ArrowSquareOut size={18} weight="bold" />{c?.reply ? 'انسخي الرد وافتحي الشات' : 'افتحي الشات'}</a></Button>}
                {p && t.status !== 'claimed' && <Button size="3" variant="soft" onClick={() => act('/task', { id: t.id, act: 'claim' }, 'تمام. هتتقفل لما الرد يظهر في الشات.', (x) => ({ ...x, tasks: x.tasks.map((y) => (y.id === t.id ? { ...y, status: 'claimed' } : y)) }))}>رديت عليه</Button>}
                {!p && <Button size="3" highContrast onClick={() => setProof('')}>خلصته</Button>}
                <Button size="3" variant="soft" onClick={() => act('/task', { id: t.id, act: 'later' }, 'هيفكرك بعد ساعة', (x) => ({ ...x, tasks: x.tasks.map((y) => (y.id === t.id ? { ...y, due: new Date(Date.now() + 36e5).toISOString() } : y)) }))}>بعد ساعة</Button></div>
                : <form onSubmit={(e) => { e.preventDefault(); act('/task', { id: t.id, act: 'close', proof }, 'التاسك اتقفل'); }}><label htmlFor={'pf' + t.id}>عملتي إيه فيه؟</label><TextArea id={'pf' + t.id} size="3" rows={2} value={proof} onChange={(e) => setProof(e.target.value)} /><div className="acts"><Button size="3" highContrast type="submit">اقفل التاسك</Button></div></form>}
            </div>
          </div>
        </motion.div>)}</AnimatePresence>
    </li>
  );
}
export function Day({ data }) {
  const rank = (t) => (t.kind === 'reply' ? 1000 : t.kind === 'manual' ? 500 : 0) + (data.contacts.find((c) => c.id === t.contact)?.heat || 50), open = data.tasks.filter((t) => t.status !== 'done').sort((a, b) => rank(b) - rank(a)), done = data.tasks.filter((t) => t.status === 'done').slice(0, 6), L = [...done, ...open], [cur, setCur] = useState(undefined), now = cur === undefined ? open[0]?.id : cur, asks = data.asks.filter((a) => a.status === 'open');
  return (
    <div className="page day">
      <header><h1>{open.length ? 'قدامك ' + plural(open.length, ['محطة واحدة', 'محطتين', 'محطات', 'محطة']) + ' النهارده' : 'خلصتي خط النهارده'}</h1><p>اللي مستني رد الأول، وبعده اللي ناقصه خطوة واحدة ويسجل. كل محطة بتتقفل لما ردك يظهر في الشات.</p></header>
      {asks.map((a) => <Answer key={a.id} a={a} />)}
      {L.length ? <ol className="line">{L.map((t) => <Stop key={t.id} t={t} p={data.contacts.find((c) => c.id === t.contact)} on={now === t.id} toggle={() => setCur(now === t.id ? null : t.id)} />)}</ol> : <p className="empty">أول ما عميل يستنى رد هيظهر هنا.</p>}
    </div>
  );
}
function Answer({ a }) { const { act } = useApp(), [t, setT] = useState(''); return <form className="answer" onSubmit={(e) => { e.preventDefault(); act('/answer', { id: a.id, text: t }, 'ردك وصل لمرزوق'); }}><div><b>مرزوق بيسألك، {since(a.at)}</b><p dir="auto">{a.q}</p></div><TextArea size="3" rows={2} aria-label="ردك على السؤال" value={t} onChange={(e) => setT(e.target.value)} placeholder="اكتبي ردك" /><Button size="3" highContrast type="submit">ابعتي الرد</Button></form>; }

/* ---------- الجروب ---------- */
const ICON = { good: CheckCircle, half: WarningCircle, bad: XCircle };
const ASK = { open: ['مستني الرد', 'wait'], answered: ['رد، ومستني المراجعة', 'wait'], escalated: ['اتصعد', 'up'], closed: ['اتقفل', 'ok'] };
export function Group({ data }) {
  const { me, name, team, act } = useApp(), [q, setQ] = useState(''), [t, setT] = useState(''), [who, setWho] = useState(''), sales = me.role === 'sales', live = data.state.telegram, plans = data.state.plans || [], people = team.filter((m) => m.role !== 'owner' && m.active), tasks = data.tasks.filter((x) => x.kind === 'manual' && x.status !== 'done'), box = useRef(null), count = data.group.length;
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [count]);
  return (
    <div className="page group">
      <header><h1>كلام مرزوق مع التيم</h1><p>{live ? 'نفس كلام جروب التليجرام، لحظة بلحظة.' : data.state.hand ? 'الكلام المستني بينزل الجروب مع مراجعة كل ساعة لحد ما البوت يتربط.' : 'البوت لسه مش مربوط بالجروب. الكلام هنا متسجل من متابعة مرزوق.'}</p></header>
      <div className="gcols">
        <div className="thread"><div className="tbox" ref={box} tabIndex={0} role="log" aria-label="كلام الجروب">
          {data.group.map((m) => { const mz = m.who === 'marzouq'; return <div key={m.id} className={'g ' + (mz ? 'mz' : 'em')}><b>{mz ? 'مرزوق' : name(m.who) || String(m.who).replace('tg:', '')}{' '}<em>{stamp(m.at)}{m.state === 'queued' ? '، مستنية تنزل الجروب' : m.state === 'failed' ? '، ما وصلتش الجروب' : ''}</em></b><p dir="auto" className="pre">{m.body}</p></div>; })}
          {!data.group.length && <p className="empty">لسه مفيش كلام متسجل.</p>}</div>
          {!sales && live && <form onSubmit={async (e) => { e.preventDefault(); if (await act('/say', { text: q }, 'نازلة في الجروب')) setQ(''); }}><TextField.Root size="3" aria-label="اكتب للتيم" value={q} onChange={(e) => setQ(e.target.value)} placeholder="اكتب للتيم باسم مرزوق"><TextField.Slot side="right"><IconButton size="2" highContrast type="submit" aria-label="ابعت"><ArrowUp size={16} weight="bold" /></IconButton></TextField.Slot></TextField.Root></form>}
        </div>
        <div className="openq">{!!plans.length && <><h2>متابعات النهارده</h2>{plans.map((p) => { const left = data.tasks.filter((x) => x.member === p.member && ['follow', 'confirm'].includes(x.kind) && x.status !== 'done').length, did = Math.max(0, p.total - left); return <div key={p.member} className="plan"><b>{sales ? 'خلصتي' : name(p.member)}</b><span className="meter" role="img" aria-label={did + ' من ' + p.total}><i style={{ width: (p.total ? (100 * did) / p.total : 0) + '%' }} /></span><span>{did} من {p.total}</span></div>; })}</>}<h2>أسئلة مرزوق</h2>
          {data.asks.slice(0, 12).map((a) => { const [l, k] = ASK[a.status] || ASK.open, I = a.verdict && ICON[a.verdict]; return <div key={a.id} className={'oq ' + k}><b>{sales ? '' : name(a.member) + '، '}{l} {a.status === 'open' ? since(a.at) : ''}</b><span dir="auto">{a.q}</span>{a.answer && <q dir="auto">{a.answer}</q>}{a.say && <span className="say2">{I && <span className={'vi ' + a.verdict}><I size={18} weight="fill" /></span>}{a.say}</span>}</div>; })}
          {!data.asks.length && <p className="empty">مفيش أسئلة مفتوحة.</p>}
          {!sales && <><h2>تاسكات منك للتيم</h2>{tasks.map((x) => <div key={x.id} className="oq wait"><b>{name(x.member)}، {Date.parse(x.due) < Date.now() ? 'متأخر ' + ago(x.due) : 'قبل ' + stamp(x.due)}</b><span dir="auto">{x.title}</span><button className="lnk" onClick={() => act('/task', { id: x.id, act: 'drop' }, 'التاسك اتلغى')}>إلغاء التاسك</button></div>)}
            <form className="newt" onSubmit={async (e) => { e.preventDefault(); if (await act('/task/new', { title: t, member: who || people[0]?.id }, 'التاسك اتسجل')) setT(''); }}><Pick label="لمين" value={who || people[0]?.id || ''} set={setWho} opts={people.map((m) => [m.id, m.name])} /><TextField.Root size="3" aria-label="التاسك" value={t} onChange={(e) => setT(e.target.value)} placeholder="اكتب التاسك" /><Button size="3" highContrast type="submit"><Plus size={18} weight="bold" />ضيف</Button></form></>}
        </div>
      </div>
    </div>
  );
}

/* ---------- التقييم ---------- */
const COL = ['#00418b', '#0079ad', '#7a2ff0', '#c9480f', '#ffc400'], PARTS = [['النتايج', 35], ['سرعة الرد', 20], ['جودة الرد', 20], ['المتابعة', 15], ['الشغل مع مرزوق', 10]];
export function Score({ data }) {
  const { me, name } = useApp(), L = data.scores || [], mine = me.role === 'sales', top = L.filter((s) => s.now.total !== null);
  return (
    <div className="page score">
      <header><h1>{top.length ? (mine ? 'درجتك الأسبوع ده ' + top[0].now.total : top.map((s) => name(s.id) + ' ' + s.now.total).join('، ')) : 'لسه بدري على درجة الأسبوع'}</h1><p>الأسبوع بيبدأ الأحد. الدرجة الكاملة بتطلع بعد 20 محادثة، وكل جزء بيظهر أول ما يبقى ليه أرقام تكفي.</p></header>
      {L.map((s) => { const n = s.now, b = s.before.total; return (
        <section key={s.id}>
          <div className="who"><h2>{name(s.id)}</h2>{n.total !== null ? <><strong>{n.total}</strong><span>{b === null ? 'أول أسبوع بدرجة' : n.total >= b ? 'زادت ' + (n.total - b) + ' عن الأسبوع اللي فات' : 'نزلت ' + (b - n.total) + ' عن الأسبوع اللي فات'}</span></> : <span>{n.chats < 20 ? plural(n.chats, ['محادثة واحدة', 'محادثتين', 'محادثات', 'محادثة']) + ' من 20' : 'ناقص أرقام في جزء أو أكتر'}</span>}</div>
          <div className="seg">{PARTS.map(([p, max], i) => <span key={p} className={n.parts[i] === null ? 'nil' : n.parts[i] / max < 0.3 ? 'low' : ''} style={{ flexBasis: max + '%', '--f': n.parts[i] === null ? '0%' : (n.parts[i] / max) * 100 + '%', '--k': COL[i] }} title={p}><b>{n.parts[i] === null ? '' : n.parts[i]}</b></span>)}</div>
          <ul className="keys">{PARTS.map(([p, max], i) => <li key={p}><i style={{ background: COL[i] }} />{p}<b>{n.parts[i] === null ? 'لسه' : n.parts[i] + ' من ' + max}</b></li>)}</ul>
          <p className="gf">{plural(n.chats, ['محادثة واحدة', 'محادثتين', 'محادثات', 'محادثة'])} الأسبوع ده، {n.confirmed ? plural(n.confirmed, ['تسجيل واحد مؤكد', 'تسجيلين مؤكدين', 'تسجيلات مؤكدة', 'تسجيل مؤكد']) + ' من إكسنس' : 'ولسه مفيش تسجيل مؤكد'}. {n.waits ? 'ردت خلال ساعة على ' + n.fast + ' من ' + n.waits + '.' : ''} {n.judged ? 'مرزوق راجع ' + plural(n.judged, ['رد واحد', 'ردين', 'ردود', 'رد']) + '.' : ''} {n.noshift && !mine ? 'الشيفت مش متحدد، فالسرعة محسوبة على اليوم كله.' : ''}</p>
        </section>); })}
    </div>
  );
}

/* ---------- بنك الردود ---------- */
function Reply({ r }) {
  const { me, act, toast } = useApp(), [ed, setEd] = useState(false), [t, setT] = useState(r.reply || ''), owner = me.role === 'owner', rate = r.used >= 5 ? Math.round((100 * r.won) / r.used) : null;
  return (
    <section><h2>{r.q}{' '}{!!r.asked && <em>اتسأل {plural(r.asked, ['مرة', 'مرتين', 'مرات', 'مرة'])}</em>}</h2>
      {ed ? <form onSubmit={async (e) => { e.preventDefault(); if (await act('/reply', { id: r.id, text: t }, 'الرد اتعتمد للتيم')) setEd(false); }}><TextArea size="3" rows={4} aria-label={'الرد على: ' + r.q} value={t} onChange={(e) => setT(e.target.value)} /><div className="acts"><Button size="3" highContrast type="submit">اعتمد الرد</Button><Button size="3" variant="soft" type="button" onClick={() => setEd(false)}>إلغاء</Button></div></form>
        : <div className="rep"><p dir="auto" className="pre">{r.reply}</p><div className="acts"><Button size="2" variant="soft" onClick={() => navigator.clipboard.writeText(r.reply).then(() => toast('الرد اتنسخ'), () => toast('النسخ مقفول في المتصفح'))}><Copy size={16} />انسخ</Button>{owner && <Button size="2" variant="soft" onClick={() => { setT(r.reply); setEd(true); }}><PencilSimple size={16} />عدّل</Button>}</div>
          <div className="res">{rate === null ? <span>{r.used ? 'اتبعت ' + plural(r.used, ['مرة', 'مرتين', 'مرات', 'مرة']) + '. النتيجة بتظهر بعد 5 مرات.' : 'لسه ما اتبعتش من يوم ما بدأنا نقيس.'}</span> : <><div className="bar"><i style={{ width: rate + '%' }} /><b>{rate}%</b></div><span>العميل كمّل الكلام بعده في {r.won} من {r.used}</span></>}</div></div>}
    </section>
  );
}
function Pending({ r }) { const { act } = useApp(), [t, setT] = useState(r.reply || ''); return <form className="newq" onSubmit={(e) => { e.preventDefault(); act('/reply', { id: r.id, text: t }, 'الرد اتعتمد للتيم'); }}><div><h2>{r.q}</h2><p>{r.asked ? 'سأل عنه ' + plural(r.asked, CLIENTS) : 'سؤال متوقع من العملاء'}</p></div><div className="nf"><TextArea size="3" rows={2} aria-label={'الرد على: ' + r.q} value={t} onChange={(e) => setT(e.target.value)} placeholder="اكتب الرد المعتمد" /><Button size="3" highContrast type="submit" disabled={t.trim().length < 5}>اعتمد</Button></div></form>; }
function NewQ() { const { act } = useApp(), [o, setO] = useState(false), [q, setQ] = useState(''), [t, setT] = useState(''); return o ? <form className="newq" onSubmit={async (e) => { e.preventDefault(); if (await act('/reply', { q, text: t }, 'السؤال والرد اتضافوا')) { setO(false); setQ(''); setT(''); } }}><TextField.Root size="3" aria-label="السؤال" value={q} onChange={(e) => setQ(e.target.value)} placeholder="السؤال زي ما العميل بيسأله" /><div className="nf"><TextArea size="3" rows={2} aria-label="الرد" value={t} onChange={(e) => setT(e.target.value)} placeholder="الرد" /><Button size="3" highContrast type="submit">ضيف</Button></div></form> : <Button size="3" variant="soft" onClick={() => setO(true)}><Plus size={18} weight="bold" />سؤال ورد جديد</Button>; }
export function Replies({ data }) {
  const { me } = useApp(), R = data.replies || [], P = R.filter((r) => r.status === 'pending'), A = R.filter((r) => r.status === 'approved'), owner = me.role === 'owner';
  return (
    <div className="page replies">
      <header><h1>{owner && P.length ? plural(P.length, ['سؤال واحد محتاج', 'سؤالين محتاجين', 'أسئلة محتاجة', 'سؤال محتاج']) + ' ردك' : 'الردود المعتمدة'}</h1><p>التيم ومرزوق بيمشوا على الردود المعتمدة بس. أي سؤال من غير رد بيستنى سميح.</p></header>
      {owner && P.map((r) => <Pending key={r.id} r={r} />)}
      {A.map((r) => <Reply key={r.id} r={r} />)}
      {owner && <NewQ />}
      <Nudges list={data.nudges || []} owner={owner} />
      {!owner && !!P.length && <section><h2>مستنية رد سميح</h2><ul className="wl">{P.map((r) => <li key={r.id}>{r.q}</li>)}</ul></section>}
    </div>
  );
}

const STEPS = ['confirm', 'request', 'kyc', 'steps', 'link', 'open', 'course', 'new'];
function Nudge({ x, owner }) {
  const { act } = useApp(), [t, setT] = useState(null);
  return <li><b>{['أول متابعة', 'تاني متابعة', 'تالت متابعة', 'رابع متابعة'][x.n]}</b>{t === null ? <p dir="auto" className="pre">{x.body}</p> : <form onSubmit={async (e) => { e.preventDefault(); const was = x.body; setT(null); if (t !== was) await act('/nudge', { stage: x.stage, n: x.n, body: t }, 'الرسالة اتحفظت', (d) => ({ ...d, nudges: d.nudges.map((y) => (y.stage === x.stage && y.n === x.n ? { ...y, body: t } : y)) })); }}><TextArea size="3" rows={3} aria-label="رسالة المتابعة" value={t} onChange={(e) => setT(e.target.value)} /><div className="acts"><Button size="2" highContrast type="submit">احفظ</Button><Button size="2" variant="soft" type="button" onClick={() => setT(null)}>إلغاء</Button></div></form>}{owner && t === null && <IconButton variant="soft" size="2" aria-label="عدّل الرسالة" onClick={() => setT(x.body)}><PencilSimple size={16} /></IconButton>}</li>;
}
function Nudges({ list, owner }) {
  const [on, setOn] = useState('steps'), L = list.filter((x) => x.stage === on);
  return <section className="nudges"><h2>رسايل المتابعة</h2><p>دي الرسالة اللي بتطلع جاهزة للسيلز قدام كل عميل ناقصه خطوة. اسمه بيتحط لوحده.</p><div className="chips">{STEPS.map((k) => <button key={k} className={on === k ? 'on' : ''} aria-pressed={on === k} onClick={() => setOn(k)}>{STAGE[k]}</button>)}</div><ol>{L.map((x) => <Nudge key={x.stage + x.n} x={x} owner={owner} />)}</ol></section>;
}

/* ---------- الربط والتيم ---------- */
const WHO = { telegram: 'تليجرام', meta: 'ميتا', brain: 'كلود' };
const ACTS = { login: 'دخل السيستم', decide: 'أخد قرار', ask: 'سأل حد من التيم', move: 'نقل عميل', task_new: 'فتح تاسك', task_claim: 'قال إنه رد', task_close: 'قفل تاسك', task_later: 'أجّل تاسك', task_drop: 'لغى تاسك', team_add: 'ضاف عضو', team_set: 'عدّل بيانات عضو', link: 'ربط خدمة', key_new: 'عمل مفتاح', key_off: 'قفل مفتاح', settings: 'غيّر الإعدادات', reply: 'اعتمد رد', say: 'كتب في الجروب', answer: 'رد على مرزوق', room: 'اختار مكان الجروب', judge: 'حكم على رد', ingest: 'سجّل بيانات', users: 'سجّل يوزرات', flow_on: 'شغّل رسايل الأبلكيشن', flow_off: 'وقف رسايل الأبلكيشن', flow_step: 'عدّل رسالة أوتوماتيك', flow_drop: 'مسح رسالة أوتوماتيك', flow_test: 'جرّب رسالة', nudge: 'عدّل رسالة متابعة' };
function Conn({ name, ok, state, children }) { const [o, setO] = useState(false); return <section className={'conn' + (ok ? ' ok' : '')}><div className="cn"><span className="lamp" /><div><h2>{name}</h2><p>{state}</p></div>{children && <Button size="3" variant="soft" onClick={() => setO(!o)}>{o ? 'اقفل' : ok ? 'غيّر' : 'اربط'}</Button>}</div>{o && children}</section>; }
function Secret({ label, name, v, set, hint, type = 'password' }) { return <label className="fl"><span>{label}</span><TextField.Root size="3" type={type} dir="ltr" autoComplete="off" spellCheck="false" value={v[name] || ''} onChange={(e) => set({ ...v, [name]: e.target.value })} />{hint && <small>{hint}</small>}</label>; }
function Member({ m, onSaved }) {
  const { act } = useApp(), [v, setV] = useState({ email: m.email || '', shift_from: (m.shift_from || '').slice(0, 5), shift_to: (m.shift_to || '').slice(0, 5), tg_user: m.tg_user || '', active: m.active }), owner = m.role === 'owner', set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  return (
    <form className="mem" onSubmit={async (e) => { e.preventDefault(); if (await act('/team', { id: m.id, email: v.email, tg_user: v.tg_user, ...(!owner && { active: v.active, shift_from: v.shift_from, shift_to: v.shift_to }) }, 'بيانات ' + m.name + ' اتحفظت')) onSaved(); }}>
      <h3>{m.name}{' '}<em>{{ owner: 'المالك', lead: 'مشرف', sales: 'سيلز' }[m.role]}{!m.email ? '، لسه من غير إيميل دخول' : ''}</em></h3>
      <label className="fl"><span>إيميل الدخول</span><TextField.Root size="3" type="email" dir="ltr" value={v.email} onChange={set('email')} readOnly={owner} /></label>
      <label className="fl"><span>يوزر التليجرام</span><TextField.Root size="3" dir="ltr" value={v.tg_user} onChange={set('tg_user')} /></label>
      {!owner && <><label className="fl sm"><span>الشيفت من</span><TextField.Root size="3" type="time" value={v.shift_from} onChange={set('shift_from')} /></label><label className="fl sm"><span>لحد</span><TextField.Root size="3" type="time" value={v.shift_to} onChange={set('shift_to')} /></label><label className="fl sw2"><span>شغال</span><Switch size="3" highContrast checked={v.active} onCheckedChange={(x) => setV({ ...v, active: x })} /></label></>}
      <Button size="3" highContrast type="submit">احفظ</Button>
    </form>
  );
}
function Code({ children }) { const { toast } = useApp(); return <button type="button" className="code" dir="ltr" onClick={() => navigator.clipboard.writeText(children).then(() => toast('اتنسخ'), () => {})}><Copy size={16} /><span>{children}</span></button>; }
const DEV = (hook) => `أهلًا يا هندسة، محتاجين ربط صغير: أول ما يوزر جديد يسجل في الأبلكيشن أو الموقع، السيرفر يبعت الطلب ده مرة واحدة بعد نجاح التسجيل.

POST ${hook}/v1/app_users
Authorization: Bearer <KEY>
Content-Type: application/json

{"users":[{"id":"<user _id>","name":"...","email":"...","phone":"+20...","registered_at":"2027-01-02T10:00:00Z","provider":"email"}]}

الطلب من السيرفر بس، والمفتاح يفضل في متغيرات البيئة وما يتحطش في كود الموبايل أو المتصفح.
لو الطلب فشل التسجيل يكمل عادي، ونجرب تاني بعد دقيقة. تكرار نفس اليوزر مفيش منه مشكلة.`;
export function Links() {
  const { act, toast } = useApp(), [d, setD] = useState(null), [err, setErr] = useState(''), [v, setV] = useState({}), [key, setKey] = useState(''), [kn, setKn] = useState(''), [kw, setKw] = useState(false), [add, setAdd] = useState(null), [akey, setAkey] = useState(''), appk = d?.keys.filter((k) => k.scope === 'app' && k.active)[0];
  const load = () => call('/links').then((x) => { setD(x); setErr(''); }).catch((e) => setErr(explain(e))); useEffect(() => { load(); }, []);
  const send = (body, ok) => async (e) => { e.preventDefault(); const r = await act('/link', body, ok); if (r) { setV({}); load(); } return r; };
  if (!d) return <div className="page"><p className="empty">{err || 'بحمّل الربط…'}</p></div>;
  const bad = d.exness && Date.now() - Date.parse(d.exness.at) > 3 * 36e5;
  return (
    <div className="page links">
      <header><h1>الربط والتيم</h1><p>أي مفتاح بتحطه هنا بيتخزن مشفر على السيرفر، ومحدش يقدر يشوفه تاني ولا حتى إنت.</p></header>
      <Conn name="إكسنس والكاش باك" ok={!!d.exness && !bad} state={d.exness ? 'آخر تحديث ' + since(d.exness.at) + '. ' + num(d.exness.clients) + ' عميل و' + num(d.exness.accounts) + ' حساب.' : 'لسه ما اتسحبش'} />
      <Conn name="بوت التليجرام" ok={!!d.telegram?.ready} state={d.telegram?.ready ? 'شغال في ' + (d.telegram.chat || 'الجروب') : d.telegram ? 'البوت اتربط. فاضل تكتب في توبيك المناقشات الأمر اللي تحت.' : 'محتاج توكن البوت'}>
        <form className="cf" onSubmit={send({ name: 'telegram', value: v.tg }, 'البوت اتربط. ضيفه أدمن في الجروب.')}><ol><li>افتح بوت فاذر في تليجرام، واعمل بوت جديد، وانسخ التوكن.</li><li>حط التوكن هنا واضغط اربط.</li><li>ضيف البوت للجروب وخليه أدمن.</li><li>اكتب الأمر ده جوه توبيك المناقشات:</li></ol><Code>/marzouq</Code><Secret label="توكن البوت" name="tg" v={v} set={setV} /><Button size="3" highContrast type="submit">اربط البوت</Button></form>
      </Conn>
      {d.telegram && !d.telegram.ready && <Code>/marzouq</Code>}
      <Conn name="ماسنجر وإنستجرام" ok={!!d.meta} state={d.meta ? d.meta.page + (d.meta.instagram ? ' ومعاها الإنستجرام. كل رسالة بتوصل لحظتها.' : '. الإنستجرام مش مربوط بالصفحة.') : 'محتاج تطبيق من ميتا. لحد ما يتربط، مرزوق بيقرا الشاتات من اللابتوب.'}>
        <form className="cf" onSubmit={send({ name: 'meta', app_id: v.app, app_secret: v.sec, page_token: v.pt }, 'الصفحة اتربطت')}>
          <ol><li>افتح لوحة مطوري ميتا بحساب الأدمن بتاع الصفحة، واعمل تطبيق جديد.<Code>https://developers.facebook.com/apps</Code></li><li>اختار حالة الاستخدام الخاصة بالرسايل، واربطه بالبزنس بتاع ماركت ويلز.<Code>Engage with customers on Messenger from Meta</Code></li><li>ضيف الصلاحيات دي:<Code>pages_messaging, pages_manage_metadata, pages_show_list, business_management, instagram_basic, instagram_manage_messages</Code></li><li>من إعدادات التطبيق حط لينك الخصوصية ده، وبعدها انشر التطبيق:<Code>https://samihagwa.com/marzouq/privacy.html</Code></li><li>من إعدادات الرسايل اختار الصفحة واعملها توكن، وانسخه مع رقم التطبيق والسر من الإعدادات الأساسية.</li><li>حط التلاتة هنا واضغط اربط. إحنا بنظبط استقبال الرسايل لوحدنا.</li><li>ابعت رسالة للصفحة من حساب عميل عادي. لو ظهرت هنا في ثواني يبقى خلصنا. لو ما ظهرتش، قدّم مراجعة التطبيق على صلاحيات الرسايل.</li></ol>
          <p className="calm">الربط ده بيقرا ويسجل بس. مفيش ولا رسالة بتتبعت لعميل منه.</p>
          <Secret label="رقم التطبيق" name="app" v={v} set={setV} type="text" /><Secret label="سر التطبيق" name="sec" v={v} set={setV} /><Secret label="توكن الصفحة" name="pt" v={v} set={setV} hint="لازم يكون فيه صلاحية رسايل الصفحة والإنستجرام." /><Button size="3" highContrast type="submit">اربط الصفحة</Button></form>
      </Conn>
      <Conn name="أبلكيشن حيتان السوق" ok={!!appk?.last_used} state={appk?.last_used ? 'كل يوزر جديد بيوصل لوحده. آخر يوزر ' + since(appk.last_used) + '.' : d.users ? 'اليوزرات اتسجلت ' + since(d.users.at) + '. عشان الجديد يوصل لحظتها، المبرمج يضيف ربط صغير.' : 'محتاج ربط صغير من المبرمج'}>
        <div className="cf"><ol><li>اعمل مفتاح الأبلكيشن. بيسجل يوزرات جديدة بس، ومش بيقرا أي حاجة.</li><li>ابعت الرسالة والمفتاح للمبرمج في الخاص.</li></ol>
          {akey ? <div className="fresh"><b>انسخ المفتاح دلوقتي. مش هيظهر تاني.</b><Code>{akey}</Code></div> : <Button size="3" highContrast onClick={async () => { const r = await act('/keys', { name: 'أبلكيشن حيتان السوق', scope: 'app' }, 'المفتاح جاهز'); if (r?.key) { setAkey(r.key); load(); } }}>{appk ? 'اعمل مفتاح جديد' : 'اعمل مفتاح الأبلكيشن'}</Button>}
          <Button size="3" variant="soft" onClick={() => navigator.clipboard.writeText(DEV(d.hook)).then(() => toast('رسالة المبرمج اتنسخت'), () => toast('النسخ مقفول في المتصفح', 1))}><Copy size={18} />انسخ رسالة المبرمج</Button></div>
      </Conn>
      <Conn name="عقل مرزوق" ok={!!d.brain && !d.brain.error} state={d.brain ? (d.brain.error ? 'المفتاح رجّع غلط. راجع الرصيد.' : 'شغال. بيقرا كل شات جديد كل 5 دقايق.') : 'محتاج مفتاح من كلود عشان يحكم ويرد لوحده طول اليوم.'}>
        <form className="cf" onSubmit={send({ name: 'brain', value: v.br }, 'مرزوق بدأ يقرا لوحده')}><Secret label="مفتاح كلود" name="br" v={v} set={setV} hint="بنجربه قبل ما نحفظه." /><Button size="3" highContrast type="submit">شغّل</Button></form>
      </Conn>
      <section className="blk"><h2>كلود وشات جي بي تي وأي برنامج</h2><p>اعمل مفتاح لكل برنامج. المفتاح العادي بيقرا بس، ومش بيشوف العمولات.</p>
        <p className="lb">عنوان الربط لكلود</p><Code>{d.hook + '/mcp'}</Code><p className="lb">عنوان الربط لشات جي بي تي والبرامج التانية</p><Code>{d.hook + '/openapi.json'}</Code>
        {key && <div className="fresh"><b>انسخ المفتاح دلوقتي. مش هيظهر تاني.</b><Code>{key}</Code></div>}
        <form className="newk" onSubmit={async (e) => { e.preventDefault(); const r = await act('/keys', { name: kn, write: kw }, 'المفتاح جاهز'); if (r?.key) { setKey(r.key); setKn(''); setKw(false); load(); } }}><TextField.Root size="3" aria-label="اسم المفتاح" value={kn} onChange={(e) => setKn(e.target.value)} placeholder="اسم البرنامج" /><label className="ck"><Switch size="3" highContrast checked={kw} onCheckedChange={setKw} />يقدر يسجل ويسأل التيم</label><Button size="3" highContrast type="submit">اعمل مفتاح</Button></form>
        {d.keys.map((k) => <div key={k.id} className={'kr' + (k.active ? '' : ' off')}><b>{k.name}</b><span dir="ltr">…{k.tail}</span><span>{k.scope === 'app' ? 'تسجيل يوزرات بس' : k.can_write ? 'قراءة وكتابة' : 'قراءة بس'}</span><span>{k.last_used ? 'آخر استخدام ' + since(k.last_used) : 'لسه ما اتستخدمش'}</span>{k.active ? <button className="lnk" onClick={async () => { if (await act('/keys', { act: 'off', id: k.id }, 'المفتاح اتقفل')) load(); }}>اقفله</button> : <span>مقفول</span>}</div>)}
      </section>
      <section className="blk"><h2>التيم</h2><p>أول ما تحط إيميل حد بيوصله لينك الدخول، ويدخل بكود زيك بالظبط.</p>{d.members.map((m) => <Member key={m.id + (m.email || '')} m={m} onSaved={load} />)}
        {add === null ? <Button size="3" variant="soft" onClick={() => setAdd({ role: 'sales' })}><Plus size={18} weight="bold" />عضو جديد</Button> : <form className="mem" onSubmit={async (e) => { e.preventDefault(); if (await act('/team', { act: 'add', ...add }, 'العضو اتضاف')) { setAdd(null); load(); } }}><label className="fl"><span>الاسم</span><TextField.Root size="3" value={add.name || ''} onChange={(e) => setAdd({ ...add, name: e.target.value })} /></label><label className="fl"><span>إيميل الدخول</span><TextField.Root size="3" type="email" dir="ltr" value={add.email || ''} onChange={(e) => setAdd({ ...add, email: e.target.value })} /></label><Pick label="الدور" value={add.role} set={(x) => setAdd({ ...add, role: x })} opts={[['sales', 'سيلز'], ['lead', 'مشرف']]} /><Button size="3" highContrast type="submit">ضيف</Button></form>}
      </section>
      <section className="blk"><h2>الإعدادات</h2>
        <label className="ck"><Switch size="3" highContrast checked={d.settings?.paused !== true} onCheckedChange={async (x) => { if (await act('/settings', { paused: !x }, x ? 'مرزوق رجع يشتغل' : 'مرزوق وقف')) load(); }} />مرزوق شغال</label>
        {!d.telegram?.ready && <label className="ck"><Switch size="3" highContrast checked={d.settings?.hand === true} onCheckedChange={async (x) => { if (await act('/settings', { hand: x }, x ? 'كلام مرزوق هينزل مع مراجعة كل ساعة' : 'كلام مرزوق مش هينزل الجروب')) load(); }} />كلام مرزوق ينزل الجروب مع مراجعة كل ساعة</label>}
        <form className="newk" onSubmit={async (e) => { e.preventDefault(); const n = new FormData(e.currentTarget).get('daily'); if (await act('/settings', { daily: n }, 'العدد اتحفظ')) load(); }}><label className="fl"><span>كام متابعة لكل واحدة في اليوم</span><TextField.Root size="3" name="daily" type="number" min="3" max="40" defaultValue={d.settings?.daily || 15} /></label><Button size="3" variant="soft" type="submit">احفظ</Button></form>
        <form className="newk" onSubmit={async (e) => { e.preventDefault(); const n = new FormData(e.currentTarget).get('target'); if (await act('/settings', { target: n }, 'الهدف اتحفظ')) load(); }}><label className="fl"><span>الهدف: كام تسجيل مؤكد من كل 100 محادثة</span><TextField.Root size="3" type="number" name="target" min="1" max="100" defaultValue={d.settings?.target ?? 10} /></label><Button size="3" variant="soft" type="submit">احفظ</Button><Button size="3" variant="soft" type="button" onClick={async () => { toast('بنسحب آخر أرقام إكسنس…'); if (await act('/refresh', {}, 'الأرقام اتحدثت')) load(); }}>حدّث إكسنس دلوقتي</Button></form>
      </section>
      <section className="blk"><h2>مين عمل إيه</h2><ul className="logl">{d.log.map((l, i) => <li key={i}><b>{WHO[l.who] || (l.who === 'marzouq' || l.who === 'brain' || l.who === 'setup' ? 'مرزوق' : d.members.find((m) => m.id === l.who)?.name || String(l.who).replace('key:', 'مفتاح '))}</b><span>{ACTS[l.act] || 'عملية على السيستم'}</span><em>{stamp(l.at)}</em></li>)}</ul></section>
    </div>
  );
}
