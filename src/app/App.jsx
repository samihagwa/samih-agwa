import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, IconButton, TextField } from '@radix-ui/themes';
import { AnimatePresence, motion } from 'motion/react';
import { MagnifyingGlass, SignOut, Warning, WifiSlash } from '@phosphor-icons/react';
import { call, setToken, signedIn } from './api.js';
import { Ctx, useApp } from './ctx.js';
import { CLIENTS, FILTERS, STAGE, country, explain, first, has, heat, num, plural, since } from './util.js';
import Metro, { LINES, STATIONS } from './Metro.jsx';
import Panel from './Panel.jsx';
import { Clients, Day, Deck, Group, Links, Replies, Score } from './pages.jsx';
import Users from './users.jsx';

/* ---------- الدخول: خط من محطتين ---------- */
function Login({ onIn }) {
  const [step, setStep] = useState(1), [mail, setMail] = useState(''), [code, setCode] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), ref = useRef(null);
  useEffect(() => { if (step === 2) ref.current?.focus(); }, [step]);
  const ask = async (e) => { e?.preventDefault(); setBusy(true); setErr(''); try { await call('/code', { email: mail }); setStep(2); } catch (x) { setErr(explain(x)); } setBusy(false); };
  const enter = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { const r = await call('/login', { email: mail, code }); setToken(r.token); setStep(3); setTimeout(onIn, 500); } catch (x) { setErr(explain(x)); setBusy(false); } };
  return (
    <main className="login">
      <div className="lside">
        <svg viewBox="0 0 700 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" strokeWidth="16" strokeLinejoin="round" strokeLinecap="round"><path id="l1" d="M760 120H560L400 280H250L90 440V960" stroke="#8b3dff" /><path id="l2" d="M760 160H580L420 320H290L130 480V960" stroke="#ff6a2b" /><path id="l3" d="M760 200H600L440 360H330L170 520V960" stroke="#0092cf" /></g>{[[400, 280, '#8b3dff'], [290, 320, '#ff6a2b'], [170, 620, '#0092cf'], [90, 560, '#8b3dff'], [600, 160, '#ff6a2b']].map(([x, y, c]) => <circle key={x + '-' + y} cx={x} cy={y} r="19" fill="#fff" stroke={c} strokeWidth="9" />)}{['l1', 'l2', 'l3'].map((l, i) => <rect key={l} className="train" x="-13" y="-5" width="26" height="10" rx="5" fill="#fff"><animateMotion dur={9 + i * 2 + 's'} repeatCount="indefinite" rotate="auto"><mpath href={'#' + l} /></animateMotion></rect>)}</svg>
        <h1>مرزوق</h1><p>كل عميل على محطته، وكل رد متراجع.</p></div>
      <div className="lform">
        <img src="./logo.png" alt="Market Whales" width="210" height="96" />
        <ol className="ltrack" aria-hidden="true">{['الإيميل', 'الكود', 'جوه'].map((x, i) => <li key={x} className={step > i + 1 ? 'past' : step === i + 1 ? 'now' : ''}><i /><span>{x}</span></li>)}</ol>
        {step === 1 ? <form onSubmit={ask}><label htmlFor="em">إيميلك</label><TextField.Root id="em" size="3" type="email" dir="ltr" autoComplete="email" required value={mail} onChange={(e) => setMail(e.target.value)} /><Button size="4" highContrast type="submit" disabled={busy}>{busy ? 'لحظة…' : 'ابعت الكود'}</Button></form>
          : <form onSubmit={enter}><label htmlFor="cd">الكود اللي وصل على <bdi dir="ltr">{mail}</bdi></label><TextField.Root id="cd" ref={ref} size="3" dir="ltr" className="cd" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/[^\d٠-٩]/g, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)))} /><Button size="4" highContrast type="submit" disabled={busy || code.length !== 6}>{busy ? 'لحظة…' : 'ادخل'}</Button>
            <div className="lk"><button type="button" className="lnk" disabled={busy} onClick={ask}>ابعت كود تاني</button><button type="button" className="lnk" onClick={() => { setStep(1); setCode(''); setErr(''); }}>غيّر الإيميل</button></div><p className="hint">الكود بيوصل للإيميلات المتسجلة على السيستم بس. لو ما وصلش، دوّر عليه في الرسايل غير المرغوب فيها.</p></form>}
        {err && <p className="err" role="alert">{err}</p>}
      </div>
    </main>
  );
}

