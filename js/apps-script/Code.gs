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

function findRowById_(sh, id) {
  const values = sh.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(id)) return i + 1; // 1-based sheet row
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

/** Save a base64 data URL to Drive and return its public view URL. */
function saveImageToDrive_(dataUrl, nameHint) {
  const m = String(dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/);
  if (!m) return dataUrl; // already a URL
  const mime = m[1];
  const bytes = Utilities.base64Decode(m[2]);
  const ext = mime.split('/')[1].replace('jpeg', 'jpg');
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
  const file = folder.createFile((nameHint || 'photo') + '.' + ext, bytes, mime);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/uc?id=' + file.getId();
}

const HEADERS = {
  Dates: ['id', 'title', 'category', 'status', 'date', 'location', 'locationUrl', 'note', 'myRating', 'partnerRating', 'image', 'createdAt', 'lat', 'lng'],
  Photos: ['id', 'caption', 'dateId', 'image', 'createdAt'],
  Goals: ['id', 'title', 'percent', 'emoji'],
  Moods: ['date', 'me', 'partner'],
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
    date: d.date instanceof Date ? Utilities.formatDate(d.date, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(d.date || ''),
    location: d.location || '', locationUrl: d.locationUrl || '', note: d.note || '',
    myRating: Number(d.myRating || 0), partnerRating: Number(d.partnerRating || 0),
    image: d.image || '', createdAt: String(d.createdAt || ''),
    lat: (d.lat === '' || d.lat == null) ? '' : Number(d.lat),
    lng: (d.lng === '' || d.lng == null) ? '' : Number(d.lng),
  }));
  const photos = rowsAsObjects_(sheet_('Photos', HEADERS.Photos)).map((p) => ({
    id: String(p.id), caption: p.caption || '', dateId: p.dateId ? String(p.dateId) : '',
    image: p.image || '',
    createdAt: p.createdAt instanceof Date ? Utilities.formatDate(p.createdAt, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(p.createdAt || ''),
  }));
  const goals = rowsAsObjects_(sheet_('Goals', HEADERS.Goals)).map((g) => ({
    id: String(g.id), title: g.title, percent: Number(g.percent || 0), emoji: g.emoji || '🎯',
  }));
  const moods = {};
  rowsAsObjects_(sheet_('Moods', HEADERS.Moods)).forEach((r) => {
    const key = r.date instanceof Date ? Utilities.formatDate(r.date, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(r.date || '');
    if (key) moods[key] = { me: r.me || null, partner: r.partner || null };
  });
  const settings = {};
  rowsAsObjects_(sheet_('Settings', HEADERS.Settings)).forEach((r) => { settings[String(r.key)] = r.value; });
  return { ok: true, data: { dates, photos, goals, moods, settings } };
}

function handle_(payload) {
  initSheets_();
  const action = payload.action;
  const datesSh = sheet_('Dates', HEADERS.Dates);
  const photosSh = sheet_('Photos', HEADERS.Photos);
  const goalsSh = sheet_('Goals', HEADERS.Goals);

  switch (action) {
    case 'getAll':
      return getAll_();

    case 'addDate':
    case 'updateDate': {
      const d = Object.assign({}, payload.date);
      if (d.image && String(d.image).indexOf('data:') === 0) d.image = saveImageToDrive_(d.image, d.id || 'date');
      upsert_(datesSh, d, HEADERS.Dates);
      return { ok: true };
    }
    case 'deleteDate':
      deleteById_(datesSh, payload.id);
      return { ok: true };

    case 'addPhoto': {
      const p = Object.assign({}, payload.photo);
      if (p.image && String(p.image).indexOf('data:') === 0) p.image = saveImageToDrive_(p.image, p.id || 'photo');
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
      const rowIdx = findRowById_(sh, payload.date);
      if (!payload.moods) { if (rowIdx > 0) sh.deleteRow(rowIdx); return { ok: true }; }
      const row = [payload.date, payload.moods.me || '', payload.moods.partner || ''];
      if (rowIdx > 0) sh.getRange(rowIdx, 1, 1, 3).setValues([row]);
      else sh.appendRow(row);
      return { ok: true };
    }

    case 'saveSettings': {
      const sh = sheet_('Settings', HEADERS.Settings);
      Object.keys(payload.settings || {}).forEach((k) => {
        if (k === 'apiUrl') return; // the script URL lives only in the browser
        const rowIdx = findRowById_(sh, k);
        if (rowIdx > 0) sh.getRange(rowIdx, 2).setValue(payload.settings[k]);
        else sh.appendRow([k, payload.settings[k]]);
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

/** Run once from the Apps Script editor to create the tabs up-front. */
function setup() {
  initSheets_();
  Logger.log('TwoSheet tabs are ready.');
}
