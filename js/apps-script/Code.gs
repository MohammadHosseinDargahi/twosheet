/**
 * TwoSheet — Google Apps Script backend (free, no server needed)
 * ----------------------------------------------------------------
 * Stores everything in Google Sheets + Drive, so the couple shares one
 * spreadsheet. Deploy as a Web App (see README.md), then paste the
 * /exec URL into TwoSheet settings (⚙️).
 *
 * Sheet tabs (created automatically on first run):
 *   Dates    id | title | category | status | date | location | locationUrl | note | myRating | partnerRating | image | createdAt | lat | lng
 *   Photos   id | caption | dateId | image | createdAt
 *   Goals    id | title | percent | emoji
 *   Moods    date | me | partner
 *   Wallet   id | type (credit/debit) | amount | reason | note | actor | createdAt
 *   Music    id | title | artist | url | note | actor | createdAt | featured | folderId | sortOrder
 *   MusicFolders id | name | emoji | createdAt
 *   Settings key | value
 *   Spins    dateId | title | at
 *
 * Actions (POST JSON {"action": "...", ...} or GET ?action=getAll):
 *   getAll        -> { ok:true, data:{ dates, photos, goals, moods, settings } }
 *   addDate | updateDate | deleteDate   {date:{...}} / {id}
 *   addPhoto      {photo:{..., image}}  — image may be a data: URL (saved to Drive) or http(s) URL
 *   deletePhoto   {id}
 *   addGoal | updateGoal | deleteGoal   {goal:{...}} / {id}
 *   setMood       {date, moods:{me,partner}|null}
 *   saveSettings  {settings:{...}}
 */

const SS_NAME = 'TwoSheet DB';
const DRIVE_FOLDER_NAME = 'TwoSheet Photos';

function getSS_() {
  // Look the spreadsheet up by name via DriveApp.
  // NB: the API is getFilesByName (plural) — getFileByName does not exist
  // on either SpreadsheetApp or DriveApp and throws a TypeError.
  try {
    const files = DriveApp.getFilesByName(SS_NAME);
    while (files.hasNext()) {
      const f = files.next();
      if (f.getMimeType() === MimeType.GOOGLE_SHEETS) return SpreadsheetApp.openById(f.getId());
    }
  } catch (e) {
    Logger.log('Drive lookup failed, falling back: ' + e);
  }
  // Fallback: active spreadsheet when bound, otherwise create a new one.
  const bound = SpreadsheetApp.getActiveSpreadsheet();
  if (bound) return bound;
  return SpreadsheetApp.create(SS_NAME);
}

function sheet_(name, headers) {
  const ss = getSS_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name, 0);
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    return sh;
  }
  // Upgrade path: fill in any missing header cells (e.g. lat/lng added later).
  const firstRow = sh.getRange(1, 1, 1, headers.length).getValues()[0];
  headers.forEach(function (h, i) {
    if (!firstRow[i]) sh.getRange(1, i + 1).setValue(h);
  });
  return sh;
}

function rowsAsObjects_(sh) {
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map((h) => String(h));
  return values.slice(1)
    .filter((r) => r.some((c) => c !== ''))
    .map((r) => {
      const o = {};
      headers.forEach((h, i) => { o[h] = r[i]; });
      return o;
    });
}

/** Sheets auto-converts 'yyyy-MM-dd' strings into real Date cells, so a
 *  plain String(cell) comparison never matches. Always normalize first.
 *  Format in the SPREADSHEET's timezone (not the script's, usually GMT):
 *  a Tehran-midnight date formatted in UTC lands on the previous day. */
let _cachedSheetTz = null;
function sheetTz_() {
  if (_cachedSheetTz) return _cachedSheetTz;
  try {
    _cachedSheetTz = getSS_().getSpreadsheetTimeZone();
  } catch (e) {
    _cachedSheetTz = Session.getScriptTimeZone();
  }
  return _cachedSheetTz;
}
function cellDateString_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, sheetTz_(), 'yyyy-MM-dd');
  return v == null ? '' : String(v);
}
function normalizeKey_(v) {
  return v instanceof Date ? cellDateString_(v) : String(v);
}

function findRowById_(sh, id) {
  const values = sh.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (normalizeKey_(values[i][0]) === normalizeKey_(id)) return i + 1; // 1-based sheet row
  }
  return -1;
}

function upsert_(sh, obj, headers) {
  const row = headers.map((h) => (obj[h] == null ? '' : obj[h]));
  const existing = findRowById_(sh, obj.id);
  if (existing > 0) sh.getRange(existing, 1, 1, headers.length).setValues([row]);
  else sh.appendRow(row);
}

function deleteById_(sh, id) {
  const row = findRowById_(sh, id);
  if (row > 0) sh.deleteRow(row);
}

