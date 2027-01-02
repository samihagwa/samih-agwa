import React, { useEffect, useMemo } from 'react';
import { ReactFlow, ReactFlowProvider, Controls, useReactFlow } from '@xyflow/react';
import { Tooltip } from '@radix-ui/themes';
import { first, has, needs, num, since } from './util.js';
import { warm } from './api.js';

export const LINES = { start: '#8b3dff', fresh: '#ff6a2b', move: '#0092cf', trunk: '#00418b' };
export const STATIONS = [
  { id: 'new', name: 'أول رسالة', p: 0, l: 0, c: '#11141b', big: 1 },
  { id: 'course', name: 'أخد الكورس', p: 300, l: -1, c: LINES.start },
  { id: 'open', name: 'بيفتح حساب', p: 520, l: -1, c: LINES.start },
  { id: 'link', name: 'أخد اللينك', p: 300, l: 0, c: LINES.fresh },
  { id: 'kyc', name: 'بيوثّق بياناته', p: 520, l: 0, c: LINES.fresh },
  { id: 'steps', name: 'أخد خطوات النقل', p: 300, l: 1, c: LINES.move },
  { id: 'request', name: 'بعت طلب النقل', p: 520, l: 1, c: LINES.move },
  { id: 'confirm', name: 'محتاج تأكيد', p: 740, l: 0, c: '#11141b', big: 1 },
  { id: 'registered', name: 'سجل من غير إيداع', p: 920, l: 0, c: LINES.trunk, agency: 1 },
  { id: 'deposit', name: 'أودع', p: 1080, l: 0, c: LINES.trunk, agency: 1 },
  { id: 'trading', name: 'بيتداول', p: 1240, l: 0, c: LINES.trunk, big: 1, agency: 1 },
  { id: 'asleep', name: 'نايم', p: 1070, l: 1, c: '#6b7180', agency: 1 },
  { id: 'left', name: 'ساب الوكالة', p: 890, l: 1, c: '#c22a1c', agency: 1, only: 1 },
];
const TRACKS = [
  { id: 'start', c: LINES.start, d: [[0, -12], [50, -12], [220, -180], [535, -180], [703, -12], [738, -12]], t: 15 },
  { id: 'fresh', c: LINES.fresh, d: [[0, 0], [740, 0]], t: 12 },
  { id: 'move', c: LINES.move, d: [[0, 12], [50, 12], [220, 180], [535, 180], [703, 12], [738, 12]], t: 14 },
  { id: 'trunk', c: LINES.trunk, d: [[740, 0], [1240, 0]], t: 10, w: 16 },
  { id: 'sleep', c: '#b9bec9', d: [[1240, 0], [1240, 90], [1150, 180], [890, 180]], dash: 1 },
  { id: 'rejected', c: LINES.fresh, d: [[500, 168], [340, 8]], dash: 1, w: 4 },
];

