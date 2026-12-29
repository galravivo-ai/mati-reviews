// ============================================================
// MATI Jerusalem — customer reviews form backend
// Receives the form POST, saves attached photo/video to a
// Drive folder, and emails the review to Gal with file links.
// Deploy: Deploy > New deployment > Web app
//   Execute as: Me | Who has access: Anyone
// ============================================================

var NOTIFY_EMAIL = 'galravivo@gmail.com';
var FOLDER_NAME = 'ביקורות מט״י — קבצים מהטופס';

function doPost(e) {
  try {
    var p = (e && e.parameter) || {};

    var folder = getOrCreateFolder_(FOLDER_NAME);
    var stamp = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyy-MM-dd HH:mm');
    var who = (p['שם מלא'] || 'לקוח') + ' — ' + (p['שם העסק'] || '');

    var fileLines = [];
    var saved = saveFile_(folder, p, 'תמונה', stamp, who);
    if (saved) fileLines.push('תמונה: ' + saved);
    saved = saveFile_(folder, p, 'סרטון', stamp, who);
    if (saved) fileLines.push('סרטון: ' + saved);

    var skip = { 'תמונה_data': 1, 'תמונה_name': 1, 'תמונה_type': 1,
                 'סרטון_data': 1, 'סרטון_name': 1, 'סרטון_type': 1 };
    var rows = '';
    for (var k in p) {
      if (skip[k]) continue;
      if (p[k] === '' || p[k] == null) continue;
      rows += '<tr><td style="padding:6px 10px;border:1px solid #dbe3ee;background:#f2f7fc;font-weight:bold;white-space:nowrap">' +
              escapeHtml_(k) + '</td><td style="padding:6px 10px;border:1px solid #dbe3ee">' +
              escapeHtml_(String(p[k])) + '</td></tr>';
    }
    if (fileLines.length) {
      rows += '<tr><td style="padding:6px 10px;border:1px solid #dbe3ee;background:#f2f7fc;font-weight:bold">קבצים מצורפים (בדרייב)</td>' +
              '<td style="padding:6px 10px;border:1px solid #dbe3ee">' + fileLines.join('<br>') + '</td></tr>';
    }

    var html = '<div dir="rtl" style="font-family:Arial,sans-serif">' +
               '<h2 style="color:#0a5a7c">ביקורת חדשה מלקוח מט״י — מהטופס החי</h2>' +
               '<table style="border-collapse:collapse">' + rows + '</table>' +
               '<p style="color:#64788e;font-size:12px">התקבל ' + stamp + ' · הקבצים נשמרו בתיקיית "' + FOLDER_NAME + '" בדרייב</p></div>';

    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: 'ביקורת חדשה מלקוח מט״י — ' + who,
      htmlBody: html
    });

    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function saveFile_(folder, p, field, stamp, who) {
  var data = p[field + '_data'];
  if (!data) return null;
  var type = p[field + '_type'] || 'application/octet-stream';
  var name = p[field + '_name'] || field;
  var ext = '';
  var dot = name.lastIndexOf('.');
  if (dot > -1) ext = name.substring(dot);
  var bytes = Utilities.base64Decode(data);
  var blob = Utilities.newBlob(bytes, type, stamp.replace(/[: ]/g, '-') + ' — ' + who + ' — ' + field + ext);
  var file = folder.createFile(blob);
  return '<a href="' + file.getUrl() + '">' + escapeHtml_(file.getName()) + '</a>';
}

function getOrCreateFolder_(name) {
  var it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}

function escapeHtml_(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
