/* TwoSheet — seed data + shared constants.
   Data is stored locally (localStorage) by default and can be synced to
   Google Sheets via the Apps Script web app (see js/apps-script/Code.gs). */
(function () {
  'use strict';

  const CATEGORIES = {
    cafe:       { label: 'کافه',     emoji: '☕', gradient: 'linear-gradient(135deg,#EAC9B4,#DDA68E)', color: '#B4654F' },
    restaurant: { label: 'رستوران',  emoji: '🍽️', gradient: 'linear-gradient(135deg,#DDA68E,#BC6A54)', color: '#9E5642' },
    movie:      { label: 'فیلم و تفریح', emoji: '🎬', gradient: 'linear-gradient(135deg,#CBB3BE,#8A6D7B)', color: '#8A6D7B' },
    shopping:   { label: 'خریدی',    emoji: '🛍️', gradient: 'linear-gradient(135deg,#B3C49C,#758C62)', color: '#758C62' },
    nature:     { label: 'طبیعت',    emoji: '🏕️', gradient: 'linear-gradient(135deg,#A9BC96,#7D8C74)', color: '#7D8C74' },
    home:       { label: 'در خانه',  emoji: '🏠', gradient: 'linear-gradient(135deg,#EBD9B8,#C19A5B)', color: '#A98548' },
    study:      { label: 'کتاب و یادگیری', emoji: '📚', gradient: 'linear-gradient(135deg,#D8C3A5,#97755A)', color: '#97755A' },
    other:      { label: 'دیگری',    emoji: '🎁', gradient: 'linear-gradient(135deg,#E3CDB2,#B08668)', color: '#B08668' },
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

  const WHEEL_COLORS = ['#B4654F', '#758C62', '#C19A5B', '#8A6D7B'];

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

  /* Thematic demo photos (Unsplash) so seed memories match their captions. */
  const SEED_IMG = {
    'royal-cafe': 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800&auto=format&fit=crop',
    'movie-night': 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=800&auto=format&fit=crop',
    'italian': 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=800&auto=format&fit=crop',
    'park-walk': 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=800&auto=format&fit=crop',
    'bookshop': 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?q=80&w=800&auto=format&fit=crop',
    'picnic': 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=800&auto=format&fit=crop',
    'cinema-pizza': 'https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=800&auto=format&fit=crop',
    'book-cafe': 'https://images.unsplash.com/photo-1453614512568-c4024d13c247?q=80&w=800&auto=format&fit=crop',
    'bazaar': 'https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=800&auto=format&fit=crop',
    'home-dinner': 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=800&auto=format&fit=crop',
    'north-trip': 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?q=80&w=800&auto=format&fit=crop',
    'first-date': 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=800&auto=format&fit=crop',
    'polar-cafe': 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?q=80&w=800&auto=format&fit=crop',
    'polar-north': 'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?q=80&w=800&auto=format&fit=crop',
    'polar-picnic': 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?q=80&w=800&auto=format&fit=crop',
    'polar-book': 'https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=800&auto=format&fit=crop',
    'polar-home': 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=800&auto=format&fit=crop',
    'polar-first': 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=800&auto=format&fit=crop',
    'polar-park': 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?q=80&w=800&auto=format&fit=crop',
    'polar-dinner': 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=800&auto=format&fit=crop',
  };
  function seedImage(key, w, h) {
    return SEED_IMG[key] || ('https://picsum.photos/seed/twosheet-' + key + '/' + w + '/' + h);
  }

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
        image: r[8] ? seedImage(r[8], 700, 420) : '',
        createdAt: isoDaysAgo(Math.max(n, 0) + 1),
      };
    });

    const pic = function (seed, cap, dateId, days) {
      return { id: uid('photo'), caption: cap, dateId: dateId, image: seedImage(seed, 700, 700), createdAt: isoDaysAgo(days) };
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
        theme: 'paper',
        walletVisible: true,
        onboarded: false,
        coverPhotoId: '',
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
      wallet: [
        { id: uid('tx'), type: 'credit', amount: 20, reason: 'سورپرایز کردن 🎁', note: '', actor: 'partner', createdAt: isoDaysAgo(3) },
        { id: uid('tx'), type: 'debit', amount: 8, reason: 'انتخاب فیلم امشب 🎬', note: '', actor: 'me', createdAt: isoDaysAgo(6) },
        { id: uid('tx'), type: 'credit', amount: 10, reason: 'آشپزی برای تو 🍳', note: '', actor: 'me', createdAt: isoDaysAgo(9) },
        { id: uid('tx'), type: 'credit', amount: 15, reason: 'خرید گل 🌹', note: '', actor: 'partner', createdAt: isoDaysAgo(15) },
        { id: uid('tx'), type: 'debit', amount: 5, reason: 'گرفتن ماساژ 💆', note: '', actor: 'partner', createdAt: isoDaysAgo(20) },
      ],
      musicFolders: [
        { id: 'seed-folder-love', name: 'عاشقانه', emoji: '❤️', createdAt: isoDaysAgo(90) },
        { id: 'seed-folder-calm', name: 'آرامش', emoji: '🌙', createdAt: isoDaysAgo(90) },
      ],
      music: [
        { id: uid('song'), title: 'Perfect', artist: 'Ed Sheeran', url: 'https://www.youtube.com/results?search_query=Ed+Sheeran+Perfect', note: 'آهنگی که همیشه ما را یاد هم می‌اندازد 💛', actor: 'both', createdAt: isoDaysAgo(30), featured: true, folderId: 'seed-folder-love', sortOrder: 1000 },
        { id: uid('song'), title: 'All of Me', artist: 'John Legend', url: 'https://www.youtube.com/results?search_query=John+Legend+All+of+Me', note: '', actor: 'me', createdAt: isoDaysAgo(60), featured: false, folderId: 'seed-folder-love', sortOrder: 2000 },
        { id: uid('song'), title: 'عاشقانه', artist: 'احسان خواجه‌امیری', url: 'https://www.youtube.com/results?search_query=احسان+خواجه+امیری+عاشقانه', note: '', actor: 'partner', createdAt: isoDaysAgo(90), featured: false, folderId: 'seed-folder-calm', sortOrder: 1000 },
      ],
      capsules: [
        { id: uid('capsule'), text: 'قهوه دونفره و خنده‌های بی‌دلیل ☕', actor: 'both', createdAt: isoDaysAgo(1) },
        { id: uid('capsule'), text: 'پیاده‌روی شبانه زیر باران 🌧️', actor: 'partner', createdAt: isoDaysAgo(4) },
      ],
      spins: [],
    };
  }

  window.TWOSHEET = { CATEGORIES, STATUSES, MOODS, WHEEL_COLORS, seedState, uid };
})();
