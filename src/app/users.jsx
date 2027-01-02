import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Switch, TextArea, TextField } from '@radix-ui/themes';
import { AnimatePresence, motion } from 'motion/react';
import { ChatCircleText, MagnifyingGlass, PaperPlaneTilt, Plus, WhatsappLogo } from '@phosphor-icons/react';
import { call } from './api.js';
import { day, explain, num, plural, since } from './util.js';
import { useApp } from './ctx.js';

/* ---------- يوزرات الأبلكيشن: خط لوحدهم، ورسايلهم الأوتوماتيك ---------- */
const USERS = ['يوزر واحد', 'يوزرين', 'يوزرات', 'يوزر'], VIA = { email: 'إيميل', google: 'جوجل', apple: 'أبل' };
const F = [['', 'الكل', 'all'], ['week', 'آخر 7 أيام', 'week'], ['agency', 'تحت الوكالة', 'agency'], ['phone', 'سايب رقمه ومش تحت الوكالة', 'phone'], ['chat', 'كلمونا واتساب', 'chat'], ['got', 'وصلتهم رسالة', 'got']];
const when = (h) => (h === 0 ? 'أول ما يسجل' : h < 48 ? 'بعد ' + plural(h, ['ساعة', 'ساعتين', 'ساعات', 'ساعة']) : 'بعد ' + plural(Math.round(h / 24), ['يوم', 'يومين', 'أيام', 'يوم']));
const NEW = { subject: '', body: '', button: '', url: '', after: 72, outside: false, active: true };

function Step({ s, onDone }) {
  const { act } = useApp(), [v, setV] = useState(s), set = (k) => (e) => setV({ ...v, [k]: e.target.value }), body = { ...v, after: Number(v.after) }, name = (t) => String(t || '').replaceAll('{الاسم}', 'عمر'), [sure, setSure] = useState(false);
  return (
    <form className="fstep" onSubmit={async (e) => { e.preventDefault(); if (await act('/flow', body, 'الرسالة اتحفظت')) onDone(); }}>
      <div className="sf">
        <label className="fl"><span>عنوان الرسالة</span><TextField.Root size="3" value={v.subject} onChange={set('subject')} required maxLength={140} /></label>
        <label className="fl"><span>الكلام</span><TextArea size="3" rows={9} value={v.body} onChange={set('body')} required /><small>اكتب {'{الاسم}'} في أي مكان وهيتحط اسم اليوزر.</small></label>
        <div className="two"><label className="fl"><span>كلام الزرار</span><TextField.Root size="3" value={v.button || ''} onChange={set('button')} maxLength={60} /></label><label className="fl"><span>لينك الزرار</span><TextField.Root size="3" dir="ltr" value={v.url || ''} onChange={set('url')} /></label></div>
        <label className="fl sm"><span>تتبعت بعد كام ساعة من التسجيل</span><TextField.Root size="3" type="number" min="0" max="2160" value={v.after} onChange={set('after')} required /></label>
        <label className="ck"><Switch size="3" highContrast checked={v.outside} onCheckedChange={(x) => setV({ ...v, outside: x })} />للي مش تحت الوكالة بس</label>
        <label className="ck"><Switch size="3" highContrast checked={v.active} onCheckedChange={(x) => setV({ ...v, active: x })} />الرسالة دي شغالة</label>
        <div className="acts"><Button size="3" highContrast type="submit">احفظ</Button><Button size="3" variant="soft" type="button" onClick={() => act('/flow', { ...body, act: 'test' }, 'اتبعتت على إيميلك. راجعها هناك.')}><PaperPlaneTilt size={18} />ابعتلي تجربة</Button>{s.id && (sure ? <Button size="3" variant="soft" color="red" type="button" onClick={async () => { if (await act('/flow', { act: 'drop', id: s.id }, 'الرسالة اتمسحت')) onDone(); }}>أيوه، امسحها</Button> : <Button size="3" variant="ghost" type="button" onClick={() => setSure(true)}>امسح الرسالة</Button>)}</div>
      </div>
      <div className="mail" aria-label="شكل الرسالة عند اليوزر"><p className="ms">{name(v.subject) || 'عنوان الرسالة'}</p><div className="mp"><b dir="ltr">Market Whales</b><p className="pre" dir="auto">{name(v.body) || 'الكلام هيظهر هنا.'}</p>{v.button && v.url && <span className="mb">{v.button}</span>}</div><small>التداول فيه مخاطرة على رأس مالك. وصلتك الرسالة دي عشان سجلت في تطبيق حيتان السوق. وقف الرسايل دي</small></div>
    </form>
  );
}

