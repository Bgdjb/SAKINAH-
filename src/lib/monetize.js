/* ================= إعدادات الربح والدعم =================
   عدّل هذا الملف فقط — كل شيء يظهر تلقائيًا في التطبيق. */

// 1) إعلانات جوجل أدسنس: ضع معرّف الناشر هنا (يبدأ بـ ca-pub-).
//    الإعلانات تظهر في الصفحات الترفيهية فقط — لا إعلانات في المصحف
//    ولا الأذكار ولا الأدعية ولا أثناء الصلاة.
export const ADSENSE_CLIENT = '' // مثال: 'ca-pub-1234567890123456'

// 2) روابط التبرعات: ضع روابطك هنا وستظهر فورًا في الإعدادات والصفحة الرئيسية.
export const DONATIONS = [
  // { id: 'paypal', label: 'PayPal', url: 'https://paypal.me/اسمك' },
  // { id: 'buymeacoffee', label: 'Buy Me a Coffee', url: 'https://buymeacoffee.com/اسمك' },
  // { id: 'patreon', label: 'Patreon', url: 'https://patreon.com/اسمك' },
  // { id: 'instapay', label: 'إنستاباي', url: 'https://ipn.ai/اسمك' },
]

export const activeDonations = () => DONATIONS.filter((d) => d && d.url)
