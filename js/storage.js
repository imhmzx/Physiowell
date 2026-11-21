/* ---------- local storage adapter ----------
   Keeps browser storage access in one place. The in-memory fallback preserves
   the prototype's behaviour when localStorage is unavailable.
*/
(function (window) {
  "use strict";

  const memory = {};

  window.PWStorage = {
    get(key) {
      try {
        const value = localStorage.getItem(key);
        if (value !== null) return JSON.parse(value);
      } catch (error) {
        // Fall back to the in-memory copy when browser storage is unavailable.
      }
      return memory[key] === undefined ? null : memory[key];
    },

    set(key, value) {
      memory[key] = value;
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        // The prototype remains usable for this tab, but data may not persist.
      }
    },

    del(key) {
      delete memory[key];
      try {
        localStorage.removeItem(key);
      } catch (error) {
        // Ignore unavailable browser storage; the in-memory value is cleared.
      }
    }
  };
})(window);
