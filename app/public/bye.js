const t = new URLSearchParams(location.search).get('t') || '', m = document.getElementById('m'), b = document.getElementById('b');
b.addEventListener('click', async () => {
  b.disabled = true; m.textContent = 'لحظة…';
  try { const r = await fetch('https://aiugsafyyuiogghejjqw.supabase.co/functions/v1/marzouq/unsub', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ t }), referrerPolicy: 'no-referrer' }); if (!r.ok) throw 0; m.textContent = 'تمام، مش هيوصلك رسايل تاني من هنا.'; b.remove(); }
  catch { m.textContent = 'ما اتنفذتش. افتح اللينك من الإيميل تاني وجرب.'; b.disabled = false; }
});
