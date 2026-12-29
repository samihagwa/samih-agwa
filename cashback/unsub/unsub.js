/* Stops the news letters of the person who holds this link. The key sits after # in the address, so it is never sent to the site or written in its logs; nothing stops until the button is pressed, because mail apps open links by themselves. */
'use strict';
(() => {
  const API = 'https://aiugsafyyuiogghejjqw.supabase.co/functions/v1/cashback-api/unsub', t = location.hash.slice(1), b = document.querySelector('#b'), h = document.querySelector('h1'), p = document.querySelector('p');
  if (!/^[0-9a-f-]{36}$/i.test(t)) { h.textContent = 'الرابط ناقص'; p.textContent = 'افتحه من آخر رسالة وصلتك زي ما هو.'; b.hidden = true; return; }
  history.replaceState(null, '', location.pathname);
  b.addEventListener('click', async () => { b.disabled = true; b.textContent = 'لحظة...'; try { const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t }), credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw 0; h.textContent = 'الرسايل وقفت'; p.textContent = 'مش هيوصلك رسايل أخبار تاني. الكاش باك وأكواد الدخول شغالين عادي.'; b.hidden = true; } catch { b.disabled = false; b.textContent = 'جرّب تاني'; p.textContent = 'مفيش رد دلوقتي. استنى دقيقة ودوس تاني.'; } });
})();