/* ---------- الخريطة ---------- */
function MapView({ data, width, sel, setSel, go }) {
  const { me, name } = useApp(), vertical = width < 900, [filter, setFilter] = useState(null), [hot, setHot] = useState(null), sales = me.role === 'sales', all = data.contacts;
  const people = useMemo(() => all.filter((p) => p.stage !== 'lost' && (!filter || has(p, filter)) && (!hot || heat(p.heat)[1] === hot)), [all, filter, hot]);
  const counts = useMemo(() => (data.agency && !filter && !hot ? Object.fromEntries(Object.entries(data.agency).map(([k, v]) => [k, v.n])) : {}), [data.agency, filter, hot]);
  const onOpen = useCallback((station) => setSel({ station }), []), onPerson = useCallback((person) => setSel({ station: STATIONS.find((x) => x.id === person.stage), person }), []);
  const wait = all.filter((p) => has(p, 'reply')).sort((a, b) => Date.parse(a.in) - Date.parse(b.in)), near = [...all].filter((p) => !has(p, 'done') && p.stage !== 'lost').sort((a, b) => b.heat - a.heat)[0], dn = (data.decisions || []).length, hottest = [...wait].sort((a, b) => b.heat - a.heat)[0], steps = all.filter((p) => has(p, 'step')).length;
  const head = !all.length ? 'الخريطة جاهزة، ومستنية أول محادثة.' : wait.length === 1 ? <><bdi>{first(hottest.name)}</bdi> بس اللي مستني رد.</> : wait.length ? <>{plural(wait.length, CLIENTS)} مستنيين رد{steps ? <>، و{plural(steps, CLIENTS)} ناقصهم خطوة واحدة</> : ''}.</> : near ? <>كله اترد عليه{steps ? <>، و{plural(steps, CLIENTS)} ناقصهم خطوة واحدة</> : ''}.</> : 'كل العملاء اترد عليهم.';
  return (
    <div className={'mapview' + (vertical ? ' vert' : '')}>
      <div className="filters" role="group" aria-label="فلاتر العملاء">
        {FILTERS.map((f) => <button key={f.id} className={'fil ' + f.id + (filter === f.id ? ' on' : '')} aria-pressed={filter === f.id} onClick={() => setFilter(filter === f.id ? null : f.id)}><b>{all.filter((p) => has(p, f.id)).length}</b><span>{f.label}</span></button>)}
        <div className="heats" role="group" aria-label="حرارة الشات">{[['h3', 'سخن'], ['h2', 'دافي'], ['h1', 'بارد']].map(([k, n]) => <button key={k} className={k + (hot && hot !== k ? ' dimh' : '')} aria-pressed={hot === k} onClick={() => setHot(hot === k ? null : k)}>{n}</button>)}</div>
      </div>
      <div className="brief"><h1>{head}</h1><div className="acts">{(wait.length ? hottest : near) && <Button size="3" highContrast onClick={() => onPerson(wait.length ? hottest : near)}><span>افتح <bdi>{first((wait.length ? hottest : near).name)}</bdi></span></Button>}{dn > 0 && <Button size="3" variant="soft" onClick={() => go('deck')}>{plural(dn, ['قرار واحد', 'قرارين', 'قرارات', 'قرار'])} مستنيك</Button>}{sales && <Button size="3" variant="soft" onClick={() => go('day')}>ابدأ يومك</Button>}</div>{!data.state.meta && data.state.inbox && Date.now() - Date.parse(data.state.inbox) > 2 * 36e5 && <p className="old">الردود دي من آخر قراية للإنبوكس {since(data.state.inbox)}.</p>}</div>
      <div className="legend"><span><i style={{ background: LINES.start }} />لسه بيبدأ</span><span><i style={{ background: LINES.fresh }} />حساب جديد</span><span><i style={{ background: LINES.move }} />نقل حساب</span><span><i style={{ background: LINES.trunk }} />تحت الوكالة</span></div>
      <div className="canvas" style={vertical ? { height: 1690 } : undefined}><Metro {...{ vertical, width: vertical ? width : 1300, filter: filter || hot, people, counts, sales, onOpen, onPerson, onEmpty: () => setSel(null) }} /></div>
      <Find data={data} setSel={setSel} onPerson={onPerson} name={name} />
    </div>
  );
}
function Find({ data, setSel, onPerson, name }) {
  const [q, setQ] = useState(''), [i, setI] = useState(0), s = q.trim().toLowerCase();
  const news = useMemo(() => {
    const N = []; data.contacts.filter((c) => c.in).slice(0, 3).forEach((c) => N.push([<><bdi>{first(c.name)}</bdi> كتب في {STAGE[c.stage]}</>, c.in])); data.tasks.filter((t) => t.status === 'done').slice(0, 2).forEach((t) => N.push([<>{name(t.member)} خلصت: {t.title}</>, t.done])); if (data.state.exness) N.push(['أرقام إكسنس اتحدثت', data.state.exness]); return N;
  }, [data]);
  useEffect(() => { const t = setInterval(() => setI((x) => x + 1), 4200); return () => clearInterval(t); }, []);
  const res = useMemo(() => { if (s.length < 2) return []; const C = data.contacts.filter((p) => p.name.toLowerCase().includes(s) || String(p.acc || '').includes(s)).slice(0, 6).map((p) => ({ k: 'c' + p.id, t: p.name, d: STAGE[p.stage], f: () => onPerson(p) })); const A = /^\d{3,}$/.test(s) && data.agency ? Object.entries(data.agency).flatMap(([st, x]) => (x.top || []).filter((a) => String(a.acc || '').includes(s) && !a.cid).map((a) => ({ k: a.uid, t: a.acc, d: STAGE[st] + '، ' + country(a.country), f: () => setSel({ agency: a, stage: st, direct: 1 }) }))).slice(0, 6) : []; return [...C, ...A].slice(0, 8); }, [s, data]);
  const n = news.length ? news[i % news.length] : null;
  return (
    <div className="ask">
      <span className={'live' + (data.state.paused ? ' off' : '')}><i />{data.state.paused ? 'مرزوق واقف' : 'مرزوق'}</span>
      <AnimatePresence mode="wait">{n && <motion.span key={i} className="fx" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }}><span>{n[0]}</span>{' '}<em>{since(n[1])}</em></motion.span>}</AnimatePresence>
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (res[0]) { res[0].f(); setQ(''); } }}>
        {s.length > 1 && <div className="found">{res.map((r) => <button key={r.k} type="button" onClick={() => { r.f(); setQ(''); }}><b><bdi>{r.t}</bdi></b><span>{r.d}</span></button>)}{!res.length && <p>مفيش عميل بالاسم أو الرقم ده.</p>}</div>}
        <TextField.Root size="3" value={q} onChange={(e) => setQ(e.target.value)} aria-label="دوّر على عميل" placeholder="اسم العميل أو رقم حسابه"><TextField.Slot><MagnifyingGlass size={18} /></TextField.Slot></TextField.Root>
      </form>
    </div>
  );
}

