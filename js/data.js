/* TwoSheet — seed data + shared constants.
   Data is stored locally (localStorage) by default and can be synced to
   Google Sheets via the Apps Script web app (see js/apps-script/Code.gs). */
(function () {
  'use strict';

  const CATEGORIES = {
    cafe:       { label: 'کافه',     emoji: '☕', gradient: 'linear-gradient(135deg,#FFB3D9,#FFD700)', color: '#FF6B9D' },
    restaurant: { label: 'رستوران',  emoji: '🍽️', gradient: 'linear-gradient(135deg,#FF99D1,#FF6B9D)', color: '#E63385' },
    movie:      { label: 'فیلم و تفریح', emoji: '🎬', gradient: 'linear-gradient(135deg,#C4B5FD,#A855F7)', color: '#A855F7' },
    shopping:   { label: 'خریدی',    emoji: '🛍️', gradient: 'linear-gradient(135deg,#7DD3FC,#0EA5E9)', color: '#0EA5E9' },
    nature:     { label: 'طبیعت',    emoji: '🏕️', gradient: 'linear-gradient(135deg,#6EE7B7,#10B981)', color: '#10B981' },
    home:       { label: 'در خانه',  emoji: '🏠', gradient: 'linear-gradient(135deg,#FFCCE1,#FFB3D9)', color: '#FF99D1' },
    study:      { label: 'کتاب و یادگیری', emoji: '📚', gradient: 'linear-gradient(135deg,#BAE6FD,#38BDF8)', color: '#38BDF8' },
    other:      { label: 'دیگری',    emoji: '🎁', gradient: 'linear-gradient(135deg,#FCD34D,#F59E0B)', color: '#F59E0B' },
  };

  const STATUSES = {
    planned: { label: 'بریم',        emoji: '🎯', classes: 'bg-amber-100 text-amber-700 border border-amber-200',    dot: '#F59E0B' },
    done:    { label: 'رفتیم',       emoji: '✅', classes: 'bg-emerald-100 text-emerald-700 border border-emerald-200', dot: '#10B981' },
    paused:  { label: 'فعلاً نه',    emoji: '⏸️', classes: 'bg-stone-100 text-stone-600 border border-stone-200',     dot: '#999999' },
    active:  { label: 'در حال انجام', emoji: '🔄', classes: 'bg-sky-100 text-sky-700 border border-sky-200',          dot: '#0EA5E9' },
  };

  const MOODS = [
    { key: 'excited', emoji: '🤩', label: 'هیجان‌زده' },
    { key: 'happy',   emoji: '😊', label: 'عالی' },
    { key: 'good',    emoji: '🙂', label: 'خوب' },
    { key: 'calm',    emoji: '😌', label: 'آرام' },
    { key: 'tired',   emoji: '😴', label: 'خسته' },
    { key: 'sad',     emoji: '😔', label: 'ناراحت' },
  ];

  const WHEEL_COLORS = ['#FF6B9D', '#0EA5E9', '#A855F7', '#F59E0B', '#10B981', '#FF99D1', '#38BDF8', '#EF4444'];

  function uid(p) {
    return (p || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function isoDaysAgo(n, hour) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    if (hour != null) d.setHours(hour, 0, 0, 0);
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + dd;
  }
  function isoDaysFromNow(n) { return isoDaysAgo(-n); }

  /* Deterministic-ish seed so the first run already feels alive. */
  function seedState() {
    const dated = [
      // [daysAgo(+)/fromNow(-), title, cat, status, place, note, my, partner, imgSeed]
      [2,   'کافه رویال',        'cafe',       'done',    'کافه رویال، ولیعصر', 'قهوه‌شون خیلی عالی بود، دلم می‌خواد دوباره بریم.', 4, 5, 'royal-cafe'],
      [9,   'فیلم شبانه',        'movie',      'done',    'سینما کوروش',        'فیلم قشنگی بود؛ پایانش غافلگیرکننده بود!', 5, 4, 'movie-night'],
      [18,  'رستوران ایتالیایی', 'restaurant', 'done',    'رستوران پاستا، جردن', 'پاستای آلفردوشون رو حتماً امتحان کنید.', 5, 5, 'italian'],
      [27,  'پیاده‌روی پارک',    'nature',     'done',    'پارک ساعی',          'هوای ابری و قدم‌زدن آروم؛ خیلی چسبید.', 4, 4, 'park-walk'],
      [34,  'خرید کتاب',         'study',      'done',    'شهر کتاب ونک',       'هرکدوم یه کتاب برداشتیم برای خوندنِ دوتایی.', 4, 5, 'bookshop'],
      [52,  'پیک‌نیک درکه',      'nature',     'done',    'درکه',               'چای آتیشی و آسمان صاف؛ یکی از بهترین روزها!', 5, 5, 'picnic'],
      [78,  'سینما و پیتزا',     'movie',      'done',    'گالری ملت',          'فیلم متوسط بود ولی پیتزاش عالی بود.', 3, 4, 'cinema-pizza'],
      [105, 'کافه کتاب',         'cafe',       'done',    'کافه ویونا',         'جای دنجی برای کار دونفره و قهوه.', 4, 4, 'book-cafe'],
      [132, 'بازارگردی',         'shopping',   'done',    'بازار بزرگ',         'یه عالمه سوغاتی خریدیم!', 3, 5, 'bazaar'],
      [160, 'شام در خانه',       'home',       'done',    'خانه',               'ماکارونی دست‌ساز؛ آشپزی دونفره خیلی مفرح بود.', 5, 4, 'home-dinner'],
      [210, 'سفر به شمال',       'nature',     'done',    'رامسر',              'سه روز بارانی و قشنگ؛ خاطره‌ی فراموش‌نشدنی.', 5, 5, 'north-trip'],
      [260, 'اولین قرار رسمی',   'restaurant', 'done',    'رستوران سنتی',       'کمی استرسی بود ولی شیرین گذشت.', 4, 4, 'first-date'],
      [-7,  'کافه جدید دریا',    'cafe',       'planned', 'کافه ساحلی، کیش؟ نه! دریاچه چیتگر', 'نظرسنجی کرده بودیم؛ هفته‌ی بعد می‌ریم.', 0, 0, ''],
      [-21, 'پیک‌نیک پاییزی',    'nature',     'planned', 'پارک جمشیدیه',       'برنامه‌ریزی برای آخر هفته‌ی آینده.', 0, 0, ''],
      [-14, 'فیلم جدید',         'movie',      'paused',  'سینما',              'فعلاً منتظریم اکران آنلاینش بیاد.', 0, 0, ''],
    ];

    const dates = dated.map(function (r, i) {
      const n = r[0];
      return {
        id: 'seed-date-' + (i + 1),
        title: r[1], category: r[2], status: r[3],
        date: n >= 0 ? isoDaysAgo(n) : isoDaysFromNow(-n),
        location: r[4], locationUrl: r[4] ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(r[4]) : '',
        note: r[5], myRating: r[6], partnerRating: r[7],
        image: r[8] ? 'https://picsum.photos/seed/twosheet-' + r[8] + '/700/420' : '',
        createdAt: isoDaysAgo(Math.max(n, 0) + 1),
      };
    });

    const pic = function (seed, cap, dateId, days) {
      return { id: uid('photo'), caption: cap, dateId: dateId, image: 'https://picsum.photos/seed/twosheet-' + seed + '/700/700', createdAt: isoDaysAgo(days) };
    };
    const photos = [
      pic('polar-cafe', 'اولین قهوه‌ی دونفره‌مون ☕', 'seed-date-1', 2),
      pic('polar-north', 'بارون شمال و لبخند ما 🌧️', 'seed-date-11', 210),
      pic('polar-picnic', 'چای آتیشی درکه 🍃', 'seed-date-6', 52),
      pic('polar-book', 'کتاب‌هایی که با هم خریدیم 📚', 'seed-date-5', 34),
      pic('polar-home', 'ماکارونی دست‌ساز من و تو 🍝', 'seed-date-10', 160),
      pic('polar-first', 'شب اولی که همه‌چیز شروع شد ✨', 'seed-date-12', 260),
      pic('polar-park', 'قدم‌زدن زیر آسمون ابری', 'seed-date-4', 27),
      pic('polar-dinner', 'شام ایتالیایی رویایی', 'seed-date-3', 18),
    ];

    const moodPattern = ['happy', 'good', 'calm', 'happy', 'tired', 'good', 'excited', 'happy', 'calm', 'good', 'happy', 'tired', 'good', 'happy'];
    const moods = {};
    moodPattern.forEach(function (mk, i) {
      const pk = ['good', 'happy', 'tired', 'calm', 'happy', 'good', 'happy', 'excited', 'good', 'calm', 'tired', 'happy', 'good', 'calm'][i];
      moods[isoDaysAgo(moodPattern.length - 1 - i)] = { me: mk, partner: pk };
    });

    return {
      version: 2,
      settings: {
        myName: 'من',
        partnerName: 'تو',
        startDate: isoDaysAgo(400),
        apiUrl: '',
        lang: 'fa',
      },
      dates: dates,
      photos: photos,
      goals: [
        { id: uid('goal'), title: 'سفر به شمال 🌿', percent: 70, emoji: '🧳' },
        { id: uid('goal'), title: 'خرید دوچرخه 🚲', percent: 10, emoji: '🚲' },
        { id: uid('goal'), title: 'پس‌انداز سفر خارجی ✈️', percent: 45, emoji: '✈️' },
        { id: uid('goal'), title: 'تموم‌کردن ۱۲ کتاب با هم 📚', percent: 33, emoji: '📚' },
      ],
      moods: moods,
      spins: [],
    };
  }

  window.TWOSHEET = { CATEGORIES, STATUSES, MOODS, WHEEL_COLORS, seedState, uid };
})();
