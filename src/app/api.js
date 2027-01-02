// الباب الوحيد للسيرفر. المتصفح عمره ما بيكلم قاعدة البيانات.
// كل الطلبات بتروح لعنوان واحد كنص عادي، فالمتصفح ما بيضيعش مشوار زيادة يستأذن فيه قبل كل سؤال.
const URL_ = 'https://aiugsafyyuiogghejjqw.supabase.co/functions/v1/marzouq/x', K = 'mz_session';
let token = ''; try { token = localStorage.getItem(K) || ''; } catch { /* المتصفح قافل التخزين */ }
export const signedIn = () => !!token;
export const setToken = (t) => { token = t || ''; chats.clear(); try { t ? localStorage.setItem(K, t) : localStorage.removeItem(K); } catch { /* هيفضل داخل لحد ما يقفل الصفحة */ } };
export async function call(p, b) {
  let r; try { r = await fetch(URL_, { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ p, t: token || undefined, b }), cache: 'no-store', referrerPolicy: 'no-referrer' }); } catch { throw new Error('offline'); }
  const d = await r.json().catch(() => ({})); if (r.ok) return d; if (r.status === 401 && d.error === 'sign_in') { setToken(''); window.dispatchEvent(new Event('mz-out')); } throw new Error(d.error || 'error');
}
// المحادثة اللي اتفتحت قبل كده بتظهر فورا وتتحدث من ورا. واللي الماوس واقف عليه بيتحمل قبل ما تضغط.
const chats = new Map(), going = new Map();
export const chatNow = (id) => chats.get(id);
export function loadChat(id) { if (going.has(id)) return going.get(id); const q = call('/chat?id=' + id).then((c) => { chats.set(id, c); return c; }).finally(() => going.delete(id)); going.set(id, q); return q; }
let hint; export const warm = (id) => { clearTimeout(hint); if (!chats.has(id)) hint = setTimeout(() => loadChat(id).catch(() => {}), 90); };
