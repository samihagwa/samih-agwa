import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, TextArea } from '@radix-ui/themes';
import { AnimatePresence, motion } from 'motion/react';
import { X, ArrowRight, Info, PaperPlaneTilt, Copy, ArrowSquareOut, ArrowsLeftRight, Flag } from '@phosphor-icons/react';
import { chatNow, loadChat, warm } from './api.js';
import { CHANNEL, STAGE, VERDICT, ago, country, day, explain, has, heat, needs, num, plural, rank, since, stamp, CLIENTS } from './util.js';
import { useApp } from './ctx.js';

export function Msgs({ list, mine, onObject }) {
  const [open, setOpen] = useState(null), [why, setWhy] = useState('');
  return (
    <div className="msgs">
      {list.map((m) => (
        <div key={m.id} className={'m ' + (m.dir === 'them' ? 'them' : 'us')}>
          <span className="b" dir="auto">{m.body}</span>
          <span className="mt">{m.dir === 'auto' ? 'رد آلي، ' : ''}{stamp(m.at)}</span>
          {m.verdict && <span className={'v ' + m.verdict}>مرزوق: {VERDICT[m.verdict]}{m.say ? '، ' + m.say : ''}</span>}
          {m.objection ? <span className="mt">الاعتراض وصل لسميح</span> : mine && m.verdict && m.verdict !== 'good' && onObject && (open === m.id
            ? <form className="obj" onSubmit={(e) => { e.preventDefault(); onObject(m, why).then((ok) => ok && setOpen(null)); }}><TextArea aria-label="سبب الاعتراض" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="اكتبي ليه الحكم مش صح" rows={2} /><Button size="2" highContrast type="submit">ابعتي الاعتراض</Button></form>
            : <button className="lnk" onClick={() => { setOpen(m.id); setWhy(''); }}><Flag size={14} /> أعترض على الحكم</button>)}
        </div>
      ))}
      {!list.length && <p className="empty">لسه مفيش رسايل متسجلة للعميل ده.</p>}
    </div>
  );
}

export function useChat(id, stampKey) {
  const [s, set] = useState({ id: null });
  useEffect(() => { if (!id) return; let on = true; const old = chatNow(id); set((o) => (o.id === id ? o : old ? { id, c: old } : { id, loading: true })); loadChat(id).then((c) => on && set({ id, c })).catch((e) => on && set((o) => (o.id === id && o.c ? o : { id, error: explain(e) }))); return () => { on = false; }; }, [id, stampKey]);
  return s.id === id ? s : chatNow(id) ? { id, c: chatNow(id) } : { loading: true };
}
// الشريط ده ثابت فوق في كل حالات النافذة: رجوع لو جاي من محطة، وإغلاق دايما
const Bar = ({ back, onClose, name }) => <div className="pbar">{back ? <button type="button" onClick={back}><ArrowRight size={18} weight="bold" />{name || 'رجوع'}</button> : <span />}<button type="button" className="x" onClick={onClose}>إغلاق<X size={18} weight="bold" /></button></div>;
const SRC = { list: 'ظاهر هنا آخر رسالة بس. المحادثة كاملة في ميتا.', read: 'دي أهم رسايل المحادثة مختصرة، ومواعيدها تقريبية. الكلام كامل في ميتا.', meta: 'المحادثة كاملة زي ما هي في ميتا.' };

