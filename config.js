/* ============================================================
   Site settings: this is the file you edit.
   ============================================================ */
window.RSVP_CONFIG = {
  // Your Apps Script web app URL (it ends in /exec). See README.md.
  // Leave it empty ('') to run in MOCK MODE: everything is saved only in
  // this browser, with a few fake sample guests, so you can test safely.
  endpoint: 'https://script.google.com/macros/s/AKfycbweFKNgniLSxWuxJxBzMHOLmzpgrrDdcHaMSTv-jdKsicWMR6RfNo5ING2Q9NVgLQ4v/exec',

  // Your name, exactly as in your row of the Guests tab (role = host).
  // Shown on the stage until the Sheet says otherwise.
  hostName: 'Smriti Joshi',

  // The defense. Barcelona is UTC+1 in January, hence "+01:00".
  eventStart: '2027-01-15T11:00:00+01:00',
  eventEnd: '2027-01-15T13:00:00+01:00',
  timeZone: 'Europe/Madrid',

  // Your look on the stage until you save one with the editor
  // (type your own name on the site to do that).
  // Brown skin, long curly dark hair, full-frame glasses, pink top.
  // Values: skin 0-5, hairColor 0-8, top 0-7, bg 0-7; the rest are names
  // from the lists at the top of avatar.js.
  hostAvatar: { skin: 4, hair: 'longcurly', hairColor: 0, eyes: 'sparkle', mouth: 'grin', acc: 'glasses', top: 0, bg: 1, beard: 'none' },

  // Seconds between board refreshes.
  refreshSeconds: 20,

  // Language when the browser isn't set to English, Spanish or Catalan.
  fallbackLang: 'en'
};
