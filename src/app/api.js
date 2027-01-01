// الباب الوحيد للسيرفر. المتصفح عمره ما بيكلم قاعدة البيانات.
const URL_ = 'https://aiugsafyyuiogghejjqw.supabase.co/functions/v1/marzouq', K = 'mz_session';
let token = ''; try { token = localStorage.getItem(K) || ''; } catch { /* المتصفح قافل التخزين */ }
export const signedIn = () => !!token;
export const setToken = (t) => { token = t || ''; try { t ? localStorage.setItem(K, t) : localStorage.removeItem(K); } catch { /* هيفضل داخل لحد ما يقفل الصفحة */ } };
export async function call(path, body) {
  let r; try { r = await fetch(URL_ + path, { method: body === undefined ? 'GET' : 'POST', headers: { ...(body !== undefined && { 'content-type': 'application/json' }), ...(token && { authorization: 'Bearer ' + token }) }, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', referrerPolicy: 'no-referrer' }); } catch { throw new Error('offline'); }
  const d = await r.json().catch(() => ({})); if (r.ok) return d; if (r.status === 401 && d.error === 'sign_in') { setToken(''); window.dispatchEvent(new Event('mz-out')); } throw new Error(d.error || 'error');
}