function Chat({ p }) {
  const { me, name, team, act, toast } = useApp(), s = useChat(p.id, p.in + p.out), c = s.c, sales = me.role === 'sales';
  const [txt, setTxt] = useState(''), [ask, setAsk] = useState(null), h = heat(p.heat);
  useEffect(() => setTxt(c?.reply || ''), [p.id, c?.reply]); useEffect(() => setAsk(null), [p.id]);
  const mate = team.find((m) => m.role === 'sales' && m.active && m.id !== p.owner);
  return (
    <div className="chat">
      <div className="chead">
        <div><h2><bdi>{p.name}</bdi></h2><p>{CHANNEL[p.ch]}{p.owner && !sales ? '، مع ' + name(p.owner) : ''}، {STAGE[p.stage]}</p></div>
        <span className={'heat ' + h[1]}>{h[0]} {p.heat}</span>
      </div>
      <dl className="facts">
        <div><dt>رقم الحساب</dt><dd>{p.acc ? <span dir="ltr">{p.acc}</span> : 'لسه ما بعتوش'}</dd></div>
        <div><dt>عند إكسنس</dt><dd>{has(p, 'done') ? 'تحت الوكالة' : p.acc ? 'لسه ما ظهرش' : 'مش معروف'}</dd></div>
        {c?.agency && <div><dt>العمولة</dt><dd dir="ltr">${num(c.agency.usd)}</dd></div>}
        {c && <div><dt>الكاش باك</dt><dd>{c.cashback ? 'شغال' : 'مش مفعّل'}</dd></div>}
      </dl>
      {c?.src && <p className={'srcn ' + c.src}><Info size={17} weight="bold" /><span>{SRC[c.src]}</span></p>}
      {s.loading && <div className="msgs wait" aria-label="بفتح المحادثة"><i /><i /><i /></div>}{s.error && <p className="empty">{s.error}</p>}
      {c && <Msgs list={c.msgs} mine={sales} onObject={(m, why) => act('/object', { id: m.id, text: why }, 'الاعتراض وصل لسميح')} />}
      {c && <div className="advice">
        {!has(p, 'done') && <p className="need"><b>ناقصه:</b> {needs(p)}</p>}
        {c.note && <p><b>رأي مرزوق:</b> {c.note}</p>}
        {(txt || c.reply) && <><label htmlFor="sug">الرد المقترح</label><TextArea id="sug" size="3" value={txt} onChange={(e) => setTxt(e.target.value)} rows={5} radius="large" /></>}
        <div className="acts">
          {p.url && <Button size="3" highContrast asChild><a href={p.url} target="_blank" rel="noreferrer noopener"><ArrowSquareOut size={18} weight="bold" />افتح الشات</a></Button>}
          {txt && <Button size="3" variant="soft" onClick={() => navigator.clipboard.writeText(txt).then(() => toast('الرد اتنسخ. الزقه في الشات.'), () => toast('النسخ مقفول في المتصفح. حدد الكلام وانسخه.'))}><Copy size={18} />انسخ الرد</Button>}
        </div>
        {!sales && p.owner && (ask === null
          ? <div className="acts"><Button size="3" variant="soft" onClick={() => setAsk((p.name + '، آخر حاجة وصلتوا لها إيه؟ والخطوة الجاية إمتى؟'))}><PaperPlaneTilt size={18} />اسأل {name(p.owner)} عنه</Button>{mate && <Button size="3" variant="soft" onClick={() => act('/move', { contact: p.id, member: mate.id }, 'العميل بقى مع ' + mate.name)}><ArrowsLeftRight size={18} />انقله لـ {mate.name}</Button>}</div>
          : <form className="askf" onSubmit={(e) => { e.preventDefault(); act('/ask', { member: p.owner, contact: p.id, text: ask }, 'السؤال اتسجل على ' + name(p.owner)).then((ok) => ok && setAsk(null)); }}><label htmlFor="askq">سؤال مرزوق لـ {name(p.owner)}</label><TextArea id="askq" size="3" rows={3} value={ask} onChange={(e) => setAsk(e.target.value)} /><div className="acts"><Button size="3" highContrast type="submit">اسأل</Button><Button size="3" variant="soft" type="button" onClick={() => setAsk(null)}>إلغاء</Button></div></form>)}
        {c.due && !has(p, 'reply') && <p className="nx">المتابعة الجاية {Date.parse(c.due) > Date.now() ? stamp(c.due) : 'ميعادها جه ' + since(c.due)}{c.tries > 0 ? '. كلمناه ' + plural(c.tries, ['مرة', 'مرتين', 'مرات', 'مرة']) + ' من غير رد' : ''}.</p>}
      </div>}
    </div>
  );
}