export default function Users({ openPerson }) {
  const { act } = useApp(), [d, setD] = useState(null), [err, setErr] = useState(''), [q, setQ] = useState(''), [f, setF] = useState(''), [rows, setRows] = useState([]), [cur, setCur] = useState(null), [ask, setAsk] = useState(false), turn = useRef(0);
  const load = useCallback((off = 0) => { const t = ++turn.current; return call(`/users?f=${f}&q=${encodeURIComponent(q.trim())}&off=${off}`).then((x) => { if (t !== turn.current) return; setD(x); setErr(''); setRows((r) => (off ? [...r, ...x.rows] : x.rows)); }).catch((e) => setErr(explain(e))); }, [f, q]);
  useEffect(() => { const t = setTimeout(() => load(), q ? 250 : 0); return () => clearTimeout(t); }, [load]);
  if (!d) return <div className="page"><p className="empty">{err || 'بجيب اليوزرات…'}</p></div>;
  const on = d.flow?.active === true, steps = d.steps || [], S = d.stats, flip = async (x) => { setAsk(false); if (await act('/flow', { act: x ? 'on' : 'off' }, x ? 'الرسايل اشتغلت لكل اللي يسجل من دلوقتي' : 'الرسايل وقفت')) load(); };
  return (
    <div className="page wide users">
      <header><h1>{plural(S.all, USERS).replace(/^\d+/, num(S.all))} على الأبلكيشن</h1><p>دول لوحدهم، بعيد عن عملاء المحادثات. اللي يدخل الوكالة أو يكلمنا واتساب بنفس رقمه بيتعرف هنا لوحده.{d.last ? ' آخر تحديث ' + since(d.last.at) + '.' : ''}</p></header>
      <section className={'flow' + (on ? ' live' : '')}>
        <div className="fh"><div><h2>الرسايل الأوتوماتيك</h2><p>{on ? 'شغالة لكل اللي سجل ' + since(d.flow.since) + '. اللي سجل قبل كده مش بيوصله حاجة.' : 'واقفة. راجع الكلام وجربه على إيميلك، وبعدها شغلها.'}</p></div>
          {on ? <Button size="3" variant="soft" onClick={() => flip(false)}>وقف الرسايل</Button> : ask ? <div className="acts"><span>كل يوزر جديد هيوصله {plural(steps.filter((s) => s.active).length, ['رسالة واحدة', 'رسالتين', 'رسايل', 'رسالة'])} على إيميله.</span><Button size="3" highContrast onClick={() => flip(true)}>أيوه، شغلها</Button><Button size="3" variant="soft" onClick={() => setAsk(false)}>لسه</Button></div> : <Button size="3" highContrast onClick={() => setAsk(true)}>شغل الرسايل</Button>}</div>
        <ol className="rail"><li className="start"><i /><b>سجل في الأبلكيشن</b></li>
          {steps.map((s) => <li key={s.id} className={(cur?.id === s.id ? 'on ' : '') + (s.active ? '' : 'off')}><button onClick={() => setCur(cur?.id === s.id ? null : s)} aria-expanded={cur?.id === s.id}><i /><em>{when(s.after)}</em><b>{s.subject.replace(/\s*(يا\s+)?\{الاسم\}/g, '').trim()}</b><span>{s.active ? (s.sent ? 'وصلت لـ ' + num(s.sent) : on ? 'لسه ما جاش ميعادها لحد' : s.outside ? 'للي مش تحت الوكالة' : 'لكل يوزر جديد') : 'مقفولة'}{s.failed ? '، و' + num(s.failed) + ' ما وصلتش' : ''}</span></button></li>)}
          <li className={'plus' + (cur && !cur.id ? ' on' : '')}><button onClick={() => setCur(cur && !cur.id ? null : NEW)}><i><Plus size={16} weight="bold" /></i><b>رسالة جديدة</b></button></li></ol>
        <AnimatePresence initial={false}>{cur && <motion.div key={cur.id || 'new'} className="open" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}><Step s={cur} onDone={() => { setCur(null); load(); }} /></motion.div>}</AnimatePresence>
      </section>
      <div className="tools"><TextField.Root size="3" className="grow" value={q} onChange={(e) => setQ(e.target.value)} placeholder="الاسم أو الإيميل أو الرقم" aria-label="دوّر على يوزر"><TextField.Slot><MagnifyingGlass size={18} /></TextField.Slot></TextField.Root></div>
      <div className="chips">{F.map(([k, t, n]) => <button key={k} className={f === k ? 'on' : ''} aria-pressed={f === k} onClick={() => setF(k)}>{t} <b>{num(S[n])}</b></button>)}</div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="tbl">
        {rows.map((u) => { const wa = /^\+\d{10,15}$/.test(u.phone || '') ? u.phone.slice(1) : ''; return (
          <div key={u.id} className="cl us2">
            <span className="cm"><span className="av">{(u.name || u.email || '؟').trim()[0]?.toUpperCase()}</span><span className="rt"><b><bdi>{u.name || 'من غير اسم'}</bdi></b><span className="cut" dir="ltr">{u.email || ''}</span></span></span>
            <span className="c1">سجل {day(u.at)}<small>{VIA[u.via] ? ' بـ' + VIA[u.via] : ''}</small></span>
            <span className="c2">{u.acc ? <b className="in">تحت الوكالة <bdi dir="ltr">{u.acc}</bdi></b> : u.vip ? 'عضو مميز' : 'مش تحت الوكالة'}</span>
            <span className="c3">{u.off ? 'وقف الرسايل' : u.sent ? plural(u.sent, ['وصله رسالة', 'وصله رسالتين', 'وصله رسايل', 'وصله رسالة']).replace(/^(\d+) وصله/, 'وصله $1') : ''}</span>
            <span className="ua">{u.cid && <button className="go" onClick={() => openPerson(u.cid)} aria-label={'افتح محادثة ' + u.name}><ChatCircleText size={21} /></button>}{wa && <a className="go" href={'https://wa.me/' + wa} target="_blank" rel="noreferrer noopener" aria-label={'كلم ' + u.name + ' واتساب'}><WhatsappLogo size={21} /></a>}</span>
          </div>); })}
        {rows.length < d.n && <button className="morebtn" onClick={() => load(rows.length)}>اعرض كمان</button>}
        {!rows.length && <p className="empty">{S.all ? 'مفيش حد بالمواصفات دي.' : 'لسه مفيش يوزرات وصلت. اربط الأبلكيشن من صفحة الربط.'}</p>}
      </div>
    </div>
  );
}
