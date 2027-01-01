// كلام الشاشة في مكان واحد: الوقت، العدد، أسماء المحطات، ورسايل الغلط
export const plural = (n, [one, two, few, many]) => (n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? n + ' ' + few : n + ' ' + many);
export const CLIENTS = ['عميل واحد', 'عميلين', 'عملاء', 'عميل'];
export const ago = (at, now = Date.now()) => {
  const m = Math.max(0, Math.round((now - Date.parse(at)) / 6e4)), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (m < 1) return 'دلوقتي'; if (m < 60) return plural(m, ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة']); if (h < 24) return plural(h, ['ساعة', 'ساعتين', 'ساعات', 'ساعة']);
  if (d < 60) return plural(d, ['يوم', 'يومين', 'أيام', 'يوم']); const o = Math.round(d / 30); return o < 12 ? plural(o, ['شهر', 'شهرين', 'شهور', 'شهر']) : plural(Math.round(d / 365), ['سنة', 'سنتين', 'سنين', 'سنة']);
};
export const since = (at) => { const t = ago(at); return t === 'دلوقتي' ? t : 'من ' + t; };
const F = (o) => new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', ...o });
const fT = F({ hour: 'numeric', minute: '2-digit' }), fD = F({ day: 'numeric', month: 'long' }), fY = F({ day: 'numeric', month: 'long', year: 'numeric' });
export const clock = (at) => (at ? fT.format(new Date(at)) : '');
export const day = (at) => { if (!at) return ''; const d = new Date(at); return (d.getFullYear() === new Date().getFullYear() ? fD : fY).format(d); };
const dkey = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(d);
export const stamp = (at) => { const d = new Date(at), n = Date.now(), k = dkey(d); return k === dkey(new Date(n)) ? clock(at) : k === dkey(new Date(n + 864e5)) ? 'بكرة ' + clock(at) : k === dkey(new Date(n - 864e5)) ? 'امبارح ' + clock(at) : day(at) + '، ' + clock(at); };
const COMMON = /^(mohamed|mohammed|mohammad|muhamed|ahmed|ahmad|mahmoud|mostafa|محمد|احمد|أحمد|محمود|مصطفى|دكتور|عبد|أبو|ابو|أم|ام|abdel?|abo|abu|om|el|al|new)$/i;
export const first = (n) => { const w = String(n || '').trim().split(/\s+/); return COMMON.test(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0] || 'عميل'; };
export const num = (n) => Number(n || 0).toLocaleString('en-US');
export const CHANNEL = { ms: 'ماسنجر', ig: 'إنستجرام', wa: 'واتساب', tg: 'تليجرام', web: 'الموقع' };
export const PATH = { start: 'لسه بيبدأ', fresh: 'حساب جديد', move: 'نقل حساب' };
export const STAGE = { new: 'أول رسالة', course: 'أخد الكورس', open: 'بيفتح حساب', link: 'أخد اللينك', kyc: 'بيوثّق بياناته', steps: 'أخد خطوات النقل', request: 'بعت طلب النقل', confirm: 'محتاج تأكيد', registered: 'سجل من غير إيداع', deposit: 'أودع ولسه ما اتداولش', trading: 'بيتداول', asleep: 'نايم', left: 'ساب الوكالة', lost: 'مش مهتم' };
export const FILTERS = [{ id: 'reply', label: 'مستني رد' }, { id: 'follow', label: 'محتاج متابعة' }, { id: 'confirm', label: 'محتاج تأكيد' }, { id: 'done', label: 'سجل بالفعل' }];
export const heat = (h) => (h >= 60 ? ['سخن', 'h3'] : h >= 30 ? ['دافي', 'h2'] : ['بارد', 'h1']);
export const has = (p, f) => p.flags.includes(f);
export const VERDICT = { good: 'صح', half: 'نص صح', bad: 'غلط' };
export const COUNTRY = { EG: 'مصر', SA: 'السعودية', AE: 'الإمارات', KW: 'الكويت', QA: 'قطر', OM: 'عمان', BH: 'البحرين', JO: 'الأردن', IQ: 'العراق', LY: 'ليبيا', DZ: 'الجزائر', MA: 'المغرب', TN: 'تونس', SD: 'السودان', SY: 'سوريا', LB: 'لبنان', YE: 'اليمن', PS: 'فلسطين', TR: 'تركيا', DE: 'ألمانيا', IT: 'إيطاليا', FR: 'فرنسا', GB: 'بريطانيا', GR: 'اليونان', NL: 'هولندا', AT: 'النمسا', SE: 'السويد' };
export const country = (c) => COUNTRY[c] || c || '';
const ERR = { sign_in: 'الدخول انتهى. ادخل تاني.', bad_code: 'الكود مش صح أو وقته خلص. راجعه أو اطلب كود جديد.', email_format: 'الإيميل مكتوب ناقص. راجعه.', slow_down: 'استنى دقيقة وجرب تاني.', blocked: 'المحاولات كترت. جرب بعد ساعة.', not_allowed: 'الحاجة دي لسميح بس.', not_found: 'الحاجة دي مش موجودة. حدّث الصفحة.', empty: 'اكتب الكلام الأول.', proof: 'اكتب عملت إيه مع العميل عشان تتقفل.', decided: 'القرار ده اتاخد قبل كده.', telegram_token: 'التوكن مش صح. انسخه كامل من بوت فاذر.', telegram_refused: 'تليجرام رفض الطلب. اتأكد إن البوت أدمن في الجروب.', telegram_unreachable: 'تليجرام مش بيرد دلوقتي. جرب بعد شوية.', meta_fields: 'في خانة ناقصة أو مكتوبة غلط.', meta_token: 'توكن الصفحة انتهى أو مش صح. هات واحد جديد.', meta_permission: 'التوكن ناقصه صلاحية الرسايل.', meta_refused: 'ميتا رفضت الربط. راجع بيانات التطبيق.', meta_unreachable: 'ميتا مش بترد دلوقتي. جرب بعد شوية.', brain_key: 'المفتاح مش صح أو رصيده خلص.', brain_refused: 'كلود رفض الطلب. راجع رصيد الحساب.', brain_unreachable: 'كلود مش بيرد دلوقتي. جرب بعد شوية.', taken: 'الإيميل ده متسجل لحد تاني.', telegram_off: 'اربط بوت التليجرام الأول من صفحة الربط.', offline: 'النت فاصل. هنجرب تاني لوحدنا.' };
export const explain = (e) => ERR[e && e.message] || 'حصلت مشكلة ومحصلش حفظ. جرب تاني.';
