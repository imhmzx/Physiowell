/* ---------- shared utility helpers ----------
   Pure formatting and date helpers used by the application.
   Kept separate so app.js can focus on application behaviour.
*/
(function (window) {
  "use strict";

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));

  const todayD = () => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    return date;
  };

  const iso = date => date.getFullYear() + '-' +
    String(date.getMonth() + 1).padStart(2, '0') + '-' +
    String(date.getDate()).padStart(2, '0');

  const addD = days => {
    const date = todayD();
    date.setDate(date.getDate() + days);
    return date;
  };

  const dstr = days => iso(addD(days));

  const fmt = (value, options) => new Date(value + 'T12:00:00')
    .toLocaleDateString('en-GB', options || { day: 'numeric', month: 'short' });

  const fmtL = value => fmt(value, {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });

  const tm = value => {
    if (!value) return '';
    const [hours, minutes] = value.split(':').map(Number);
    return ((hours + 11) % 12 + 1) + ':' + String(minutes).padStart(2, '0') +
      ' ' + (hours >= 12 ? 'PM' : 'AM');
  };

  const TODAY = () => iso(todayD());

  window.PWUtils = { esc, todayD, iso, addD, dstr, fmt, fmtL, tm, TODAY };
})(window);