function Rails({ data }) {
  const pt = ([p, l]) => data.at(p, l).join(' ');
  return (
    <svg className="rails" width="10" height="10" aria-hidden="true">
      {TRACKS.map((t) => {
        const d = 'M' + t.d.map(pt).join('L');
        return (
          <g key={t.id}>
            <path d={d} fill="none" stroke={t.c} strokeWidth={t.w || 12} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={t.dash ? '2 14' : undefined} />
            {t.t && [0, 0.5].map((o) => (
              <rect key={o} className="train" x="-11" y="-4" width="22" height="8" rx="4" fill="#fff"><animateMotion dur={t.t + 's'} begin={-t.t * o + 's'} repeatCount="indefinite" rotate="auto" path={d} /></rect>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

// كارت صغير لما الماوس يقف على اسم: مين، وناقصه إيه، وآخر كلام إمتى
export const Tip = ({ p, children }) => <Tooltip delayDuration={120} side="top" className="tip" content={<><b><bdi>{p.name}</bdi></b><span>{has(p, 'reply') ? 'مستني رد ' + since(p.in) : has(p, 'done') ? 'تحت الوكالة' : 'ناقصه: ' + needs(p)}</span>{p.at && !has(p, 'reply') && <em>آخر كلام {since(p.at)}</em>}</>}>{children}</Tooltip>;
function Station({ data }) {
  const { s, people, count, filter, onOpen, onPerson, vertical, say } = data;
  const shown = people.slice(0, vertical ? 2 : s.l === 0 ? 3 : 4), side = vertical ? 'v' : s.l < 0 ? 'up' : s.l > 0 ? 'down' : 'mid';
  return (
    <div className={'station ' + side + (s.big ? ' big' : '') + (filter && !people.length ? ' dim' : '') + (count > 99 ? ' wide' : '')} style={{ '--c': s.c }}>
      <button className="stop" onClick={() => onOpen(s)} aria-label={s.name + '، ' + count + ' عميل'}><b>{num(count)}</b></button>
      <div className="plate"><button className="sname" onClick={() => onOpen(s)}>{s.name}</button></div>
      <div className="below">
        {!!people.length && <span className="crowd">
          {shown.map((p) => <Tip key={p.id} p={p}><button className={'pax' + (has(p, 'reply') ? ' hot' : '')} onPointerEnter={() => warm(p.id)} onClick={(e) => { e.stopPropagation(); onPerson(p); }} aria-label={p.name}><bdi>{first(p.name)}</bdi></button></Tip>)}
          {people.length > shown.length && <button className="pax more" onClick={() => onOpen(s)}>+{people.length - shown.length}</button>}
        </span>}
        {say && <button className="say" onClick={() => onPerson(say)}><bdi>{first(say.name)}</bdi> مستني {since(say.in)}</button>}
      </div>
    </div>
  );
}
const nodeTypes = { rails: Rails, station: Station };

function Inner({ vertical, width, filter, people, counts, sales, onOpen, onPerson, onEmpty }) {
  const rf = useReactFlow();
  const at = useMemo(() => vertical ? (p, l) => [width / 2 + l * Math.min(1.25, (width - 130) / 360), 60 + p * 1.2] : (p, l) => [1300 - p, 300 + l], [vertical, width]);
  const nodes = useMemo(() => {
    const base = { draggable: false, selectable: false, connectable: false, width: 2, height: 2 }, wait = people.filter((p) => has(p, 'reply')).sort((a, b) => Date.parse(a.in) - Date.parse(b.in)).slice(0, 2);
    return [
      { id: 'rails', type: 'rails', position: { x: 0, y: 0 }, data: { at }, zIndex: -1, ...base },
      ...STATIONS.filter((s) => !(s.only && sales)).map((s) => {
        const [x, y] = at(s.p, s.l * 180), here = people.filter((q) => q.stage === s.id).sort((a, b) => has(b, 'reply') - has(a, 'reply') || b.heat - a.heat);
        return { id: s.id, type: 'station', position: { x, y }, data: { s, people: here, count: counts[s.id] ?? here.length, filter, onOpen, onPerson, vertical, say: ['new', 'kyc', 'confirm'].includes(s.id) && !vertical ? wait.find((w) => w.stage === s.id) : null }, ...base };
      }),
    ];
  }, [at, filter, people, counts, sales, onOpen, onPerson, vertical]);
  useEffect(() => {
    const fit = () => vertical ? rf.setViewport({ x: 0, y: 0, zoom: 1 }) : rf.fitBounds({ x: -50, y: -28, width: 1490, height: 668 }, { padding: 0 });
    fit(); const t = setTimeout(fit, 120); window.addEventListener('resize', fit); return () => { clearTimeout(t); window.removeEventListener('resize', fit); };
  }, [vertical, width, rf]);
  return (
    <ReactFlow nodes={nodes} edges={[]} nodeTypes={nodeTypes} minZoom={0.4} maxZoom={1.8} panOnDrag={!vertical} zoomOnScroll={!vertical} zoomOnPinch={!vertical} zoomOnDoubleClick={false} preventScrolling={!vertical} nodesDraggable={false} nodesFocusable={false} onPaneClick={onEmpty} proOptions={{ hideAttribution: false }}>
      {!vertical && <Controls showInteractive={false} position="bottom-left" />}
    </ReactFlow>
  );
}
export default (props) => <ReactFlowProvider><Inner {...props} /></ReactFlowProvider>;