function Agency({ a, stage }) {
  return (
    <div className="chat">
      <div className="chead"><div><h2>{a.name ? <bdi>{a.name}</bdi> : <span dir="ltr">{a.acc || 'من غير حساب'}</span>}</h2><p>{STAGE[stage]}</p></div></div>
      <dl className="facts">
        <div><dt>الحساب</dt><dd dir="ltr">{a.acc || '—'}{a.more ? ' +' + a.more : ''}</dd></div><div><dt>البلد</dt><dd>{country(a.country)}</dd></div><div><dt>سجل</dt><dd>{day(a.reg)}</dd></div><div><dt>آخر تداول</dt><dd>{a.last ? day(a.last) : 'ما اتداولش'}</dd></div><div><dt>التوثيق</dt><dd>{a.kyc ? 'موثّق' : 'لسه'}</dd></div><div><dt>العمولة</dt><dd dir="ltr">${num(a.usd)}</dd></div>
      </dl>
      <div className="advice"><p>{a.failed > 0 ? 'عنده ' + plural(a.failed, ['إيداع اترفض', 'إيداعين اترفضوا', 'إيداعات اترفضت', 'إيداع اترفض']) + ' الأسبوع ده. محتاج حد يساعده يكمل.' : 'الحساب ده جاي من إكسنس، ولسه مش مربوط بمحادثة. أول ما يبعت رقمه في الشات هيتربط لوحده.'}</p></div>
    </div>
  );
}

export default function Panel({ sel, people, agency, onClose, setSel }) {
  const s = sel && sel.station, list = useMemo(() => (s ? people.filter((p) => p.stage === s.id).sort((a, b) => has(b, 'reply') - has(a, 'reply') || rank(b) - rank(a)) : []), [s?.id, people]), ag = (s && agency?.[s.id]?.top || []).filter((a) => !a.cid), [more, setMore] = useState(40);
  useEffect(() => setMore(40), [s?.id]);
  useEffect(() => { const f = (e) => e.key === 'Escape' && onClose(); if (sel) window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [!!sel]);
  const box = useRef(null), back = s && !sel.direct && (sel.person || sel.agency) ? () => setSel({ station: s }) : null, cur = sel?.person && (people.find((p) => p.id === sel.person.id) || sel.person), n = agency?.[s?.id]?.n;
  useEffect(() => { box.current?.scrollTo(0, 0); }, [sel?.person?.id, sel?.agency?.uid, s?.id]);
  return (
    <AnimatePresence>
      {sel && (
        <motion.aside key="panel" ref={box} className="panel" aria-label="تفاصيل" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'tween', duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>
          <Bar back={back} onClose={onClose} name={s?.name} />
          {cur ? <Chat p={cur} /> : sel.agency ? <Agency a={sel.agency} stage={sel.stage || s?.id} /> : (
            <div className="slist">
              <div className="chead"><span className="dot" style={{ background: s.c }} /><div><h2>{s.name}</h2><p>{n ? plural(n, CLIENTS) + ' تحت الوكالة' : plural(list.length, CLIENTS)}</p></div></div>
              {list.slice(0, more).map((p) => <Row key={p.id} p={p} onClick={() => setSel({ station: s, person: p })} />)}
              {ag.slice(0, more).map((a) => <button key={a.uid} className="row" onClick={() => setSel({ station: s, agency: a })}><span className="av sm">{country(a.country).slice(0, 2)}</span><span className="rt"><b dir="ltr">{a.acc || 'من غير حساب'}</b><span>{a.last ? 'آخر تداول ' + day(a.last) : 'سجل ' + day(a.reg)}</span></span><span className="w" dir="ltr">${num(Math.round(a.usd))}</span></button>)}
              {Math.max(ag.length, list.length) > more && <button className="row mid" onClick={() => setMore(more + 60)}>اعرض كمان</button>}
              {!list.length && !ag.length && <p className="empty">المحطة فاضية دلوقتي.</p>}
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
export const Row = ({ p, onClick }) => <button className="row" onClick={onClick} onPointerEnter={() => warm(p.id)}><span className={'av' + (has(p, 'reply') ? ' hot' : '')}>{String(p.name).trim()[0]}</span><span className="rt"><b><bdi>{p.name}</bdi></b><span className="cut" dir="auto">{p.why}</span></span><span className={'w' + (has(p, 'reply') ? ' hot' : '')}>{ago(has(p, 'reply') ? p.in : p.at || p.out || p.in || Date.now())}</span></button>;