const TABS = { owner: [['map', 'الخريطة'], ['deck', 'قراراتي'], ['clients', 'العملاء'], ['app', 'الأبلكيشن'], ['group', 'الجروب'], ['score', 'التقييم'], ['replies', 'الردود'], ['links', 'الربط']], lead: [['map', 'الخريطة'], ['clients', 'العملاء'], ['group', 'الجروب'], ['score', 'التقييم'], ['replies', 'الردود']], sales: [['day', 'يومي'], ['map', 'خريطتي'], ['clients', 'عملائي'], ['group', 'الجروب'], ['score', 'درجتي'], ['replies', 'الردود']] };
const hash = () => location.hash.replace('#', '');

export default function App() {
  const [inside, setIn] = useState(signedIn()), [data, setData] = useState(null), [err, setErr] = useState(''), [off, setOff] = useState(false), [tab, setTab] = useState(hash()), [sel, setSel] = useState(null), [msg, setMsg] = useState(null), [width, setW] = useState(document.documentElement.clientWidth), nav = useRef(null);
  useEffect(() => { const f = () => setW(document.documentElement.clientWidth), h = () => { setTab(hash()); setSel(null); }, o = () => { setIn(false); setData(null); setSel(null); }; window.addEventListener('resize', f); window.addEventListener('hashchange', h); window.addEventListener('mz-out', o); return () => { window.removeEventListener('resize', f); window.removeEventListener('hashchange', h); window.removeEventListener('mz-out', o); }; }, []);
  // بنسأل السيرفر بس على اللي اتغير: لو مفيش جديد بيرد بكلمة، وعملاء الوكالة بيتنقلوا مرة في الساعة
  const live = useRef(null); live.current = data;
  const load = useCallback((all) => { const o = all === true ? null : live.current; return call('/home' + (o ? '?v=' + encodeURIComponent(o.v || '') + (o.agency && o.state.exness ? '&ax=' + encodeURIComponent(o.state.exness) : '') : '')).then((d) => { setErr(''); setOff(false); if (d.same) { setData((x) => x && { ...x, state: { ...x.state, tick: d.tick } }); return o; } setData((x) => (d.agency_same && x ? { ...d, agency: x.agency } : d)); return d; }).catch((e) => { if (e.message !== 'sign_in') { setErr(explain(e)); setOff(true); } }); }, []);
  useEffect(() => { if (!inside) return; load(true); const t = setInterval(() => document.visibilityState === 'visible' && load(), 45000), v = () => document.visibilityState === 'visible' && load(); document.addEventListener('visibilitychange', v); return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); }; }, [inside, load]);
  const toast = useCallback((t, bad) => { setMsg({ t, bad }); clearTimeout(window.__t); window.__t = setTimeout(() => setMsg(null), bad ? 5200 : 2800); }, []);
  // الشاشة بتتحرك مع الضغطة على طول، ولو السيرفر رفض بترجع زي ما كانت
  const act = useCallback(async (path, body, ok, now) => { if (now) setData((x) => x && now(x)); try { const r = await call(path, body); if (ok) toast(ok); load(); return r || true; } catch (e) { toast(explain(e), 1); if (now) load(true); return null; } }, [load, toast]);
  const go = (t) => { location.hash = t; }, role = data?.me?.role, tabs = TABS[role] || [], cur = tabs.some(([k]) => k === tab) ? tab : tabs[0]?.[0];
  useEffect(() => { nav.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); window.scrollTo(0, 0); }, [cur]);
  useEffect(() => { if (role === 'owner') window.marzouq = { home: () => call('/home'), chat: (id) => call('/chat?id=' + id), record: async (p) => { const r = await call('/record', p); load(); return r; }, list: async (rows) => { const r = await call('/list', { rows }); load(); return r; }, users: (users) => call('/users/add', { users }), outbox: () => call('/outbox'), sent: (ids) => call('/sent', { ids }) }; else delete window.marzouq; }, [role, load]); // مراجعة كل ساعة بتكتب من هنا
  const ctx = useMemo(() => data && { me: data.me, team: data.members || [], name: (id) => (data.members || []).find((m) => m.id === id)?.name || (id === 'marzouq' ? 'مرزوق' : ''), act, toast }, [data, act, toast]);
  const openPerson = (p) => setSel({ station: STATIONS.find((x) => x.id === p.stage) || STATIONS[0], person: p, direct: 1 });
  const openAgency = (a) => (a.cid ? openPerson(data.contacts.find((c) => c.id === a.cid)) : setSel({ agency: a, stage: a.stage, direct: 1 }));
  if (!inside) return <div className="app"><Login onIn={() => setIn(true)} /></div>;
  if (!data) return <div className="app"><div className="boot"><span className="sign">مرزوق</span><p>{err || 'بجهّز الخريطة…'}</p>{err && <Button size="3" highContrast onClick={load}>جرّب تاني</Button>}</div></div>;
  const badge = { deck: data.decisions?.length, day: data.tasks.filter((t) => t.status !== 'done').length };
  return (
    <Ctx.Provider value={ctx}><div className="app">
      <div className="top">
        <a className="sign" href={'#' + tabs[0][0]}>مرزوق</a>
        <nav ref={nav} aria-label="أقسام السيستم">{tabs.map(([k, n]) => <a key={k} href={'#' + k} className={cur === k ? 'on' : ''} aria-current={cur === k ? 'page' : undefined}>{n}{!!badge[k] && <b>{badge[k]}</b>}</a>)}</nav>
        <div className="who2"><span>{data.me.name}</span><IconButton variant="soft" size="3" aria-label="اخرج" onClick={async () => { await call('/logout', {}).catch(() => {}); setToken(''); setIn(false); setData(null); }}><SignOut size={18} /></IconButton></div>
      </div>
      {off && <div className="offl" role="status"><WifiSlash size={18} weight="bold" /> {err} الأرقام اللي قدامك من آخر تحديث.</div>}
      {role === 'owner' && !data.state.paused && (data.state.health?.error || (data.state.tick && Date.now() - Date.parse(data.state.tick) > 20 * 6e4)) && <div className="offl" role="alert"><Warning size={18} weight="bold" /> مرزوق واقف عن المتابعة {since(data.state.health?.since || data.state.tick)}. المحادثات محفوظة، والتنبيهات هترجع أول ما العطل يتصلح.</div>}
      {cur === 'map' && <MapView {...{ data, width, sel, setSel, go }} />}
      {cur === 'deck' && <Deck data={data} openPerson={openPerson} openAgency={openAgency} />}
      {cur === 'clients' && <Clients data={data} openPerson={openPerson} openAgency={openAgency} />}
      {cur === 'day' && <Day data={data} />}{cur === 'group' && <Group data={data} />}{cur === 'score' && <Score data={data} />}{cur === 'replies' && <Replies data={data} />}{cur === 'links' && <Links />}{cur === 'app' && <Users openPerson={(id) => { const p = data.contacts.find((c) => c.id === id); if (p) openPerson(p); }} />}
      <Panel {...{ sel, setSel, people: data.contacts, agency: data.agency, onClose: () => setSel(null) }} />
      <AnimatePresence>{msg && <motion.div className={'toast' + (msg.bad ? ' bad' : '')} role={msg.bad ? 'alert' : 'status'} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}>{msg.t}</motion.div>}</AnimatePresence>
    </div></Ctx.Provider>
  );
}
