/* ---------- Physiowell runtime configuration ----------
   The Supabase publishable key is designed for browser use; access control
   is enforced in PostgreSQL via Row-Level Security (supabase/schema.sql).
*/
(function (window) {
  "use strict";

  window.PWConfig = {
    SUPABASE_URL: "https://nqvqgboiqztuxxrcbugo.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_YG6nT0ert1L5YqNqrBFMLQ_sDW6u2DU",
    SUPPORT_WHATSAPP: "923000000000", // Replace with your WhatsApp number (923xxxxxxxxx)
    PAYMENT_DETAILS: {
      amountPKR: 3000,
      accountTitle: "Physiowell (Update in js/config.js)",
      bankName: "Meezan Bank / HBL",
      iban: "PK00MEZN0000000000000000",
      jazzcash: "0300-0000000",
      easypaisa: "0345-0000000"
    }
  };
})(window);
