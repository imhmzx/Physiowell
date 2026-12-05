/* ---------- Supabase API adapter ----------
   Replaces localStorage persistence with authenticated PostgreSQL + Storage
   calls via @supabase/supabase-js v2.
*/
(function (window) {
  "use strict";

  const cfg = window.PWConfig || {};
  const client = window.supabase && cfg.SUPABASE_URL && cfg.SUPABASE_PUBLISHABLE_KEY
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    : null;

  function assertClient() {
    if (!client) {
      throw new Error("Supabase client is not initialized. Check js/config.js and internet connection.");
    }
    return client;
  }

  function friendlyError(err) {
    if (!err) return "Something went wrong.";
    const msg = err.message || String(err);
    if (msg.includes("Invalid login credentials")) return "That email and password don’t match.";
    if (msg.includes("Email not confirmed")) return "Please confirm your email address first. Check your inbox.";
    if (msg.includes("User already registered")) return "An account with this email already exists. Log in instead.";
    return msg;
  }

  async function logAudit(clinicId, action, entityType, entityId, details) {
    try {
      const sb = assertClient();
      const { data: { user } } = await sb.auth.getUser();
      await sb.from("audit_logs").insert({
        clinic_id: clinicId,
        actor_id: user ? user.id : null,
        action,
        entity_type: entityType,
        entity_id: entityId || null,
        details: details || {}
      });
    } catch (_) {
      // Audit logging should never block primary clinical workflow
    }
  }

  async function uploadLicenceFile(userId, file) {
    if (!file) return null;
    const sb = assertClient();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${userId}/${Date.now()}_${safeName}`;
    const { error } = await sb.storage.from("licences").upload(path, file, {
      upsert: true,
      contentType: file.type || "application/octet-stream"
    });
    if (error) throw new Error(friendlyError(error));
    return path;
  }

  window.PWApi = {
    isConfigured() {
      return !!client;
    },

    onAuthStateChange(handler) {
      if (!client) return { data: { subscription: { unsubscribe() {} } } };
      return client.auth.onAuthStateChange(handler);
    },

    async getSession() {
      const sb = assertClient();
      const { data, error } = await sb.auth.getSession();
      if (error) throw new Error(friendlyError(error));
      return data.session;
    },

    async signIn(email, password) {
      const sb = assertClient();
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(friendlyError(error));
      return data;
    },

    async signUp({ name, clinic, city, reg, email, password, file }) {
      const sb = assertClient();
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin + "/login",
          data: {
            full_name: name,
            clinic_name: clinic,
            city,
            registration_no: reg
          }
        }
      });
      if (error) throw new Error(friendlyError(error));

      if (file && data.session && data.user) {
        try {
          const path = await uploadLicenceFile(data.user.id, file);
          if (path) {
            await sb.from("profiles").update({ licence_file_path: path }).eq("id", data.user.id);
          }
        } catch (_) {
          // Account creation succeeded even if optional file upload needs retry in Account
        }
      }

      return data;
    },

    async uploadProfileLicence(userId, file) {
      const sb = assertClient();
      const path = await uploadLicenceFile(userId, file);
      const { error } = await sb.from("profiles").update({ licence_file_path: path }).eq("id", userId);
      if (error) throw new Error(friendlyError(error));
      return path;
    },

    async signOut() {
      const sb = assertClient();
      const { error } = await sb.auth.signOut();
      if (error) throw new Error(friendlyError(error));
    },

    async sendPasswordReset(email) {
      const sb = assertClient();
      const { error } = await sb.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + "/reset"
      });
      if (error) throw new Error(friendlyError(error));
    },

    async updatePassword(newPassword) {
      const sb = assertClient();
      const { error } = await sb.auth.updateUser({ password: newPassword });
      if (error) throw new Error(friendlyError(error));
    },

    async loadWorkspace() {
      const sb = assertClient();
      const { data: { user }, error: uErr } = await sb.auth.getUser();
      if (uErr || !user) throw new Error("Not signed in.");

      const { data: profile, error: pErr } = await sb
        .from("profiles")
        .select("*, clinics(*)")
        .eq("id", user.id)
        .single();
      if (pErr || !profile) throw new Error(friendlyError(pErr) || "Could not load practitioner profile.");

      const clinic = profile.clinics;
      const clinicId = profile.clinic_id;

      const [patRes, sesRes, appRes, planRes, payRes] = await Promise.all([
        sb.from("patients").select("*").eq("clinic_id", clinicId).neq("status", "archived").order("created_at", { ascending: false }),
        sb.from("sessions").select("*").eq("clinic_id", clinicId).order("n", { ascending: true }),
        sb.from("appointments").select("*").eq("clinic_id", clinicId).eq("status", "scheduled").order("date", { ascending: true }),
        sb.from("home_plans").select("*").eq("clinic_id", clinicId),
        sb.from("payment_requests").select("*").eq("clinic_id", clinicId).order("created_at", { ascending: false }).limit(1)
      ]);

      if (patRes.error) throw new Error(friendlyError(patRes.error));
      if (sesRes.error) throw new Error(friendlyError(sesRes.error));
      if (appRes.error) throw new Error(friendlyError(appRes.error));
      if (planRes.error) throw new Error(friendlyError(planRes.error));

      const sesByPatient = {};
      for (const s of sesRes.data || []) {
        (sesByPatient[s.patient_id] = sesByPatient[s.patient_id] || []).push({
          id: s.id,
          n: s.n,
          date: s.date,
          pain: s.pain,
          rom: Number(s.rom),
          mmt: s.mmt,
          goal: s.goal,
          tests: Array.isArray(s.tests) ? s.tests : [],
          interventions: Array.isArray(s.interventions) ? s.interventions : [],
          modalities: Array.isArray(s.modalities) ? s.modalities : [],
          s: s.s || "",
          o: s.o || "",
          a: s.a || "",
          p: s.p || ""
        });
      }

      const apptByPatient = {};
      for (const a of appRes.data || []) {
        if (!apptByPatient[a.patient_id]) {
          apptByPatient[a.patient_id] = {
            id: a.id,
            date: a.date,
            time: a.time || "17:00",
            checklist: Array.isArray(a.checklist) ? a.checklist : [],
            confirmed: !!a.confirmed
          };
        }
      }

      const planByPatient = {};
      for (const pl of planRes.data || []) {
        planByPatient[pl.patient_id] = {
          id: pl.id,
          exercises: Array.isArray(pl.exercises) ? pl.exercises : [],
          precautions: pl.precautions || "",
          sentOn: pl.sent_on || null
        };
      }

      const patients = (patRes.data || []).map(p => ({
        id: p.id,
        name: p.name,
        age: p.age || "–",
        sex: p.sex || "Female",
        phone: p.phone || "",
        complaint: p.complaint,
        onset: p.onset || "",
        romLabel: p.rom_label || "Range of motion",
        romTarget: Number(p.rom_target) || 90,
        shortTermGoals: p.short_term_goals || "",
        longTermGoals: p.long_term_goals || "",
        assessment: (p.assessment && typeof p.assessment === "object") ? p.assessment : {},
        medicalHistory: p.medical_history || "",
        consentRecordedAt: p.consent_recorded_at || null,
        status: p.status,
        sample: false,
        sessions: sesByPatient[p.id] || [],
        next: apptByPatient[p.id] || null,
        plan: planByPatient[p.id] || { exercises: [], precautions: "", sentOn: null }
      }));

      const userModel = {
        id: profile.id,
        clinicId: clinic.id,
        name: profile.full_name,
        clinic: clinic.name,
        city: clinic.city,
        clinicPhone: clinic.phone || "",
        email: profile.email,
        reg: profile.registration_no,
        licencePath: profile.licence_file_path || "",
        verified: profile.verification_status,
        plan: clinic.plan_tier,
        activeLimit: clinic.active_patient_limit || 10,
        customLists: (clinic.custom_lists && typeof clinic.custom_lists === "object") ? clinic.custom_lists : {},
        role: profile.role,
        latestPayment: (!payRes.error && payRes.data && payRes.data[0]) ? payRes.data[0] : null,
        isDemo: false
      };

      return { user: userModel, patients };
    },

    async updateProfileAndClinic(user, { fullName, clinicName, city, clinicPhone }) {
      const sb = assertClient();
      const [pRes, cRes] = await Promise.all([
        sb.from("profiles").update({ full_name: fullName }).eq("id", user.id),
        sb.from("clinics").update({ name: clinicName, city, phone: clinicPhone || null }).eq("id", user.clinicId)
      ]);
      if (pRes.error) throw new Error(friendlyError(pRes.error));
      if (cRes.error) throw new Error(friendlyError(cRes.error));
    },

    async createPatient(clinicId, userId, payload) {
      const sb = assertClient();
      const { data, error } = await sb
        .from("patients")
        .insert({
          clinic_id: clinicId,
          created_by: userId,
          name: payload.name,
          age: payload.age || "–",
          sex: payload.sex || "Female",
          phone: payload.phone || "",
          complaint: payload.complaint,
          onset: payload.onset || "",
          rom_label: payload.romLabel || "Range of motion",
          rom_target: payload.romTarget || 90,
          short_term_goals: payload.shortTermGoals || "",
          long_term_goals: payload.longTermGoals || "",
          assessment: payload.assessment || {},
          medical_history: payload.medicalHistory || "",
          consent_recorded_at: payload.consent ? new Date().toISOString() : null,
          status: "active"
        })
        .select()
        .single();
      if (error) throw new Error(friendlyError(error));
      await logAudit(clinicId, "patient.create", "patient", data.id, { name: data.name });
      return data;
    },

    async updatePatient(clinicId, patientId, payload) {
      const sb = assertClient();
      const patch = {
        name: payload.name,
        age: payload.age || "–",
        sex: payload.sex || "Female",
        phone: payload.phone || "",
        complaint: payload.complaint,
        onset: payload.onset || "",
        rom_label: payload.romLabel || "Range of motion",
        rom_target: payload.romTarget || 90,
        short_term_goals: payload.shortTermGoals || "",
        long_term_goals: payload.longTermGoals || "",
        medical_history: payload.medicalHistory || "",
        status: payload.status || "active"
      };
      if (payload.consent && !payload.consentRecordedAt) {
        patch.consent_recorded_at = new Date().toISOString();
      }
      const { data, error } = await sb
        .from("patients")
        .update(patch)
        .eq("id", patientId)
        .eq("clinic_id", clinicId)
        .select()
        .single();
      if (error) throw new Error(friendlyError(error));
      await logAudit(clinicId, "patient.update", "patient", patientId, { status: patch.status });
      return data;
    },

    async archivePatient(clinicId, patientId) {
      const sb = assertClient();
      const { error } = await sb
        .from("patients")
        .update({ status: "archived" })
        .eq("id", patientId)
        .eq("clinic_id", clinicId);
      if (error) throw new Error(friendlyError(error));
      await logAudit(clinicId, "patient.archive", "patient", patientId, {});
    },

    async createSession(clinicId, userId, patientId, payload) {
      const sb = assertClient();
      const { data, error } = await sb
        .from("sessions")
        .insert({
          clinic_id: clinicId,
          patient_id: patientId,
          clinician_id: userId,
          n: payload.n,
          date: payload.date,
          pain: payload.pain,
          rom: payload.rom,
          mmt: payload.mmt,
          goal: payload.goal,
          tests: payload.tests || [],
          interventions: payload.interventions || [],
          modalities: payload.modalities || [],
          s: payload.s,
          o: payload.o,
          a: payload.a,
          p: payload.p
        })
        .select()
        .single();
      if (error) throw new Error(friendlyError(error));
      await logAudit(clinicId, "session.create", "session", data.id, { patient_id: patientId, n: payload.n });
      return data;
    },

    async updateSession(clinicId, sessionId, payload) {
      const sb = assertClient();
      const { data, error } = await sb
        .from("sessions")
        .update({
          pain: payload.pain,
          rom: payload.rom,
          mmt: payload.mmt,
          goal: payload.goal,
          tests: payload.tests || [],
          interventions: payload.interventions || [],
          modalities: payload.modalities || [],
          s: payload.s,
          o: payload.o,
          a: payload.a,
          p: payload.p
        })
        .eq("id", sessionId)
        .eq("clinic_id", clinicId)
        .select()
        .single();
      if (error) throw new Error(friendlyError(error));
      await logAudit(clinicId, "session.update", "session", sessionId, {});
      return data;
    },

    async setPatientNextAppointment(clinicId, userId, patientId, existingApptId, nextData) {
      const sb = assertClient();
      if (!nextData) {
        if (existingApptId) {
          await sb.from("appointments").update({ status: "cancelled" }).eq("id", existingApptId).eq("clinic_id", clinicId);
        }
        return null;
      }

      if (existingApptId) {
        const { data, error } = await sb
          .from("appointments")
          .update({
            date: nextData.date,
            time: nextData.time || "17:00",
            checklist: nextData.checklist || [],
            confirmed: !!nextData.confirmed,
            status: "scheduled"
          })
          .eq("id", existingApptId)
          .eq("clinic_id", clinicId)
          .select()
          .single();
        if (error) throw new Error(friendlyError(error));
        return data;
      }

      const { data, error } = await sb
        .from("appointments")
        .insert({
          clinic_id: clinicId,
          patient_id: patientId,
          clinician_id: userId,
          date: nextData.date,
          time: nextData.time || "17:00",
          checklist: nextData.checklist || [],
          confirmed: !!nextData.confirmed,
          status: "scheduled"
        })
        .select()
        .single();
      if (error) throw new Error(friendlyError(error));
      return data;
    },

    async updateAppointment(clinicId, apptId, patch) {
      const sb = assertClient();
      const { data, error } = await sb
        .from("appointments")
        .update(patch)
        .eq("id", apptId)
        .eq("clinic_id", clinicId)
        .select()
        .single();
      if (error) throw new Error(friendlyError(error));
      return data;
    },

    async saveHomePlan(clinicId, patientId, plan) {
      const sb = assertClient();
      const { data, error } = await sb
        .from("home_plans")
        .upsert(
          {
            clinic_id: clinicId,
            patient_id: patientId,
            exercises: plan.exercises || [],
            precautions: plan.precautions || "",
            sent_on: plan.sentOn || null
          },
          { onConflict: "patient_id" }
        )
        .select()
        .single();
      if (error) throw new Error(friendlyError(error));
      return data;
    },

    async updatePatientPhone(clinicId, patientId, phone) {
      const sb = assertClient();
      const { error } = await sb
        .from("patients")
        .update({ phone: phone || "" })
        .eq("id", patientId)
        .eq("clinic_id", clinicId);
      if (error) throw new Error(friendlyError(error));
    },

    async savePatientAssessment(clinicId, patientId, { shortTermGoals, longTermGoals, assessment }) {
      const sb = assertClient();
      const { data, error } = await sb
        .from("patients")
        .update({
          short_term_goals: shortTermGoals || "",
          long_term_goals: longTermGoals || "",
          assessment: assessment || {}
        })
        .eq("id", patientId)
        .eq("clinic_id", clinicId)
        .select()
        .single();
      if (error) throw new Error(friendlyError(error));
      await logAudit(clinicId, "patient.assessment_update", "patient", patientId, {});
      return data;
    },

    async uploadHomePlanPdf(clinicId, patientId, filename, blob) {
      const sb = assertClient();
      const path = `${clinicId}/${patientId}/${filename}`;
      const { error } = await sb.storage.from("home-plans").upload(path, blob, {
        upsert: true,
        contentType: "application/pdf"
      });
      if (error) throw new Error(friendlyError(error));
      const { data: signed, error: sErr } = await sb.storage
        .from("home-plans")
        .createSignedUrl(path, 60 * 60 * 24 * 30); // 30-day download link for the patient
      if (sErr || !signed || !signed.signedUrl) {
        throw new Error(friendlyError(sErr) || "Could not create PDF link.");
      }
      return signed.signedUrl;
    },

    async submitPaymentRequest(clinicId, userId, { method, transactionRef, amountPKR, file }) {
      const sb = assertClient();
      if (!file) throw new Error("Please attach your payment screenshot or receipt.");
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const receiptPath = `${clinicId}/${Date.now()}_${safeName}`;
      const { error: uErr } = await sb.storage.from("payments").upload(receiptPath, file, {
        upsert: false,
        contentType: file.type || "application/octet-stream"
      });
      if (uErr) throw new Error(friendlyError(uErr));

      const { data, error } = await sb
        .from("payment_requests")
        .insert({
          clinic_id: clinicId,
          user_id: userId,
          amount_pkr: amountPKR || 2000,
          method,
          transaction_ref: transactionRef,
          receipt_path: receiptPath,
          status: "pending"
        })
        .select()
        .single();
      if (error) throw new Error(friendlyError(error));
      await logAudit(clinicId, "payment.submit", "payment_request", data.id, { method, transaction_ref: transactionRef });
      return data;
    },

    async saveClinicCustomLists(clinicId, customLists) {
      const sb = assertClient();
      const { error } = await sb.from("clinics").update({ custom_lists: customLists || {} }).eq("id", clinicId);
      if (error) throw new Error(friendlyError(error));
    },

    async uploadImagingFile(clinicId, patientId, file) {
      const sb = assertClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${clinicId}/${patientId}/${Date.now()}_${safeName}`;
      const { error } = await sb.storage.from("imaging").upload(path, file, {
        upsert: false,
        contentType: file.type || "application/octet-stream"
      });
      if (error) throw new Error(friendlyError(error));
      return path;
    },

    async getImagingSignedUrl(path) {
      const sb = assertClient();
      const { data, error } = await sb.storage.from("imaging").createSignedUrl(path, 60 * 15);
      if (error || !data || !data.signedUrl) throw new Error(friendlyError(error) || "Could not open imaging file.");
      return data.signedUrl;
    }
  };
})(window);