/** Save a base64 data URL (image or audio) to Drive and return its
 *  public lh3 image/audio URL. */
function saveMediaToDrive_(dataUrl, nameHint) {
  const m = String(dataUrl).match(/^data:((?:image|audio)\/[a-zA-Z0-9.+-]+);base64,(.*)$/);
  if (!m) return dataUrl; // already a URL
  const mime = m[1];
  const bytes = Utilities.base64Decode(m[2]);
  const kind = mime.split('/')[0];
  const ext = mime.split('/')[1].replace('jpeg', 'jpg').replace('x-wav', 'wav').replace('mpeg', 'mp3');
  const filename = (nameHint || 'media') + '.' + ext;
  const folderName = kind === 'audio' ? 'TwoSheet Music' : DRIVE_FOLDER_NAME;
  const folders = DriveApp.getFoldersByName(folderName);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
  /* Reuse an existing file with the same name+size (re-sending everything
     must not pile up duplicate Drive copies of the same photo). */
  const existing = folder.getFilesByName(filename);
  while (existing.hasNext()) {
    const f = existing.next();
    if (f.getSize() === bytes.length) {
      try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { Logger.log('setSharing: ' + e); }
      return 'https://lh3.googleusercontent.com/d/' + f.getId();
    }
  }
  const blob = Utilities.newBlob(bytes, mime, filename);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  /* lh3.googleusercontent.com is the direct image host Drive serves public
     files from; it renders in <img> and opens directly when clicked.
     (The legacy /uc?id= and /thumbnail endpoints return interstitials.) */
  return 'https://lh3.googleusercontent.com/d/' + file.getId();
}

const HEADERS = {
  Dates: ['id', 'title', 'category', 'status', 'date', 'location', 'locationUrl', 'note', 'myRating', 'partnerRating', 'image', 'createdAt', 'lat', 'lng'],
  Photos: ['id', 'caption', 'dateId', 'image', 'createdAt'],
  Goals: ['id', 'title', 'percent', 'emoji'],
  Moods: ['date', 'me', 'partner', 'needMe', 'needPartner'],
  Capsules: ['id', 'text', 'actor', 'createdAt'],
  Wallet: ['id', 'type', 'amount', 'reason', 'note', 'actor', 'createdAt'],
  Music: ['id', 'title', 'artist', 'url', 'note', 'actor', 'createdAt', 'featured', 'folderId', 'sortOrder'],
  MusicFolders: ['id', 'name', 'emoji', 'createdAt'],
  Settings: ['key', 'value'],
  Spins: ['dateId', 'title', 'at'],
};

function initSheets_() {
  Object.keys(HEADERS).forEach((name) => sheet_(name, HEADERS[name]));
}

function getAll_() {
  initSheets_();
  const dates = rowsAsObjects_(sheet_('Dates', HEADERS.Dates)).map((d) => ({
    id: String(d.id), title: d.title, category: d.category, status: d.status,
    date: cellDateString_(d.date),
    location: d.location || '', locationUrl: d.locationUrl || '', note: d.note || '',
    myRating: Number(d.myRating || 0), partnerRating: Number(d.partnerRating || 0),
    image: d.image || '', createdAt: cellDateString_(d.createdAt),
    lat: (d.lat === '' || d.lat == null) ? '' : Number(d.lat),
    lng: (d.lng === '' || d.lng == null) ? '' : Number(d.lng),
  }));
  const photos = rowsAsObjects_(sheet_('Photos', HEADERS.Photos)).map((p) => ({
    id: String(p.id), caption: p.caption || '', dateId: p.dateId ? String(p.dateId) : '',
    image: p.image || '',
    createdAt: cellDateString_(p.createdAt),
  }));
  const goals = rowsAsObjects_(sheet_('Goals', HEADERS.Goals)).map((g) => ({
    id: String(g.id), title: g.title, percent: Number(g.percent || 0), emoji: g.emoji || '🎯',
  }));
  const moods = {};
  rowsAsObjects_(sheet_('Moods', HEADERS.Moods)).forEach((r) => {
    const key = cellDateString_(r.date);
    if (!key) return;
    /* Merge duplicates (older sheets may contain several rows per date):
       later non-empty values win per-field instead of whole-day overwrite. */
    const prev = moods[key] || { me: null, partner: null, needs: { me: null, partner: null } };
    const prevNeeds = prev.needs || { me: null, partner: null };
    moods[key] = {
      me: r.me || prev.me, partner: r.partner || prev.partner,
      needs: { me: r.needMe || prevNeeds.me, partner: r.needPartner || prevNeeds.partner },
    };
  });
  const wallet = rowsAsObjects_(sheet_('Wallet', HEADERS.Wallet)).map((t) => ({
    id: String(t.id), type: t.type || 'credit', amount: Number(t.amount || 0),
    reason: t.reason || '', note: t.note || '', actor: t.actor || 'both',
    createdAt: cellDateString_(t.createdAt),
  }));
  const music = rowsAsObjects_(sheet_('Music', HEADERS.Music)).map((s) => ({
    id: String(s.id), title: s.title || '', artist: s.artist || '', url: s.url || '',
    note: s.note || '', actor: s.actor || 'both', createdAt: cellDateString_(s.createdAt),
    featured: (s.featured === true || s.featured === 1 || s.featured === '1' || s.featured === 'TRUE'),
    folderId: s.folderId ? String(s.folderId) : '',
    sortOrder: (s.sortOrder === '' || s.sortOrder == null) ? '' : Number(s.sortOrder),
  }));
  const musicFolders = rowsAsObjects_(sheet_('MusicFolders', HEADERS.MusicFolders)).map((f) => ({
    id: String(f.id), name: f.name || '', emoji: f.emoji || '', createdAt: cellDateString_(f.createdAt),
  }));
  const capsules = rowsAsObjects_(sheet_('Capsules', HEADERS.Capsules)).map((c) => ({
    id: String(c.id), text: c.text || '', actor: c.actor || 'both', createdAt: cellDateString_(c.createdAt),
  }));
  const settings = {};
  rowsAsObjects_(sheet_('Settings', HEADERS.Settings)).forEach((r) => {
    /* Date-like values (startDate) come back as Date cells — normalize to
       yyyy-MM-dd so clients don't receive a full ISO datetime string. */
    settings[String(r.key)] = (r.value instanceof Date) ? cellDateString_(r.value) : r.value;
  });
  return { ok: true, data: { dates, photos, goals, moods, wallet, music, musicFolders, capsules, settings } };
}

