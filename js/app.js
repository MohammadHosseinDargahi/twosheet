/* TwoSheet — main app logic (vanilla JS, hash-routed SPA)
   Storage: localStorage by default; optional sync to Google Sheets via
   a Google Apps Script web app (see js/apps-script/Code.gs + README). */
(function () {
  'use strict';
  const { CATEGORIES, STATUSES, MOODS, WHEEL_COLORS, seedState, uid } = window.TWOSHEET;
  const LS_KEY = 'twosheet-state-v2';
  const MONTHS_FA = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  let PERSIAN_MONTHS = MONTHS_FA;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* Older synced rows store drive.google.com/uc?id=… (or /thumbnail) links,
     which no longer render as images. Convert any Drive share/uc/file/
     thumbnail link to the direct lh3.googleusercontent.com image URL at
     display time (new uploads already store that form). */
  function displayImageUrl(url) {
    if (!url || typeof url !== 'string') return url;
    if (url.indexOf('lh3.googleusercontent.com/d/') !== -1) return url;
    let m = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    if (!m) m = url.match(/drive\.google\.com\/(?:uc|open|thumbnail)\?[^#]*\bid=([^&#]+)/);
    if (m) return 'https://lh3.googleusercontent.com/d/' + m[1];
    return url;
  }
  const faNum = (n) => Number(n || 0).toLocaleString(isEn() ? 'en-US' : 'fa-IR');
  const faDec = (n) => Number(n || 0).toLocaleString(isEn() ? 'en-US' : 'fa-IR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

  /* ---------- i18n (fa / en) ---------- */
  let LANG = 'fa';
  function isEn() { return LANG === 'en'; }
  function t(fa, en) { return isEn() ? en : fa; }
  function personName(v, faDef, enDef) { return (!v || v === faDef) ? (isEn() ? enDef : faDef) : v; }
  const MONTHS_EN = ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'];
  const LABELS_ORIG = { cat: {}, status: {}, mood: {} };
  Object.entries(CATEGORIES).forEach(([k, c]) => { LABELS_ORIG.cat[k] = c.label; });
  Object.entries(STATUSES).forEach(([k, s]) => { LABELS_ORIG.status[k] = s.label; });
  MOODS.forEach((m) => { LABELS_ORIG.mood[m.key] = m.label; });
  const LABELS_EN = {
    cat: { cafe: 'Cafe', restaurant: 'Restaurant', movie: 'Movies & Fun', shopping: 'Shopping', nature: 'Nature', home: 'At Home', study: 'Books & Learning', other: 'Other' },
    status: { planned: 'Upcoming', done: 'Done', paused: 'Paused', active: 'In progress' },
    mood: { excited: 'Excited', happy: 'Great', good: 'Good', calm: 'Calm', tired: 'Tired', sad: 'Sad' },
  };
  function applyDataLabels() {
    const en = isEn();
    Object.entries(CATEGORIES).forEach(([k, c]) => { c.label = en ? (LABELS_EN.cat[k] || LABELS_ORIG.cat[k]) : LABELS_ORIG.cat[k]; });
    Object.entries(STATUSES).forEach(([k, s]) => { s.label = en ? (LABELS_EN.status[k] || LABELS_ORIG.status[k]) : LABELS_ORIG.status[k]; });
    MOODS.forEach((m) => { m.label = en ? (LABELS_EN.mood[m.key] || LABELS_ORIG.mood[m.key]) : LABELS_ORIG.mood[m.key]; });
    PERSIAN_MONTHS = en ? MONTHS_EN : MONTHS_FA;
  }
  /* Exact-string dictionary for static HTML text nodes + placeholders/aria-labels */
  const STATIC_EN = {
    'TwoSheet 💑 دفتر دیجیتالی ما': 'TwoSheet 💑 Our Digital Journal',
    '🏠 خانه': '🏠 Home', '📍 قرارها': '📍 Dates', '📸 گالری': '📸 Gallery', '🎡 گردونه': '🎡 Wheel',
    '🗓️ تقویم': '🗓️ Calendar', '🗺️ نقشه': '🗺️ Map', 'ما': 'Us', 'درود! 👋': 'Hello! 👋',
    'امروز': 'Today', 'است؛ وقتشه یه خاطره‌ی تازه بسازیم.': 'is a great time to make a new memory.',
    '➕ قرار جدید': '➕ New Date', '📸 آپلود عکس': '📸 Upload Photo', 'از اول رابطه': 'Since day one',
    'روز با هم': 'days together', 'قرار و خاطره': 'Dates & Memories',
    'دسته فیلم': 'Movie category', 'فیلم و تفریح': 'Movies & Fun', 'سینما، تئاتر و…': 'Cinema, theatre & more',
    'این ماه': 'This month', 'قرار این ماه': 'dates this month', 'حال‌وهوای امروز': 'Today’s mood',
    'روی ایموجی بزن تا ثبت بشه': 'Tap an emoji to save it', 'م': 'M', 'من': 'Me', 'ت': 'Y', 'تو': 'You',
    'ترند احساسات — ۷ روز گذشته': 'Mood trend — last 7 days', 'صندوقچه‌ی هدف‌ها': 'Goals treasure box',
    '➕ هدف جدید': '➕ New goal', '📊 آمار سریع': '📊 Quick stats', 'میانگین امتیاز ⭐': 'Average rating ⭐',
    'عکس گالری 📸': 'Gallery photos 📸', 'پیشنهاد امروز برای ما': 'Today’s suggestion for us',
    'در حال آماده‌سازی پیشنهاد…': 'Preparing a suggestion…', 'خاطره‌های اخیر': 'Recent memories',
    'همه‌ی قرارها ←': 'All dates →', 'قرارها در ماه‌های اخیر': 'Dates in recent months',
    'گردونه': 'Wheel', 'گالری': 'Gallery', 'قرار جدید': 'New date', 'تقویم': 'Calendar',
    '📍 قرارها و خاطره‌ها': '📍 Dates & Memories', '📊 فیلترها': '📊 Filters', 'جدیدترین اول': 'Newest first',
    'قدیمی‌ترین اول': 'Oldest first', 'بالاترین امتیاز': 'Highest rated', 'نام (الفبا)': 'Name (A–Z)',
    'دسته': 'Category', 'وضعیت': 'Status', 'حداقل امتیاز': 'Minimum rating', 'همه امتیازها': 'Any rating',
    '⭐⭐⭐⭐⭐ فقط ۵ ستاره': '⭐⭐⭐⭐⭐ 5 stars only', '⭐⭐⭐⭐ به بالا': '⭐⭐⭐⭐ & up', '⭐⭐⭐ به بالا': '⭐⭐⭐ & up',
    'بازه‌ی تاریخ': 'Date range', 'تا': 'to', '↺ پاک‌کردن فیلترها': '↺ Clear filters',
    'هنوز هیچ قراری اینجا نیست': 'No dates here yet',
    'با این فیلترها چیزی پیدا نشد؛ فیلترها رو عوض کن یا اولین قرار رو ثبت کن!': 'Nothing matches these filters — try others, or add your first date!',
    '➕ افزودن قرار': '➕ Add date', '📸 گالری پولارویدی': '📸 Polaroid Gallery', 'نام عکس': 'Photo name',
    '💡 می‌تونی عکس رو روی صفحه بکشی و رها کنی تا آپلود بشه.': '💡 Drag & drop a photo anywhere on this page to upload it.',
    'هنوز عکسی نیست': 'No photos yet', 'اولین خاطره‌ی تصویری‌تون رو اینجا ثبت کنید.': 'Add your first visual memory.',
    '🎲 انتخاب تصادفی': '🎲 Random Pick', 'نمی‌دونید کجا برید؟ گردونه رو بچرخونید!': 'Can’t decide where to go? Spin the wheel!',
    'از بین:': 'From:', '✅ قرارهای رفته (پیشنهاد دوباره)': '✅ Past dates (revisit)',
    '🎯 قرارهای برنامه‌ریزی‌شده': '🎯 Planned dates', 'همه‌ی قرارها': 'All dates', 'بچرخون!': 'Spin!',
    'برای این فیلتر قراری نیست؛ اول چند تا قرار ثبت کنید 📍': 'No dates for this filter yet — add a few first 📍',
    '🗺️ محل': '🗺️ Location', '📸 عکس': '📸 Photo', '✏️ ویرایش': '✏️ Edit', '🎲 دوباره بچرخون': '🎲 Spin Again',
    '🕘 چرخش‌های اخیر': '🕘 Recent spins', '🗓️ تقویم و تایم‌لاین': '🗓️ Calendar & Timeline',
    '📅 تقویم': '📅 Calendar', '🧵 تایم‌لاین': '🧵 Timeline',
    'شنبه': 'Saturday', 'یکشنبه': 'Sunday', 'دوشنبه': 'Monday', 'سه‌شنبه': 'Tuesday',
    'چهارشنبه': 'Wednesday', 'پنجشنبه': 'Thursday', 'جمعه': 'Friday',
    'رفتیم ✅': 'Done ✅', 'بریم 🎯': 'Upcoming 🎯', 'در حال 🔄': 'In progress 🔄', 'فعلاً نه ⏸️': 'Paused ⏸️',
    'رویدادهای روز': 'Day events', '🗺️ نقشه‌ی خاطره‌ها': '🗺️ Memory Map', '📍 پیدا کردن مکان‌ها': '📍 Find locations',
    'مکان هر قرار روی نقشه نشان داده می‌شود؛ اگر جایی پیدا نشد، خودت روی نقشه انتخابش کن 📌': 'Each date’s place is shown on the map; if a place isn’t found, pick it yourself 📌',
    'کتابخانه‌ی نقشه لود نشد': 'Map library failed to load', 'اتصال اینترنت رو چک کنید و دوباره تلاش کنید.': 'Check your internet connection and try again.',
    '🔄 تلاش دوباره': '🔄 Retry', '📌 حالا روی نقشه، محل قرار رو کلیک کن…': '📌 Click the date’s place on the map…',
    '📍 قرارهای روی نقشه': '📍 Dates on the map', '🧭 هنوز روی نقشه نیستن': '🧭 Not on the map yet',
    'ساخته‌شده با ❤️ برای دو نفر': 'Made with ❤️ for two',
    'بعد از رفتن به قرار، اینجا امتیاز می‌دهیم ⭐': 'You’ll rate it here after the date ⭐',
    'جزئیات بیشتر (اختیاری)': 'More details (optional)', 'تاریخ را انتخاب کنید.': 'Please pick a date.',
    'ناحیه‌ی خطر': 'Danger zone', '＋ اولین قرار را اضافه کن': '＋ Add your first date',
    'نام قرار *': 'Date title *', 'نام قرار رو بنویسید.': 'Please enter a title.',
    '🎯 بریم': '🎯 Upcoming', '✅ رفتیم': '✅ Done', '🔄 در حال انجام': '🔄 In progress', '⏸️ فعلاً نه': '⏸️ Paused',
    'تاریخ *': 'Date *', 'مکان': 'Location', 'لینک نقشه (اختیاری)': 'Map link (optional)', 'امتیاز': 'Rating',
    'یادداشت': 'Note', 'عکس کاور': 'Cover photo', '📁 انتخاب عکس': '📁 Choose photo', 'حذف عکس': 'Remove photo',
    'لغو': 'Cancel', '💾 ذخیره قرار': '💾 Save date', 'عکس‌ها رو اینجا رها کن': 'Drop photos here',
    'یا کلیک کن تا از گالری انتخاب کنی': 'or click to pick from your gallery', 'توضیح عکس': 'Caption',
    'مربوط به قرار': 'Linked date', '📤 آپلود کن': '📤 Upload', '🗑️ حذف': '🗑️ Delete',
    '⚙️ تنظیمات ما': '⚙️ Our Settings', 'اسم من': 'My name', 'اسم تو': 'Their name',
    'تاریخ شروع رابطه': 'Relationship start date', 'برای محاسبه‌ی «روزهای با هم» در داشبورد استفاده می‌شه.': 'Used to calculate “days together” on the dashboard.',
    'آدرس Google Apps Script (اختیاری)': 'Google Apps Script URL (optional)',
    'اگه آدرس رو وارد کنید، تغییرات به Google Sheets شما هم فرستاده می‌شه. راهنما در README پروژه.': 'If set, changes are also sent to your Google Sheet. See the guide below.',
    '💾 ذخیره تنظیمات': '💾 Save settings', 'زبان رابط کاربری': 'UI language',
    'بلافاصله بعد از ذخیره، کل رابط به زبان انتخاب‌شده تغییر می‌کنه.': 'After saving, the whole UI switches to the selected language.',
    'فارسی': 'Persian',
    'تم ظاهری': 'Appearance theme', 'گرم و کاغذی': 'Warm & paper', 'زنده و رنگی': 'Vivid & colorful',
    'تم «زنده و رنگی» همان ظاهر قبلی برنامه است؛ هر وقت خواستید برگردید.': '“Vivid & colorful” is the app’s previous look — switch back anytime.',
    'نمایش حساب بوسه در برنامه': 'Show the Kisses account in the app',
    'اگر خاموش کنید، بخش حساب از ناوبری و داشبورد پنهان می‌شود؛ داده‌ها پاک نمی‌شوند.': 'When off, the account section hides from navigation and the dashboard; your data is not deleted.',
    'حساب': 'Account', 'حساب بوسه ما': 'Our Kisses account', 'موجودی فعلی': 'Current balance', 'بوسه': 'kisses',
    'بیشتر': 'More', 'گردونه 🎡': 'Wheel 🎡', 'تقویم 🗓️': 'Calendar 🗓️', 'نقشه 🗺️': 'Map 🗺️',
    'کشف کن': 'Discover', 'کشف کن ✨': 'Discover ✨',
    'گردونه، تقویم، نقشه، حساب و آهنگ ما اینجاست': 'Wheel, calendar, map, account and our music are here',
    'حساب 💋': 'Account 💋', 'آهنگ 🎵': 'Music 🎵', 'انتخاب تصادفی قرار': 'Random date picker',
    'تقویم و تایم‌لاین': 'Calendar & timeline', 'خاطره‌ها روی نقشه': 'Memories on the map',
    'کیف پول بوسه ما': 'Our kisses wallet', 'آهنگ ما و پلی‌لیست': 'Our song & playlist',
    'دریافتی این ماه': 'Earned this month', 'برداشت این ماه': 'Spent this month', 'تعداد تراکنش': 'Transactions',
    '＋ شارژ حساب': '＋ Add kisses', '－ برداشت از حساب': '－ Withdraw',
    'شارژ سریع 💚': 'Quick charge 💚', 'کارهای خوب، بوسه می‌آورد': 'Kind acts earn kisses',
    'برداشت سریع ❤️': 'Quick withdraw ❤️', 'خستگی در کنیم، بوسه خرج کنیم': 'Spend kisses on some pampering',
    'تاریخچه تراکنش‌ها': 'Transaction history', 'هنوز تراکنشی ثبت نشده': 'No transactions yet',
    'اولین شارژ را با یک کار خوب ثبت کنید 💋': 'Make your first charge with a kind act 💋',
    '＋ اولین شارژ': '＋ First charge', 'ثبت تراکنش': 'Add transaction', 'نوع تراکنش': 'Transaction type',
    'شارژ': 'Charge', 'برداشت': 'Withdraw', 'مبلغ (بوسه)': 'Amount (kisses)', 'دلیل': 'Reason',
    'چه کسی؟': 'Who?', 'هر دو': 'Both', 'یادداشت (اختیاری)': 'Note (optional)',
    '💋 ثبت در حساب': '💋 Save to account', '💋 حساب بوسه ما': '💋 Our Kisses Account',
    '🎵 آهنگ ما': '🎵 Our Song', 'آهنگ ما': 'Our song', '＋ افزودن آهنگ': '+ Add song',
    'لیست آهنگ‌های ما': 'Our songs', 'هنوز آهنگی ثبت نشده': 'No songs yet',
    'اولین آهنگ مشترک‌مان را اضافه کنید 🎵': 'Add our first shared song 🎵', '＋ اولین آهنگ': '+ First song',
    'افزودن آهنگ': 'Add song', 'عنوان آهنگ *': 'Song title *', 'عنوان آهنگ را بنویسید.': 'Please enter a song title.',
    'خواننده / گروه': 'Artist / band', 'لینک آهنگ (یوتیوب، اسپاتیفای یا فایل صوتی) *': 'Song link (YouTube, Spotify or audio file) *',
    'یک لینک درست وارد کنید.': 'Please enter a valid link.', 'چرا این آهنگ؟ (اختیاری)': 'Why this song? (optional)',
    '💾 ذخیره آهنگ': '💾 Save song', 'نمایش بخش آهنگ در برنامه': 'Show the music section in the app',
    'اگر خاموش کنید، بخش آهنگ از ناوبری و داشبورد پنهان می‌شود؛ داده‌ها پاک نمی‌شوند.': 'When off, the music section hides from navigation and the dashboard; your data is not deleted.',
    'حساب بوسه پنهان است': 'Kisses account is hidden', 'بخش آهنگ پنهان است': 'Music section is hidden',
    'همین روز سال پیش 📸': 'On this day last year 📸', 'این گوشی مال کیست؟ 👤': 'Whose phone is this? 👤',
    'منم 🙋': 'That’s me 🙋', 'توئی 🙋': 'That’s you 🙋',
    'مود هر نفر محرمانه می‌ماند تا هر دو ثبت کنید.': 'Each mood stays secret until you’ve both entered it.',
    'نیاز امروز (اختیاری)': 'Today’s need (optional)', '🤗 بغل می‌خوام': '🤗 I need a hug', '😌 آرامش': '😌 Calm',
    '😂 بخندیم': '😂 Let’s laugh', '📍 قرار دونفره': '📍 A date for two', '🤫 خلوت کوتاه': '🤫 A little quiet time',
    'امروزِ ما در یک خط ✍️': 'Today in one line ✍️', 'عوض‌کردن کاربر گوشی': 'Switch phone user',
    '🎲 هر چی شد': '🎲 Anything', '🌙 آرام امشب': '🌙 Calm tonight', '🎢 ماجراجویی': '🎢 Adventure',
    '🔁 دوباره زنده‌اش کنیم': '🔁 Relive it', '🚫 وتو': '🚫 Veto',
    'پنهان کردن بخش': 'Hide section', 'نمایش': 'Show',
    'همه آهنگ‌ها': 'All songs', 'بدون پوشه': 'Uncategorized', '＋ پوشه جدید': '+ New folder',
    '✏️ تغییر نام پوشه': '✏️ Rename folder', '🗑️ حذف پوشه': '🗑️ Delete folder',
    'نام پوشه *': 'Folder name *', 'ایموجی (اختیاری)': 'Emoji (optional)', '💾 ذخیره پوشه': '💾 Save folder',
    'پوشه جدید': 'New folder', 'ویرایش پوشه': 'Edit folder', 'پوشه': 'Folder',
    'این پوشه خالی است 📁': 'This folder is empty 📁', 'بالا': 'Up', 'پایین': 'Down',
    'تغییر مکان روی نقشه': 'Move on map', 'تغییر مکان': 'Move place',
    '📁 آپلود از دستگاه': '📁 Upload from device',
    'یا فایل صوتی از دستگاه انتخاب کنید': 'Or pick an audio file from your device', '📁 انتخاب فایل صوتی': '📁 Choose audio file',
    'حداکثر ۱۵ مگابایت — روی این دستگاه ذخیره و (اگر شیت وصل است) در درایو آپلود می‌شود تا پارتنر هم بشنود.': 'Up to 15 MB — stored on this device and (if Sheets is connected) uploaded to Drive so your partner can hear it too.',
    '⏮ قبلی': '⏮ Previous', 'بعدی ⏭': 'Next ⏭', '🔀 تصادفی': '🔀 Shuffle', '🔁 تکرار: همه': '🔁 Repeat: all',
    'پخش خودکار آهنگ بعدی برای فایل‌های صوتی و یوتیوب کار می‌کند.': 'Auto-next works for audio files and YouTube.',
    'عکس دو نفره صفحه اول': 'Couple photo on the home page', '📸 انتخاب عکس دو نفره': '📸 Choose couple photo',
    'یک عکس مشترک از شما دو نفر — بالای صفحه اول نمایش داده می‌شود. بهتر است صورت‌ها در یک‌سوم بالایی عکس باشند تا برش نخورند.': 'One shared photo of you two — shown at the top of the home page. Faces in the upper third work best so they don’t get cropped.',
    'ما دو نفر ❤️': 'Us two ❤️', 'تغییر عکس دو نفره': 'Change couple photo', 'پیش‌نمایش عکس دو نفره': 'Couple photo preview',
    'به TwoSheet خوش آمدید 💑': 'Welcome to TwoSheet 💑',
    'این دفتر دونفره‌ی شماست. برای اینکه صفحه‌ها خالی نباشند، چند خاطره‌ی نمونه گذاشته‌ایم — واقعی نیستند!': 'This is your shared journal for two. We added a few sample memories so the pages aren’t empty — they aren’t real!',
    'همین‌طور شروع کن (با نمونه‌ها)': 'Start with the samples', 'از صفر شروع کن (پاک‌کردن نمونه‌ها)': 'Start from scratch (clear samples)',
    'اتصال Google Sheets در ۵ قدم (اختیاری)': 'Connect Google Sheets in 5 steps (optional)',
    'بعداً از تنظیمات هم می‌توانید این‌ها را عوض کنید.': 'You can change these anytime in Settings.',
    '🚀 راه‌اندازی Google Sheets در ۵ قدم': '🚀 Set up Google Sheets in 5 steps',
    'برای ذخیره دائمی و سینک بین دو گوشی — با راهنمای قدم‌به‌قدم': 'For permanent storage and sync between two phones — step by step',
    'شروع': 'Start',
    'گام ۱: کپی کد برنامه': 'Step 1: Copy the app code',
    'دکمه‌ی زیر را بزنید؛ کد کامل در کادر پایین هم قابل مشاهده و انتخاب است.': 'Tap the button below; the full code is also visible and selectable in the box.',
    'مشاهده کد کامل': 'View full code',
    'گام ۲: باز کردن Apps Script': 'Step 2: Open Apps Script',
    'دکمه‌ی زیر را بزنید تا یک پروژه‌ی جدید در Apps Script ساخته شود. اگر قبلاً پروژه ساخته‌اید، همان را باز کنید.': 'Tap below to create a new Apps Script project. If you already made one, open that instead.',
    '↗ باز کردن Apps Script': '↗ Open Apps Script',
    'گام ۳: چسباندن کد و اجرای setup': 'Step 3: Paste the code and run setup',
    'کد نمونه‌ی سمت چپ را کامل پاک کنید و کد کپی‌شده را بچسبانید (Ctrl+V).': 'Delete the sample code on the left and paste yours (Ctrl+V).',
    'از منوی کشویی بالا تابع setup را انتخاب و ▶️ اجرا (Run) کنید.': 'Pick the setup function from the dropdown above and ▶️ Run it.',
    'اگر پنجره‌ی مجوز دیدید: Advanced ← Go to TwoSheet (unsafe) ← Allow.': 'If you see a permission screen: Advanced ← Go to TwoSheet (unsafe) ← Allow.',
    'گام ۴: انتشار وب‌اپ': 'Step 4: Deploy the web app',
    'Deploy ← New deployment ← روی ⚙️ بزنید و Web app را انتخاب کنید.': 'Deploy ← New deployment ← click ⚙️ and choose Web app.',
    'Execute as روی Me و Who has access روی Anyone باشد، بعد Deploy.': 'Set Execute as to Me and Who has access to Anyone, then Deploy.',
    'اگر دوباره مجوز خواست، Allow را بزنید و آدرس …/exec را کپی کنید.': 'If asked again, tap Allow and copy the …/exec URL.',
    'گام ۵: اتصال به برنامه': 'Step 5: Connect it to this app',
    'آدرس وب‌اپ (exec)': 'Web app URL (exec)',
    'ذخیره و پرکردن شیت — برنامه و داده‌های فعلی‌ات را به Sheets می‌فرستد.': 'Save & fill the sheet — sends this app’s current data to Sheets.',
    '💾 ذخیره و ارسال همه به سرور': '💾 Save & send everything',
    'قبلی': 'Back', 'بعدی': 'Next',
    '☁️ راهنمای فعال‌سازی Google Sheets (رایگان، ~۵ دقیقه)': '☁️ Google Sheets setup guide (free, ~5 min)',
    'دکمه‌ی «کپی کد Apps Script» رو بزنید.': 'Tap “Copy Apps Script code”.', 'یه فایل جدید در': 'Create a new file at',
    'بسازید ← منوی': '← Extensions menu:', '، کد نمونه رو پاک کنید و کد کپی‌شده رو بچسبونید.': ', delete the sample code and paste yours.',
    'تابع': 'the function', 'رو از لیست بالا انتخاب و ▶️ اجرا کنید (اگه خواست، دسترسی رو تأیید کنید).': 'from the dropdown above and run it ▶️ (approve access if asked).',
    'از': 'From', ': گزینه‌ی Execute as روی خودتون و Who has access روی': ': set Execute as to yourself and Who has access to',
    'باشه ← Deploy.': '← Deploy.', 'آدرس': 'the URL',
    'رو کپی کنید، اینجا در فیلد «آدرس Google Apps Script» بچسبونید و ذخیره کنید.': 'copy it, paste it into “Google Apps Script URL” above and save.',
    'از این به بعد تغییرات خودکار به Sheets می‌رن و با «☁️ دریافت از سرور» روی دستگاه دیگه همگام می‌شید.': 'From then on, changes sync to Sheets automatically, and “Fetch from server” syncs your other devices.',
    '📋 کپی کد Apps Script': '📋 Copy Apps Script code', '🔄 همگام‌سازی و پشتیبان': '🔄 Sync & Backup',
    '☁️ دریافت از سرور': '☁️ Fetch from server', '⬆️ ارسال همه به سرور': '⬆️ Send all to server', '⬇️ خروجی JSON': '⬇️ Export JSON', '⬆️ ورود JSON': '⬆️ Import JSON',
    '↺ برگردوندن به داده‌های نمونه': '↺ Restore sample data', '🧹 پاک‌کردن همه داده‌ها (شروع خالی)': '🧹 Clear all data (start empty)',
    'راهنما: برای خالی‌کردن برنامه از دکمه‌ی 🧹 پاک‌کردن استفاده کنید؛ دکمه‌ی ↺ برگردوندن، داده‌های نمونه را دوباره برمی‌گرداند.': 'Tip: use the 🧹 Clear button to empty the app; Restore brings the sample data back.',
    '🎉 نسخه‌ی جدید آماده است': '🎉 A new version is ready', 'بروزرسانی': 'Update', 'مطمئنید؟': 'Are you sure?',
    'این عمل قابل بازگشت نیست.': 'This cannot be undone.', 'بله، حذف کن': 'Yes, delete',
    /* attributes (placeholder / title / aria-label) */
    'تنظیمات': 'Settings', 'پروفایل ما': 'Our profile', 'حال‌وهوای من': 'My mood', 'حال‌وهوای تو': 'Their mood',
    'نمودار روند قرارها': 'Dates trend chart', 'جستجوی قرارها': 'Search dates', 'مرتب‌سازی': 'Sort',
    'از تاریخ': 'From date', 'تا تاریخ': 'To date', 'جستجوی عکس‌ها': 'Search photos', 'مرتب‌سازی عکس‌ها': 'Sort photos',
    'گردونه‌ی انتخاب تصادفی': 'Random pick wheel', 'نوع نمایش': 'View type', 'ماه قبل': 'Previous month',
    'ماه بعد': 'Next month', 'نقشه قرارها': 'Dates map', 'ناوبری موبایل': 'Mobile navigation',
    'خانه': 'Home', 'قرارها': 'Dates', 'نقشه': 'Map', 'افزودن قرار جدید': 'Add new date',
    'بستن': 'Close', 'مشاهده عکس': 'View photo', 'TwoSheet — صفحه اصلی': 'TwoSheet — Home', 'ناوبری اصلی': 'Main navigation',
    'جستجو در قرارها، مکان یا یادداشت…': 'Search dates, places or notes…', 'جستجو در گالری…': 'Search gallery…',
    'مثلاً: کافه رویال': 'e.g. Royal Café', 'کافه رویال، ولیعصر': 'Royal Café, Valiasr St.',
    'قهوه‌شون خیلی عالی بود…': 'Their coffee was amazing…', '…یا لینک مستقیم عکس (https://)': '…or a direct image URL (https://)',
    'مثلاً: غروب قشنگ کنار دریا 🌅': 'e.g. A beautiful sunset by the sea 🌅', 'مثلاً: سارا': 'e.g. Sara', 'مثلاً: علی': 'e.g. Ali',
  };
  /* Dynamic phrases (toasts, confirms, one-offs not in static HTML) */
  const DYN_EN = {
    'مطمئنید؟': 'Are you sure?', 'این عمل قابل بازگشت نیست.': 'This cannot be undone.',
    'دریافت از سرور؟': 'Fetch from server?',
    'بسته شود؟': 'Close without saving?', 'تغییرات ذخیره نشده دور ریخته شود؟': 'Discard unsaved changes?', 'دور بریز': 'Discard',
    'پاک کردن همه داده‌ها؟': 'Clear all data?',
    'همه‌ی قرارها، عکس‌ها، هدف‌ها و حال‌وهواها از این مرورگر پاک می‌شود. تنظیمات شما (اسم‌ها، زبان و آدرس سرور) باقی می‌ماند. توجه: داده‌هایی که قبلاً به Google Sheets فرستاده‌اید در شیت باقی می‌مانند.': 'All dates, photos, goals and moods will be deleted from this browser. Your settings (names, language, server URL) stay. Note: data already sent to Google Sheets stays in the sheet.',
    'همه‌ی داده‌ها پاک شد؛ شروع خالی 🧹': 'All data cleared — fresh start 🧹',
    'عکس دو نفره ذخیره شد 📸': 'Couple photo saved 📸', 'عکس دو نفره حذف شد 🗑️': 'Couple photo removed 🗑️',
    'موجودی کافی نیست 💋': 'Not enough kisses 💋', 'حذف شد 🗑️': 'Deleted 🗑️',
    'پوشه ذخیره شد 📁': 'Folder saved 📁', 'پوشه حذف شد 🗑️': 'Folder deleted 🗑️',
    'داده‌های سرور جایگزین داده‌های فعلی مرورگر می‌شود؛ اگر شیت خالی باشد همه‌ی داده‌های فعلی پاک می‌شوند. ادامه می‌دهید؟': 'Server data will replace the data currently in this browser; if the sheet is empty, current data will be lost. Continue?',
    'حذف قرار؟': 'Delete this date?', 'حذف عکس؟': 'Delete this photo?', 'حذف هدف؟': 'Delete this goal?',
    'برگرداندن داده نمونه؟': 'Restore sample data?',
    'این عکس از گالری حذف می‌شود.': 'This photo will be removed from the gallery.',
    'همه‌ی تغییرات فعلی پاک می‌شود و داده‌های نمونه برگردانده می‌شوند.': 'All current changes will be lost and sample data will be restored.',
    'حافظه‌ی مرورگر پر شده؛ عکس‌های بزرگ ذخیره نمی‌شن ⚠️': 'Browser storage is full; large photos may not save ⚠️',
    'در حال دریافت از سرور… ☁️': 'Fetching from server… ☁️',
    'همگام‌سازی انجام شد ✅': 'Sync complete ✅',
    'اتصال به سرور ناموفق بود؛ داده‌های محلی دست‌نخورده موندن ⚠️': 'Could not reach the server; your local data is untouched ⚠️',
    'اول آدرس Apps Script رو در تنظیمات وارد کنید ⚙️': 'Enter your Apps Script URL in Settings first ⚙️',
    'هدف حذف شد 🗑️': 'Goal deleted 🗑️', 'فیلترها پاک شدند ↺': 'Filters cleared ↺',
    'نام و تاریخ قرار لازمه ⚠️': 'Title and date are required ⚠️',
    'خواندن عکس ناموفق بود ⚠️': 'Could not read that image ⚠️',
    'یه عکس انتخاب کنید 📸': 'Choose a photo first 📸',
    'فقط فایل عکس انتخاب کنید 🖼️': 'Please choose an image file 🖼️',
    'عکس حذف شد 🗑️': 'Photo deleted 🗑️',
    'تنظیمات ذخیره شد ⚙️': 'Settings saved ⚙️',
    'پشتیبان دانلود شد ⬇️': 'Backup downloaded ⬇️',
    'داده‌ها با موفقیت وارد شدند 🎉': 'Data imported successfully 🎉',
    'فایل پشتیبان معتبر نیست ⚠️': 'That backup file is not valid ⚠️',
    'داده‌ها به حالت نمونه برگشتند ↺': 'Sample data restored ↺',
    'کد Apps Script کپی شد 📋 حالا در Google Sheets بچسبونید و مراحل راهنما رو ادامه بدید': 'Apps Script code copied 📋 Paste it in Google Sheets and follow the guide',
    'کپی خودکار نشد؛ فایل js/apps-script/Code.gs رو باز کنید و دستی کپی کنید 📋': 'Auto-copy failed; open js/apps-script/Code.gs and copy it manually 📋',
    'کپی خودکار نشد؛ کد را از کادر پایین انتخاب و کپی کنید 📋': 'Auto-copy failed; select the code in the box below and copy it 📋',
    'خوش آمدید به دفترمون 💑 داده‌های نمونه بارگذاری شد؛ از ⚙️ تنظیمات اسم‌ها و تاریخ شروع رابطه رو عوض کنید.': 'Welcome to your journal 💑 Sample data is loaded — set your names and start date in ⚙️ Settings.',
    'مکانی از روی آدرس‌ها پیدا نشد؛ از «انتخاب روی نقشه» استفاده کنید 📌': 'No places found from those addresses; use “Pick on map” 📌',
    'حالا روی نقشه کلیک کنید تا مکان ثبت بشه 📌': 'Click on the map to place it 📌',
    'همه‌ی مکان‌های دارای آدرس پیدا شدن ✅': 'Every addressed place is on the map ✅',
  };
  const DYN_PATTERNS = [
    [/^قرار «(.+)» با موفقیت اضافه شد 🎉$/, 'Added "$1" successfully 🎉'],
    [/^قرار «(.+)» به‌روز شد ✅$/, 'Updated "$1" ✅'],
    [/^قرار «(.+)» حذف شد 🗑️$/, 'Deleted "$1" 🗑️'],
    [/^پیشرفت هدف «(.+)» به‌روز شد 🎯$/, 'Progress of “$1” updated 🎯'],
    [/^هدف «(.+)» حذف می‌شود\.$/, 'The goal “$1” will be deleted.'],
    [/^«(.+)» حذف می‌شه\. عکس‌های مربوطه در گالری می‌مونن\.$/, '“$1” will be deleted. Its photos stay in the gallery.'],
    [/^گردونه انتخاب کرد: «(.+)» 🎲$/, 'The wheel picked “$1” 🎲'],
    [/^عکس به گالری اضافه شد 🎉$/, 'Photo added to the gallery 🎉'],
    [/^مکان «(.+)» روی نقشه ثبت شد 📍$/, 'Location of “$1” saved on the map 📍'],
    [/^(.+) مکان روی نقشه پیدا شد 🗺️$/, '$1 location(s) found on the map 🗺️'],
    [/^قرارهای دسته‌ی «(.+)» رو می‌بینید 📍$/, 'Showing the “$1” dates 📍'],
  ];
  function translateDynamic(s) {
    if (!isEn() || typeof s !== 'string') return s;
    if (STATIC_EN[s]) return STATIC_EN[s];
    if (DYN_EN[s]) return DYN_EN[s];
    for (const [re, rep] of DYN_PATTERNS) { if (re.test(s)) return s.replace(re, rep); }
    return s;
  }
  const _origText = new WeakMap();
  const _origAttr = new WeakMap();
  function applyStaticLang() {
    const en = isEn();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (!p || p.tagName === 'SCRIPT' || p.tagName === 'STYLE') return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((n) => {
      if (!_origText.has(n)) _origText.set(n, n.nodeValue.trim());
      const orig = _origText.get(n);
      const lead = (n.nodeValue.match(/^\s*/) || [''])[0];
      const trail = (n.nodeValue.match(/\s*$/) || [''])[0];
      if (en) { if (STATIC_EN[orig]) n.nodeValue = lead + STATIC_EN[orig] + trail; }
      else if (n.nodeValue.trim() !== orig) n.nodeValue = lead + orig + trail;
    });
    $$('[placeholder],[title],[aria-label]').forEach((el) => {
      ['placeholder', 'title', 'aria-label'].forEach((attr) => {
        if (!el.hasAttribute(attr)) return;
        const store = _origAttr.get(el) || {};
        if (store[attr] === undefined) { store[attr] = el.getAttribute(attr); _origAttr.set(el, store); }
        const orig = store[attr];
        if (en) { if (STATIC_EN[orig]) el.setAttribute(attr, STATIC_EN[orig]); }
        else el.setAttribute(attr, orig);
      });
    });
  }
  /* ---------- theme (paper = current muted look, vivid = previous look) ---------- */
  let THEME = 'paper';
  function isVivid() { return THEME === 'vivid'; }
  const PAPER_CAT_SNAPSHOT = {};
  Object.entries(CATEGORIES).forEach(([k, c]) => { PAPER_CAT_SNAPSHOT[k] = { gradient: c.gradient, color: c.color }; });
  const PAPER_WHEEL = WHEEL_COLORS.slice();
  const VIVID_CAT = {
    cafe: { gradient: 'linear-gradient(135deg,#FFB3D9,#FFD700)', color: '#FF6B9D' },
    restaurant: { gradient: 'linear-gradient(135deg,#FF99D1,#FF6B9D)', color: '#E63385' },
    movie: { gradient: 'linear-gradient(135deg,#C4B5FD,#A855F7)', color: '#A855F7' },
    shopping: { gradient: 'linear-gradient(135deg,#7DD3FC,#0EA5E9)', color: '#0EA5E9' },
    nature: { gradient: 'linear-gradient(135deg,#6EE7B7,#10B981)', color: '#10B981' },
    home: { gradient: 'linear-gradient(135deg,#FFCCE1,#FFB3D9)', color: '#FF99D1' },
    study: { gradient: 'linear-gradient(135deg,#BAE6FD,#38BDF8)', color: '#38BDF8' },
    other: { gradient: 'linear-gradient(135deg,#FCD34D,#F59E0B)', color: '#F59E0B' },
  };
  const VIVID_WHEEL = ['#FF6B9D', '#0EA5E9', '#A855F7', '#F59E0B', '#10B981', '#FF99D1', '#38BDF8', '#EF4444'];
  function applyTheme(th) {
    THEME = th === 'vivid' ? 'vivid' : 'paper';
    document.documentElement.dataset.theme = THEME;
    Object.entries(CATEGORIES).forEach(([k, c]) => {
      const src = isVivid() ? VIVID_CAT[k] : PAPER_CAT_SNAPSHOT[k];
      if (src) { c.gradient = src.gradient; c.color = src.color; }
    });
    WHEEL_COLORS.splice(0, WHEEL_COLORS.length, ...(isVivid() ? VIVID_WHEEL : PAPER_WHEEL));
  }

  function applyLanguage(lang) {
    LANG = lang === 'en' ? 'en' : 'fa';
    document.documentElement.lang = LANG;
    document.documentElement.dir = isEn() ? 'ltr' : 'rtl';
    document.title = isEn() ? 'TwoSheet 💑 Our Digital Journal' : 'TwoSheet 💑 دفتر دیجیتالی ما';
    applyDataLabels();
    if (typeof buildCategoryOptions === 'function') buildCategoryOptions();
    if (typeof buildFilterChips === 'function') buildFilterChips();
    applyStaticLang();
  }

  /* ---------- dates / Jalali helpers ---------- */
  function parseISO(iso) {
    if (!iso) return null;
    const s = String(iso);
    if (s.indexOf('T') !== -1) {
      /* Legacy payloads: a Sheets Date cell serialized as a UTC ISO datetime.
         The intended calendar day is in the spreadsheet timezone (Asia/Tehran
         for this app), so recover it there instead of slicing the UTC date
         (which is off by one day around midnight). */
      const dt = new Date(s);
      if (isNaN(dt)) return null;
      try {
        const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(dt);
        return parseISO(parts);
      } catch (e) {
        return null;
      }
    }
    const d = new Date(s.slice(0, 10) + 'T12:00:00');
    return isNaN(d) ? null : d;
  }
  function toISODate(d) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + dd;
  }
  function todayISO() { return toISODate(new Date()); }
  function jalaliParts(date) {
    const parts = new Intl.DateTimeFormat('fa-IR-u-nu-latn-ca-persian', { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date);
    const o = {};
    parts.forEach((p) => { o[p.type] = parseInt(p.value, 10); });
    return { jy: o.year, jm: o.month, jd: o.day };
  }
  function fmtJalali(iso, withWeekday) {
    const d = parseISO(iso); if (!d || isNaN(d)) return '—';
    if (isEn()) {
      const optsEn = withWeekday
        ? { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }
        : { month: 'long', day: 'numeric', year: 'numeric' };
      return new Intl.DateTimeFormat('en-US', optsEn).format(d);
    }
    const opts = withWeekday
      ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
      : { day: 'numeric', month: 'long', year: 'numeric' };
    return new Intl.DateTimeFormat('fa-IR', opts).format(d);
  }
  function fmtJalaliShort(iso) {
    const d = parseISO(iso); if (!d || isNaN(d)) return '—';
    if (isEn()) return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(d);
    return new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'numeric', year: 'numeric' }).format(d);
  }
  function daysBetween(aISO, bISO) {
    const a = parseISO(aISO), b = parseISO(bISO);
    if (!a || !b) return 0;
    return Math.round((b - a) / 86400000);
  }
  function monthKeyOf(iso) { const p = jalaliParts(parseISO(iso)); return p.jy + '-' + p.jm; }
  function currentMonthKey(offset) {
    const t = jalaliParts(new Date());
    let jy = t.jy, jm = t.jm + (offset || 0);
    while (jm < 1) { jm += 12; jy--; } while (jm > 12) { jm -= 12; jy++; }
    return { jy, jm, key: jy + '-' + jm };
  }
  /* Gregorian (UTC noon) date for a Jalali y/m/d — scan ±40 days around the estimate */
  function gregorianForJalali(jy, jm, jd) {
    const base = Date.UTC(jy + 621, jm - 1, Math.min(jd || 1, 28), 12);
    for (let off = -40; off <= 40; off++) {
      const d = new Date(base + off * 86400000);
      const p = jalaliParts(d);
      if (p.jy === jy && p.jm === jm && p.jd === (jd || 1)) return d;
    }
    return new Date(base);
  }
  function daysInJalaliMonth(jy, jm) {
    const first = gregorianForJalali(jy, jm, 1);
    const nm = jm === 12 ? { jy: jy + 1, jm: 1 } : { jy, jm: jm + 1 };
    const next = gregorianForJalali(nm.jy, nm.jm, 1);
    return Math.round((next - first) / 86400000);
  }

  /* ---------- state ---------- */
  let state = null;
  let wasSeeded = false;
  function loadState() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) { state = JSON.parse(raw); return; }
    } catch (e) { /* corrupted storage -> reseed below */ }
    state = seedState(); wasSeeded = true; saveState(false);
  }
  function saveState(remoteAction, payload) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { toast('حافظه‌ی مرورگر پر شده؛ عکس‌های بزرگ ذخیره نمی‌شن ⚠️', 'error'); }
    if (remoteAction && state.settings.apiUrl) syncToRemote(remoteAction, payload || {});
  }
  function findDate(id) { return state.dates.find((d) => d.id === id); }
  function datesSortedDesc() { return [...state.dates].sort((a, b) => (a.date < b.date ? 1 : -1)); }

  /* ---------- remote (Google Apps Script) ---------- */
  /* Apps Script web apps can't be read cross-origin (CORS), so:
     writes go fire-and-forget with no-cors (request still arrives),
     reads use JSONP (<script> tag) against doGet's ?callback= support. */
  function syncToRemote(action, payload) {
    const url = state.settings.apiUrl; if (!url) return;
    fetch(url, {
      method: 'POST', mode: 'no-cors', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action }, payload)),
    }).catch((e) => console.warn('[TwoSheet] sync queued locally only:', action, e));
  }
  function jsonpGet(url, params) {
    return new Promise(function (resolve, reject) {
      const cb = '__twosheet_cb_' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
      const script = document.createElement('script');
      let timer = null;
      function cleanup() {
        clearTimeout(timer);
        delete window[cb];
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      timer = setTimeout(function () { cleanup(); reject(new Error('timeout')); }, 20000);
      window[cb] = function (payload) { cleanup(); resolve(payload); };
      script.onerror = function () { cleanup(); reject(new Error('network')); };
      const qs = Object.keys(params).map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(params[k])).join('&');
      script.src = url + (url.includes('?') ? '&' : '?') + qs + '&callback=' + cb;
      document.head.appendChild(script);
    });
  }
  /* Silent fetch used after uploads/push so local data-URL media gets
     replaced by the server's Drive URLs. Throws on failure. */
  async function fetchServerData() {
    const url = (state.settings.apiUrl || '').trim();
    if (!url) throw new Error('no url');
    const data = await jsonpGet(url, { action: 'getAll' });
    const incoming = data && data.data ? data.data : data;
    if (!incoming || !Array.isArray(incoming.dates)) throw new Error('invalid response');
    const localMusicFlags = {};
    (state.music || []).forEach((s) => { if (s.local) localMusicFlags[s.id] = true; });
    state.dates = incoming.dates; state.photos = incoming.photos || [];
    state.goals = incoming.goals || state.goals; state.moods = incoming.moods || {};
    if (Array.isArray(incoming.wallet)) state.wallet = incoming.wallet;
    if (Array.isArray(incoming.music)) {
      state.music = incoming.music.map((s) => localMusicFlags[s.id] ? Object.assign({}, s, { local: true }) : s);
    }
    if (Array.isArray(incoming.musicFolders)) state.musicFolders = incoming.musicFolders;
    if (Array.isArray(incoming.capsules)) state.capsules = incoming.capsules;
    if (incoming.settings) state.settings = Object.assign(state.settings, incoming.settings, { apiUrl: url });
    saveState(false);
    return true;
  }
  async function pullRemote() {
    const url = (state.settings.apiUrl || '').trim();
    if (!url) { toast('اول آدرس Apps Script رو در تنظیمات وارد کنید ⚙️', 'warning'); return; }
    if (!(await confirmDialog('دریافت از سرور؟', 'داده‌های سرور جایگزین داده‌های فعلی مرورگر می‌شود؛ اگر شیت خالی باشد همه‌ی داده‌های فعلی پاک می‌شوند. ادامه می‌دهید؟', 'دریافت کن', 'primary'))) return;
    toast('در حال دریافت از سرور… ☁️', 'info');
    try {
      await fetchServerData();
      renderAll();
      toast('همگام‌سازی انجام شد ✅', 'success');
    } catch (e) {
      toast('اتصال به سرور ناموفق بود؛ داده‌های محلی دست‌نخورده موندن ⚠️', 'error');
    }
  }

  /* ---------- toast ---------- */
  const TOAST_STYLE = {
    success: { bg: '#7D8C74', icon: '✅' }, error: { bg: '#B14A3F', icon: '⛔' },
    warning: { bg: '#C19A5B', icon: '⚠️' }, info: { bg: '#758C62', icon: 'ℹ️' },
  };
  const TOAST_STYLE_VIVID = {
    success: { bg: '#10B981', icon: '✅' }, error: { bg: '#EF4444', icon: '⛔' },
    warning: { bg: '#F59E0B', icon: '⚠️' }, info: { bg: '#0EA5E9', icon: 'ℹ️' },
  };
  function toast(msg, type) {
    msg = translateDynamic(msg);
    type = type || 'success';
    const s = (isVivid() ? TOAST_STYLE_VIVID : TOAST_STYLE)[type] || TOAST_STYLE.success;
    const el = document.createElement('div');
    el.className = 'toast flex items-center gap-3 text-white px-4 py-3.5 rounded-xl text-sm font-medium';
    el.style.background = s.bg;
    el.innerHTML = '<span class="text-lg" aria-hidden="true">' + s.icon + '</span><span class="flex-1 leading-6">' + esc(msg) + '</span>' +
      '<button type="button" class="opacity-80 hover:opacity-100 text-base px-1" aria-label="بستن اعلان">✕</button>';
    const dismiss = () => { el.classList.add('leaving'); setTimeout(() => el.remove(), 300); };
    el.querySelector('button').addEventListener('click', dismiss);
    const box = $('#toasts'); box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(dismiss, 3600);
  }

  /* ---------- modals ---------- */
  function openModal(id) {
    const m = document.getElementById(id); if (!m) return;
    /* Cancel any pending close: a reopened modal (e.g. the second confirm
       dialog right after the first) must not be hidden by the old timer. */
    if (m._closeTimer) { clearTimeout(m._closeTimer); m._closeTimer = null; }
    m.classList.remove('hidden'); m.classList.remove('modal-closing');
    document.body.style.overflow = 'hidden';
    const candidates = m.querySelectorAll('input,select,textarea,button:not([data-close])');
    const first = Array.from(candidates).find((el) => el.offsetParent !== null) || candidates[0];
    /* No autofocus on small screens: the mobile keyboard would cover the form. */
    if (window.innerWidth >= 640) {
      setTimeout(() => { if (first) first.focus({ preventScroll: true }); }, 60);
    }
  }
  function closeModalEl(m) {
    if (!m || m.classList.contains('hidden')) return;
    m.classList.add('modal-closing');
    if (m._closeTimer) clearTimeout(m._closeTimer);
    m._closeTimer = setTimeout(() => {
      m._closeTimer = null;
      if (!m.classList.contains('modal-closing')) return; /* reopened meanwhile */
      m.classList.add('hidden'); m.classList.remove('modal-closing');
      if (!document.querySelector('.modal:not(.hidden)')) document.body.style.overflow = '';
    }, 190);
  }
  function closeModal(idOrEl) {
    const m = typeof idOrEl === 'string' ? document.getElementById(idOrEl) : idOrEl;
    closeModalEl(m);
  }
  /* All ✕ buttons, backdrops and Cancel buttons carry data-close */
  document.addEventListener('click', async (e) => {
    const closer = e.target.closest('[data-close]');
    if (!closer) return;
    const m = closer.closest('.modal');
    if (!m) return;
    if (m.id === 'dateModal' && typeof isDateFormDirty === 'function' && isDateFormDirty()) {
      const ok = await confirmDialog('بسته شود؟', 'تغییرات ذخیره نشده دور ریخته شود؟', 'دور بریز', 'primary');
      if (!ok) return;
    }
    closeModalEl(m);
  });
  let confirmResolver = null;
  function confirmDialog(title, text, yesLabel, tone) {
    $('#confirmTitle').textContent = translateDynamic(title);
    $('#confirmText').textContent = translateDynamic(text);
    const yesBtn = $('#confirmYes');
    yesBtn.textContent = translateDynamic(yesLabel || 'بله، حذف کن');
    yesBtn.className = 'btn flex-1 h-11 text-sm text-white shadow-small ' + (tone === 'primary' ? 'bg-brand-500 hover:bg-brand-600' : 'bg-red-500 hover:bg-red-600');
    openModal('confirmModal');
    return new Promise((resolve) => { confirmResolver = resolve; });
  }
  $('#confirmYes').addEventListener('click', () => { closeModal('confirmModal'); if (confirmResolver) confirmResolver(true); confirmResolver = null; });
  $('#confirmNo').addEventListener('click', () => { closeModal('confirmModal'); if (confirmResolver) confirmResolver(false); confirmResolver = null; });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = $$('.modal:not(.hidden)');
    if (open.length) { closeModalEl(open[open.length - 1]); if (confirmResolver && open[open.length - 1].id === 'confirmModal') { confirmResolver(false); confirmResolver = null; } }
  });

  /* ---------- stars ---------- */
  function starsHTML(value, sizeCls) {
    let out = '';
    for (let i = 1; i <= 5; i++) {
      out += '<span class="' + (sizeCls || 'text-base') + ' leading-none" style="color:' + (i <= value ? '#F59E0B' : '#D8D2CA') + '" aria-hidden="true">★</span>';
    }
    return out;
  }
  function buildStarsInput(container, initial) {
    container.dataset.value = String(initial || 0);
    paintStarsInput(container, initial || 0);
  }
  function paintStarsInput(container, value) {
    let out = '';
    for (let i = 1; i <= 5; i++) {
      out += '<button type="button" class="star-btn" data-star="' + i + '" aria-label="' + faNum(i) + ' ستاره" style="color:' + (i <= value ? '#F59E0B' : '#D8D2CA') + '">★</button>';
    }
    container.innerHTML = out;
  }
  function getStarsValue(container) { return parseInt(container.dataset.value || '0', 10); }
  document.addEventListener('mouseover', (e) => {
    const b = e.target.closest('.stars-input .star-btn'); if (!b) return;
    paintStarsInput(b.closest('.stars-input'), parseInt(b.dataset.star, 10));
  });
  document.addEventListener('mouseout', (e) => {
    const box = e.target.closest && e.target.closest('.stars-input'); if (!box) return;
    if (!box.contains(e.relatedTarget)) paintStarsInput(box, getStarsValue(box));
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.stars-input .star-btn'); if (!b) return;
    const box = b.closest('.stars-input');
    const v = parseInt(b.dataset.star, 10);
    const next = getStarsValue(box) === v ? 0 : v; /* click same star again clears */
    box.dataset.value = String(next); paintStarsInput(box, next);
  });

  /* ---------- image helpers ---------- */
  function fileToDataURL(file, maxDim) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const max = maxDim || 1000;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }

  /* ---------- shared card ---------- */
  function coverHTML(d) {
    const cat = CATEGORIES[d.category] || CATEGORIES.other;
    return '<div class="relative h-40 overflow-hidden rounded-t-[12px]" style="background:' + cat.gradient + '">' +
      '<div class="absolute inset-0 grid place-items-center text-6xl opacity-90" aria-hidden="true">' + cat.emoji + '</div>' +
      (d.image ? '<img src="' + esc(displayImageUrl(d.image)) + '" alt="' + esc(d.title) + '" loading="lazy" class="absolute inset-0 w-full h-full object-cover" onerror="this.remove()">' : '') +
      '<div class="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 grid place-items-center text-white text-2xl" aria-hidden="true">🔍</div>' +
      '<span class="absolute top-3 right-3 bg-white/90 backdrop-blur px-2.5 py-1 rounded-md text-base shadow-subtle" title="' + esc(cat.label) + '">' + cat.emoji + '</span>' +
      '</div>';
  }
  function statusBadge(status) {
    const s = STATUSES[status] || STATUSES.planned;
    return '<span class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ' + s.classes + '">' + s.emoji + ' ' + s.label + '</span>';
  }
  const SVG_ICONS = {
    link: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"/></svg>',
    camera: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"/><path d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z"/></svg>',
    pin: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"/></svg>',
    edit: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.862 3.487a2.25 2.25 0 113.182 3.182L7.5 19.213l-4.157 1.107 1.107-4.157L16.862 3.487z"/></svg>',
    trash: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>',
  };
  function memoryCardHTML(d) {
    const [me, partner] = [personName(state.settings.myName, 'من', 'Me'), personName(state.settings.partnerName, 'تو', 'You')];
    return '<article class="group bg-warm-100 rounded-card border border-warm-200 shadow-small card-hover overflow-hidden flex flex-col" data-card-id="' + esc(d.id) + '">' +
      coverHTML(d) +
      '<div class="p-4 flex flex-col flex-1">' +
        '<div class="flex items-start justify-between gap-2"><h3 class="font-bold text-warm-800 leading-6">' + esc(d.title) + '</h3>' + statusBadge(d.status) + '</div>' +
        '<p class="text-xs text-warm-500 mt-1">📅 ' + esc(fmtJalaliShort(d.date)) + (d.location ? ' &nbsp;·&nbsp; 📍 ' + esc(d.location) : '') + '</p>' +
        '<div class="flex items-center gap-4 mt-3 text-xs">' +
          '<span class="flex items-center gap-1"><span class="text-warm-500 font-medium">' + esc(me) + '</span>' + starsHTML(d.myRating, 'text-sm') + '</span>' +
          '<span class="flex items-center gap-1"><span class="text-warm-500 font-medium">' + esc(partner) + '</span>' + starsHTML(d.partnerRating, 'text-sm') + '</span>' +
        '</div>' +
        (d.note ? '<p class="text-[13px] text-warm-600 leading-6 mt-2 clamp-2 flex-1">“' + esc(d.note) + '”</p>' : '<div class="flex-1"></div>') +
        '<div class="flex items-center gap-1.5 mt-3 pt-3 border-t border-warm-200">' +
          (d.locationUrl ? '<a href="' + esc(d.locationUrl) + '" target="_blank" rel="noopener" class="w-10 h-10 grid place-items-center rounded-lg nav-item" aria-label="مشاهده روی نقشه" title="نقشه">' + SVG_ICONS.link + '</a>' : '') +
          '<button type="button" data-act="photo" data-id="' + esc(d.id) + '" class="w-10 h-10 grid place-items-center rounded-lg nav-item" aria-label="افزودن عکس" title="افزودن عکس">' + SVG_ICONS.camera + '</button>' +
          '<button type="button" data-act="map" data-id="' + esc(d.id) + '" class="w-10 h-10 grid place-items-center rounded-lg nav-item" aria-label="مشاهده روی نقشه" title="نقشه">' + SVG_ICONS.pin + '</button>' +
          '<span class="flex-1"></span>' +
          '<button type="button" data-act="edit" data-id="' + esc(d.id) + '" class="w-10 h-10 grid place-items-center rounded-lg nav-item" aria-label="ویرایش" title="ویرایش">' + SVG_ICONS.edit + '</button>' +
          '<button type="button" data-act="del" data-id="' + esc(d.id) + '" class="w-10 h-10 grid place-items-center rounded-lg nav-item hover:!bg-red-50" aria-label="حذف" title="حذف">' + SVG_ICONS.trash + '</button>' +
        '</div>' +
      '</div></article>';
  }

  /* ---------- dashboard ---------- */
  function animateCount(el, target) {
    const start = performance.now(), dur = 900;
    function tick(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = faNum(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  function moodOf(key, who) {
    const m = state.moods[key]; return m ? m[who] : null;
  }
  function moodNeedsOf(key, who) {
    const m = state.moods[key];
    return (m && m.needs && m.needs[who]) || '';
  }
  function moodMeta(key) { return MOODS.find((m) => m.key === key) || MOODS[2]; }
  /* Which person is holding this phone? Local-only (never synced — it is a
     per-device identity, and the shared sheet would flip-flop it). */
  function deviceUserKey() {
    return state.settings.deviceUser === 'partner' ? 'partner' : state.settings.deviceUser === 'me' ? 'me' : null;
  }

  const MOOD_COLORS = { happy: '#B4654F', good: '#C19A5B', calm: '#93A87D', excited: '#9E5642', tired: '#9C8A79', sad: '#8A6D7B' };
  function renderMoods() {
    const today = todayISO();
    const me = personName(state.settings.myName, 'من', 'Me'), partner = personName(state.settings.partnerName, 'تو', 'You');
    $('#moodMeLabel').textContent = me; $('#moodPartnerLabel').textContent = partner;
    $('#moodMeAvatar').textContent = (me.trim()[0] || 'م');
    $('#moodPartnerAvatar').textContent = (partner.trim()[0] || 'ت');
    const btnMe = document.getElementById('btnDeviceMe'), btnPartner = document.getElementById('btnDevicePartner');
    if (btnMe) btnMe.textContent = me + ' 🙋';
    if (btnPartner) btnPartner.textContent = partner + ' 🙋';
    const du = deviceUserKey();
    const promptEl = document.getElementById('moodIdentityPrompt');
    const gridsWrap = document.getElementById('moodGridsWrap');
    if (promptEl) promptEl.classList.toggle('hidden', !!du);
    if (gridsWrap) gridsWrap.classList.toggle('hidden', !du);
    const entry = state.moods[today] || {};
    const revealed = !!(entry.me && entry.partner);
    const hintEl = document.getElementById('moodHint');
    if (hintEl) {
      hintEl.textContent = !du
        ? t('اول مشخص کن این گوشی مال کیست 👤', 'First tell us whose phone this is 👤')
        : revealed
          ? t('امروز هر دو ثبت شد ✓ — لمس دوباره یعنی برداشتن', 'Both set for today ✓ — tap again to undo')
          : entry[du]
            ? t('حالا نوبت اوست 💭', 'Now it’s their turn 💭')
            : t('فقط حس خودت را بزن 🔒', 'Tap only your own mood 🔒');
    }
    [['moodMeGrid', 'me'], ['moodPartnerGrid', 'partner']].forEach(function ([gridId, who]) {
      const current = moodOf(today, who);
      const grid = document.getElementById(gridId);
      const locked = !!du && du !== who && !revealed;
      if (locked) {
        grid.innerHTML = '<div class="col-span-3 flex flex-col items-center gap-1 py-4 text-warm-400 border-2 border-dashed border-warm-200 rounded-xl"><span class="text-3xl">🔒</span><span class="text-xs font-semibold">' + esc(t('منتظر مود او…', 'Waiting for their mood…')) + '</span></div>';
      } else {
        grid.innerHTML = MOODS.map((m) =>
          '<button type="button" role="radio" aria-checked="' + (current === m.key) + '" data-mood-who="' + who + '" data-mood-key="' + m.key + '"' +
          ' class="mood-btn flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl border-2 border-warm-200 bg-white' + (current === m.key ? ' selected' : '') + '">' +
          '<span class="text-2xl leading-none">' + m.emoji + '</span><span class="text-[11px] font-medium text-warm-600">' + m.label + '</span></button>'
        ).join('');
      }
      const needSel = document.querySelector('select[data-need-for="' + who + '"]');
      if (needSel) { needSel.value = moodNeedsOf(today, who); needSel.disabled = locked; }
      const curEl = document.getElementById(who === 'me' ? 'moodMeCurrent' : 'moodPartnerCurrent');
      curEl.textContent = locked ? '🔒 ' + t('پنهان', 'Hidden') : current ? moodMeta(current).emoji + ' ' + moodMeta(current).label : t('ثبت نشده', 'Not set');
    });
    renderCapsules();
    /* 7-day analytics */
    const counts = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const day = state.moods[toISODate(d)]; if (!day) continue;
      [day.me, day.partner].forEach((k) => { if (k) counts[k] = (counts[k] || 0) + 1; });
    }
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    $('#moodAnalytics').innerHTML = total === 0
      ? '<p class="text-xs text-warm-400">' + t('هنوز داده‌ای برای تحلیل نیست؛ حال‌وهوای امروز رو ثبت کن 💭', 'No data to chart yet — record today’s mood 💭') + '</p>'
      : sorted.map(function ([k, c]) {
          const m = moodMeta(k), pct = Math.round((c / total) * 100);
          return '<div class="flex items-center gap-2 text-xs"><span class="w-16 shrink-0">' + m.emoji + ' ' + m.label + '</span>' +
            '<div class="flex-1 h-2.5 bg-warm-200 rounded-full overflow-hidden"><div class="h-full rounded-full transition-all duration-500" style="width:' + pct + '%;background:' + (MOOD_COLORS[k] || '#B4654F') + '"></div></div>' +
            '<span class="w-10 text-warm-500 en">' + faNum(pct) + t('٪', '%') + '</span></div>';
        }).join('');
  }
  /* identity of this phone (local only, never synced) */
  function setDeviceUser(who) {
    state.settings.deviceUser = who;
    saveState(false);
    renderMoods();
  }
  const btnDeviceMe = document.getElementById('btnDeviceMe');
  if (btnDeviceMe) btnDeviceMe.addEventListener('click', () => setDeviceUser('me'));
  const btnDevicePartner = document.getElementById('btnDevicePartner');
  if (btnDevicePartner) btnDevicePartner.addEventListener('click', () => setDeviceUser('partner'));
  const btnSwitchDevice = document.getElementById('btnSwitchDevice');
  if (btnSwitchDevice) btnSwitchDevice.addEventListener('click', () => setDeviceUser(''));
  document.addEventListener('change', (e) => {
    const sel = e.target.closest('select[data-need-for]');
    if (!sel) return;
    const day = todayISO();
    if (!state.moods[day]) state.moods[day] = {};
    if (!state.moods[day].needs) state.moods[day].needs = {};
    state.moods[day].needs[sel.dataset.needFor] = sel.value || undefined;
    if (!state.moods[day].me && !state.moods[day].partner && !sel.value) delete state.moods[day];
    saveState('setMood', { date: day, moods: state.moods[day] || null });
    renderMoods(); renderRecommendation();
  });

  /* one-line daily capsule («today in one line») */
  function capsuleRow(c) {
    return '<div class="flex items-center gap-2 bg-warm-50 border border-warm-200 rounded-lg px-3 py-2 text-sm">' +
      '<span class="flex-1 min-w-0 truncate">“' + esc(c.text) + '” <span class="text-[11px] text-warm-500">· ' + esc(actorLabel(c.actor)) + ' · ' + esc(fmtJalaliShort(c.createdAt)) + '</span></span>' +
      '<button type="button" data-del-capsule="' + esc(c.id) + '" class="w-8 h-8 grid place-items-center shrink-0 rounded-lg nav-item" aria-label="' + esc(t('حذف', 'Delete')) + '">' + SVG_ICONS.trash + '</button></div>';
  }
  function renderCapsules() {
    if (!Array.isArray(state.capsules)) state.capsules = [];
    const sorted = [...state.capsules].sort((a, b) => ((b.createdAt || '') < (a.createdAt || '') ? -1 : 1));
    const todayEl = document.getElementById('capsuleToday');
    if (todayEl) todayEl.innerHTML = sorted.filter((c) => c.createdAt === todayISO()).map(capsuleRow).join('');
    const recentEl = document.getElementById('capsuleRecent');
    if (recentEl) {
      if (!sorted.length) { recentEl.innerHTML = ''; return; }
      const dayCount = new Set(sorted.map((c) => c.createdAt)).size;
      recentEl.innerHTML = '<div class="text-[11px] text-warm-500">' + esc(t('تا حالا ' + faNum(dayCount) + ' روز یک‌خطی نوشته‌ایم ✍️', 'We’ve written one-liners on ' + faNum(dayCount) + ' days so far ✍️')) + '</div>' +
        sorted.slice(0, 5).map(capsuleRow).join('');
    }
  }
  function saveCapsule() {
    const inp = document.getElementById('capsuleInput');
    const text = inp ? inp.value.trim() : '';
    if (!text) {
      toast(t('یک خط بنویس ✍️', 'Write one line ✍️'), 'warning');
      if (inp) inp.focus();
      return;
    }
    if (!Array.isArray(state.capsules)) state.capsules = [];
    const c = { id: uid('capsule'), text, actor: 'both', createdAt: todayISO() };
    state.capsules.unshift(c);
    inp.value = '';
    saveState('addCapsule', { capsule: c });
    renderCapsules();
    toast(t('امروز ما ثبت شد ✍️', 'Today’s line saved ✍️'));
  }
  const btnSaveCapsule = document.getElementById('btnSaveCapsule');
  if (btnSaveCapsule) btnSaveCapsule.addEventListener('click', saveCapsule);
  const capsuleInputEl = document.getElementById('capsuleInput');
  if (capsuleInputEl) capsuleInputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveCapsule(); });
  document.addEventListener('click', async (e) => {
    const del = e.target.closest('[data-del-capsule]');
    if (!del) return;
    const c = (state.capsules || []).find((x) => x.id === del.dataset.delCapsule);
    if (!c) return;
    if (await confirmDialog(t('حذف این خط؟', 'Delete this line?'), '«' + c.text + '»')) {
      state.capsules = state.capsules.filter((x) => x.id !== c.id);
      saveState('deleteCapsule', { id: c.id });
      renderCapsules();
      toast('حذف شد 🗑️', 'warning');
    }
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mood-key]'); if (!b) return;
    const who = b.dataset.moodWho, key = b.dataset.moodKey, today = todayISO();
    if (!state.moods[today]) state.moods[today] = {};
    state.moods[today][who] = state.moods[today][who] === key ? null : key;
    if (!state.moods[today].me && !state.moods[today].partner) delete state.moods[today];
    saveState('setMood', { date: today, moods: state.moods[today] || null });
    renderMoods(); renderRecommendation();
  });

  function renderGoals() {
    const box = $('#goalsList');
    if (!state.goals.length) {
      box.innerHTML = '<p class="text-sm text-warm-400 text-center py-4">' + t('هنوز هدفی نداریم 🎁<br>یه هدف قشنگ با هم بسازیم!', 'No goals yet 🎁<br>Let’s create a lovely one together!') + '</p>'; return;
    }
    box.innerHTML = state.goals.map((g) =>
      '<div class="bg-warm-50 border border-warm-200 rounded-xl p-3.5">' +
        '<div class="flex items-center gap-2">' +
          '<span class="text-xl" aria-hidden="true">' + esc(g.emoji || '🎯') + '</span>' +
          '<input type="text" class="goal-title flex-1 min-w-0 bg-transparent font-semibold text-sm text-warm-800 outline-none border-b border-dashed border-warm-300 focus:border-brand-400 py-0.5" value="' + esc(g.title) + '" data-goal-title="' + esc(g.id) + '" aria-label="عنوان هدف">' +
          '<span class="text-sm font-bold text-brand-600 en shrink-0" data-goal-pct="' + esc(g.id) + '">' + faNum(g.percent) + t('٪', '%') + '</span>' +
          '<button type="button" data-goal-del="' + esc(g.id) + '" class="w-10 h-10 grid place-items-center shrink-0 text-warm-400 hover:text-red-500" aria-label="حذف هدف">' + SVG_ICONS.trash + '</button>' +
        '</div>' +
        '<input type="range" min="0" max="100" step="1" value="' + Number(g.percent || 0) + '" data-goal-range="' + esc(g.id) + '" class="w-full mt-2.5" aria-label="میزان پیشرفت هدف">' +
      '</div>'
    ).join('');
  }
  $('#goalsList').addEventListener('input', (e) => {
    const r = e.target.closest('[data-goal-range]');
    if (r) { const lbl = document.querySelector('[data-goal-pct="' + r.dataset.goalRange + '"]'); if (lbl) lbl.textContent = faNum(r.value) + t('٪', '%'); }
  });
  $('#goalsList').addEventListener('change', (e) => {
    const r = e.target.closest('[data-goal-range]');
    const t = e.target.closest('[data-goal-title]');
    if (r) {
      const g = state.goals.find((x) => x.id === r.dataset.goalRange); if (!g) return;
      g.percent = Number(r.value); saveState('updateGoal', { goal: g });
      if (g.percent >= 100) toast(isEn() ? '🎉 Goal “' + g.title + '” complete!' : '🎉 هدف «' + g.title + '» کامل شد');
      renderStats();
    } else if (t) {
      const g = state.goals.find((x) => x.id === t.dataset.goalTitle); if (!g) return;
      g.title = t.value.trim() || g.title; saveState('updateGoal', { goal: g });
    }
  });
  $('#goalsList').addEventListener('click', async (e) => {
    const del = e.target.closest('[data-goal-del]'); if (!del) return;
    const g = state.goals.find((x) => x.id === del.dataset.goalDel);
    if (await confirmDialog('حذف هدف؟', 'هدف «' + (g ? g.title : '') + '» حذف می‌شود.')) {
      state.goals = state.goals.filter((x) => x.id !== del.dataset.goalDel);
      saveState('deleteGoal', { id: del.dataset.goalDel }); renderGoals(); renderStats();
      toast('هدف حذف شد 🗑️', 'warning');
    }
  });
  $('#btnAddGoal').addEventListener('click', () => {
    const g = { id: uid('goal'), title: t('هدف جدید ✏️', 'New goal ✏️'), percent: 0, emoji: '🎁' };
    state.goals.unshift(g); saveState('addGoal', { goal: g }); renderGoals();
    const inp = document.querySelector('[data-goal-title="' + g.id + '"]');
    if (inp) { inp.focus(); inp.select(); }
  });

  let statsAnimated = false;
  function setStat(selector, value) {
    const el = $(selector); if (!el) return;
    if (statsAnimated) el.textContent = faNum(value); else animateCount(el, value);
  }
  function renderStats() {
    const days = Math.max(0, daysBetween(state.settings.startDate || todayISO(), todayISO()));
    setStat('#statDays', days);
    $('#statDaysMeta').textContent = state.settings.startDate ? t('از ', 'Since ') + fmtJalaliShort(state.settings.startDate) : '—';
    $('#daysTogetherPill').textContent = days === 0 ? t('امروز روز اول ماست 💞', 'Today is our day one 💞') : faNum(days) + t(' روز با هم 💞', ' days together 💞');

    const done = state.dates.filter((d) => d.status === 'done');
    setStat('#statDates', state.dates.length);
    $('#statDatesMeta').textContent = faNum(done.length) + t(' قرار رفته ✅', ' past dates ✅');
    setStat('#statFilms', state.dates.filter((d) => d.category === 'movie').length);

    const ck = currentMonthKey(0).key, pk = currentMonthKey(-1).key;
    const thisMonth = state.dates.filter((d) => monthKeyOf(d.date) === ck).length;
    const prevMonth = state.dates.filter((d) => monthKeyOf(d.date) === pk).length;
    setStat('#statHappy', thisMonth);
    const pctChange = prevMonth ? Math.round(((thisMonth - prevMonth) / prevMonth) * 100) : 0;
    $('#statHappyMeta').textContent = prevMonth === 0 ? t('ماه قبل: —', 'Last month: —') :
      (thisMonth >= prevMonth ? '📈 ' + faNum(pctChange) + t('٪ بیشتر از ماه قبل', '% more than last month') : t('📉 کمتر از ماه قبل', '📉 Less than last month'));

    $('#thisMonthCount').textContent = faNum(thisMonth);
    const ratings = [];
    state.dates.forEach((d) => { if (d.myRating) ratings.push(d.myRating); if (d.partnerRating) ratings.push(d.partnerRating); });
    $('#avgRatingVal').textContent = ratings.length ? faDec(ratings.reduce((a, b) => a + b, 0) / ratings.length) : faNum(0);
    $('#photoCountVal').textContent = faNum(state.photos.length);

    /* top categories */
    const counts = {};
    state.dates.forEach((d) => { counts[d.category] = (counts[d.category] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const max = top.length ? top[0][1] : 1;
    $('#topCats').innerHTML = top.length ? top.map(function ([k, c]) {
      const cat = CATEGORIES[k] || CATEGORIES.other;
      return '<div class="flex items-center gap-2 text-xs"><span class="w-24 shrink-0 font-medium text-warm-700">' + cat.emoji + ' ' + cat.label + '</span>' +
        '<div class="flex-1 h-2.5 bg-warm-200 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:' + Math.round((c / max) * 100) + '%;background:' + cat.color + '"></div></div>' +
        '<span class="text-warm-500 en">' + faNum(c) + '</span></div>';
    }).join('') : '<p class="text-xs text-warm-400">' + t('داده‌ای نیست.', 'No data yet.') + '</p>';
    statsAnimated = true;
  }

  function renderRecommendation() {
    const el = $('#recommendText'), chips = $('#recommendChips');
    if (!el) return;
    const today = todayISO();
    const me = moodOf(today, 'me'), partner = moodOf(today, 'partner');
    const lastDone = datesSortedDesc().find((d) => d.status === 'done' && d.date <= today);
    const daysSince = lastDone ? daysBetween(lastDone.date, today) : null;
    const daysTogether = Math.max(0, daysBetween(state.settings.startDate || today, today));
    const toHundred = 100 - (daysTogether % 100 || 100);
    const nextPlanned = datesSortedDesc().slice().reverse().find((d) => d.status === 'planned' && d.date >= today);
    let text, cats;
    if (me === 'tired' || partner === 'tired') {
      text = t('یکی‌تون امروز خسته‌ست 😴 — یه قرار آروم و راحت پیشنهاد می‌کنیم؛ نه هیجان زیاد، نه مسیر طولانی.', 'One of you is tired today 😴 — we suggest a calm, easy date; no big excitement, no long trips.');
      cats = ['cafe', 'home', 'nature'];
    } else if (me && partner && ['happy', 'excited'].includes(me) && ['happy', 'excited'].includes(partner)) {
      text = t('امروز هر دوتون سرحال و خوشحالید 🤩 — وقتشه یه قرار پرهیجان بذاریم و این حس خوب رو جشن بگیریم!', 'You’re both happy and full of energy today 🤩 — time for an exciting date to celebrate this good mood!');
      cats = ['movie', 'restaurant', 'shopping'];
    } else if (daysSince != null && daysSince >= 21) {
      text = isEn() ? 'It has been ' + faNum(daysSince) + ' days since our last date! 🗓️ Shall we try somewhere new?' : faNum(daysSince) + ' روزه که قرار نرفتیم! 🗓️ یه جای تازه رو امتحان کنیم؟ پیشنهاد ما:';
      cats = ['restaurant', 'movie', 'cafe'];
    } else if (daysTogether > 0 && toHundred <= 7) {
      text = isEn() ? 'Only ' + faNum(toHundred) + ' days until our ' + faNum(Math.ceil(daysTogether / 100) * 100) + '-day milestone! 🎉 Time to plan a little celebration for two.' : 'فقط ' + faNum(toHundred) + ' روز تا ' + faNum(Math.ceil(daysTogether / 100) * 100) + ' روزگی‌مون مونده! 🎉 وقت برنامه‌ریزی برای یه جشن کوچیک دونفره‌ست.';
      cats = ['restaurant', 'nature', 'movie'];
    } else if (nextPlanned) {
      text = isEn() ? 'Your next planned date is “' + nextPlanned.title + '” (' + fmtJalali(nextPlanned.date) + ') 📍 Until then, we could fit in another light one:' : 'قرار برنامه‌ریزی‌شده‌ی بعدی‌تون «' + nextPlanned.title + '» ـه (' + fmtJalali(nextPlanned.date) + ') 📍 تا اون موقع یه قرار سبک دیگه هم می‌تونیم بچینیم:';
      cats = ['cafe', 'home', 'study'];
    } else {
      text = t('حال‌وهوای امروزتون متعادل به نظر میاد 🌿 یه قرار ساده و شیرین — مثلاً یه کافه‌ی دنج — می‌تونه روز رو بسازه.', 'Today’s mood looks balanced 🌿 A simple, sweet date — like a cozy café — could make the day.');
      cats = ['cafe', 'nature', 'study'];
    }
    el.textContent = text;
    chips.innerHTML = cats.map((c) => {
      const cat = CATEGORIES[c];
      return '<button type="button" data-rec-cat="' + c + '" class="chip bg-white border-2 border-brand-200 text-brand-700 px-3.5 py-2 rounded-full text-sm font-semibold shadow-subtle">' + cat.emoji + ' ' + cat.label + '</button>';
    }).join('');
  }
  document.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-rec-cat]'); if (!chip) return;
    filters.cat = chip.dataset.recCat; syncFilterChips(); renderDates();
    switchView('dates');
    toast('قرارهای دسته‌ی «' + CATEGORIES[chip.dataset.recCat].label + '» رو می‌بینید 📍', 'info');
  });

  let trendChart = null;
  function renderChart() {
    const canvas = $('#trendChart'); if (!canvas || typeof Chart === 'undefined') return;
    const labels = [], data = [];
    for (let i = 5; i >= 0; i--) {
      const mk = currentMonthKey(-i);
      labels.push(PERSIAN_MONTHS[mk.jm - 1]);
      data.push(state.dates.filter((d) => monthKeyOf(d.date) === mk.key).length);
    }
    if (trendChart) trendChart.destroy();
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 260);
    if (isVivid()) { grad.addColorStop(0, '#FF6B9D'); grad.addColorStop(1, '#FFB3D9'); }
    else { grad.addColorStop(0, '#B4654F'); grad.addColorStop(1, '#DDA68E'); }
    trendChart = new Chart(ctx, {
      type: 'bar',
      data: { labels, datasets: [{ label: t('قرار در ماه', 'Dates per month'), data, backgroundColor: grad, borderRadius: 10, maxBarThickness: 46 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { rtl: !isEn(), callbacks: { label: (c) => ' ' + faNum(c.parsed.y) + t(' قرار', ' dates') } } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1, callback: (v) => faNum(v), font: { family: isEn() ? 'Inter' : 'Vazirmatn' } }, grid: { color: '#F5F0EA' } },
          x: { ticks: { font: { family: isEn() ? 'Inter' : 'Vazirmatn', size: 12 } }, grid: { display: false } },
        },
      },
    });
  }

  /* One shared couple cover photo for the dashboard hero.
     Stored as a special photo (dateId '__cover__') so it syncs to Drive/
     Sheets like other photos; settings.coverPhotoId points at it. */
  function getCoverPhoto() {
    const id = state.settings.coverPhotoId;
    if (!id) return null;
    return state.photos.find((p) => p.id === id && p.dateId === '__cover__') || state.photos.find((p) => p.id === id) || null;
  }
  function renderHeroCover() {
    const wrap = document.getElementById('heroCoverWrap'), img = document.getElementById('heroCoverImg');
    const ph = getCoverPhoto();
    if (wrap && img) {
      if (ph && ph.image) { img.src = displayImageUrl(ph.image); wrap.classList.remove('hidden'); }
      else { wrap.classList.add('hidden'); img.removeAttribute('src'); }
    }
    const prev = document.getElementById('settingsCoverPreview');
    if (prev) {
      if (ph && ph.image) { prev.src = displayImageUrl(ph.image); prev.classList.remove('hidden'); }
      else { prev.classList.add('hidden'); prev.removeAttribute('src'); }
    }
    const rm = document.getElementById('btnRemoveCover');
    if (rm) rm.classList.toggle('hidden', !(ph && ph.image));
  }
  async function setCoverFromFile(file) {
    if (!file || !file.type.startsWith('image/')) { toast(t('فقط فایل عکس انتخاب کنید 🖼️', 'Please choose an image file 🖼️'), 'warning'); return; }
    try {
      const dataUrl = await fileToDataURL(file, 1000);
      const existingId = state.settings.coverPhotoId;
      const photoId = existingId && state.photos.some((p) => p.id === existingId) ? existingId : uid('photo');
      const photo = { id: photoId, caption: t('عکس دو نفره ما', 'Our couple photo'), dateId: '__cover__', image: dataUrl, createdAt: todayISO() };
      const idx = state.photos.findIndex((p) => p.id === photoId);
      if (idx >= 0) state.photos[idx] = photo; else state.photos.unshift(photo);
      state.settings.coverPhotoId = photoId;
      saveState(false);
      syncToRemote('addPhoto', { photo });
      syncToRemote('saveSettings', { settings: state.settings });
      renderHeroCover();
      toast('عکس دو نفره ذخیره شد 📸');
    } catch (e) {
      toast('خواندن عکس ناموفق بود ⚠️', 'error');
    }
  }
  function removeCoverPhoto() {
    const id = state.settings.coverPhotoId;
    if (!id) return;
    state.photos = state.photos.filter((p) => p.id !== id);
    state.settings.coverPhotoId = '';
    saveState(false);
    syncToRemote('deletePhoto', { id });
    syncToRemote('saveSettings', { settings: state.settings });
    renderHeroCover();
    toast('عکس دو نفره حذف شد 🗑️', 'warning');
  }

  /* «On this day in previous years» — exact Jalali month/day match in an
     earlier year, otherwise the closest day-of-year within ±20 days. */
  let otdCurrentDate = null;
  function renderOnThisDay() {
    const card = document.getElementById('onThisDayCard');
    if (!card) return;
    const nowP = jalaliParts(new Date());
    const today = todayISO();
    let best = null, bestScore = Infinity, bestExact = false, bestYears = 0;
    (state.dates || []).forEach((d) => {
      if (d.status !== 'done' || !d.date || d.date >= today) return;
      const p = jalaliParts(parseISO(d.date));
      if (!p || p.jy >= nowP.jy) return;
      const yearsAgo = nowP.jy - p.jy;
      const exact = p.jm === nowP.jm && p.jd === nowP.jd;
      let score;
      if (exact) score = yearsAgo; /* most recent exact match wins */
      else {
        const shifted = gregorianForJalali(p.jy + yearsAgo, p.jm, p.jd);
        const thisYear = gregorianForJalali(nowP.jy, nowP.jm, nowP.jd);
        const diff = Math.abs(Math.round((thisYear - shifted) / 86400000));
        if (diff > 20) return;
        score = 100 + diff;
      }
      if (score < bestScore) { best = d; bestScore = score; bestExact = exact; bestYears = yearsAgo; }
    });
    otdCurrentDate = best;
    if (!best) { card.classList.add('hidden'); return; }
    card.classList.remove('hidden');
    const badge = document.getElementById('otdBadge');
    if (badge) badge.textContent = (bestExact ? t('همین روز سال پیش 📸', 'On this day last year 📸') : t('نزدیک‌ترین خاطره به امروز', 'Closest memory to today')) + ' · ' + faNum(bestYears) + ' ' + t('سال پیش', 'years ago');
    const meta = document.getElementById('otdMeta');
    if (meta) meta.textContent = fmtJalaliShort(best.date) + (best.location ? ' · 📍 ' + best.location : '');
    const titleEl = document.getElementById('otdTitle');
    if (titleEl) titleEl.textContent = best.title;
    const noteEl = document.getElementById('otdNote');
    if (noteEl) {
      noteEl.textContent = best.note || '';
      noteEl.classList.toggle('hidden', !best.note);
    }
    const img = document.getElementById('otdImg');
    const fb = document.getElementById('otdEmojiFallback');
    if (img) {
      if (best.image) { img.src = displayImageUrl(best.image); img.classList.remove('hidden'); }
      else { img.classList.add('hidden'); img.removeAttribute('src'); }
    }
    if (fb) fb.classList.toggle('hidden', !!best.image);
  }
  function openMemoryLightbox(d) {
    if (!d) return;
    lightboxMode = 'memory';
    currentPhotoId = '';
    const img = document.getElementById('lbImage');
    if (d.image) { img.src = displayImageUrl(d.image); img.style.display = ''; }
    else { img.style.display = 'none'; }
    document.getElementById('lbCaption').textContent = d.title;
    document.getElementById('lbMeta').textContent = fmtJalali(d.date, true) + (d.location ? ' · 📍 ' + d.location : '') + (d.note ? ' · “' + d.note + '”' : '');
    const delBtn = document.getElementById('lbDelete');
    if (delBtn) delBtn.classList.add('hidden');
    openModal('lightboxModal');
  }
  const otdCardEl = document.getElementById('onThisDayCard');
  if (otdCardEl) {
    otdCardEl.addEventListener('click', () => openMemoryLightbox(otdCurrentDate));
    otdCardEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMemoryLightbox(otdCurrentDate); }
    });
  }

  function renderDashboard() {
    const [me, partner] = [personName(state.settings.myName, 'من', 'Me'), personName(state.settings.partnerName, 'تو', 'You')];
    const realNames = [me, partner].filter((n) => n !== 'من' && n !== 'تو' && n !== 'Me' && n !== 'You');
    $('#greetingName').textContent = realNames.length ? realNames.join(isEn() ? ' & ' : ' و ') : t('دونفره‌مون!', 'you two!');
    $('#todayLabel').textContent = fmtJalali(todayISO(), true);
    renderHeroCover();
    renderOnThisDay();
    renderStats(); renderWalletSummary(); renderMusicSummary(); renderMoods(); renderGoals(); renderRecommendation();
    const recent = datesSortedDesc().filter((d) => d.status === 'done').slice(0, 3);
    $('#recentList').innerHTML = recent.length
      ? recent.map(memoryCardHTML).join('')
      : '<p class="text-sm text-warm-400 col-span-full text-center py-8">' + t('هنوز قرار رفته‌ای ثبت نشده؛ اولین خاطره رو بسازید ✨', 'No past dates yet — go make your first memory ✨') + '</p>';
    renderChart();
  }

  /* ---------- dates view ---------- */
  const filters = { q: '', cat: 'all', status: 'all', minRate: 0, from: '', to: '', sort: 'newest' };
  function syncFilterChips() {
    $$('#filterCatChips .chip').forEach((c) => c.classList.toggle('active', c.dataset.filterCat === filters.cat));
    $$('#filterStatusChips .chip').forEach((c) => c.classList.toggle('active', c.dataset.filterStatus === filters.status));
  }
  function buildFilterChips() {
    const base = 'chip px-3.5 py-2 rounded-full border-2 border-warm-200 bg-white text-sm font-medium text-warm-600 shadow-subtle';
    $('#filterCatChips').innerHTML =
      '<button type="button" class="' + base + '" data-filter-cat="all">' + t('همه 📂', 'All 📂') + '</button>' +
      Object.entries(CATEGORIES).map(([k, c]) => '<button type="button" class="' + base + '" data-filter-cat="' + k + '">' + c.emoji + ' ' + c.label + '</button>').join('');
    $('#filterStatusChips').innerHTML =
      '<button type="button" class="' + base + '" data-filter-status="all">' + t('همه‌ی وضعیت‌ها', 'All statuses') + '</button>' +
      Object.entries(STATUSES).map(([k, s]) => '<button type="button" class="' + base + '" data-filter-status="' + k + '">' + s.emoji + ' ' + s.label + '</button>').join('');
    syncFilterChips();
  }
  function applyFilters(list) {
    const q = filters.q.trim().toLowerCase();
    return list.filter((d) => {
      if (filters.cat !== 'all' && d.category !== filters.cat) return false;
      if (filters.status !== 'all' && d.status !== filters.status) return false;
      if (filters.minRate > 0 && Math.max(d.myRating || 0, d.partnerRating || 0) < filters.minRate) return false;
      if (filters.from && d.date < filters.from) return false;
      if (filters.to && d.date > filters.to) return false;
      if (q && !(d.title + ' ' + (d.location || '') + ' ' + (d.note || '')).toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      if (filters.sort === 'oldest') return a.date < b.date ? -1 : 1;
      if (filters.sort === 'rating') return Math.max(b.myRating || 0, b.partnerRating || 0) - Math.max(a.myRating || 0, a.partnerRating || 0);
      if (filters.sort === 'title') return a.title.localeCompare(b.title, 'fa');
      return a.date < b.date ? 1 : -1; /* newest */
    });
  }
  function activeFilterItems() {
    const items = [];
    if (filters.cat !== 'all' && CATEGORIES[filters.cat]) items.push({ key: 'cat', label: CATEGORIES[filters.cat].emoji + ' ' + CATEGORIES[filters.cat].label });
    if (filters.status !== 'all' && STATUSES[filters.status]) items.push({ key: 'status', label: STATUSES[filters.status].emoji + ' ' + STATUSES[filters.status].label });
    if (filters.minRate) items.push({ key: 'minRate', label: '⭐ ' + faNum(filters.minRate) + '↑' });
    if (filters.from) items.push({ key: 'from', label: t('از ', 'From ') + fmtJalaliShort(filters.from) });
    if (filters.to) items.push({ key: 'to', label: t('تا ', 'To ') + fmtJalaliShort(filters.to) });
    if (filters.q.trim()) items.push({ key: 'q', label: '🔍 ' + filters.q.trim() });
    return items;
  }
  function renderActiveFilters() {
    const box = $('#activeFilters'), badge = $('#filterBadge');
    if (!box) return;
    const items = activeFilterItems();
    box.classList.toggle('hidden', items.length === 0);
    box.classList.toggle('flex', items.length > 0);
    box.innerHTML = items.map((it) =>
      '<button type="button" data-clear-filter="' + it.key + '" class="chip inline-flex items-center gap-1.5 bg-brand-100 text-brand-700 border border-brand-200 px-3 py-1.5 rounded-full text-xs font-semibold shadow-subtle" aria-label="' + esc(it.label) + '">' + esc(it.label) + ' <span aria-hidden="true">✕</span></button>'
    ).join('');
    if (badge) { badge.classList.toggle('hidden', items.length === 0); badge.textContent = faNum(items.length); }
  }
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-clear-filter]'); if (!c) return;
    const k = c.dataset.clearFilter;
    if (k === 'cat') filters.cat = 'all';
    else if (k === 'status') filters.status = 'all';
    else if (k === 'minRate') { filters.minRate = 0; const r = $('#filterRating'); if (r) r.value = '0'; }
    else if (k === 'from') { filters.from = ''; const f = $('#filterFrom'); if (f) f.value = ''; }
    else if (k === 'to') { filters.to = ''; const f = $('#filterTo'); if (f) f.value = ''; }
    else if (k === 'q') { filters.q = ''; const s = $('#searchInputDates'); if (s) s.value = ''; }
    syncFilterChips(); renderDates();
  });
  function renderDates() {
    const skeleton = $('#datesSkeleton');
    if (skeleton) skeleton.classList.add('hidden');
    const list = applyFilters(state.dates);
    $('#datesCount').textContent = faNum(list.length) + t(' قرار', ' dates');
    $('#datesGrid').innerHTML = list.map(memoryCardHTML).join('');
    const hasData = state.dates.length > 0;
    const activeItems = activeFilterItems();
    if (!list.length) {
      const titleEl = $('#datesEmptyTitle'), descEl = $('#datesEmptyDesc');
      if (titleEl) titleEl.textContent = hasData ? t('چیزی با این جستجو پیدا نشد', 'No matches for this search') : t('هنوز هیچ قراری اینجا نیست', 'No dates yet');
      if (descEl) descEl.textContent = hasData ? t('فیلترها یا جستجو را عوض کن تا قرارهایت را پیدا کنی.', 'Try different filters or search to find your dates.') : t('برویم اولین قرارمان را ثبت کنیم!', 'Let’s add our first date!');
      const addBtn = $('#datesEmptyAdd'), resetBtn = $('#datesEmptyReset');
      if (addBtn) addBtn.classList.toggle('hidden', hasData);
      if (resetBtn) resetBtn.classList.toggle('hidden', activeItems.length === 0);
    }
    renderActiveFilters();
    $('#datesEmpty').classList.toggle('hidden', list.length > 0);
    $('#datesGrid').classList.toggle('hidden', list.length === 0);
  }
  const datesEmptyResetBtn = document.getElementById('datesEmptyReset');
  if (datesEmptyResetBtn) datesEmptyResetBtn.addEventListener('click', () => { const r = document.getElementById('btnResetFilters'); if (r) r.click(); });
  $('#searchInputDates').addEventListener('input', (e) => { filters.q = e.target.value; renderDates(); });
  $('#sortSelect').addEventListener('change', (e) => { filters.sort = e.target.value; renderDates(); });
  $('#filterRating').addEventListener('change', (e) => { filters.minRate = Number(e.target.value); renderDates(); });
  $('#filterFrom').addEventListener('change', (e) => { filters.from = e.target.value; renderDates(); });
  $('#filterTo').addEventListener('change', (e) => { filters.to = e.target.value; renderDates(); });
  $('#filterCatChips').addEventListener('click', (e) => {
    const c = e.target.closest('[data-filter-cat]'); if (!c) return;
    filters.cat = c.dataset.filterCat; syncFilterChips(); renderDates();
  });
  $('#filterStatusChips').addEventListener('click', (e) => {
    const c = e.target.closest('[data-filter-status]'); if (!c) return;
    filters.status = c.dataset.filterStatus; syncFilterChips(); renderDates();
  });
  $('#btnToggleFilters').addEventListener('click', () => {
    const p = $('#filtersPanel'); const open = p.classList.toggle('hidden') === false;
    $('#btnToggleFilters').setAttribute('aria-expanded', String(open));
  });
  $('#btnResetFilters').addEventListener('click', () => {
    Object.assign(filters, { q: '', cat: 'all', status: 'all', minRate: 0, from: '', to: '' });
    $('#searchInputDates').value = ''; $('#filterRating').value = '0'; $('#filterFrom').value = ''; $('#filterTo').value = '';
    syncFilterChips(); renderDates(); toast('فیلترها پاک شدند ↺', 'info');
  });

  /* card actions (delegated, works in dates grid + dashboard recents) */
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-hide-section]') || e.target.closest('[data-show-section]')) return;
    const goto = e.target.closest('[data-goto]');
    if (goto) { closeModal('moreModal'); switchView(goto.dataset.goto); return; }
    if (e.target.closest('[data-open-date]')) { openDateForm(); return; }
    if (e.target.closest('[data-open-photo]')) { openPhotoForm(); return; }
    const act = e.target.closest('[data-act]'); if (!act) return;
    const id = act.dataset.id;
    if (act.dataset.act === 'edit') openDateForm(id);
    else if (act.dataset.act === 'photo') openPhotoForm(id);
    else if (act.dataset.act === 'map') { mapFocusId = id; switchView('map'); }
    else if (act.dataset.act === 'del') deleteDate(id);
  });
  async function deleteDate(id) {
    const d = findDate(id); if (!d) return;
    if (await confirmDialog('حذف قرار؟', '«' + d.title + '» حذف می‌شه. عکس‌های مربوطه در گالری می‌مونن.')) {
      state.dates = state.dates.filter((x) => x.id !== id);
      state.photos.forEach((p) => { if (p.dateId === id) p.dateId = ''; });
      saveState('deleteDate', { id }); renderAll();
      toast('قرار «' + d.title + '» حذف شد 🗑️', 'warning');
    }
  }

  /* ---------- date form ---------- */
  let formImage = '';
  function dateFormSnapshot() {
    return JSON.stringify({
      t: $('#fTitle').value, c: $('#fCategory').value, s: $('#fStatus').value, d: $('#fDate').value,
      l: $('#fLocation').value, u: $('#fLocationUrl').value, n: $('#fNote').value,
      my: getStarsValue($('#myStars')), pa: getStarsValue($('#partnerStars')), img: formImage,
    });
  }
  function isDateFormDirty() {
    const f = $('#dateForm');
    return !!(f && f.dataset.snapshot && f.dataset.snapshot !== dateFormSnapshot());
  }
  function updateRatingVisibility() {
    const st = $('#fStatus').value;
    const show = st === 'done' || st === 'active';
    const wrap = $('#ratingsWrap'), hint = $('#ratingHint');
    if (wrap) wrap.classList.toggle('hidden', !show);
    if (hint) hint.classList.toggle('hidden', show);
  }
  function buildCategoryOptions() {
    $('#fCategory').innerHTML = Object.entries(CATEGORIES).map(([k, c]) => '<option value="' + k + '">' + c.emoji + ' ' + c.label + '</option>').join('');
  }
  function openDateForm(id, presetDate) {
    const d = id ? findDate(id) : null;
    $('#dateModalTitle').textContent = d ? t('✏️ ویرایش قرار', '✏️ Edit date') : t('➕ قرار جدید', '➕ New date');
    $('#fTitle').value = d ? d.title : '';
    $('#fCategory').value = d ? d.category : 'cafe';
    $('#fStatus').value = d ? d.status : 'planned';
    $('#fDate').value = d ? d.date : (presetDate || todayISO());
    $('#fLocation').value = d ? (d.location || '') : '';
    $('#fLocationUrl').value = d ? (d.locationUrl || '') : '';
    $('#fNote').value = d ? (d.note || '') : '';
    $('#fImageUrl').value = d && d.image && !d.image.startsWith('data:') ? d.image : '';
    formImage = d ? (d.image || '') : '';
    updateFormImagePreview();
    buildStarsInput($('#myStars'), d ? d.myRating : 0);
    buildStarsInput($('#partnerStars'), d ? d.partnerRating : 0);
    $('#dateForm').dataset.editingId = d ? d.id : '';
    $('#fTitle').classList.remove('error'); $('#fTitleError').classList.add('hidden');
    $('#fDate').classList.remove('error'); const dateErr0 = $('#fDateError'); if (dateErr0) dateErr0.classList.add('hidden');
    updateRatingVisibility();
    $('#dateForm').dataset.snapshot = dateFormSnapshot();
    openModal('dateModal');
  }
  function updateFormImagePreview() {
    const img = $('#fImagePreview');
    if (formImage) { img.src = formImage; img.classList.remove('hidden'); $('#fImageClear').classList.remove('hidden'); }
    else { img.classList.add('hidden'); img.removeAttribute('src'); $('#fImageClear').classList.add('hidden'); }
  }
  $('#fStatus').addEventListener('change', updateRatingVisibility);
  $('#fTitle').addEventListener('input', () => { $('#fTitle').classList.remove('error'); $('#fTitleError').classList.add('hidden'); });
  $('#fDate').addEventListener('input', () => { $('#fDate').classList.remove('error'); const el = $('#fDateError'); if (el) el.classList.add('hidden'); });
  $('#fImageFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { formImage = await fileToDataURL(f); $('#fImageUrl').value = ''; updateFormImagePreview(); }
    catch (err) { toast('خواندن عکس ناموفق بود ⚠️', 'error'); }
  });
  $('#fImageUrl').addEventListener('change', (e) => { formImage = e.target.value.trim(); updateFormImagePreview(); });
  $('#fImageClear').addEventListener('click', () => { formImage = ''; $('#fImageUrl').value = ''; $('#fImageFile').value = ''; updateFormImagePreview(); });

  $('#dateForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('#fTitle').value.trim();
    const date = $('#fDate').value;
    if (!title || !date) {
      $('#fTitle').classList.toggle('error', !title);
      $('#fTitleError').classList.toggle('hidden', !!title);
      if (!date) $('#fDate').classList.add('error'); else $('#fDate').classList.remove('error');
      const dateErr = $('#fDateError'); if (dateErr) dateErr.classList.toggle('hidden', !!date);
      toast('نام و تاریخ قرار لازمه ⚠️', 'warning');
      (!title ? $('#fTitle') : $('#fDate')).focus();
      return;
    }
    const location = $('#fLocation').value.trim();
    let locationUrl = $('#fLocationUrl').value.trim();
    if (!locationUrl && location) locationUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(location);
    const payload = {
      title, category: $('#fCategory').value, status: $('#fStatus').value, date, location,
      locationUrl, note: $('#fNote').value.trim(), image: formImage,
      myRating: getStarsValue($('#myStars')), partnerRating: getStarsValue($('#partnerStars')),
    };
    const editingId = e.target.dataset.editingId;
    let saved;
    if (editingId) {
      const d = findDate(editingId);
      const oldLocation = d.location || '';
      Object.assign(d, payload); saved = d;
      if ((d.location || '') !== oldLocation) { d.lat = ''; d.lng = ''; d.geoFail = false; } /* re-geocode on map */
      saveState('updateDate', { date: saved });
      closeModal('dateModal'); renderAll();
      toast('قرار «' + title + '» به‌روز شد ✅');
    } else {
      saved = Object.assign({ id: uid('date'), createdAt: todayISO() }, payload);
      state.dates.unshift(saved);
      saveState('addDate', { date: saved });
      closeModal('dateModal'); renderAll();
      toast('قرار «' + title + '» با موفقیت اضافه شد 🎉');
    }
  });

  /* ---------- gallery ---------- */
  function polaroidRotation(id) {
    let h = 0; for (let i = 0; i < id.length; i++) h += id.charCodeAt(i);
    return (h % 5) - 2;
  }
  function renderGallery() {
    const q = ($('#searchInputGallery').value || '').trim().toLowerCase();
    const sort = $('#sortGallery').value;
    let list = state.photos.filter((p) => p.dateId !== '__cover__').filter((p) => {
      if (!q) return true;
      const d = p.dateId ? findDate(p.dateId) : null;
      return (p.caption + ' ' + (d ? d.title : '')).toLowerCase().includes(q);
    }).slice();
    if (sort === 'oldest') list.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
    else if (sort === 'caption') list.sort((a, b) => (a.caption || '').localeCompare(b.caption || '', 'fa'));
    else list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    $('#galleryCount').textContent = faNum(list.length) + t(' عکس', ' photos');
    $('#galleryGrid').innerHTML = list.map((p) => {
      const d = p.dateId ? findDate(p.dateId) : null;
      return '<figure class="polaroid group relative" style="transform:rotate(' + polaroidRotation(p.id) + 'deg)" data-photo-id="' + esc(p.id) + '" tabindex="0" role="button" aria-label="مشاهده عکس: ' + esc(p.caption) + '">' +
        '<img src="' + esc(displayImageUrl(p.image)) + '" alt="' + esc(p.caption) + '" loading="lazy" class="w-full h-64 sm:h-72 object-cover bg-warm-100" onerror="this.parentElement.style.opacity=.5">' +
        '<figcaption class="pt-3">' +
          '<div class="font-medium text-warm-800 leading-6 clamp-2 min-h-[3rem]">' + esc(p.caption || t('خاطره‌ی ما 📸', 'Our memory 📸')) + '</div>' +
          '<div class="text-xs text-warm-500 mt-0.5">' + (d ? esc(d.title) + ' · ' : '') + esc(fmtJalaliShort(p.createdAt)) + '</div>' +
        '</figcaption>' +
        '<button type="button" data-photo-del="' + esc(p.id) + '" class="absolute top-2 left-2 w-9 h-9 grid place-items-center rounded-full bg-black/40 text-white transition-opacity sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100" aria-label="حذف عکس">' + SVG_ICONS.trash + '</button>' +
        '</figure>';
    }).join('');
    const searching = !!q;
    if (!list.length) {
      const gTitle = $('#galleryEmptyTitle'), gDesc = $('#galleryEmptyDesc');
      if (gTitle) gTitle.textContent = searching ? t('عکسی با این جستجو پیدا نشد', 'No photos match this search') : t('هنوز عکسی نیست', 'No photos yet');
      if (gDesc) gDesc.textContent = searching ? t('جستجوی دیگری را امتحان کن یا جستجو را پاک کن.', 'Try another search or clear it.') : t('اولین خاطره‌ی تصویری‌تون رو اینجا ثبت کنید.', 'Add your first visual memory.');
      const gAdd = $('#galleryEmptyAdd'), gClear = $('#galleryEmptyClear');
      if (gAdd) gAdd.classList.toggle('hidden', searching);
      if (gClear) gClear.classList.toggle('hidden', !searching);
    }
    $('#galleryEmpty').classList.toggle('hidden', list.length > 0);
  }
  const galleryEmptyClearBtn = document.getElementById('galleryEmptyClear');
  if (galleryEmptyClearBtn) galleryEmptyClearBtn.addEventListener('click', () => {
    const s = document.getElementById('searchInputGallery');
    if (s) s.value = '';
    renderGallery();
  });
  $('#searchInputGallery').addEventListener('input', renderGallery);
  $('#sortGallery').addEventListener('change', renderGallery);

  let currentPhotoId = null, lightboxMode = 'photo';
  function openLightbox(id) {
    const p = state.photos.find((x) => x.id === id); if (!p) return;
    currentPhotoId = id;
    lightboxMode = 'photo';
    const lbDel = document.getElementById('lbDelete');
    if (lbDel) lbDel.classList.remove('hidden');
    const d = p.dateId ? findDate(p.dateId) : null;
    $('#lbImage').src = displayImageUrl(p.image);
    $('#lbCaption').textContent = p.caption || t('خاطره‌ی ما 📸', 'Our memory 📸');
    $('#lbMeta').textContent = (d ? '📍 ' + d.title + ' · ' : '') + '📅 ' + fmtJalali(p.createdAt, true);
    openModal('lightboxModal');
  }
  $('#galleryGrid').addEventListener('click', async (e) => {
    const del = e.target.closest('[data-photo-del]');
    if (del) {
      e.stopPropagation();
      if (await confirmDialog('حذف عکس؟', 'این عکس از گالری حذف می‌شود.')) {
        state.photos = state.photos.filter((p) => p.id !== del.dataset.photoDel);
        saveState('deletePhoto', { id: del.dataset.photoDel }); renderGallery(); renderStats();
        toast('عکس حذف شد 🗑️', 'warning');
      }
      return;
    }
    const fig = e.target.closest('[data-photo-id]');
    if (fig) openLightbox(fig.dataset.photoId);
  });
  $('#galleryGrid').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const fig = e.target.closest('[data-photo-id]');
      if (fig) { if (e.key === ' ') e.preventDefault(); openLightbox(fig.dataset.photoId); }
    }
  });
  $('#lbDelete').addEventListener('click', async () => {
    if (!currentPhotoId) return;
    if (await confirmDialog('حذف عکس؟', 'این عکس از گالری حذف می‌شود.')) {
      state.photos = state.photos.filter((p) => p.id !== currentPhotoId);
      saveState('deletePhoto', { id: currentPhotoId });
      closeModal('lightboxModal'); renderGallery(); renderStats();
      toast('عکس حذف شد 🗑️', 'warning');
    }
  });

  /* ---------- photo form ---------- */
  let photoImage = '';
  function refreshPhotoDateOptions(selectedId) {
    const sel = $('#pDateSelect');
    sel.innerHTML = '<option value="">' + t('بدون قرار مشخص', 'No linked date') + '</option>' + datesSortedDesc().map((d) =>
      '<option value="' + esc(d.id) + '"' + (d.id === selectedId ? ' selected' : '') + '>' + esc(d.title) + ' — ' + esc(fmtJalaliShort(d.date)) + '</option>'
    ).join('');
  }
  function setPhotoPreview(dataUrl) {
    photoImage = dataUrl || '';
    const img = $('#pPreview');
    if (photoImage) { img.src = photoImage; img.classList.remove('hidden'); }
    else { img.classList.add('hidden'); img.removeAttribute('src'); }
  }
  async function handlePhotoFile(file) {
    if (!file || !file.type.startsWith('image/')) { toast('فقط فایل عکس انتخاب کنید 🖼️', 'warning'); return; }
    try { setPhotoPreview(await fileToDataURL(file)); }
    catch (e) { toast('خواندن عکس ناموفق بود ⚠️', 'error'); }
  }
  function openPhotoForm(preselectDateId) {
    refreshPhotoDateOptions(preselectDateId || '');
    $('#pCaption').value = '';
    setPhotoPreview(''); $('#pFile').value = '';
    openModal('photoModal');
  }
  $('#pDropzone').addEventListener('click', () => $('#pFile').click());
  $('#pFile').addEventListener('change', (e) => handlePhotoFile(e.target.files[0]));
  ['dragover', 'dragenter'].forEach((ev) => $('#pDropzone').addEventListener(ev, (e) => { e.preventDefault(); $('#pDropzone').classList.add('dragging'); }));
  ['dragleave', 'drop'].forEach((ev) => $('#pDropzone').addEventListener(ev, (e) => { e.preventDefault(); $('#pDropzone').classList.remove('dragging'); }));
  $('#pDropzone').addEventListener('drop', (e) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 1) toast(t('فعلاً هر بار یک عکس 📸', 'One photo at a time for now 📸'), 'info');
    handlePhotoFile(e.dataTransfer.files[0]);
  });
  /* drag & drop anywhere on gallery view */
  document.addEventListener('dragover', (e) => { if (currentView === 'gallery') e.preventDefault(); });
  document.addEventListener('drop', (e) => {
    if (currentView !== 'gallery') return;
    e.preventDefault();
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (e.dataTransfer.files && e.dataTransfer.files.length > 1) toast(t('فعلاً هر بار یک عکس 📸', 'One photo at a time for now 📸'), 'info');
    if (f) { openPhotoForm(''); handlePhotoFile(f); }
  });
  $('#photoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!photoImage) { toast('یه عکس انتخاب کنید 📸', 'warning'); return; }
    const dateId = $('#pDateSelect').value || '';
    const linked = dateId ? findDate(dateId) : null;
    const photo = {
      id: uid('photo'), image: photoImage, dateId,
      caption: $('#pCaption').value.trim() || (linked ? linked.title : t('خاطره‌ی ما 📸', 'Our memory 📸')),
      createdAt: todayISO(),
    };
    state.photos.unshift(photo);
    saveState('addPhoto', { photo });
    closeModal('photoModal'); renderGallery(); renderStats();
    toast('عکس به گالری اضافه شد 🎉');
  });

  /* ---------- wheel ---------- */
  let wheelRotation = 0, wheelSpinning = false, wheelWinner = null, wheelItems = [];
  let wheelMode = 'any';
  const WHEEL_PRICES = { cafe: 3, home: 2, nature: 5, study: 4, movie: 8, shopping: 10, restaurant: 15, other: 6 };
  function wheelPool() {
    let list = [...(state.dates || [])];
    if (wheelMode === 'revisit') {
      list = list.filter((d) => d.status === 'done');
    } else if (wheelMode === 'calm') {
      list = list.filter((d) => ['cafe', 'home', 'nature', 'study'].includes(d.category) && (d.status === 'done' || d.status === 'planned'));
    } else if (wheelMode === 'adventure') {
      list = list.filter((d) => ['movie', 'shopping', 'nature', 'restaurant'].includes(d.category) && (d.status === 'done' || d.status === 'planned'));
    } else {
      const mode = $('#wheelPool').value;
      if (mode === 'done') list = list.filter((d) => d.status === 'done');
      else if (mode === 'planned') list = list.filter((d) => d.status === 'planned');
    }
    if (!list.length) list = (state.dates || []).filter((d) => d.status === 'done');
    return list.sort((a, b) => (a.date < b.date ? 1 : -1));
  }
  function suggestedWheelMode() {
    const entry = state.moods[todayISO()] || {};
    if (!(entry.me && entry.partner)) return 'any';
    const needs = entry.needs || {};
    if (entry.me === 'tired' || entry.partner === 'tired' || needs.me === 'hug' || needs.partner === 'hug' || needs.me === 'calm' || needs.partner === 'calm') return 'calm';
    if (needs.me === 'date' || needs.partner === 'date') return 'revisit';
    if (entry.me === 'excited' || entry.partner === 'excited') return 'adventure';
    return 'any';
  }
  function renderWheelModes() {
    const suggested = suggestedWheelMode();
    $$('#wheelModes [data-wheel-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.wheelMode === wheelMode);
      const star = b.querySelector('.wheel-mode-star');
      if (star) star.classList.toggle('hidden', b.dataset.wheelMode !== suggested);
    });
  }
  function truncate(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function drawWheel() {
    wheelItems = wheelPool();
    const canvas = $('#wheelCanvas'), ctx = canvas.getContext('2d');
    const S = canvas.width, C = S / 2, R = C - 6;
    ctx.clearRect(0, 0, S, S);
    $('#wheelCountLabel').textContent = wheelItems.length ? faNum(wheelItems.length) + t(' قرار در گردونه هست', ' dates on the wheel') : '';
    $('#wheelEmptyMsg').classList.toggle('hidden', wheelItems.length > 0);
    const emptyCta = $('#wheelEmptyCta'); if (emptyCta) emptyCta.classList.toggle('hidden', wheelItems.length > 0);
    $('#btnSpin').disabled = wheelItems.length === 0;
    if (!wheelItems.length) {
      ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.fillStyle = '#F0E9E2'; ctx.fill();
      ctx.fillStyle = '#999'; ctx.font = '600 34px Vazirmatn'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t('قراری نیست 🎁', 'No dates yet 🎁'), C, C);
      return;
    }
    const n = wheelItems.length, seg = (Math.PI * 2) / n;
    wheelItems.forEach((d, i) => {
      const a0 = -Math.PI / 2 + i * seg, a1 = a0 + seg;
      ctx.beginPath(); ctx.moveTo(C, C); ctx.arc(C, C, R, a0, a1); ctx.closePath();
      ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length]; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke();
      ctx.save(); ctx.translate(C, C); ctx.rotate(a0 + seg / 2);
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#fff'; ctx.font = '700 ' + (n > 10 ? 26 : 32) + 'px Vazirmatn';
      ctx.fillText(truncate(d.title, 12), R - 26, 0);
      ctx.restore();
    });
    ctx.beginPath(); ctx.arc(C, C, 88, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  }
  function confettiBurst(container) {
    for (let i = 0; i < 28; i++) {
      const bit = document.createElement('span');
      bit.className = 'confetti-bit';
      bit.style.background = WHEEL_COLORS[i % WHEEL_COLORS.length];
      bit.style.left = (44 + Math.random() * 12) + '%';
      bit.style.setProperty('--tx', (Math.random() * 260 - 130) + 'px');
      bit.style.setProperty('--ty', (120 + Math.random() * 170) + 'px');
      bit.style.setProperty('--rot', (Math.random() * 540 - 270) + 'deg');
      bit.style.animationDelay = (Math.random() * 0.25) + 's';
      container.appendChild(bit);
      setTimeout(() => bit.remove(), 2200);
    }
  }
  function showWheelResult(d) {
    wheelWinner = d;
    $('#wheelResult').classList.remove('hidden');
    $('#wheelResultTitle').textContent = (CATEGORIES[d.category] || {}).emoji + ' ' + d.title;
    $('#wheelResultMeta').textContent = '📅 ' + fmtJalali(d.date, true) + (d.location ? ' · 📍 ' + d.location : '');
    const [me, partner] = [personName(state.settings.myName, 'من', 'Me'), personName(state.settings.partnerName, 'تو', 'You')];
    $('#wheelResultStars').innerHTML =
      '<span class="flex items-center gap-1"><span class="text-warm-500 font-medium">' + esc(me) + '</span>' + starsHTML(d.myRating, 'text-lg') + '</span>' +
      '<span class="flex items-center gap-1"><span class="text-warm-500 font-medium">' + esc(partner) + '</span>' + starsHTML(d.partnerRating, 'text-lg') + '</span>';
    const priceEl = document.getElementById('wheelResultPrice');
    if (priceEl) {
      const price = WHEEL_PRICES[d.category] || 6;
      priceEl.textContent = '💋 ' + t('قیمت این قرار', 'This date costs') + ': ' + faNum(price) + ' ' + t('بوسه', 'kisses');
    }
    const vetoBtn = document.getElementById('btnVetoSpin');
    if (vetoBtn) {
      const freeLeft = localStorage.getItem('twosheet-free-veto') !== todayISO();
      vetoBtn.textContent = freeLeft ? t('🚫 وتو (امروز رایگان)', '🚫 Veto (free today)') : t('🚫 وتو (۳ بوسه)', '🚫 Veto (3 kisses)');
    }
    const loc = $('#wrLocation');
    if (d.locationUrl) { loc.href = d.locationUrl; loc.classList.remove('hidden'); } else loc.classList.add('hidden');
    $('#wheelResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  let spinTimer = null, spinWinnerIdx = 0, spinFinished = true;
  function completeSpin() {
    if (spinFinished) return;
    spinFinished = true;
    if (spinTimer) { clearTimeout(spinTimer); spinTimer = null; }
    wheelSpinning = false;
    const btn = $('#btnSpin'); btn.disabled = false; btn.classList.remove('opacity-60');
    const winner = wheelItems[spinWinnerIdx];
    if (!winner) return;
    confettiBurst($('#wheelWrap'));
    showWheelResult(winner);
    state.spins = [{ dateId: winner.id, title: winner.title, at: new Date().toISOString() }].concat(state.spins || []).slice(0, 10);
    saveState(false); renderSpinHistory();
    toast('گردونه انتخاب کرد: «' + winner.title + '» 🎲', 'success');
  }
  function spinWheel() {
    if (!wheelItems.length) return;
    if (wheelSpinning) { completeSpin(); return; } /* second tap skips to the result */
    wheelSpinning = true; spinFinished = false;
    $('#wheelResult').classList.add('hidden');
    const btn = $('#btnSpin'); btn.classList.add('opacity-60');
    const n = wheelItems.length, segDeg = 360 / n;
    spinWinnerIdx = Math.floor(Math.random() * n);
    const jitter = (Math.random() - 0.5) * segDeg * 0.6;
    const desiredMod = ((360 - (spinWinnerIdx * segDeg + segDeg / 2 + jitter)) % 360 + 360) % 360;
    const currentMod = ((wheelRotation % 360) + 360) % 360;
    const delta = ((desiredMod - currentMod) + 360) % 360;
    wheelRotation += 360 * 5 + delta;
    $('#wheelRotor').style.transform = 'rotate(' + wheelRotation + 'deg)';
    spinTimer = setTimeout(completeSpin, 5450);
  }
  $('#btnSpin').addEventListener('click', spinWheel);
  $('#btnSpinAgain').addEventListener('click', spinWheel);
  $('#wheelPool').addEventListener('change', () => { $('#wheelResult').classList.add('hidden'); drawWheel(); });
  document.addEventListener('click', (e) => {
    const modeBtn = e.target.closest('[data-wheel-mode]');
    if (!modeBtn) return;
    wheelMode = modeBtn.dataset.wheelMode;
    renderWheelModes();
    $('#wheelResult').classList.add('hidden');
    drawWheel();
  });
  const btnVetoSpin = document.getElementById('btnVetoSpin');
  if (btnVetoSpin) btnVetoSpin.addEventListener('click', () => {
    if (!wheelWinner || wheelSpinning) return;
    const today = todayISO();
    if (localStorage.getItem('twosheet-free-veto') !== today) {
      localStorage.setItem('twosheet-free-veto', today);
      toast(t('وتوی امروز رایگان بود 🎡', 'Today’s free veto used 🎡'), 'info');
      spinWheel();
      return;
    }
    if (walletBalance() < 3) {
      toast('موجودی کافی نیست 💋', 'warning');
      return;
    }
    if (!Array.isArray(state.wallet)) state.wallet = [];
    state.wallet.unshift({
      id: uid('tx'), type: 'debit', amount: 3,
      reason: t('وتوی گردونه 🎡', 'Wheel veto 🎡'),
      note: wheelWinner.title, actor: state.settings.deviceUser || 'both', createdAt: today,
    });
    saveState('addTransaction', { transaction: state.wallet[0] });
    renderWalletSummary();
    toast(t('۳ بوسه خرج وتو شد 💋', '3 kisses spent on the veto 💋'));
    spinWheel();
  });
  $('#wrPhoto').addEventListener('click', () => { if (wheelWinner) openPhotoForm(wheelWinner.id); });
  $('#wrEdit').addEventListener('click', () => { if (wheelWinner) openDateForm(wheelWinner.id); });
  function renderSpinHistory() {
    const wrap = $('#spinHistoryWrap'), list = $('#spinHistoryList');
    if (!state.spins || !state.spins.length) { wrap.classList.add('hidden'); return; }
    wrap.classList.remove('hidden');
    list.innerHTML = state.spins.slice(0, 5).map((s) => {
      const at = new Date(s.at);
      const when = isNaN(at) ? '' : new Intl.DateTimeFormat(isEn() ? 'en-US' : 'fa-IR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(at);
      return '<div class="bg-white border border-warm-200 rounded-xl px-4 py-2.5 flex items-center gap-2 text-sm shadow-subtle"><span>🎲</span><span class="font-semibold text-warm-800 flex-1 truncate">' + esc(s.title) + '</span><span class="text-xs text-warm-400">' + esc(when) + '</span></div>';
    }).join('');
  }

  /* ---------- calendar & timeline ---------- */
  const todayParts = jalaliParts(new Date());
  let calCursor = { jy: todayParts.jy, jm: todayParts.jm };
  let calSelectedISO = todayISO();
  let calMode = 'calendar';

  function renderCalendar() {
    const { jy, jm } = calCursor;
    $('#calTitle').textContent = PERSIAN_MONTHS[jm - 1] + ' ' + faNum(jy);
    const total = daysInJalaliMonth(jy, jm);
    const firstGreg = gregorianForJalali(jy, jm, 1);
    const lead = (firstGreg.getUTCDay() + 1) % 7; /* Saturday-first offset */
    const byDay = {};
    state.dates.forEach((d) => { (byDay[d.date] = byDay[d.date] || []).push(d); });
    const today = todayISO();
    let html = '';
    for (let i = 0; i < lead; i++) html += '<div></div>';
    for (let day = 1; day <= total; day++) {
      const g = new Date(firstGreg.getTime() + (day - 1) * 86400000);
      const iso = g.toISOString().slice(0, 10);
      const events = byDay[iso] || [];
      const isToday = iso === today, isSel = iso === calSelectedISO;
      html += '<button type="button" data-cal-day="' + iso + '" class="cal-day relative aspect-square rounded-xl flex flex-col items-center justify-center gap-0.5 ' +
        (isSel ? ' selected' : '') + (isToday && !isSel ? ' ring-2 ring-inset ring-brand-400 bg-brand-50' : '') + '" aria-label="' + faNum(day) + ' ' + PERSIAN_MONTHS[jm - 1] + '">' +
        '<span class="text-sm ' + (isSel ? 'font-bold' : 'font-medium text-warm-700') + '">' + faNum(day) + '</span>' +
        (events.length ? '<span class="flex gap-0.5">' + events.slice(0, 3).map((d) => '<span class="w-1.5 h-1.5 rounded-full" style="background:' + ((STATUSES[d.status] || {}).dot || '#FF6B9D') + '"></span>').join('') + '</span>' : '') +
        (events.length ? '<span class="cal-sub hidden sm:inline text-[10px] leading-none max-w-full truncate px-1 ' + (isSel ? 'text-brand-100' : 'text-warm-400') + '">' + esc(events[0].title) + '</span>' : '') +
        '</button>';
    }
    $('#calGrid').innerHTML = html;
    renderCalEvents();
  }
  function renderCalEvents() {
    $('#calEventsTitle').textContent = t('رویدادهای ', 'Events on ') + fmtJalali(calSelectedISO, true);
    const events = state.dates.filter((d) => d.date === calSelectedISO);
    $('#calEventsList').innerHTML = events.length ? events.map((d) => {
      const cat = CATEGORIES[d.category] || CATEGORIES.other;
      return '<div class="flex items-center gap-3 bg-warm-50 border border-warm-200 rounded-xl p-3">' +
        '<span class="w-10 h-10 shrink-0 grid place-items-center rounded-xl text-xl" style="background:' + cat.gradient + '">' + cat.emoji + '</span>' +
        '<div class="flex-1 min-w-0"><div class="font-semibold text-sm text-warm-800 truncate">' + esc(d.title) + '</div>' +
        '<div class="text-xs text-warm-500 truncate">' + esc(d.location || cat.label) + '</div></div>' +
        statusBadge(d.status) +
        '<button type="button" data-act="edit" data-id="' + esc(d.id) + '" class="w-8 h-8 shrink-0 grid place-items-center rounded-lg nav-item" aria-label="ویرایش">✏️</button>' +
        '</div>';
    }).join('') : '<div class="text-center py-6"><p class="text-sm text-warm-400">' + t('برای این روز قراری ثبت نشده 🌤️', 'Nothing planned for this day 🌤️') + '</p>' +
      '<button type="button" data-add-on-date="' + calSelectedISO + '" class="btn btn-primary px-4 h-10 text-sm mt-3">' + t('➕ افزودن قرار در این روز', '➕ Add a date this day') + '</button></div>';
  }
  document.addEventListener('click', (e) => {
    const day = e.target.closest('[data-cal-day]');
    if (day) {
      calSelectedISO = day.dataset.calDay; renderCalendar();
      const panel = $('#calEventsList');
      if (panel && window.innerWidth < 1024) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    const add = e.target.closest('[data-add-on-date]');
    if (add) openDateForm(null, add.dataset.addOnDate);
  });
  $('#btnCalPrev').addEventListener('click', () => {
    calCursor.jm--; if (calCursor.jm < 1) { calCursor.jm = 12; calCursor.jy--; } renderCalendar();
  });
  $('#btnCalNext').addEventListener('click', () => {
    calCursor.jm++; if (calCursor.jm > 12) { calCursor.jm = 1; calCursor.jy++; } renderCalendar();
  });
  $('#btnCalToday').addEventListener('click', () => {
    calCursor = { jy: todayParts.jy, jm: todayParts.jm };
    calSelectedISO = todayISO();
    renderCalendar();
  });
  function setCalMode(mode) {
    calMode = mode;
    const isCal = mode === 'calendar';
    $('#calendarWrap').classList.toggle('hidden', !isCal);
    $('#timelineWrap').classList.toggle('hidden', isCal);
    $('#tabCalendar').className = 'px-4 h-9 rounded-lg text-sm font-semibold transition-all ' + (isCal ? 'bg-brand-500 text-white' : 'text-warm-600');
    $('#tabTimeline').className = 'px-4 h-9 rounded-lg text-sm font-semibold transition-all ' + (!isCal ? 'bg-brand-500 text-white' : 'text-warm-600');
    if (!isCal) renderTimeline(); else renderCalendar();
  }
  $('#tabCalendar').addEventListener('click', () => setCalMode('calendar'));
  $('#tabTimeline').addEventListener('click', () => setCalMode('timeline'));

  function renderTimeline() {
    const list = state.dates.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    if (!list.length) { $('#timelineList').innerHTML = '<p class="text-center text-warm-400 text-sm py-10 relative">' + t('هنوز چیزی ثبت نشده ✨', 'Nothing here yet ✨') + '</p>'; return; }
    let lastGroup = '', html = '';
    list.forEach((d, i) => {
      const p = jalaliParts(parseISO(d.date));
      const group = p.jy + '/' + p.jm;
      if (group !== lastGroup) {
        lastGroup = group;
        html += '<div class="relative text-center"><span class="relative z-10 inline-block bg-brand-500 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-small">🗓️ ' + PERSIAN_MONTHS[p.jm - 1] + ' ' + faNum(p.jy) + '</span></div>';
      }
      const cat = CATEGORIES[d.category] || CATEGORIES.other;
      const sideStyle = i % 2 === 0 ? 'margin-inline-end:auto' : 'margin-inline-start:auto';
      html += '<div class="relative">' +
        '<span class="absolute right-6 md:right-1/2 translate-x-1/2 top-5 z-10 w-12 h-12 rounded-full bg-white border-[3px] border-brand-300 shadow-medium grid place-items-center text-xl" aria-hidden="true">' + cat.emoji + '</span>' +
        '<div class="md:w-[45%] ps-16 md:ps-0" style="' + sideStyle + '">' +
          '<div class="bg-white rounded-card border border-warm-200 shadow-small card-hover p-4">' +
            '<div class="flex items-center justify-between gap-2"><h3 class="font-bold text-warm-800">' + esc(d.title) + '</h3>' + statusBadge(d.status) + '</div>' +
            '<p class="text-xs text-warm-500 mt-1">📅 ' + esc(fmtJalali(d.date, true)) + (d.location ? ' · 📍 ' + esc(d.location) : '') + '</p>' +
            (d.note ? '<p class="text-[13px] text-warm-600 leading-6 mt-2 clamp-2">“' + esc(d.note) + '”</p>' : '') +
            '<div class="flex items-center gap-4 mt-2 text-xs"><span class="flex items-center gap-1"><span class="text-warm-500">' + esc(personName(state.settings.myName, 'من', 'Me')) + '</span>' + starsHTML(d.myRating, 'text-sm') + '</span>' +
            '<span class="flex items-center gap-1"><span class="text-warm-500">' + esc(personName(state.settings.partnerName, 'تو', 'You')) + '</span>' + starsHTML(d.partnerRating, 'text-sm') + '</span>' +
            '<span class="flex-1"></span><button type="button" data-act="edit" data-id="' + esc(d.id) + '" class="text-brand-600 font-semibold hover:text-brand-500">' + t('جزئیات ✏️', 'Details ✏️') + '</button></div>' +
          '</div>' +
        '</div></div>';
    });
    $('#timelineList').innerHTML = html;
  }

  /* ---------- map (Leaflet + OpenStreetMap) ---------- */
  let mapInstance = null, mapMarkersLayer = null, mapPickId = null, mapFocusId = null, mapFitted = false, geocoding = false;
  function hasCoords(d) {
    return !!d && d.lat !== '' && d.lat != null && d.lng !== '' && d.lng != null &&
      Number.isFinite(Number(d.lat)) && Number.isFinite(Number(d.lng));
  }
  function initMap() {
    if (mapInstance) { setTimeout(() => mapInstance.invalidateSize(), 60); return true; }
    if (typeof L === 'undefined') {
      $('#mapError').classList.remove('hidden');
      $('#mapEl').classList.add('hidden');
      return false;
    }
    $('#mapError').classList.add('hidden');
    $('#mapEl').classList.remove('hidden');
    mapInstance = L.map('mapEl', { zoomControl: false }).setView([35.6892, 51.3890], 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap contributors',
    }).addTo(mapInstance);
    L.control.zoom({ position: 'bottomright' }).addTo(mapInstance);
    mapMarkersLayer = L.layerGroup().addTo(mapInstance);
    mapInstance.on('click', function (e) {
      if (!mapPickId) return;
      const d = findDate(mapPickId); if (!d) return;
      d.lat = +e.latlng.lat.toFixed(6); d.lng = +e.latlng.lng.toFixed(6); d.geoFail = false;
      saveState('updateDate', { date: d });
      const pickedId = mapPickId;
      mapPickId = null;
      $('#mapPickBanner').classList.add('hidden');
      renderMap();
      toast('مکان «' + d.title + '» روی نقشه ثبت شد 📍');
      focusMarker(pickedId);
    });
    return true;
  }
  function popupHTML(d) {
    const cat = CATEGORIES[d.category] || CATEGORIES.other;
    const [me, partner] = [personName(state.settings.myName, 'من', 'Me'), personName(state.settings.partnerName, 'تو', 'You')];
    const dirUrl = 'https://www.google.com/maps/dir/?api=1&destination=' + d.lat + ',' + d.lng;
    return '<div dir="' + (isEn() ? 'ltr' : 'rtl') + '" style="text-align:' + (isEn() ? 'left' : 'right') + ';min-width:190px">' +
      '<div style="font-weight:700;font-size:15px;color:#2D2D2D">' + cat.emoji + ' ' + esc(d.title) + '</div>' +
      '<div style="font-size:12px;color:#7A6A62;margin-top:4px">📅 ' + esc(fmtJalali(d.date, true)) + '</div>' +
      (d.location ? '<div style="font-size:12px;color:#666;margin-top:2px">📍 ' + esc(d.location) + '</div>' : '') +
      '<div style="margin-top:6px">' + statusBadge(d.status) + '</div>' +
      '<div style="display:flex;gap:14px;margin-top:6px;font-size:12px;align-items:center">' +
        '<span>' + esc(me) + ' ' + starsHTML(d.myRating, 'text-[13px]') + '</span>' +
        '<span>' + esc(partner) + ' ' + starsHTML(d.partnerRating, 'text-[13px]') + '</span></div>' +
      '<div style="display:flex;gap:6px;margin-top:10px">' +
        '<a href="' + dirUrl + '" target="_blank" rel="noopener" style="background:#758C62;color:#fff;padding:7px 12px;border-radius:10px;font-size:12px;font-weight:600;text-decoration:none">' + t('🧭 مسیریابی', '🧭 Directions') + '</a>' +
        '<button type="button" data-act="edit" data-id="' + esc(d.id) + '" style="background:#FAF1EA;color:#9E5642;border:1px solid #EAC9B4;padding:7px 12px;border-radius:10px;font-size:12px;font-weight:600;cursor:pointer">' + t('✏️ ویرایش', '✏️ Edit') + '</button>' +
      '</div></div>';
  }
  function focusMarker(id) {
    if (!mapInstance || !mapMarkersLayer) return;
    mapMarkersLayer.eachLayer(function (m) {
      if (m._dateId === id) {
        mapInstance.flyTo(m.getLatLng(), 14, { duration: 1.1 });
        setTimeout(() => m.openPopup(), 1250);
      }
    });
  }
  function renderMap() {
    if (!mapInstance || !mapMarkersLayer) return;
    mapMarkersLayer.clearLayers();
    const mapped = datesSortedDesc().filter(hasCoords);
    const unmapped = datesSortedDesc().filter((d) => !hasCoords(d));
    const bounds = [];
    mapped.forEach((d) => {
      const cat = CATEGORIES[d.category] || CATEGORIES.other;
      const icon = L.divIcon({
        className: '',
        html: '<div class="map-pin2" style="border-top-color:' + cat.color + '"><span style="background:' + cat.color + '"></span></div>',
        iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14],
      });
      const marker = L.marker([Number(d.lat), Number(d.lng)], { icon, title: d.title }).bindPopup(popupHTML(d));
      marker._dateId = d.id;
      marker.addTo(mapMarkersLayer);
      bounds.push([Number(d.lat), Number(d.lng)]);
    });
    if (bounds.length && !mapFitted) {
      mapFitted = true;
      if (bounds.length === 1) mapInstance.setView(bounds[0], 13);
      else mapInstance.fitBounds(bounds, { padding: [36, 36] });
    }
    /* Memory-city insights: most-visited cluster + pending promise */
    const insightsEl = document.getElementById('mapInsights');
    if (insightsEl) {
      const cards = [];
      if (mapped.length) {
        const clusters = {};
        mapped.forEach((d) => {
          const k = Number(d.lat).toFixed(3) + ',' + Number(d.lng).toFixed(3);
          (clusters[k] = clusters[k] || []).push(d);
        });
        const top = Object.values(clusters).sort((a, b) => b.length - a.length)[0];
        if (top && top.length >= 2) {
          const sortedTop = [...top].sort((a, b) => (a.date < b.date ? -1 : 1));
          cards.push({
            icon: '🏠', title: t('خانه دوم ما', 'Our second home'),
            body: (sortedTop[0].location || sortedTop[0].title) + ' · ' + faNum(top.length) + ' ' + t('بار', 'times'),
            sub: t('اولین و آخرین بازدید', 'First & last visit') + ': ' + fmtJalaliShort(sortedTop[0].date) + ' ← ' + fmtJalaliShort(sortedTop[sortedTop.length - 1].date),
          });
        }
      }
      const pending = (state.dates || []).filter((d) => d.status === 'planned').sort((a, b) => (a.date < b.date ? -1 : 1))[0];
      if (pending) {
        cards.push({
          icon: '🎯', title: t('قول مانده', 'A promise pending'),
          body: pending.title,
          sub: '📅 ' + fmtJalaliShort(pending.date) + (pending.location ? ' · 📍 ' + pending.location : ''),
        });
      }
      insightsEl.innerHTML = cards.map((c) =>
        '<div class="paper-card rounded-xl p-3.5 flex items-start gap-2.5"><span class="text-2xl shrink-0" aria-hidden="true">' + c.icon + '</span><div class="min-w-0"><div class="text-xs font-bold text-warm-700">' + esc(c.title) + '</div><div class="text-sm font-semibold text-warm-800 truncate mt-0.5">' + esc(c.body) + '</div><div class="text-[11px] text-warm-500 truncate">' + esc(c.sub) + '</div></div></div>'
      ).join('');
      insightsEl.classList.toggle('hidden', !cards.length);
      insightsEl.classList.toggle('grid', !!cards.length);
    }
    $('#mapCount').textContent = isEn() ? faNum(mapped.length) + ' on the map · ' + faNum(unmapped.length) + ' left' : faNum(mapped.length) + ' روی نقشه · ' + faNum(unmapped.length) + ' باقی‌مونده';
    $('#mapList').innerHTML = mapped.length ? mapped.map((d) => {
      const cat = CATEGORIES[d.category] || CATEGORIES.other;
      return '<div class="flex items-center gap-2">' +
        '<button type="button" data-map-fly="' + esc(d.id) + '" class="flex-1 min-w-0 flex items-center gap-3 bg-warm-50 hover:bg-brand-50 border border-warm-200 rounded-xl p-3 text-start transition-colors">' +
        '<span class="w-10 h-10 shrink-0 grid place-items-center rounded-full text-lg text-white" style="background:' + cat.color + '">' + cat.emoji + '</span>' +
        '<span class="flex-1 min-w-0"><span class="block font-semibold text-sm text-warm-800 truncate">' + esc(d.title) + '</span>' +
        '<span class="block text-xs text-warm-500 truncate">📅 ' + esc(fmtJalaliShort(d.date)) + (d.location ? ' · 📍 ' + esc(d.location) : '') + '</span></span>' +
        '<span class="text-brand-500 text-lg shrink-0">‹</span></button>' +
        '<button type="button" data-map-pick="' + esc(d.id) + '" class="btn btn-secondary px-3 h-10 text-[11px] shrink-0" aria-label="' + esc(t('تغییر مکان روی نقشه', 'Move on map')) + '" title="' + esc(t('تغییر مکان', 'Move place')) + '">📌</button></div>';
    }).join('') : '<p class="text-sm text-warm-400 text-center py-8">' + t('هنوز مکانی روی نقشه نیست 🗺️<br>دکمه‌ی «پیدا کردن مکان‌ها» رو بزنید.', 'No places on the map yet 🗺️<br>Tap “Find locations”.') + '</p>';
    $('#unmappedList').innerHTML = unmapped.length ? unmapped.map((d) => {
      const cat = CATEGORIES[d.category] || CATEGORIES.other;
      return '<div class="flex items-center gap-3 bg-warm-50 border border-warm-200 rounded-xl p-3">' +
        '<span class="text-xl shrink-0">' + cat.emoji + '</span>' +
        '<span class="flex-1 min-w-0"><span class="block font-semibold text-sm text-warm-800 truncate">' + esc(d.title) + '</span>' +
        '<span class="block text-xs text-warm-500 truncate">' + (d.location ? '📍 ' + esc(d.location) : t('بدون مکان ثبت‌شده', 'No place saved')) + '</span></span>' +
        '<button type="button" data-map-pick="' + esc(d.id) + '" class="btn btn-secondary px-3 h-9 text-[11px] shrink-0">' + t('📌 انتخاب روی نقشه', '📌 Pick on map') + '</button></div>';
    }).join('') : '<p class="text-sm text-warm-400 text-center py-6">' + t('همه‌ی قرارها روی نقشه‌ان 🎉', 'Every date is on the map 🎉') + '</p>';
  }
  async function geocodeLocation(text) {
    /* Bias to Iran/Tehran: bare Persian venue names otherwise match anywhere.
       Try a few phrasings in turn — venue names often only resolve with a
       city appended (or without the Tehran viewbox preference). */
    const CITIES = ['تهران', 'کرج', 'مشهد', 'اصفهان', 'شیراز', 'تبریز', 'قم', 'یزد', 'کیش', 'قشم', 'رشت', 'رامسر', 'ساری', 'گرگان', 'اهواز', 'کرمان', 'بندرعباس', 'لاهیجان', 'تنکابن', 'چالوس', 'نوشهر', 'بابلسر', 'آمل', 'بابل', 'زنجان', 'ارومیه', 'اردبیل', 'همدان', 'کرمانشاه', 'خرم‌آباد', 'اراک', 'قزوین', 'سمنان', 'بوشهر', 'بیرجند', 'زاهدان', 'antehran', 'tehran'];
    const hasCity = CITIES.some((c) => text.includes(c));
    const queries = [];
    const pushQ = (q) => { if (q && !queries.includes(q)) queries.push(q); };
    if (!hasCity) pushQ(text + '، تهران');
    pushQ(text);
    pushQ(text + '، ایران');
    for (let i = 0; i < queries.length; i++) {
      try {
        const res = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ir&viewbox=51.0,35.95,51.9,35.4&accept-language=fa&q=' + encodeURIComponent(queries[i]));
        if (res.ok) {
          const arr = await res.json();
          if (arr && arr[0]) return { lat: parseFloat(arr[0].lat), lng: parseFloat(arr[0].lon) };
        }
      } catch (e) { /* try next phrasing */ }
      if (i < queries.length - 1) await new Promise((r) => setTimeout(r, 350));
    }
    return null;
  }
  async function geocodeMissing(force) {
    if (geocoding || !mapInstance) return;
    const targets = state.dates.filter((d) => (d.location || '').trim() && !hasCoords(d) && (force || !d.geoFail));
    const status = $('#mapStatus');
    const geoBtn = $('#btnGeocodeAll');
    if (!targets.length) {
      status.textContent = force ? 'همه‌ی مکان‌های دارای آدرس پیدا شدن ✅' : '';
      return;
    }
    geocoding = true;
    if (geoBtn) geoBtn.disabled = true;
    mapFitted = true; /* keep the default Tehran view; pins appear progressively */
    const progressWrap = $('#mapProgressWrap'), progressBar = $('#mapProgressBar');
    if (progressWrap) progressWrap.classList.remove('hidden');
    if (progressBar) progressBar.style.width = '0%';
    let okCount = 0, doneCount = 0;
    for (const d of targets) {
      doneCount++;
      status.textContent = isEn()
        ? '🔎 Finding ' + faNum(doneCount) + ' of ' + faNum(targets.length) + ' — ' + d.location + '…'
        : '🔎 ' + faNum(doneCount) + ' از ' + faNum(targets.length) + ' مکان — ' + d.location + '…';
      if (progressBar) progressBar.style.width = Math.round((doneCount / targets.length) * 100) + '%';
      try {
        const hit = await geocodeLocation(d.location.trim());
        if (hit) {
          d.lat = hit.lat; d.lng = hit.lng; d.geoFail = false; okCount++;
          syncToRemote('updateDate', { date: d }); /* partner gets coords too */
        }
        else d.geoFail = true;
      } catch (e) { d.geoFail = true; }
      saveState(false);
      renderMap(); /* pins pop in as they are found instead of all-at-once */
      await new Promise((r) => setTimeout(r, 450)); /* Nominatim usage policy: ≤1 req/s */
    }
    geocoding = false;
    if (geoBtn) geoBtn.disabled = false;
    if (progressWrap) progressWrap.classList.add('hidden');
    if (progressBar) progressBar.style.width = '0%';
    status.textContent = '';
    renderMap();
    if (okCount) toast(faNum(okCount) + ' مکان روی نقشه پیدا شد 🗺️');
    else toast('مکانی از روی آدرس‌ها پیدا نشد؛ از «انتخاب روی نقشه» استفاده کنید 📌', 'warning');
  }
  document.addEventListener('click', (e) => {
    const fly = e.target.closest('[data-map-fly]');
    if (fly) { focusMarker(fly.dataset.mapFly); return; }
    const pick = e.target.closest('[data-map-pick]');
    if (pick) {
      mapPickId = pick.dataset.mapPick;
      $('#mapPickBanner').classList.remove('hidden');
      $('#mapEl').scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('حالا روی نقشه کلیک کنید تا مکان ثبت بشه 📌', 'info');
    }
  });
  $('#btnCancelPick').addEventListener('click', () => {
    mapPickId = null;
    $('#mapPickBanner').classList.add('hidden');
  });
  $('#btnGeocodeAll').addEventListener('click', () => geocodeMissing(true));
  $('#btnMapRetry').addEventListener('click', () => location.reload());

  /* ---------- kisses wallet ---------- */
  const WALLET_PRESETS = {
    credit: [
      { reason: 'ساخت قهوه یا چای برای تو', reasonEn: 'Made coffee/tea for you', amount: 3, emoji: '☕' },
      { reason: 'آشپزی برای تو', reasonEn: 'Cooked for you', amount: 10, emoji: '🍳' },
      { reason: 'ماساژ دادن', reasonEn: 'Gave a massage', amount: 8, emoji: '💆' },
      { reason: 'انجام کارهای خانه', reasonEn: 'Did the housework', amount: 5, emoji: '🏠' },
      { reason: 'خرید گل', reasonEn: 'Bought flowers', amount: 15, emoji: '🌹' },
      { reason: 'سورپرایز کردن', reasonEn: 'Surprised you', amount: 20, emoji: '🎁' },
      { reason: 'قرار گذاشتن', reasonEn: 'Planned a date', amount: 5, emoji: '📍' },
      { reason: 'کمک بدون منت', reasonEn: 'Helped without being asked', amount: 6, emoji: '🤝' },
    ],
    debit: [
      { reason: 'درخواست بغل', reasonEn: 'A hug', amount: 2, emoji: '🤗' },
      { reason: 'گرفتن ماساژ', reasonEn: 'Getting a massage', amount: 10, emoji: '💆' },
      { reason: 'انتخاب فیلم امشب', reasonEn: 'Pick tonight’s movie', amount: 8, emoji: '🎬' },
      { reason: 'انتخاب رستوران', reasonEn: 'Pick the restaurant', amount: 15, emoji: '🍽️' },
      { reason: 'یک روز کامل انتخاب تو', reasonEn: 'A full day your way', amount: 50, emoji: '👑' },
      { reason: 'خوابیدن تا دیرتر', reasonEn: 'Sleeping in', amount: 20, emoji: '😴' },
      { reason: 'خرید یک خوراکی خوشمزه', reasonEn: 'A tasty treat', amount: 6, emoji: '🍰' },
    ],
  };
  function applyWalletVisibility() {
    const show = state.settings.walletVisible !== false;
    $$('[data-view="wallet"]').forEach((el) => el.classList.toggle('hidden', !show));
    const card = document.getElementById('dashWalletCard');
    if (card) card.classList.toggle('hidden', !show);
    /* No "hidden" strip for the wallet: when off it is completely gone
       from the dashboard; bring it back from Settings. */
    if (!show && typeof currentView !== 'undefined' && currentView === 'wallet') switchView('dashboard');
  }
  function setWalletVisible(v) {
    state.settings.walletVisible = v;
    saveState('saveSettings', { settings: state.settings });
    applyWalletVisibility();
  }
  /* Inline hide/show controls on the dashboard cards and section headers
     (the Settings checkboxes for these sections were removed by request). */
  document.addEventListener('click', (e) => {
    const hideBtn = e.target.closest('[data-hide-section]');
    if (hideBtn) {
      if (hideBtn.dataset.hideSection === 'wallet') setWalletVisible(false);
      else setMusicVisible(false);
      return;
    }
    const showBtn = e.target.closest('[data-show-section]');
    if (showBtn) {
      if (showBtn.dataset.showSection === 'wallet') setWalletVisible(true);
      else setMusicVisible(true);
    }
  });
  function walletBalance() {
    if (!Array.isArray(state.wallet)) return 0;
    return state.wallet.reduce((s, tx) => s + (tx.type === 'debit' ? -Number(tx.amount || 0) : Number(tx.amount || 0)), 0);
  }
  function actorLabel(a) {
    if (a === 'partner') return personName(state.settings.partnerName, 'تو', 'You');
    if (a === 'both') return t('هر دو', 'Both');
    return personName(state.settings.myName, 'من', 'Me');
  }
  function walletMonthSums() {
    const mk = currentMonthKey(0).key;
    let earned = 0, spent = 0;
    (state.wallet || []).forEach((tx) => {
      if (tx.createdAt && monthKeyOf(tx.createdAt) === mk) {
        if (tx.type === 'debit') spent += Number(tx.amount || 0); else earned += Number(tx.amount || 0);
      }
    });
    return { earned, spent };
  }
  function renderWalletSummary() {
    const balEl = $('#dashWalletBalance');
    if (balEl) balEl.textContent = faNum(walletBalance());
    const sub = $('#dashWalletSub');
    if (sub) {
      const { earned, spent } = walletMonthSums();
      sub.textContent = isEn()
        ? 'This month: +' + faNum(earned) + ' earned · −' + faNum(spent) + ' spent'
        : 'این ماه: +' + faNum(earned) + ' بوسه گرفتیم · −' + faNum(spent) + ' خرج کردیم';
    }
  }
  function presetChipHTML(type, p, i) {
    const isCredit = type === 'credit';
    return '<button type="button" data-preset="' + type + ':' + i + '" class="chip bg-white border-2 ' + (isCredit ? 'border-azure-200' : 'border-brand-200') + ' text-warm-700 px-3 py-2 rounded-full text-xs font-semibold shadow-subtle">' +
      p.emoji + ' ' + esc(isEn() ? p.reasonEn : p.reason) +
      ' <span class="en font-bold" style="color:' + (isCredit ? '#61754F' : '#9E5642') + '">' + (isCredit ? '+' : '−') + faNum(p.amount) + '</span></button>';
  }
  function renderWallet() {
    if (!Array.isArray(state.wallet)) state.wallet = [];
    const balEl = $('#walletBalance');
    if (!balEl) return;
    balEl.textContent = faNum(walletBalance());
    const { earned, spent } = walletMonthSums();
    const eEl = $('#walletEarnedMonth'), sEl = $('#walletSpentMonth'), cEl = $('#walletCount');
    if (eEl) eEl.textContent = faNum(earned);
    if (sEl) sEl.textContent = faNum(spent);
    if (cEl) cEl.textContent = faNum(state.wallet.length);
    const pc = $('#presetCredit'), pd = $('#presetDebit');
    if (pc) pc.innerHTML = WALLET_PRESETS.credit.map((p, i) => presetChipHTML('credit', p, i)).join('');
    if (pd) pd.innerHTML = WALLET_PRESETS.debit.map((p, i) => presetChipHTML('debit', p, i)).join('');
    const sorted = [...state.wallet].sort((a, b) => ((b.createdAt || '') < (a.createdAt || '') ? -1 : 1));
    $('#walletList').innerHTML = sorted.map((tx) => {
      const isDebit = tx.type === 'debit';
      return '<div class="flex items-center gap-3 bg-warm-50 border border-warm-200 rounded-xl p-3">' +
        '<span class="w-10 h-10 shrink-0 grid place-items-center rounded-full text-lg font-bold en" style="background:' + (isDebit ? '#F4E3D6' : '#E7ECDC') + ';color:' + (isDebit ? '#9E5642' : '#61754F') + '">' + (isDebit ? '−' : '+') + '</span>' +
        '<div class="flex-1 min-w-0"><div class="font-semibold text-sm text-warm-800 truncate">' + esc(tx.reason || '') + '</div>' +
        '<div class="text-xs text-warm-500 truncate">' + actorLabel(tx.actor) + ' · 📅 ' + esc(fmtJalaliShort(tx.createdAt)) + (tx.note ? ' · ' + esc(tx.note) : '') + '</div></div>' +
        '<span class="font-bold en shrink-0" style="color:' + (isDebit ? '#9E5642' : '#61754F') + '">' + (isDebit ? '−' : '+') + faNum(tx.amount) + '</span>' +
        '<button type="button" data-del-tx="' + esc(tx.id) + '" class="w-10 h-10 grid place-items-center shrink-0 rounded-lg nav-item" aria-label="حذف تراکنش">' + SVG_ICONS.trash + '</button></div>';
    }).join('');
    const emptyEl = $('#walletEmpty');
    if (emptyEl) emptyEl.classList.toggle('hidden', state.wallet.length > 0);
    renderWalletSummary();
  }
  function openWalletModal(type, preset) {
    $('#walletModalTitle').textContent = type === 'credit' ? t('شارژ حساب 💋', 'Charge the account 💋') : t('برداشت از حساب 💋', 'Withdraw from the account 💋');
    $('#wType').value = type;
    $('#wAmount').value = preset ? preset.amount : '';
    $('#wReason').value = preset ? (isEn() ? preset.reasonEn : preset.reason) : '';
    $('#wNote').value = '';
    $('#wActor').value = 'both';
    openModal('walletModal');
  }
  const btnWalletCredit = document.getElementById('btnWalletCredit');
  if (btnWalletCredit) btnWalletCredit.addEventListener('click', () => openWalletModal('credit'));
  const btnWalletDebit = document.getElementById('btnWalletDebit');
  if (btnWalletDebit) btnWalletDebit.addEventListener('click', () => openWalletModal('debit'));
  const btnWalletFirst = document.getElementById('btnWalletFirst');
  if (btnWalletFirst) btnWalletFirst.addEventListener('click', () => openWalletModal('credit'));
  document.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-preset]');
    if (!chip) return;
    const [type, idx] = chip.dataset.preset.split(':');
    openWalletModal(type, WALLET_PRESETS[type][Number(idx)]);
  });
  $('#walletForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const type = $('#wType').value;
    const amount = parseInt($('#wAmount').value, 10);
    if (!amount || amount < 1) {
      toast(t('مبلغ را درست وارد کن 💋', 'Enter a valid amount 💋'), 'warning');
      $('#wAmount').focus();
      return;
    }
    if (type === 'debit' && amount > walletBalance()) {
      toast('موجودی کافی نیست 💋', 'warning');
      return;
    }
    const reason = $('#wReason').value.trim() || (type === 'credit' ? t('شارژ دستی', 'Manual charge') : t('برداشت دستی', 'Manual withdrawal'));
    const tx = {
      id: uid('tx'), type, amount,
      reason, note: $('#wNote').value.trim(),
      actor: $('#wActor').value, createdAt: todayISO(),
    };
    if (!Array.isArray(state.wallet)) state.wallet = [];
    state.wallet.unshift(tx);
    saveState('addTransaction', { transaction: tx });
    closeModal('walletModal');
    renderWallet();
    toast(type === 'credit'
      ? (isEn() ? '+' + faNum(amount) + ' kisses added 💋' : '+' + faNum(amount) + ' بوسه به حساب اضافه شد 💋')
      : (isEn() ? '−' + faNum(amount) + ' kisses spent 💋' : '−' + faNum(amount) + ' بوسه از حساب کم شد 💋'));
  });
  $('#walletList').addEventListener('click', async (e) => {
    const del = e.target.closest('[data-del-tx]');
    if (!del) return;
    const tx = (state.wallet || []).find((t) => t.id === del.dataset.delTx);
    if (!tx) return;
    if (await confirmDialog(t('حذف تراکنش؟', 'Delete transaction?'), '«' + tx.reason + '» ' + t('از تاریخچه حذف شود؟', 'will be removed from history.'))) {
      state.wallet = state.wallet.filter((t) => t.id !== tx.id);
      saveState('deleteTransaction', { id: tx.id });
      renderWallet();
      toast('حذف شد 🗑️', 'warning');
    }
  });

  /* ---------- local audio storage (IndexedDB) ---------- */
  let pendingAudioFile = null;
  function idbOpen() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('twosheet-media', 1);
      req.onupgradeneeded = () => { req.result.createObjectStore('blobs'); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbPut(key, blob) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('blobs', 'readwrite');
      tx.objectStore('blobs').put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  async function idbGet(key) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      const req = db.transaction('blobs', 'readonly').objectStore('blobs').get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbDelete(key) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('blobs', 'readwrite');
      tx.objectStore('blobs').delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  async function idbClear() {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('blobs', 'readwrite');
      tx.objectStore('blobs').clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }
  /* Attach a device audio file to a song: keep a local IndexedDB copy for
     instant/offline playback, and (when Sheets is connected) upload to Drive
     via the backend, then pull the stored lh3 URL back. */
  async function attachAudioToSong(song, file) {
    /* IndexedDB is best-effort with a hard timeout: it must never hang the
       submit. On failure we fall back to storing the data URL itself. */
    let idbOk = false;
    try {
      await Promise.race([
        idbPut(song.id, file),
        new Promise((_, rej) => setTimeout(() => rej(new Error('idb timeout')), 2500)),
      ]);
      idbOk = true;
    } catch (e) { /* fall back below */ }
    song.local = idbOk;
    if (state.settings.apiUrl) {
      try {
        const dataUrl = await readFileAsDataURL(file);
        const toSend = Object.assign({}, song, { url: dataUrl });
        delete toSend.local;
        await fetch(state.settings.apiUrl, {
          method: 'POST', mode: 'no-cors', redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'addSong', song: toSend }),
        });
        song.url = dataUrl;
        await fetchServerData(); /* replaces url with the lh3 Drive URL */
      } catch (e) {
        if (!idbOk) { try { song.url = await readFileAsDataURL(file); } catch (e2) { /* ignore */ } }
      }
    } else if (!idbOk) {
      try { song.url = await readFileAsDataURL(file); } catch (e) { /* ignore */ }
    }
    saveState(false); /* persist local-only songs too (no apiUrl case) */
  }

  /* ---------- our song / music ---------- */
  let nowPlayingId = '';
  function applyMusicVisibility() {
    const show = state.settings.musicVisible !== false;
    $$('[data-view="music"]').forEach((el) => el.classList.toggle('hidden', !show));
    const card = document.getElementById('dashMusicCard');
    if (card) card.classList.toggle('hidden', !show);
    const strip = document.getElementById('dashMusicHiddenStrip');
    if (strip) { strip.classList.toggle('hidden', show); strip.classList.toggle('flex', !show); }
    if (!show && typeof currentView !== 'undefined' && currentView === 'music') switchView('dashboard');
  }
  function setMusicVisible(v) {
    state.settings.musicVisible = v;
    saveState('saveSettings', { settings: state.settings });
    applyMusicVisibility();
  }
  function featuredSong() {
    if (!Array.isArray(state.music)) return null;
    return state.music.find((s) => s.featured) || null;
  }
  function currentSong() {
    if (!Array.isArray(state.music)) return null;
    return state.music.find((s) => s.id === nowPlayingId) || featuredSong() || state.music[0] || null;
  }
  function musicPlatform(url) {
    const u = String(url || '');
    if (/youtube\.com|youtu\.be/.test(u)) return 'YouTube';
    if (/open\.spotify\.com/.test(u)) return 'Spotify';
    if (/\.(mp3|ogg|wav|m4a)(\?|$)/i.test(u)) return t('فایل صوتی', 'Audio file');
    return t('لینک', 'Link');
  }
  function musicEmbed(url) {
    const u = String(url || '');
    const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) return { kind: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + yt[1] + '?rel=0&enablejsapi=1' };
    const sp = u.match(/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(track|album|playlist)\/([A-Za-z0-9]+)/);
    if (sp) return { kind: 'iframe', src: 'https://open.spotify.com/embed/' + sp[1] + '/' + sp[2] + '?utm_source=generator' };
    if (u.indexOf('data:audio/') === 0) return { kind: 'audio', src: u };
    if (/\.(mp3|ogg|wav|m4a)(\?|$)/i.test(u)) return { kind: 'audio', src: u };
    return null;
  }
  function renderMusicPlayer() {
    const box = $('#musicPlayer'); if (!box) return;
    const song = currentSong();
    if (!song) {
      box.innerHTML = '<div class="text-center py-4"><div class="text-5xl" aria-hidden="true">🎵</div>' +
        '<div class="font-semibold text-warm-800 mt-2">' + esc(t('هنوز آهنگی نداریم', 'No song yet')) + '</div>' +
        '<p class="text-sm text-warm-600 mt-1">' + esc(t('یک آهنگ مشترک اضافه کنید تا اینجا پخش شود.', 'Add a shared song to play it here.')) + '</p>' +
        '<button type="button" data-add-song class="btn btn-primary px-5 h-11 text-sm mt-4">＋ ' + esc(t('افزودن آهنگ', 'Add song')) + '</button></div>';
      const pa0 = document.getElementById('playlistAudio'); if (pa0) { pa0.pause(); pa0.classList.add('hidden'); }
      const pc0 = document.getElementById('playlistControls'); if (pc0) pc0.classList.add('hidden');
      return;
    }
    const emb = musicEmbed(song.url);
    const platform = musicPlatform(song.url);
    let playerHTML = '';
    if (emb && emb.kind === 'iframe') {
      playerHTML = '<div class="mt-4 rounded-xl overflow-hidden border border-warm-200 shadow-subtle bg-black aspect-video"><iframe class="w-full h-full" src="' + esc(emb.src) + '" title="' + esc(song.title) + '" loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
    } else if (emb && emb.kind === 'audio') {
      playerHTML = '<p class="text-xs text-warm-600 mt-3">' + esc(t('از پلیر زیر پخش می‌شود 🎧', 'Playing in the player below 🎧')) + '</p>';
    } else {
      playerHTML = '<div class="mt-4 text-center"><a class="btn btn-primary px-6 h-12 text-sm" href="' + esc(song.url) + '" target="_blank" rel="noopener">▶ ' + esc(t('باز کردن در', 'Open in')) + ' ' + esc(platform) + '</a>' +
        '<p class="text-xs text-warm-500 mt-2">' + esc(t('برای این لینک پخش‌کننده‌ی داخلی نیست؛ در سایت خودش باز می‌شود.', 'No inline player for this link; it opens in its own site.')) + '</p></div>';
    }
    box.innerHTML =
      '<div class="flex flex-wrap items-center gap-2">' +
        (song.featured ? '<span class="inline-flex items-center gap-1 bg-brand-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-subtle">❤️ ' + esc(t('آهنگ ما', 'Our song')) + '</span>' : '') +
        '<span class="text-[11px] font-semibold text-warm-600 bg-white/70 border border-warm-200 px-2.5 py-1 rounded-full">' + esc(platform) + '</span>' +
      '</div>' +
      '<h3 class="text-xl font-bold text-warm-800 mt-2 leading-8">' + esc(song.title) + '</h3>' +
      (song.artist ? '<p class="text-sm text-warm-600">' + esc(song.artist) + '</p>' : '') +
      (song.note ? '<p class="text-sm text-warm-600 leading-7 mt-1">“' + esc(song.note) + '”</p>' : '') +
      '<p class="text-xs text-warm-500 mt-1">' + esc(actorLabel(song.actor)) + ' · 📅 ' + esc(fmtJalaliShort(song.createdAt)) + (song.local ? ' · ' + esc(t('روی این دستگاه', 'On this device')) : '') + '</p>' +
      playerHTML;
    void updateAudioElement(song);
    updateTransportButtons();
    const pc2 = document.getElementById('playlistControls');
    if (pc2) pc2.classList.remove('hidden');
  }
  /* ---------- playlist transport (auto-next / shuffle / repeat) ---------- */
  let shuffleOn = false, repeatMode = 'all'; /* repeatMode: 'off' | 'all' | 'one' */
  const localObjectUrls = {};
  async function songPlaybackSrc(song) {
    if (song.local) {
      if (localObjectUrls[song.id]) return localObjectUrls[song.id];
      try {
        const blob = await Promise.race([
          idbGet(song.id),
          new Promise((res) => setTimeout(() => res(null), 2000)),
        ]);
        if (blob) {
          const u = URL.createObjectURL(blob);
          localObjectUrls[song.id] = u;
          return u;
        }
      } catch (e) { /* fall through to the remote URL */ }
    }
    return song.url || '';
  }
  async function updateAudioElement(song) {
    const a = document.getElementById('playlistAudio');
    if (!a) return;
    if (!song) { a.classList.add('hidden'); return; }
    const emb = musicEmbed(song.url);
    const isAudio = song.local || (emb && emb.kind === 'audio');
    if (!isAudio) { a.classList.add('hidden'); return; }
    const src = await songPlaybackSrc(song);
    if (!src) { a.classList.add('hidden'); return; }
    if (a.dataset.songId !== song.id) { a.src = src; a.dataset.songId = song.id; }
    a.classList.remove('hidden');
  }
  let currentQueueIds = [];
  function playlistOrder() {
    const all = musicDisplayOrder(state.music || []);
    if (!currentQueueIds.length) return all;
    const byId = {};
    all.forEach((s) => { byId[s.id] = s; });
    const q = currentQueueIds.map((id) => byId[id]).filter(Boolean);
    return q.length ? q : all;
  }
  async function playSongById(id, autoplay) {
    nowPlayingId = id;
    await renderMusicPlayer();
    if (autoplay) {
      const a = document.getElementById('playlistAudio');
      if (a && !a.classList.contains('hidden')) { try { await a.play(); } catch (e) { /* user can press play */ } }
    }
  }
  function advanceSong(dir, auto) {
    const list = playlistOrder();
    if (!list.length) return;
    const cur = currentSong();
    let idx = list.findIndex((s) => cur && s.id === cur.id);
    if (auto && repeatMode === 'one') {
      const a = document.getElementById('playlistAudio');
      if (a && !a.classList.contains('hidden')) { a.currentTime = 0; a.play().catch(() => {}); }
      else playSongById(cur.id, true); /* restart embedded player */
      return;
    }
    if (shuffleOn && list.length > 1) {
      let n = idx;
      while (n === idx) n = Math.floor(Math.random() * list.length);
      playSongById(list[n].id, true);
      return;
    }
    let n = idx + dir;
    if (n >= list.length) {
      if (auto && repeatMode !== 'all') {
        const a = document.getElementById('playlistAudio');
        if (a) a.pause();
        return;
      }
      n = 0;
    }
    if (n < 0) n = list.length - 1;
    playSongById(list[n].id, true);
  }
  function updateTransportButtons() {
    const sh = document.getElementById('btnShuffle');
    if (sh) {
      sh.textContent = '🔀 ' + t(shuffleOn ? 'تصادفی: روشن' : 'تصادفی: خاموش', shuffleOn ? 'Shuffle: on' : 'Shuffle: off');
      sh.style.background = shuffleOn ? 'var(--brand-500)' : '';
      sh.style.color = shuffleOn ? '#fff' : '';
      sh.style.borderColor = shuffleOn ? 'var(--brand-500)' : '';
    }
    const rp = document.getElementById('btnRepeatMode');
    if (rp) {
      const lbl = repeatMode === 'one' ? t('تکرار: یکی', 'Repeat: one') : repeatMode === 'all' ? t('تکرار: همه', 'Repeat: all') : t('تکرار: خاموش', 'Repeat: off');
      rp.textContent = '🔁 ' + lbl;
      const active = repeatMode !== 'off';
      rp.style.background = active ? 'var(--brand-500)' : '';
      rp.style.color = active ? '#fff' : '';
      rp.style.borderColor = active ? 'var(--brand-500)' : '';
    }
  }
  const btnPrevSong = document.getElementById('btnPrevSong');
  if (btnPrevSong) btnPrevSong.addEventListener('click', () => advanceSong(-1, false));
  const btnNextSong = document.getElementById('btnNextSong');
  if (btnNextSong) btnNextSong.addEventListener('click', () => advanceSong(1, false));
  const btnShuffle = document.getElementById('btnShuffle');
  if (btnShuffle) btnShuffle.addEventListener('click', () => { shuffleOn = !shuffleOn; updateTransportButtons(); });
  const btnRepeatMode = document.getElementById('btnRepeatMode');
  if (btnRepeatMode) btnRepeatMode.addEventListener('click', () => {
    repeatMode = repeatMode === 'off' ? 'all' : repeatMode === 'all' ? 'one' : 'off';
    updateTransportButtons();
  });
  const playlistAudioEl = document.getElementById('playlistAudio');
  if (playlistAudioEl) playlistAudioEl.addEventListener('ended', () => advanceSong(1, true));
  /* YouTube embed end-of-video (info === 0) drives auto-next/repeat too.
     Spotify embeds expose no ended event to the parent page. */
  window.addEventListener('message', (e) => {
    if (!/youtube(-nocookie)?\.com/.test(e.origin || '')) return;
    try {
      const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      if (data && data.event === 'onStateChange' && data.info === 0) advanceSong(1, true);
    } catch (err) { /* ignore non-JSON messages */ }
  });

  /* ---------- music folders + manual reorder ---------- */
  let activeFolderId = 'all';
  function folderById(id) {
    return (state.musicFolders || []).find((f) => f.id === id) || null;
  }
  function folderNameOf(id) {
    const f = folderById(id);
    return f ? ((f.emoji ? f.emoji + ' ' : '') + f.name) : '';
  }
  function effectiveOrder(s, fallbackIdx) {
    const n = Number(s.sortOrder);
    return (s.sortOrder !== '' && s.sortOrder != null && Number.isFinite(n)) ? n : fallbackIdx * 1000;
  }
  function musicDisplayOrder(list) {
    return [...list].sort((a, b) => {
      const ao = effectiveOrder(a, 0), bo = effectiveOrder(b, 0);
      const aHas = a.sortOrder !== '' && a.sortOrder != null && Number.isFinite(Number(a.sortOrder));
      const bHas = b.sortOrder !== '' && b.sortOrder != null && Number.isFinite(Number(b.sortOrder));
      if (aHas && bHas && ao !== bo) return ao - bo;
      if (aHas !== bHas) return aHas ? -1 : 1;
      return (b.createdAt || '') < (a.createdAt || '') ? -1 : 1;
    });
  }
  function currentFilteredSongs() {
    let list = [...(state.music || [])];
    if (activeFolderId !== 'all') list = list.filter((s) => (s.folderId || '') === activeFolderId);
    return musicDisplayOrder(list);
  }
  function renderFolderChips() {
    const box = document.getElementById('folderChips');
    if (!box) return;
    if (!Array.isArray(state.musicFolders)) state.musicFolders = [];
    const chip = (id, label, emoji, count) => {
      const active = activeFolderId === id;
      return '<button type="button" data-filter-folder="' + esc(id) + '" class="chip px-3.5 py-2 rounded-full border-2 text-xs font-semibold shadow-subtle ' + (active ? 'active' : 'bg-white border-warm-200 text-warm-600') + '">' + esc(emoji ? emoji + ' ' : '') + esc(label) + ' <span class="en opacity-80">' + faNum(count) + '</span></button>';
    };
    box.innerHTML =
      chip('all', t('همه آهنگ‌ها', 'All songs'), '', state.music.length) +
      chip('', t('بدون پوشه', 'Uncategorized'), '', state.music.filter((s) => !s.folderId).length) +
      state.musicFolders.map((f) => chip(f.id, f.name, f.emoji || '', state.music.filter((s) => s.folderId === f.id).length)).join('') +
      '<button type="button" id="btnNewFolder" class="chip px-3.5 py-2 rounded-full border-2 border-dashed border-brand-300 text-brand-700 text-xs font-semibold bg-brand-50">＋ ' + esc(t('پوشه جدید', 'New folder')) + '</button>';
    const actions = document.getElementById('folderActions');
    if (actions) {
      const f = folderById(activeFolderId);
      actions.classList.toggle('hidden', !f);
      actions.classList.toggle('flex', !!f);
      const nm = document.getElementById('folderActionName');
      if (nm) nm.textContent = f ? ((f.emoji || '') + ' ' + f.name) : '';
    }
  }
  function assignOrderForMoved(arrIds, movedId) {
    const byId = {};
    (state.music || []).forEach((s) => { byId[s.id] = s; });
    const idx = arrIds.indexOf(movedId);
    const song = byId[movedId];
    if (!song || idx < 0) return;
    const prevS = idx > 0 ? byId[arrIds[idx - 1]] : null;
    const nextS = idx < arrIds.length - 1 ? byId[arrIds[idx + 1]] : null;
    const prevVal = prevS ? effectiveOrder(prevS, idx - 1) : null;
    const nextVal = nextS ? effectiveOrder(nextS, idx + 1) : null;
    let val;
    if (prevVal != null && nextVal != null) val = (prevVal + nextVal) / 2;
    else if (prevVal != null) val = prevVal + 1000;
    else if (nextVal != null) val = nextVal - 1000;
    else val = 1000;
    song.sortOrder = val;
    saveState('updateSong', { song });
    renderMusic();
  }
  function moveSongInOrder(songId, dir) {
    const list = currentFilteredSongs();
    const from = list.findIndex((s) => s.id === songId);
    if (from < 0) return;
    const to = from + dir;
    if (to < 0 || to >= list.length) return;
    const ids = list.map((s) => s.id);
    ids.splice(from, 1);
    ids.splice(to, 0, songId);
    assignOrderForMoved(ids, songId);
  }
  function moveSongToIndex(songId, targetId, after) {
    const list = currentFilteredSongs();
    const ids = list.map((s) => s.id);
    const from = ids.indexOf(songId);
    let to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    to = ids.indexOf(targetId) + (after ? 1 : 0);
    ids.splice(to, 0, songId);
    assignOrderForMoved(ids, songId);
  }
  const FOLDER_EMOJIS = ['❤️', '💕', '🌹', '💍', '💋', '🎵', '🎶', '🌙', '☀️', '✈️', '🚗', '🏕️', '☕', '🍽️', '🎬', '🎉', '🎁', '📚', '💆', '🤗', '😴', '💃', '🕺', '🥂', '🌸', '⭐', '📍', '🏠', '🎂', '🌊'];
  function buildFolderEmojiPicker(selected) {
    const box = document.getElementById('folderEmojiPicker');
    if (!box) return;
    box.innerHTML = FOLDER_EMOJIS.map((em) => {
      const active = em === selected;
      return '<button type="button" data-folder-emoji="' + em + '" aria-label="' + em + '" class="w-10 h-10 grid place-items-center text-xl rounded-xl border-2 transition-all ' +
        (active ? 'border-brand-500 bg-brand-50 shadow-glow scale-110' : 'border-warm-200 bg-white hover:border-brand-300') + '">' + em + '</button>';
    }).join('');
  }
  function openFolderModal(folder) {
    $('#folderModalTitle').textContent = folder ? t('ویرایش پوشه', 'Edit folder') : t('پوشه جدید', 'New folder');
    $('#fName').value = folder ? folder.name : '';
    $('#fEmoji').value = folder ? (folder.emoji || '') : '';
    buildFolderEmojiPicker(folder ? (folder.emoji || '') : '');
    $('#folderForm').dataset.editingId = folder ? folder.id : '';
    openModal('folderModal');
  }
  /* drag & drop reorder (desktop); up/down buttons cover touch devices */
  let dragSongId = '';
  function clearDragIndicators() {
    $$('#musicList .song-row').forEach((r) => r.classList.remove('drag-over-top', 'drag-over-bottom', 'opacity-50'));
  }
  document.addEventListener('dragstart', (e) => {
    const row = e.target.closest('[data-song-row]');
    if (!row) return;
    dragSongId = row.dataset.songRow;
    row.classList.add('opacity-50');
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', dragSongId); } catch (err) { /* ignore */ }
  });
  document.addEventListener('dragend', () => { dragSongId = ''; clearDragIndicators(); });
  document.addEventListener('dragover', (e) => {
    const row = e.target.closest('[data-song-row]');
    if (!row || !dragSongId || row.dataset.songRow === dragSongId) return;
    e.preventDefault();
    const rect = row.getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2;
    $$('#musicList .song-row').forEach((r) => r.classList.remove('drag-over-top', 'drag-over-bottom'));
    row.classList.add(after ? 'drag-over-bottom' : 'drag-over-top');
  });
  document.addEventListener('drop', (e) => {
    const row = e.target.closest('[data-song-row]');
    if (!row || !dragSongId) return;
    e.preventDefault();
    const rect = row.getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2;
    const movedId = dragSongId, targetId = row.dataset.songRow;
    dragSongId = '';
    clearDragIndicators();
    if (movedId !== targetId) moveSongToIndex(movedId, targetId, after);
  });

  function renderMusicSummary() {
    const titleEl = $('#dashMusicTitle'), subEl = $('#dashMusicSub');
    if (!titleEl) return;
    const song = featuredSong() || (Array.isArray(state.music) ? state.music[0] : null);
    if (song) {
      titleEl.textContent = song.title;
      if (subEl) subEl.textContent = [song.artist, actorLabel(song.actor), fmtJalaliShort(song.createdAt)].filter(Boolean).join(' · ');
    } else {
      titleEl.textContent = t('هنوز آهنگی نداریم', 'No song yet');
      if (subEl) subEl.textContent = t('اولین آهنگ مشترک‌مان را اضافه کنید 🎵', 'Add our first shared song 🎵');
    }
  }
  function renderMusic() {
    if (!Array.isArray(state.music)) state.music = [];
    if (!Array.isArray(state.musicFolders)) state.musicFolders = [];
    const countEl = $('#musicCount');
    if (countEl) countEl.textContent = faNum(state.music.length) + ' ' + t('آهنگ', 'song(s)');
    renderFolderChips();
    renderMusicPlayer();
    const sorted = currentFilteredSongs();
    currentQueueIds = sorted.map((s) => s.id);
    $('#musicList').innerHTML = sorted.length ? sorted.map((s) => {
      const platform = musicPlatform(s.url);
      return '<div class="song-row flex flex-wrap items-center gap-2 bg-warm-50 border border-warm-200 rounded-xl p-3" data-song-row="' + esc(s.id) + '" draggable="true">' +
        '<span class="song-drag-handle shrink-0 grid place-items-center w-8 h-10 text-warm-400 select-none" title="' + esc(t('بکشید برای جابه‌جایی', 'Drag to reorder')) + '" aria-hidden="true"><svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span>' +
        '<span class="w-11 h-11 shrink-0 grid place-items-center rounded-full text-white" style="background:#758C62">' +
          '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v11.5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/></svg></span>' +
        '<div class="flex-1 min-w-[130px]">' +
          '<div class="font-semibold text-sm text-warm-800 truncate">' + esc(s.title) + (s.artist ? ' <span class="font-normal text-warm-500">· ' + esc(s.artist) + '</span>' : '') + '</div>' +
          '<div class="text-xs text-warm-500 truncate">' + esc(platform) + ' · ' + esc(actorLabel(s.actor)) + ' · 📅 ' + esc(fmtJalaliShort(s.createdAt)) + (s.folderId && folderById(s.folderId) ? ' · 📁 ' + esc(folderNameOf(s.folderId)) : '') + (s.note ? ' · “' + esc(s.note) + '”' : '') + '</div>' +
        '</div>' +
        '<div class="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">' +
        '<span class="flex flex-col gap-1 shrink-0">' +
          '<button type="button" data-move-song="' + esc(s.id) + '" data-dir="-1" class="w-10 h-9 grid place-items-center rounded-lg nav-item text-sm font-bold" aria-label="' + esc(t('بالا', 'Up')) + '" title="' + esc(t('بالا', 'Up')) + '">↑</button>' +
          '<button type="button" data-move-song="' + esc(s.id) + '" data-dir="1" class="w-10 h-9 grid place-items-center rounded-lg nav-item text-sm font-bold" aria-label="' + esc(t('پایین', 'Down')) + '" title="' + esc(t('پایین', 'Down')) + '">↓</button>' +
        '</span>' +
        (s.featured
          ? '<span class="shrink-0 text-[11px] font-bold text-brand-700 bg-brand-100 border border-brand-200 px-2 py-1 rounded-full">❤️ ' + esc(t('آهنگ ما', 'Our song')) + '</span>'
          : '<button type="button" data-pin-song="' + esc(s.id) + '" class="btn btn-secondary px-3 h-10 text-[11px] shrink-0">📌 ' + esc(t('آهنگ ما شود', 'Set as ours')) + '</button>') +
        '<button type="button" data-play-song="' + esc(s.id) + '" class="btn btn-primary px-3 h-10 text-xs shrink-0" aria-label="' + esc(t('پخش', 'Play')) + '">▶ ' + esc(t('پخش', 'Play')) + '</button>' +
        '<a href="' + esc(s.url) + '" target="_blank" rel="noopener" class="w-10 h-10 grid place-items-center rounded-lg nav-item shrink-0" aria-label="' + esc(t('بازکردن لینک', 'Open link')) + '">' + SVG_ICONS.link + '</a>' +
        '<button type="button" data-edit-song="' + esc(s.id) + '" class="w-10 h-10 grid place-items-center rounded-lg nav-item shrink-0" aria-label="' + esc(t('ویرایش', 'Edit')) + '">' + SVG_ICONS.edit + '</button>' +
        '<button type="button" data-del-song="' + esc(s.id) + '" class="w-10 h-10 grid place-items-center rounded-lg nav-item hover:!bg-red-50 shrink-0" aria-label="' + esc(t('حذف', 'Delete')) + '">' + SVG_ICONS.trash + '</button>' +
        '</div></div>';
    }).join('') : '<p class="text-center text-sm text-warm-400 py-8">' + t('این پوشه خالی است 📁', 'This folder is empty 📁') + '</p>';
    const emptyEl = $('#musicEmpty');
    if (emptyEl) emptyEl.classList.toggle('hidden', state.music.length > 0);
    renderMusicSummary();
  }
  function setFeaturedSong(id) {
    state.music.forEach((s) => { s.featured = s.id === id; });
    saveState('setFeaturedSong', { id });
    nowPlayingId = id;
    renderMusic();
    toast(t('آهنگ ما شد 🎵', 'Set as our song 🎵'));
  }
  function openSongModal(song) {
    $('#songModalTitle').textContent = song ? t('ویرایش آهنگ', 'Edit song') : t('افزودن آهنگ', 'Add song');
    $('#mTitle').value = song ? song.title : '';
    $('#mArtist').value = song ? (song.artist || '') : '';
    $('#mUrl').value = song ? song.url : '';
    $('#mActor').value = song ? (song.actor || 'both') : 'both';
    const mFolder = document.getElementById('mFolder');
    if (mFolder) {
      if (!Array.isArray(state.musicFolders)) state.musicFolders = [];
      mFolder.innerHTML = '<option value="">' + esc(t('بدون پوشه', 'Uncategorized')) + '</option>' +
        state.musicFolders.map((f) => '<option value="' + esc(f.id) + '">' + esc((f.emoji ? f.emoji + ' ' : '') + f.name) + '</option>').join('');
      mFolder.value = song ? (song.folderId || '') : '';
    }
    $('#mNote').value = song ? (song.note || '') : '';
    pendingAudioFile = null;
    const mfName = document.getElementById('mFileName'); if (mfName) mfName.textContent = '';
    const mfInput = document.getElementById('mFileInput'); if (mfInput) mfInput.value = '';
    $('#mTitle').classList.remove('error'); $('#mTitleError').classList.add('hidden');
    $('#mUrl').classList.remove('error'); $('#mUrlError').classList.add('hidden');
    $('#songForm').dataset.editingId = song ? song.id : '';
    openModal('songModal');
  }
  const btnEditFolder = document.getElementById('btnEditFolder');
  if (btnEditFolder) btnEditFolder.addEventListener('click', () => {
    const f = folderById(activeFolderId);
    if (f) openFolderModal(f);
  });
  const btnDeleteFolder = document.getElementById('btnDeleteFolder');
  if (btnDeleteFolder) btnDeleteFolder.addEventListener('click', async () => {
    const f = folderById(activeFolderId);
    if (!f) return;
    if (await confirmDialog(t('حذف پوشه؟', 'Delete folder?'), '«' + f.name + '» ' + t('حذف شود؟ آهنگ‌هایش بدون پوشه می‌مانند.', 'will be deleted. Its songs become uncategorized.'))) {
      state.music.forEach((s) => {
        if (s.folderId === f.id) { s.folderId = ''; saveState('updateSong', { song: s }); }
      });
      state.musicFolders = state.musicFolders.filter((x) => x.id !== f.id);
      saveState('deleteFolder', { id: f.id });
      activeFolderId = 'all';
      renderMusic();
      toast('پوشه حذف شد 🗑️', 'warning');
    }
  });
  $('#folderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#fName').value.trim();
    if (!name) {
      toast(t('نام پوشه را بنویسید 📁', 'Enter a folder name 📁'), 'warning');
      $('#fName').classList.add('error');
      $('#fName').focus();
      return;
    }
    $('#fName').classList.remove('error');
    const emoji = $('#fEmoji').value.trim();
    const editingId = e.target.dataset.editingId;
    if (editingId) {
      const f = folderById(editingId);
      if (f) { f.name = name; f.emoji = emoji; }
      saveState('updateFolder', { folder: f });
      closeModal('folderModal'); renderMusic();
      toast('پوشه ذخیره شد 📁');
    } else {
      const folder = { id: uid('folder'), name, emoji: emoji || '📁', createdAt: todayISO() };
      if (!Array.isArray(state.musicFolders)) state.musicFolders = [];
      state.musicFolders.push(folder);
      saveState('addFolder', { folder });
      activeFolderId = folder.id;
      closeModal('folderModal'); renderMusic();
      toast('پوشه ذخیره شد 📁');
    }
  });
  $('#fName').addEventListener('input', (e) => e.target.classList.remove('error'));
  const fEmojiInput = document.getElementById('fEmoji');
  if (fEmojiInput) fEmojiInput.addEventListener('input', (e) => buildFolderEmojiPicker(e.target.value.trim()));

  const btnAddSong = document.getElementById('btnAddSong');
  if (btnAddSong) btnAddSong.addEventListener('click', () => openSongModal());
  const btnMusicFirst = document.getElementById('btnMusicFirst');
  if (btnMusicFirst) btnMusicFirst.addEventListener('click', () => openSongModal());
  const btnUploadSong = document.getElementById('btnUploadSong');
  if (btnUploadSong) btnUploadSong.addEventListener('click', () => {
    openSongModal();
    setTimeout(() => { const fi = document.getElementById('mFileInput'); if (fi) fi.click(); }, 350);
  });
  const mFileInput = document.getElementById('mFileInput');
  if (mFileInput) mFileInput.addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const isAudio = f.type.startsWith('audio/') || /\.(mp3|ogg|wav|m4a|aac|flac)$/i.test(f.name);
    if (!isAudio) {
      toast(t('فقط فایل صوتی انتخاب کنید 🎵', 'Please choose an audio file 🎵'), 'warning');
      e.target.value = '';
      return;
    }
    if (f.size > 15 * 1024 * 1024) {
      toast(t('حجم فایل بیشتر از ۱۵ مگابایت است 📁', 'File is larger than 15 MB 📁'), 'warning');
      e.target.value = '';
      return;
    }
    pendingAudioFile = f;
    const fnEl = document.getElementById('mFileName');
    if (fnEl) fnEl.textContent = f.name;
    const titleEl = document.getElementById('mTitle');
    if (titleEl && !titleEl.value.trim()) titleEl.value = f.name.replace(/\.[^.]+$/, '');
  });
  document.addEventListener('click', async (e) => {
    const fem = e.target.closest('[data-folder-emoji]');
    if (fem) {
      const inp = document.getElementById('fEmoji');
      if (inp) inp.value = fem.dataset.folderEmoji;
      buildFolderEmojiPicker(fem.dataset.folderEmoji);
      return;
    }
    if (e.target.closest('[data-add-song]')) { openSongModal(); return; }
    if (e.target.closest('#btnNewFolder')) { openFolderModal(null); return; }
    const fchip = e.target.closest('[data-filter-folder]');
    if (fchip) { activeFolderId = fchip.dataset.filterFolder; renderMusic(); return; }
    const mvBtn = e.target.closest('[data-move-song]');
    if (mvBtn) { moveSongInOrder(mvBtn.dataset.moveSong, Number(mvBtn.dataset.dir)); return; }
    const play = e.target.closest('[data-play-song]');
    if (play) {
      playSongById(play.dataset.playSong, true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const pin = e.target.closest('[data-pin-song]');
    if (pin) { setFeaturedSong(pin.dataset.pinSong); return; }
    const ed = e.target.closest('[data-edit-song]');
    if (ed) {
      const s = (state.music || []).find((x) => x.id === ed.dataset.editSong);
      if (s) openSongModal(s);
      return;
    }
    const del = e.target.closest('[data-del-song]');
    if (del) {
      const s = (state.music || []).find((x) => x.id === del.dataset.delSong);
      if (!s) return;
      if (await confirmDialog(t('حذف آهنگ؟', 'Delete song?'), '«' + s.title + '» ' + t('حذف شود؟', 'will be removed.'))) {
        try { await idbDelete(s.id); } catch (e) { /* best effort */ }
        if (localObjectUrls[s.id]) { URL.revokeObjectURL(localObjectUrls[s.id]); delete localObjectUrls[s.id]; }
        state.music = state.music.filter((x) => x.id !== s.id);
        if (nowPlayingId === s.id) nowPlayingId = '';
        saveState('deleteSong', { id: s.id });
        renderMusic();
        toast('حذف شد 🗑️', 'warning');
      }
    }
  });
  $('#songForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = $('#mTitle').value.trim();
    const url = $('#mUrl').value.trim();
    let urlOk = false;
    if (pendingAudioFile) urlOk = true;
    else { try { urlOk = /^https?:$/.test(new URL(url).protocol); } catch (err) { urlOk = false; } }
    $('#mTitle').classList.toggle('error', !title);
    $('#mTitleError').classList.toggle('hidden', !!title);
    $('#mUrl').classList.toggle('error', !urlOk);
    $('#mUrlError').classList.toggle('hidden', urlOk);
    if (!title || !urlOk) {
      toast(t('عنوان و لینک درست آهنگ را وارد کنید 🎵', 'Enter a song title and a valid link 🎵'), 'warning');
      (!title ? $('#mTitle') : $('#mUrl')).focus();
      return;
    }
    const payload = {
      title, artist: $('#mArtist').value.trim(), url,
      note: $('#mNote').value.trim(), actor: $('#mActor').value,
      folderId: ($('#mFolder') ? $('#mFolder').value : ''),
    };
    const editingId = e.target.dataset.editingId;
    if (editingId) {
      const s = state.music.find((x) => x.id === editingId);
      if (s) Object.assign(s, payload);
      if (pendingAudioFile && s) { await attachAudioToSong(s, pendingAudioFile); pendingAudioFile = null; }
      else saveState('updateSong', { song: s });
      closeModal('songModal'); renderMusic();
      toast(t('آهنگ به‌روز شد 🎵', 'Song updated 🎵'));
    } else {
      const folderSiblings = state.music.filter((s) => (s.folderId || '') === (payload.folderId || ''));
      const nextOrder = folderSiblings.length ? Math.max(...folderSiblings.map((s, i) => effectiveOrder(s, i))) + 1000 : 1000;
      const song = Object.assign({ id: uid('song'), createdAt: todayISO(), featured: !state.music.length, sortOrder: nextOrder }, payload);
      state.music.unshift(song);
      if (song.featured) nowPlayingId = song.id;
      if (pendingAudioFile) { await attachAudioToSong(song, pendingAudioFile); pendingAudioFile = null; const fn2 = document.getElementById('mFileName'); if (fn2) fn2.textContent = ''; }
      else saveState('addSong', { song });
      closeModal('songModal'); renderMusic();
      toast(t('آهنگ ذخیره شد 🎵', 'Song saved 🎵'));
    }
  });
  ['mTitle', 'mUrl'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => {
      el.classList.remove('error');
      const errEl = document.getElementById(id + 'Error');
      if (errEl) errEl.classList.add('hidden');
    });
  });

  /* ---------- settings ---------- */
  function openSettings() {
    $('#sMyName').value = state.settings.myName || '';
    $('#sPartnerName').value = state.settings.partnerName || '';
    $('#sStartDate').value = state.settings.startDate || '';
    $('#sApiUrl').value = state.settings.apiUrl || '';
    $('#sLang').value = LANG;
    $('#sTheme').value = THEME;
    const wv = $('#sWalletVisible');
    if (wv) wv.checked = state.settings.walletVisible !== false;
    renderHeroCover();
    $('#settingsStats').textContent = isEn() ? faNum(state.dates.length) + ' dates · ' + faNum(state.photos.length) + ' photos · ' + faNum(state.goals.length) + ' goals — stored in your browser' : faNum(state.dates.length) + ' قرار · ' + faNum(state.photos.length) + ' عکس · ' + faNum(state.goals.length) + ' هدف — ذخیره‌شده در مرورگر';
    openModal('settingsModal');
  }
  $('#settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.settings.myName = $('#sMyName').value.trim() || 'من';
    state.settings.partnerName = $('#sPartnerName').value.trim() || 'تو';
    state.settings.startDate = $('#sStartDate').value || state.settings.startDate;
    state.settings.apiUrl = $('#sApiUrl').value.trim();
    const newLang = $('#sLang').value === 'en' ? 'en' : 'fa';
    const langChanged = newLang !== LANG;
    state.settings.lang = newLang;
    if (langChanged) applyLanguage(newLang);
    const newTheme = $('#sTheme').value === 'vivid' ? 'vivid' : 'paper';
    const themeChanged = newTheme !== THEME;
    state.settings.theme = newTheme;
    if (themeChanged) applyTheme(newTheme);
    state.settings.walletVisible = $('#sWalletVisible').checked;
    applyWalletVisibility();

    $('#myStarLabel').textContent = personName(state.settings.myName, 'من', 'Me');
    $('#partnerStarLabel').textContent = personName(state.settings.partnerName, 'تو', 'You');
    saveState('saveSettings', { settings: state.settings });
    closeModal('settingsModal'); renderAll();
    toast('تنظیمات ذخیره شد ⚙️');
  });
  $('#btnExport').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'twosheet-backup-' + todayISO() + '.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('پشتیبان دانلود شد ⬇️');
  });
  $('#btnImportFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      if (!parsed || !Array.isArray(parsed.dates) || !parsed.settings) throw new Error('format');
      const importText = isEn()
        ? 'This file contains ' + faNum(parsed.dates.length) + ' dates and ' + faNum((parsed.photos || []).length) + ' photos. Current data in this browser will be replaced. Continue?'
        : 'این فایل ' + faNum(parsed.dates.length) + ' قرار و ' + faNum((parsed.photos || []).length) + ' عکس دارد. داده‌های فعلی این مرورگر جایگزین می‌شوند. ادامه می‌دهید؟';
      if (!(await confirmDialog(t('وارد کردن داده‌ها؟', 'Import data?'), importText, t('جایگزین کن', 'Replace'), 'primary'))) { e.target.value = ''; return; }
      state = parsed; saveState(false);
      applyLanguage(state.settings.lang || 'fa');
      applyTheme(state.settings.theme || 'paper');
      $('#myStarLabel').textContent = personName(state.settings.myName, 'من', 'Me');
      $('#partnerStarLabel').textContent = personName(state.settings.partnerName, 'تو', 'You');
      closeModal('settingsModal'); renderAll();
      toast('داده‌ها با موفقیت وارد شدند 🎉');
    } catch (err) { toast('فایل پشتیبان معتبر نیست ⚠️', 'error'); }
    e.target.value = '';
  });
  $('#btnSyncRemote').addEventListener('click', pullRemote);
  async function pushAllToRemote() {
    const url = (state.settings.apiUrl || '').trim();
    if (!url) { toast('اول آدرس Apps Script رو در تنظیمات وارد کنید ⚙️', 'warning'); return; }
    const ok = await confirmDialog(
      t('ارسال همه به سرور؟', 'Send everything to the server?'),
      t('همه‌ی قرارها، عکس‌ها، هدف‌ها و حال‌وهواها از مرورگر به Google Sheets شما فرستاده می‌شود (با همان شناسه‌ها، پس چیزی تکراری نمی‌شود). ادامه بدهید؟', 'All dates, photos, goals and moods will be sent from your browser to Google Sheets (same IDs, so nothing duplicates). Continue?'),
      t('ارسال کن', 'Send'), 'primary'
    );
    if (!ok) return;
    toast(t('در حال ارسال داده‌ها به سرور… ☁️', 'Sending your data to the server… ☁️'), 'info');
    const send = (action, payload) => fetch(url, {
      method: 'POST', mode: 'no-cors', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action }, payload)),
    }).then(() => true).catch(() => false);
    let total = 0;
    for (const d of state.dates) { if (await send('addDate', { date: d })) total++; await new Promise((r) => setTimeout(r, 60)); }
    for (const p of state.photos) { if (await send('addPhoto', { photo: p })) total++; await new Promise((r) => setTimeout(r, 60)); }
    for (const g of state.goals) { if (await send('addGoal', { goal: g })) total++; await new Promise((r) => setTimeout(r, 60)); }
    for (const [date, moods] of Object.entries(state.moods || {})) { if (await send('setMood', { date, moods })) total++; await new Promise((r) => setTimeout(r, 60)); }
    for (const tx of state.wallet || []) { if (await send('addTransaction', { transaction: tx })) total++; await new Promise((r) => setTimeout(r, 60)); }
    for (const folder of state.musicFolders || []) { if (await send('addFolder', { folder })) total++; await new Promise((r) => setTimeout(r, 60)); }
    for (const capsule of state.capsules || []) { if (await send('addCapsule', { capsule })) total++; await new Promise((r) => setTimeout(r, 60)); }
    for (const song of state.music || []) {
      let toSend = song;
      if (song.local && (!song.url || song.url.indexOf('data:') === 0)) {
        try {
          const blob = await idbGet(song.id);
          if (blob) toSend = Object.assign({}, song, { url: await readFileAsDataURL(blob) });
        } catch (e) { /* keep the metadata-only row */ }
      }
      if (await send('addSong', { song: toSend })) total++;
      await new Promise((r) => setTimeout(r, 60));
    }
    await send('saveSettings', { settings: state.settings });
    try { await fetchServerData(); renderAll(); } catch (e) { /* local copies stay playable */ }
    toast(isEn() ? faNum(total) + ' items sent to your Google Sheet ✅' : faNum(total) + ' مورد به Google Sheets ارسال شد ✅');
  }
  $('#btnPushAll').addEventListener('click', pushAllToRemote);
  /* ---- setup wizard + welcome ---- */
  function clearAllLocalData() {
    state.dates = []; state.photos = []; state.goals = []; state.moods = {}; state.spins = []; state.wallet = []; state.music = []; state.musicFolders = []; state.capsules = [];
    state.settings.deviceUser = '';
    state.settings.coverPhotoId = '';
    idbClear().catch(() => {});
    saveState(false); renderAll();
  }
  /* couple cover photo inputs (hero button + settings) */
  ['coverFileInput', 'coverFileInputSettings'].forEach((id) => {
    const input = document.getElementById(id);
    if (input) input.addEventListener('change', (e) => { setCoverFromFile(e.target.files[0]); e.target.value = ''; });
  });
  const btnChangeCoverHero = document.getElementById('btnChangeCoverHero');
  if (btnChangeCoverHero) btnChangeCoverHero.addEventListener('click', () => {
    const input = document.getElementById('coverFileInput');
    if (input) input.click();
  });
  const btnRemoveCover = document.getElementById('btnRemoveCover');
  if (btnRemoveCover) btnRemoveCover.addEventListener('click', removeCoverPhoto);
  let setupCodeText = '';
  async function loadSetupCode() {
    if (setupCodeText) return setupCodeText;
    const pre = document.getElementById('setupCodePre');
    try {
      const res = await fetch('./js/apps-script/Code.gs');
      if (!res.ok) throw new Error('load');
      setupCodeText = await res.text();
      if (pre) pre.textContent = setupCodeText;
    } catch (e) {
      setupCodeText = '';
      if (pre) pre.textContent = t('بارگذاری کد ناموفق بود؛ از گیت‌هاب کپی کنید:\n', 'Could not load the code; copy it from GitHub:\n') + 'https://github.com/MohammadHosseinDargahi/twosheet/blob/main/js/apps-script/Code.gs';
    }
    return setupCodeText;
  }
  async function copySetupCode() {
    const code = setupCodeText || await loadSetupCode();
    try {
      await navigator.clipboard.writeText(code);
      toast('کد Apps Script کپی شد 📋 حالا در Google Sheets بچسبونید و مراحل راهنما رو ادامه بدید');
    } catch (e) {
      toast('کپی خودکار نشد؛ کد را از کادر پایین انتخاب و کپی کنید 📋', 'warning');
    }
  }
  let setupStep = 1;
  function showSetupStep(n) {
    setupStep = Math.min(5, Math.max(1, n));
    $$('.setup-step').forEach((el) => el.classList.toggle('hidden', +el.dataset.step !== setupStep));
    $$('.setup-dot').forEach((d, i) => {
      d.className = 'setup-dot flex-1 h-2 rounded-full transition-colors ' + (i + 1 === setupStep ? 'bg-brand-500' : i + 1 < setupStep ? 'bg-brand-300' : 'bg-warm-200');
    });
    const back = $('#btnSetupBack'), next = $('#btnSetupNext');
    if (back) back.classList.toggle('invisible', setupStep === 1);
    if (next) next.classList.toggle('hidden', setupStep === 5);
    if (setupStep === 5) { const inp = $('#setupApiUrl'); if (inp && !inp.value) inp.value = state.settings.apiUrl || ''; }
  }
  function openSetupWizard() {
    showSetupStep(1);
    openModal('setupModal');
    loadSetupCode();
  }
  const btnOpenSetup = document.getElementById('btnOpenSetup');
  if (btnOpenSetup) btnOpenSetup.addEventListener('click', openSetupWizard);
  const btnCopyCode2 = document.getElementById('btnCopyCode2');
  if (btnCopyCode2) btnCopyCode2.addEventListener('click', copySetupCode);
  const btnSetupBack = document.getElementById('btnSetupBack');
  if (btnSetupBack) btnSetupBack.addEventListener('click', () => showSetupStep(setupStep - 1));
  const btnSetupNext = document.getElementById('btnSetupNext');
  if (btnSetupNext) btnSetupNext.addEventListener('click', () => showSetupStep(setupStep + 1));
  const btnSetupFinish = document.getElementById('btnSetupFinish');
  if (btnSetupFinish) btnSetupFinish.addEventListener('click', async () => {
    const url = ($('#setupApiUrl').value || '').trim();
    if (!url) { toast('اول آدرس Apps Script رو در تنظیمات وارد کنید ⚙️', 'warning'); return; }
    state.settings.apiUrl = url;
    saveState('saveSettings', { settings: state.settings });
    closeModal('setupModal');
    toast('تنظیمات ذخیره شد ⚙️');
    await pushAllToRemote();
  });
  function markOnboarded() { state.settings.onboarded = true; saveState(false); }
  const btnWelcomeSample = document.getElementById('btnWelcomeSample');
  if (btnWelcomeSample) btnWelcomeSample.addEventListener('click', () => { markOnboarded(); closeModal('welcomeModal'); });
  const btnWelcomeEmpty = document.getElementById('btnWelcomeEmpty');
  if (btnWelcomeEmpty) btnWelcomeEmpty.addEventListener('click', () => { clearAllLocalData(); markOnboarded(); closeModal('welcomeModal'); toast('همه‌ی داده‌ها پاک شد؛ شروع خالی 🧹'); });
  const btnWelcomeSetup = document.getElementById('btnWelcomeSetup');
  if (btnWelcomeSetup) btnWelcomeSetup.addEventListener('click', () => { markOnboarded(); closeModal('welcomeModal'); setTimeout(openSetupWizard, 250); });
  $('#btnResetData').addEventListener('click', async () => {
    if (await confirmDialog('برگرداندن داده نمونه؟', 'همه‌ی تغییرات فعلی پاک می‌شود و داده‌های نمونه برگردانده می‌شوند.')) {
      state = seedState(); saveState(false);
      closeModal('settingsModal'); renderAll();
      toast('داده‌ها به حالت نمونه برگشتند ↺', 'warning');
    }
  });
  $('#btnClearAll').addEventListener('click', async () => {
    if (!(await confirmDialog('پاک کردن همه داده‌ها؟', 'همه‌ی قرارها، عکس‌ها، هدف‌ها و حال‌وهواها از این مرورگر پاک می‌شود. تنظیمات شما (اسم‌ها، زبان و آدرس سرور) باقی می‌ماند. توجه: داده‌هایی که قبلاً به Google Sheets فرستاده‌اید در شیت باقی می‌مانند.'))) return;
    if (!(await confirmDialog('مطمئنید؟', 'این عمل قابل بازگشت نیست.'))) return;
    clearAllLocalData();
    closeModal('settingsModal'); renderAll();
    toast('همه‌ی داده‌ها پاک شد؛ شروع خالی 🧹');
  });
  $('#btnSettings').addEventListener('click', openSettings);
  const btnMoreNav = document.getElementById('btnMoreNav');
  if (btnMoreNav) btnMoreNav.addEventListener('click', () => openModal('moreModal'));
  const avatarBtnEl = document.getElementById('avatarBtn');
  if (avatarBtnEl) avatarBtnEl.addEventListener('click', openSettings);

  /* ---------- routing ---------- */
  const VIEWS = ['dashboard', 'dates', 'gallery', 'wheel', 'calendar', 'map', 'wallet', 'music'];
  let currentView = 'dashboard';
  let datesFirstRender = true;
  function switchView(name) {
    if (name === 'wallet' && state.settings.walletVisible === false) name = 'dashboard';
    if (name === 'music' && state.settings.musicVisible === false) name = 'dashboard';
    if (!VIEWS.includes(name)) name = 'dashboard';
    currentView = name;
    VIEWS.forEach((v) => $('#view-' + v).classList.toggle('hidden', v !== name));
    $$('.view-navlink').forEach((el) => el.classList.toggle('active', el.dataset.view === name));
    const moreBtn = document.getElementById('btnMoreNav');
    if (moreBtn) moreBtn.classList.toggle('active', ['wheel', 'calendar', 'map', 'wallet', 'music'].includes(name));
    if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (name === 'dashboard') renderDashboard();
    else if (name === 'dates') {
      if (datesFirstRender) {
        datesFirstRender = false;
        $('#datesSkeleton').classList.remove('hidden');
        setTimeout(renderDates, 450);
      } else renderDates();
    } else if (name === 'gallery') renderGallery();
    else if (name === 'wheel') { drawWheel(); renderWheelModes(); renderSpinHistory(); }
    else if (name === 'calendar') setCalMode(calMode);
    else if (name === 'wallet') renderWallet();
    else if (name === 'music') renderMusic();
    else if (name === 'map') {
      if (initMap()) {
        renderMap();
        if (mapFocusId) { const id = mapFocusId; mapFocusId = null; setTimeout(() => focusMarker(id), 250); }
        geocodeMissing(false);
      }
    }
  }
  $$('.view-navlink').forEach((el) => el.addEventListener('click', () => switchView(el.dataset.view)));
  window.addEventListener('hashchange', () => switchView(location.hash.replace('#', '') || 'dashboard'));

  function renderAll() {
    renderDashboard(); renderDates(); renderGallery(); renderCalendar();
    if (calMode === 'timeline') renderTimeline();
    drawWheel(); renderSpinHistory();
    if (mapInstance) renderMap();
  }

  /* ---------- init ---------- */
  loadState();
  LANG = state.settings && state.settings.lang === 'en' ? 'en' : 'fa';
  if (!state.settings.lang) state.settings.lang = LANG;
  if (!state.settings.theme) state.settings.theme = 'paper';
  if (state.settings.onboarded === undefined) state.settings.onboarded = !wasSeeded;
  if (state.settings.walletVisible === undefined) state.settings.walletVisible = true;
  if (!Array.isArray(state.wallet)) state.wallet = [];
  if (!Array.isArray(state.music)) state.music = [];
  if (!Array.isArray(state.musicFolders)) state.musicFolders = [];
  if (!Array.isArray(state.capsules)) state.capsules = [];
  if (state.settings.musicVisible === undefined) state.settings.musicVisible = true;
  applyLanguage(LANG);
  applyTheme(state.settings.theme);
  applyWalletVisibility();
  applyMusicVisibility();
  $('#myStarLabel').textContent = personName(state.settings.myName, 'من', 'Me');
  $('#partnerStarLabel').textContent = personName(state.settings.partnerName, 'تو', 'You');
  buildFilterChips();
  buildStarsInput($('#myStars'), 0);
  buildStarsInput($('#partnerStars'), 0);
  refreshPhotoDateOptions('');
  switchView(location.hash.replace('#', '') || 'dashboard');
  if (!state.settings.onboarded) setTimeout(() => openModal('welcomeModal'), 600);
  if (wasSeeded) setTimeout(() => toast('خوش آمدید به دفترمون 💑 داده‌های نمونه بارگذاری شد؛ از ⚙️ تنظیمات اسم‌ها و تاریخ شروع رابطه رو عوض کنید.', 'info'), 700);

  /* ---------- service worker: update flow ----------
     Returning users get a banner when a newer SW is installed, and we
     re-check periodically (hourly + whenever the tab becomes visible) so
     a week-old tab/session picks up the new version without being told. */
  function showUpdateBanner() {
    const banner = document.getElementById('updateBanner');
    if (banner) banner.classList.remove('hidden');
  }
  const btnApplyUpdate = document.getElementById('btnApplyUpdate');
  if (btnApplyUpdate) btnApplyUpdate.addEventListener('click', () => location.reload());
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && hadController) showUpdateBanner();
        });
      });
      setInterval(() => { reg.update().catch(() => {}); }, 60 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    }).catch(() => {});
  }
})();