function handle_(payload) {
  initSheets_();
  const action = payload.action;
  const datesSh = sheet_('Dates', HEADERS.Dates);
  const photosSh = sheet_('Photos', HEADERS.Photos);
  const goalsSh = sheet_('Goals', HEADERS.Goals);
  const walletSh = sheet_('Wallet', HEADERS.Wallet);
  const musicSh = sheet_('Music', HEADERS.Music);
  const musicFoldersSh = sheet_('MusicFolders', HEADERS.MusicFolders);

  switch (action) {
    case 'getAll':
      return getAll_();

    case 'addDate':
    case 'updateDate': {
      const d = Object.assign({}, payload.date);
      if (d.image && String(d.image).indexOf('data:') === 0) d.image = saveMediaToDrive_(d.image, d.id || 'date');
      upsert_(datesSh, d, HEADERS.Dates);
      return { ok: true };
    }
    case 'deleteDate':
      deleteById_(datesSh, payload.id);
      return { ok: true };

    case 'addPhoto': {
      const p = Object.assign({}, payload.photo);
      if (p.image && String(p.image).indexOf('data:') === 0) p.image = saveMediaToDrive_(p.image, p.id || 'photo');
      upsert_(photosSh, p, HEADERS.Photos);
      return { ok: true };
    }
    case 'updatePhoto': {
      const p = Object.assign({}, payload.photo);
      upsert_(photosSh, p, HEADERS.Photos);
      return { ok: true };
    }
    case 'deletePhoto':
      deleteById_(photosSh, payload.id);
      return { ok: true };

    case 'addGoal':
    case 'updateGoal':
      upsert_(goalsSh, payload.goal, HEADERS.Goals);
      return { ok: true };
    case 'deleteGoal':
      deleteById_(goalsSh, payload.id);
      return { ok: true };

    case 'setMood': {
      const sh = sheet_('Moods', HEADERS.Moods);
      /* Collect ALL rows for this date (legacy duplicates included), keep
         the first, update it, then delete the rest bottom-up. */
      const values = sh.getDataRange().getValues();
      const rows = [];
      for (let i = 1; i < values.length; i++) {
        if (normalizeKey_(values[i][0]) === String(payload.date)) rows.push(i + 1);
      }
      if (!payload.moods) {
        for (let i = rows.length - 1; i >= 0; i--) sh.deleteRow(rows[i]);
        return { ok: true };
      }
      const needs = payload.moods.needs || {};
      const row = [payload.date, payload.moods.me || '', payload.moods.partner || '', needs.me || '', needs.partner || ''];
      if (rows.length) {
        sh.getRange(rows[0], 1, 1, 5).setValues([row]);
        for (let i = rows.length - 1; i >= 1; i--) sh.deleteRow(rows[i]);
      } else {
        sh.appendRow(row);
      }
      return { ok: true };
    }

    case 'addTransaction':
      upsert_(walletSh, payload.transaction, HEADERS.Wallet);
      return { ok: true };
    case 'deleteTransaction':
      deleteById_(walletSh, payload.id);
      return { ok: true };

    case 'addSong':
    case 'updateSong': {
      const song = Object.assign({}, payload.song);
      if (song.url && String(song.url).indexOf('data:') === 0) song.url = saveMediaToDrive_(song.url, song.id || 'song');
      if (song.featured) {
        const vals = musicSh.getDataRange().getValues();
        for (let i = 1; i < vals.length; i++) {
          if (String(vals[i][0]) !== String(song.id) && vals[i][7]) musicSh.getRange(i + 1, 8).setValue(false);
        }
      }
      upsert_(musicSh, song, HEADERS.Music);
      return { ok: true };
    }
    case 'deleteSong':
      deleteById_(musicSh, payload.id);
      return { ok: true };
    case 'setFeaturedSong': {
      const vals = musicSh.getDataRange().getValues();
      for (let i = 1; i < vals.length; i++) {
        musicSh.getRange(i + 1, 8).setValue(String(vals[i][0]) === String(payload.id));
      }
      return { ok: true };
    }

    case 'addFolder':
    case 'updateFolder':
      upsert_(musicFoldersSh, payload.folder, HEADERS.MusicFolders);
      return { ok: true };
    case 'deleteFolder':
      deleteById_(musicFoldersSh, payload.id);
      return { ok: true };

    case 'addCapsule':
      upsert_(sheet_('Capsules', HEADERS.Capsules), payload.capsule, HEADERS.Capsules);
      return { ok: true };
    case 'deleteCapsule':
      deleteById_(sheet_('Capsules', HEADERS.Capsules), payload.id);
      return { ok: true };

    case 'saveSettings': {
      const sh = sheet_('Settings', HEADERS.Settings);
      Object.keys(payload.settings || {}).forEach((k) => {
        if (k === 'apiUrl' || k === 'deviceUser') return; // per-device only, never synced
        const v = payload.settings[k];
        let rowIdx = findRowById_(sh, k);
        if (rowIdx < 0) {
          sh.appendRow([k, '']);
          rowIdx = sh.getLastRow();
        }
        const cell = sh.getRange(rowIdx, 2);
        /* Force plain-text format for strings so Sheets does not convert
           date-like values (startDate) into Date cells on save. */
        if (typeof v === 'string') cell.setNumberFormat('@');
        cell.setValue(v);
      });
      return { ok: true };
    }

    default:
      return { ok: false, error: 'unknown action: ' + action };
  }
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function jsonpOut_(callback, obj) {
  const cb = String(callback || '');
  if (!/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/.test(cb)) return jsonOut_(obj);
  return ContentService.createTextOutput(cb + '(' + JSON.stringify(obj) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  try {
    const result = handle_({ action: params.action || 'getAll' });
    // JSONP mode: the frontend's pullRemote() loads this as a <script>,
    // which sidesteps the CORS limits of Apps Script web apps.
    return params.callback ? jsonpOut_(params.callback, result) : jsonOut_(result);
  } catch (err) {
    const payload = { ok: false, error: String(err) };
    return params.callback ? jsonpOut_(params.callback, payload) : jsonOut_(payload);
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    return jsonOut_(handle_(payload));
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

/** Collapse duplicate Moods rows (same date) into one merged row. */
function dedupeMoods_() {
  const sh = sheet_('Moods', HEADERS.Moods);
  const values = sh.getDataRange().getValues();
  const firstRowByDate = {};
  const merged = {};
  const duplicateRows = [];
  for (let i = 1; i < values.length; i++) {
    const key = cellDateString_(values[i][0]);
    if (!key) continue;
    if (firstRowByDate[key] === undefined) {
      firstRowByDate[key] = i + 1;
      merged[key] = { me: values[i][1] || '', partner: values[i][2] || '', needMe: values[i][3] || '', needPartner: values[i][4] || '' };
    } else {
      duplicateRows.push(i + 1);
      if (values[i][1]) merged[key].me = values[i][1];
      if (values[i][2]) merged[key].partner = values[i][2];
      if (values[i][3]) merged[key].needMe = values[i][3];
      if (values[i][4]) merged[key].needPartner = values[i][4];
    }
  }
  Object.keys(merged).forEach(function (key) {
    sh.getRange(firstRowByDate[key], 1, 1, 5).setValues([[key, merged[key].me, merged[key].partner, merged[key].needMe, merged[key].needPartner]]);
  });
  for (let i = duplicateRows.length - 1; i >= 0; i--) sh.deleteRow(duplicateRows[i]);
  return Object.keys(merged).length;
}

/** Run once from the Apps Script editor to create the tabs up-front
 *  (and merge any duplicate Moods rows from older versions). */
function setup() {
  initSheets_();
  const days = dedupeMoods_();
  Logger.log('TwoSheet tabs are ready. Mood days after dedupe: ' + days);
}
