/* ---------- Clinical Presets, Clickable Assessment & Progress Engine ----------
   Tap-first clinical data & render helpers for Physiowell (Round 1 & Round 2).
*/
(function (window) {
  "use strict";

  const { esc, fmt, fmtL, TODAY } = window.PWUtils;

  const CASE_TYPES = [
    { id: "opd", label: "OPD (Outpatient)", hint: "Standard outpatient clinic documentation and home programme." },
    { id: "home", label: "Home Visit", hint: "Emphasises functional mobility at home and caregiver instructions." },
    { id: "ward", label: "Ward (Acute / Serious)", hint: "Emphasises neurological monitoring (GCS), vitals, and acute precautions." }
  ];

  const SPECIALTIES = [
    "Orthopaedic Surgeon", "Neurologist", "General Physician", "Neurosurgeon",
    "Rheumatologist", "Diabetes Physician", "Psychologist", "Sports Medicine", "General Surgeon"
  ];

  const REGIONS = [
    "Shoulder", "Elbow", "Wrist & Hand", "Neck / Cervical",
    "Lumbar Spine", "Hip", "Knee", "Ankle & Foot", "Other / General"
  ];

  const CAUSES_BY_REGION = {
    "Shoulder": ["Muscle weakness", "Tendinopathy / Rotator cuff", "Frozen shoulder / Capsulitis", "Arthritis", "Injury / Trauma", "Reduced mobility / Stiffness", "Overuse", "Nerve involvement / Impingement"],
    "Elbow": ["Lateral epicondylitis (Tennis elbow)", "Medial epicondylitis", "Overuse / Repetitive strain", "Tendinopathy", "Nerve entrapment (Ulnar)", "Post-fracture stiffness", "Arthritis"],
    "Wrist & Hand": ["Carpal tunnel / Nerve compression", "Tendinopathy (De Quervain)", "Overuse / Typing", "Post-fracture stiffness", "Arthritis", "Ligament sprain", "Muscle weakness"],
    "Neck / Cervical": ["Postural / Desk strain", "Cervical radiculopathy", "Disc bulge / Herniation", "Muscle spasm / Weakness", "Whiplash / Trauma", "Cervical spondylosis", "Reduced mobility / Stiffness"],
    "Lumbar Spine": ["Mechanical / Postural strain", "Disc bulge / Herniation", "Sciatica / Nerve root compression", "Muscle weakness / Core instability", "Facet joint irritation", "Degenerative / Arthritis", "Overuse / Heavy lifting", "Reduced mobility"],
    "Hip": ["Gluteal muscle weakness", "Osteoarthritis", "Tendinopathy / Bursitis", "Impingement / Labral", "Reduced mobility / Stiffness", "Trauma / Fall", "Referred lumbar pain"],
    "Knee": ["Ligament sprain (ACL / MCL)", "Meniscal injury", "Osteoarthritis", "Patellofemoral pain", "Tendinopathy", "Quad / Hip weakness", "Swelling / Effusion", "Sports trauma"],
    "Ankle & Foot": ["Lateral ligament sprain", "Plantar fasciitis", "Achilles tendinopathy", "Instability / Weakness", "Post-fracture stiffness", "Overuse / Running", "Flat foot / Biomechanics"],
    "Other / General": ["Post-surgical recovery", "Neurological deficit", "Deconditioning / Weakness", "Balance impairment", "Chronic pain", "Trauma / Injury"]
  };

  const INTERVENTIONS = [
    "Soft tissue mobilisation", "Joint mobilisation", "Therapeutic exercise",
    "Strengthening", "Stretching", "Manual traction", "Gait training",
    "Balance / Proprioception", "Posture & ergonomic education", "Taping / Strapping",
    "Chest physiotherapy", "Caregiver training"
  ];

  const MODALITIES = [
    "Hot pack", "Cold pack / Cryotherapy", "TENS", "Therapeutic Ultrasound",
    "IFT (Interferential)", "Mechanical Traction", "Resistance bands",
    "Free weights", "EMS / NMES", "Dry needling", "Balance board", "Parallel bars"
  ];

  const SPECIAL_TESTS_BY_REGION = {
    "Lumbar Spine": ["SLR (Straight Leg Raise)", "Slump test", "Prone instability", "Kemp's test", "FABER"],
    "Neck / Cervical": ["Spurling's test", "Cervical distraction", "ULTT (Upper Limb Tension)"],
    "Shoulder": ["Hawkins-Kennedy", "Neer's impingement", "Empty Can (Jobe)", "Apprehension test", "Speed's test"],
    "Hip": ["FABER (Patrick)", "FADIR", "Ober's test", "Thomas test", "Trendelenburg"],
    "Knee": ["Lachman test", "Anterior drawer", "McMurray test", "Valgus / Varus stress", "Patellar grind"],
    "Ankle & Foot": ["Anterior drawer (Ankle)", "Talar tilt", "Thompson test"],
    "Neurological": ["Babinski sign", "Ankle clonus", "Hoffman's sign", "Romberg test"]
  };

  const MYOTOMES = [
    { root: "C5", action: "Elbow flexors" },
    { root: "C6", action: "Wrist extensors" },
    { root: "C7", action: "Elbow extensors" },
    { root: "C8", action: "Finger flexors" },
    { root: "T1", action: "Finger abductors" },
    { root: "L2", action: "Hip flexors" },
    { root: "L3", action: "Knee extensors" },
    { root: "L4", action: "Ankle dorsiflexors" },
    { root: "L5", action: "Great toe extensors" },
    { root: "S1", action: "Ankle plantarflexors" }
  ];

  const DERMATOMES = ["C2", "C3", "C4", "C5", "C6", "C7", "C8", "T1", "T4", "T10", "L1", "L2", "L3", "L4", "L5", "S1", "S2", "S3-S5"];

  const MMT_GROUPS = [
    "Shoulder abductors", "Elbow flexors", "Wrist extensors",
    "Core / Trunk", "Hip flexors", "Hip abductors",
    "Quadriceps", "Hamstrings", "Ankle dorsiflexors", "Ankle plantarflexors"
  ];

  const HOEHN_YAHR = [
    { stage: "1", desc: "Unilateral involvement only" },
    { stage: "1.5", desc: "Unilateral + axial involvement" },
    { stage: "2", desc: "Bilateral, no balance impairment" },
    { stage: "2.5", desc: "Mild bilateral, recovery on pull test" },
    { stage: "3", desc: "Mild-moderate bilateral, postural instability" },
    { stage: "4", desc: "Severe disability, still walks unassisted" },
    { stage: "5", desc: "Wheelchair bound or bedridden" }
  ];

  const AIS_GRADES = [
    { grade: "A", label: "A · Complete", desc: "No motor or sensory function in S4–S5" },
    { grade: "B", label: "B · Sensory Incomplete", desc: "Sensory preserved below NLI incl. S4–S5, no motor" },
    { grade: "C", label: "C · Motor Incomplete (<3)", desc: "Motor preserved; >50% key muscles grade < 3" },
    { grade: "D", label: "D · Motor Incomplete (≥3)", desc: "Motor preserved; ≥50% key muscles grade ≥ 3" },
    { grade: "E", label: "E · Normal", desc: "Motor and sensory normal in all segments" }
  ];

  const GOAL_STATUSES = [
    { id: "in_progress", label: "In progress", tone: "warn" },
    { id: "achieved", label: "Achieved", tone: "good" },
    { id: "not_achieved", label: "Not achieved", tone: "crit" },
    { id: "discontinued", label: "Discontinued", tone: "grey" }
  ];

  const INTERVALS = [
    { id: "7", label: "Weekly (7d)", days: 7, tier: "short" },
    { id: "10", label: "10-Day", days: 10, tier: "short" },
    { id: "15", label: "15-Day", days: 15, tier: "short" },
    { id: "30", label: "Monthly (30d)", days: 30, tier: "short" },
    { id: "90", label: "Quarterly (3m)", days: 90, tier: "long" },
    { id: "180", label: "6-Month", days: 180, tier: "long" },
    { id: "365", label: "Annual (1y)", days: 365, tier: "long" }
  ];

  function mergeList(base, custom) {
    const out = base.slice();
    (custom || []).forEach(item => {
      if (item && !out.includes(item)) out.push(item);
    });
    return out;
  }

  function gcsInfo(gcs) {
    if (!gcs || !gcs.e || !gcs.v || !gcs.m) return null;
    const total = Number(gcs.e) + Number(gcs.v) + Number(gcs.m);
    const band = total >= 13 ? { label: "Mild (13–15)", tone: "good" }
      : total >= 9 ? { label: "Moderate (9–12)", tone: "warn" }
      : { label: "Severe (3–8)", tone: "crit" };
    return { total, band };
  }

  function weakestMMT(mmtMap) {
    if (!mmtMap) return null;
    let minVal = 6, weakest = [];
    Object.keys(mmtMap).forEach(group => {
      ["L", "R"].forEach(side => {
        const raw = mmtMap[group] && mmtMap[group][side];
        if (raw !== undefined && raw !== "" && raw !== null) {
          const num = parseFloat(raw);
          if (!isNaN(num)) {
            if (num < minVal) { minVal = num; weakest = [`${group} (${side}: ${raw}/5)`]; }
            else if (num === minVal) { weakest.push(`${group} (${side}: ${raw}/5)`); }
          }
        }
      });
    });
    return weakest.length ? { minVal, list: weakest } : null;
  }

  function compareInterval(patient, days) {
    const sessions = (patient.sessions || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    if (sessions.length < 2) {
      return { ok: false, reason: "Record at least 2 sessions to compare progress across this interval." };
    }
    const endSes = sessions[sessions.length - 1];
    const endMs = new Date(endSes.date + "T12:00:00").getTime();
    const targetStartMs = endMs - days * 86400000;

    // Pick the session closest to (endDate - days), excluding endSes itself
    let startSes = sessions[0];
    let bestDiff = Infinity;
    for (let i = 0; i < sessions.length - 1; i++) {
      const ms = new Date(sessions[i].date + "T12:00:00").getTime();
      const diff = Math.abs(ms - targetStartMs);
      if (diff < bestDiff) {
        bestDiff = diff;
        startSes = sessions[i];
      }
    }

    const goals = (patient.assessment && Array.isArray(patient.assessment.goals)) ? patient.assessment.goals : [];
    const achieved = goals.filter(g => g.status === "achieved").length;

    return {
      ok: true,
      start: startSes,
      end: endSes,
      painDiff: endSes.pain - startSes.pain,
      romDiff: Number((endSes.rom - startSes.rom).toFixed(1)),
      mmtDiff: endSes.mmt - startSes.mmt,
      goalsAchieved: achieved,
      goalsTotal: goals.length
    };
  }

  function renderProgressComparison(p, selectedIntervalId) {
    const iv = INTERVALS.find(x => x.id === selectedIntervalId) || INTERVALS[0];
    const cmp = compareInterval(p, iv.days);
    const shortBtns = INTERVALS.filter(x => x.tier === "short").map(x =>
      `<button class="chip ${x.id === iv.id ? "on" : ""}" data-act="pinterval" data-v="${x.id}">${esc(x.label)}</button>`
    ).join("");
    const longBtns = INTERVALS.filter(x => x.tier === "long").map(x =>
      `<button class="chip ${x.id === iv.id ? "on" : ""}" data-act="pinterval" data-v="${x.id}">${esc(x.label)}</button>`
    ).join("");

    let body = "";
    if (!cmp.ok) {
      body = `<div class="empty" style="padding:18px 0">${esc(cmp.reason)}</div>`;
    } else {
      const pTone = cmp.painDiff < 0 ? "good" : cmp.painDiff === 0 ? "grey" : "crit";
      const rTone = cmp.romDiff > 0 ? "good" : cmp.romDiff === 0 ? "grey" : "warn";
      const mTone = cmp.mmtDiff > 0 ? "good" : cmp.mmtDiff === 0 ? "grey" : "warn";
      body = `
        <div class="mute" style="font-size:13px;margin:10px 0 12px">Comparing <b>Session ${cmp.start.n} (${esc(fmt(cmp.start.date))})</b> → <b>Session ${cmp.end.n} (${esc(fmt(cmp.end.date))})</b></div>
        <div class="grid g4">
          <div class="tile"><small>Pain (NPRS)</small><b class="num">${cmp.start.pain} → ${cmp.end.pain}/10</b><span class="pill ${pTone}" style="margin-top:6px">${cmp.painDiff > 0 ? "+" : ""}${cmp.painDiff}</span></div>
          <div class="tile"><small>${esc(p.romLabel)}</small><b class="num">${cmp.start.rom}° → ${cmp.end.rom}°</b><span class="pill ${rTone}" style="margin-top:6px">${cmp.romDiff > 0 ? "+" : ""}${cmp.romDiff}°</span></div>
          <div class="tile"><small>Strength (MMT)</small><b class="num">${cmp.start.mmt} → ${cmp.end.mmt}/5</b><span class="pill ${mTone}" style="margin-top:6px">${cmp.mmtDiff > 0 ? "+" : ""}${cmp.mmtDiff}</span></div>
          <div class="tile"><small>Goals Achieved</small><b class="num">${cmp.goalsAchieved}/${cmp.goalsTotal}</b><em>${cmp.goalsTotal ? Math.round(cmp.goalsAchieved / cmp.goalsTotal * 100) + "% attained" : "Add goals in Assessment"}</em></div>
        </div>`;
    }

    return `<div class="panel" style="margin-top:16px">
      <h3>Before vs. Now Progress Comparison</h3>
      <div class="row wrap" style="gap:8px;margin-bottom:8px"><span class="mute" style="font-size:12px;font-weight:700;text-transform:uppercase">Short-term:</span><div class="chips">${shortBtns}</div></div>
      <div class="row wrap" style="gap:8px"><span class="mute" style="font-size:12px;font-weight:700;text-transform:uppercase">Long-term:</span><div class="chips">${longBtns}</div></div>
      ${body}
    </div>`;
  }

  function renderAssessmentWorkspace(p, user, uiSection, busy) {
    const a = p.assessment || {};
    const cl = (user && user.customLists) || {};
    const sec = uiSection || "context";
    const subTabs = [
      ["context", "1. Case & Causes"],
      ["goals", "2. Goals (STG/LTG)"],
      ["msk", "3. MSK & Special Tests"],
      ["neuro", "4. Neuro (GCS/ASIA/H&Y)"],
      ["imaging", "5. Radiographic & Custom"]
    ];

    let inner = "";

    // 1. CASE CONTEXT, REFERRAL, REGION & CAUSES
    if (sec === "context") {
      const caseType = a.caseType || "opd";
      const ctObj = CASE_TYPES.find(x => x.id === caseType) || CASE_TYPES[0];
      const region = a.region || "Lumbar Spine";
      const allCauses = mergeList(CAUSES_BY_REGION[region] || CAUSES_BY_REGION["Other / General"], (cl.causesByRegion && cl.causesByRegion[region]) || []);
      const selCauses = Array.isArray(a.causes) ? a.causes : [];
      const refStatus = a.referralStatus || "self";
      const prevConsults = Array.isArray(a.prevConsults) ? a.prevConsults : [];
      const allSpecs = mergeList(SPECIALTIES, cl.specialties);

      inner = `
        <div class="panel"><h3>Patient Case Setting</h3>
          <div class="chips">${CASE_TYPES.map(c => `<button type="button" class="chip ${caseType === c.id ? "on" : ""}" data-act="cset" data-p="${p.id}" data-k="caseType" data-v="${c.id}">${esc(c.label)}</button>`).join("")}</div>
          <p class="mute" style="font-size:13px;margin-top:8px">${esc(ctObj.hint)}</p>
        </div>

        <div class="panel"><h3>Treatment Area &amp; Contributing Causes</h3>
          <div class="f" style="margin-bottom:12px"><span style="font-weight:600;font-size:13.5px">Select region</span>
            <div class="chips" style="margin-top:6px">${REGIONS.map(r => `<button type="button" class="chip ${region === r ? "on" : ""}" data-act="cset" data-p="${p.id}" data-k="region" data-v="${esc(r)}">${esc(r)}</button>`).join("")}</div>
          </div>
          <div class="f"><span style="font-weight:600;font-size:13.5px">Possible causes for ${esc(region)} <small>(tap to tick)</small></span>
            <div class="chips" style="margin-top:6px">${allCauses.map(c => `<button type="button" class="chip ${selCauses.includes(c) ? "on" : ""}" data-act="ctoggle" data-p="${p.id}" data-k="causes" data-v="${esc(c)}">${esc(c)}</button>`).join("")}</div>
          </div>
          <div class="row" style="margin-top:12px">
            <input class="inp" id="cust-cause" placeholder="Add custom cause for ${esc(region)}...">
            <button type="button" class="btn sm soft" data-act="addcustom" data-p="${p.id}" data-kind="cause" data-region="${esc(region)}">+ Add</button>
          </div>
        </div>

        <div class="panel"><h3>Referral &amp; Previous Consultations</h3>
          <div class="chips" style="margin-bottom:12px">
            <button type="button" class="chip ${refStatus === "self" ? "on" : ""}" data-act="cset" data-p="${p.id}" data-k="referralStatus" data-v="self">Without referral (Self-presenting)</button>
            <button type="button" class="chip ${refStatus === "referred" ? "on" : ""}" data-act="cset" data-p="${p.id}" data-k="referralStatus" data-v="referred">Referred by Doctor</button>
          </div>
          ${refStatus === "referred" ? `<div class="two" style="margin-bottom:14px">
            <label class="f">Referring doctor's name<input class="inp" data-afield="refDoctor" data-p="${p.id}" value="${esc(a.refDoctor || "")}" placeholder="e.g. Dr. Tariq Mahmood"></label>
            <label class="f">Referring specialty<select class="inp" data-afield="refSpecialty" data-p="${p.id}">${["", ...allSpecs].map(s => `<option value="${esc(s)}" ${(a.refSpecialty || "") === s ? "selected" : ""}>${esc(s || "Select specialty")}</option>`).join("")}</select></label>
          </div>` : ""}
          <div class="f"><span style="font-weight:600;font-size:13.5px">Previous consultations <small>(tap every specialty already consulted)</small></span>
            <div class="chips" style="margin-top:6px">${allSpecs.map(s => `<button type="button" class="chip ${prevConsults.includes(s) ? "on" : ""}" data-act="ctoggle" data-p="${p.id}" data-k="prevConsults" data-v="${esc(s)}">${esc(s)}</button>`).join("")}</div>
          </div>
        </div>`;
    }

    // 2. STRUCTURED STG & LTG GOALS
    else if (sec === "goals") {
      const goals = Array.isArray(a.goals) ? a.goals : [];
      const renderTier = (tier, title, sub) => {
        const list = goals.map((g, idx) => ({ ...g, idx })).filter(g => g.tier === tier);
        return `<div class="panel">
          <div class="row wrap" style="margin-bottom:10px"><h3 style="margin:0">${title}</h3><span class="mute" style="font-size:12.5px">${sub}</span></div>
          ${list.length ? `<div class="list">${list.map(g => {
            const st = GOAL_STATUSES.find(x => x.id === g.status) || GOAL_STATUSES[0];
            return `<div class="li" style="flex-wrap:wrap;gap:8px">
              <div class="tx" style="min-width:200px">
                <b>${esc(g.measure)}</b>
                <span>Baseline: ${esc(g.baseline || "–")} → Goal: ${esc(g.target || "–")} · By: ${g.targetDate ? esc(fmt(g.targetDate)) : "No date"}</span>
              </div>
              <div class="chips">${GOAL_STATUSES.map(s => `<button type="button" class="chip ${g.status === s.id ? "on" : ""}" style="padding:4px 9px;font-size:12px" data-act="goalstatus" data-p="${p.id}" data-i="${g.idx}" data-v="${s.id}">${esc(s.label)}</button>`).join("")}</div>
              <button type="button" class="btn sm quiet" data-act="rmgoal" data-p="${p.id}" data-i="${g.idx}">Remove</button>
            </div>`;
          }).join("")}</div>` : `<div class="empty" style="padding:12px 0">No ${title.toLowerCase()} added yet.</div>`}
        </div>`;
      };

      inner = `
        <div class="panel"><h3>Add Measurable Goal</h3>
          <form data-form="addgoal" data-p="${p.id}" class="grid" style="gap:12px" novalidate>
            <div class="two">
              <label class="f">Goal tier<select class="inp" name="tier"><option value="stg">Short-term goal (weeks)</option><option value="ltg">Long-term goal (months)</option></select></label>
              <label class="f">Target date<input class="inp" name="targetDate" type="date" min="${TODAY()}"></label>
            </div>
            <label class="f">Functional or impairment measure<input class="inp" name="measure" placeholder="e.g. Lumbar flexion ROM, or Independent in home programme" required></label>
            <div class="two">
              <label class="f">Baseline value<input class="inp" name="baseline" placeholder="e.g. 40° or Pain 8/10"></label>
              <label class="f">Goal value<input class="inp" name="target" placeholder="e.g. 90° or Pain ≤ 2/10"></label>
            </div>
            <div class="row"><span class="sp"></span><button type="submit" class="btn sm">+ Add goal</button></div>
          </form>
        </div>
        ${renderTier("stg", "Short-Term Goals (Weeks)", "Reviewed weekly / bi-weekly")}
        ${renderTier("ltg", "Long-Term Goals (Months)", "Reviewed monthly / at discharge")}`;
    }

    // 3. MSK: BILATERAL MMT + REGION-GROUPED SPECIAL TESTS (L/R POS/NEG/NT)
    else if (sec === "msk") {
      const mmt = a.mmtMap || {};
      const weak = weakestMMT(mmt);
      const testRegion = a.testRegion || a.region || "Lumbar Spine";
      const testRegions = Object.keys(SPECIAL_TESTS_BY_REGION);
      const testsList = mergeList(SPECIAL_TESTS_BY_REGION[testRegion] || [], (cl.testsByRegion && cl.testsByRegion[testRegion]) || []);
      const testResults = a.specialTestResults || {};
      const mmtGroups = mergeList(MMT_GROUPS, cl.mmtGroups);

      const pillVal = (v) => v === "pos" ? { txt: "+ Pos", cls: "crit" } : v === "neg" ? { txt: "− Neg", cls: "good" } : { txt: "NT", cls: "grey" };

      inner = `
        <div class="panel">
          <div class="row wrap" style="margin-bottom:10px"><h3 style="margin:0">Manual Muscle Testing (MMT 0–5, Bilateral)</h3><span class="sp"></span>${weak ? `<span class="pill warn">Weakest: ${esc(weak.list.slice(0, 2).join(", "))}</span>` : `<span class="pill grey">Tap grades below</span>`}</div>
          <div class="scroll"><table class="t"><thead><tr><th>Muscle group</th><th>Left (0–5)</th><th>Right (0–5)</th></tr></thead><tbody>
            ${mmtGroups.map(g => {
              const lv = (mmt[g] && mmt[g].L) || "";
              const rv = (mmt[g] && mmt[g].R) || "";
              const opts = ["", "0", "1", "2-", "2", "2+", "3-", "3", "3+", "4-", "4", "4+", "5"].map(v => `<option value="${v}">${v || "–"}</option>`).join("");
              return `<tr><td><b>${esc(g)}</b></td>
                <td><select class="inp" style="min-height:34px;padding:4px 8px;width:82px" data-mmt="${esc(g)}" data-side="L" data-p="${p.id}">${opts.replace(`value="${lv}"`, `value="${lv}" selected`)}</select></td>
                <td><select class="inp" style="min-height:34px;padding:4px 8px;width:82px" data-mmt="${esc(g)}" data-side="R" data-p="${p.id}">${opts.replace(`value="${rv}"`, `value="${rv}" selected`)}</select></td></tr>`;
            }).join("")}
          </tbody></table></div>
        </div>

        <div class="panel"><h3>Special Tests (Tap L / R to cycle: NT → + Pos → − Neg)</h3>
          <div class="chips" style="margin-bottom:12px">${testRegions.map(r => `<button type="button" class="chip ${testRegion === r ? "on" : ""}" data-act="cset" data-p="${p.id}" data-k="testRegion" data-v="${esc(r)}">${esc(r)}</button>`).join("")}</div>
          <div class="list">${testsList.map(t => {
            const tr = testResults[t] || {};
            const lp = pillVal(tr.L), rp = pillVal(tr.R);
            return `<div class="li" style="flex-wrap:wrap;gap:8px">
              <div class="tx"><b>${esc(t)}</b></div>
              <button type="button" class="pill ${lp.cls}" style="border:0;cursor:pointer;padding:6px 12px" data-act="cycletest" data-p="${p.id}" data-t="${esc(t)}" data-side="L">L: ${lp.txt}</button>
              <button type="button" class="pill ${rp.cls}" style="border:0;cursor:pointer;padding:6px 12px" data-act="cycletest" data-p="${p.id}" data-t="${esc(t)}" data-side="R">R: ${rp.txt}</button>
            </div>`;
          }).join("")}</div>
          <div class="row" style="margin-top:12px">
            <input class="inp" id="cust-test" placeholder="Add custom special test for ${esc(testRegion)}...">
            <button type="button" class="btn sm soft" data-act="addcustom" data-p="${p.id}" data-kind="test" data-region="${esc(testRegion)}">+ Add</button>
          </div>
          <label class="f" style="margin-top:12px">Optional test notes<input class="inp" data-afield="mskNotes" data-p="${p.id}" value="${esc(a.mskNotes || "")}" placeholder="e.g. SLR reproduces leg pain at 45°"></label>
        </div>`;
    }

    // 4. NEUROLOGICAL: GCS (E/V/M), ASIA, DERMATOMES, MYOTOMES, HOEHN & YAHR
    else if (sec === "neuro") {
      const gcs = a.gcsObj || {};
      const gi = gcsInfo(gcs);
      const asia = a.asiaObj || {};
      const derm = a.dermatomesMap || {};
      const myo = a.myotomesMap || {};
      const impairedDerm = DERMATOMES.filter(lv => (derm[lv] && (derm[lv].L === "0" || derm[lv].L === "1" || derm[lv].R === "0" || derm[lv].R === "1")));
      const weakMyo = MYOTOMES.filter(m => {
        const l = myo[m.root] && myo[m.root].L, r = myo[m.root] && myo[m.root].R;
        return (l !== undefined && l !== "" && Number(l) < 5) || (r !== undefined && r !== "" && Number(r) < 5);
      });

      inner = `
        <div class="panel">
          <div class="row wrap" style="margin-bottom:10px"><h3 style="margin:0">Glasgow Coma Scale (GCS)</h3><span class="sp"></span>${gi ? `<span class="pill ${gi.band.tone}">Total ${gi.total}/15 · ${gi.band.label}</span>` : `<span class="pill grey">Tap E, V, M (ward / acute)</span>`}</div>
          <div class="grid g3">
            <div><div class="mute" style="font-size:12px;font-weight:700;margin-bottom:6px">Eye Opening (E: 1–4)</div><div class="chips">${[1,2,3,4].map(n => `<button type="button" class="chip ${+gcs.e === n ? "on" : ""}" data-act="setgcs" data-p="${p.id}" data-k="e" data-v="${n}">E${n}</button>`).join("")}</div></div>
            <div><div class="mute" style="font-size:12px;font-weight:700;margin-bottom:6px">Verbal (V: 1–5)</div><div class="chips">${[1,2,3,4,5].map(n => `<button type="button" class="chip ${+gcs.v === n ? "on" : ""}" data-act="setgcs" data-p="${p.id}" data-k="v" data-v="${n}">V${n}</button>`).join("")}</div></div>
            <div><div class="mute" style="font-size:12px;font-weight:700;margin-bottom:6px">Motor (M: 1–6)</div><div class="chips">${[1,2,3,4,5,6].map(n => `<button type="button" class="chip ${+gcs.m === n ? "on" : ""}" data-act="setgcs" data-p="${p.id}" data-k="m" data-v="${n}">M${n}</button>`).join("")}</div></div>
          </div>
        </div>

        <div class="panel"><h3>ASIA / ISNCSCI (Spinal Cord Injury)</h3>
          <div class="f" style="margin-bottom:10px"><span style="font-weight:600;font-size:13.5px">AIS Impairment Grade</span>
            <div class="chips" style="margin-top:6px">${AIS_GRADES.map(g => `<button type="button" class="chip ${asia.grade === g.grade ? "on" : ""}" data-act="setasia" data-p="${p.id}" data-k="grade" data-v="${g.grade}" title="${esc(g.desc)}">${esc(g.label)}</button>`).join("")}</div>
          </div>
          <div class="grid g3" style="margin-top:10px">
            <label class="f">Neurological level (NLI)<input class="inp" data-asiafield="nli" data-p="${p.id}" value="${esc(asia.nli || "")}" placeholder="e.g. T10 or C6"></label>
            <div class="f"><span style="font-weight:600;font-size:13.5px">Voluntary Anal Contraction</span>
              <div class="chips" style="margin-top:6px">${["NT","Yes","No"].map(v => `<button type="button" class="chip ${(asia.vac || "NT") === v ? "on" : ""}" data-act="setasia" data-p="${p.id}" data-k="vac" data-v="${v}">${v}</button>`).join("")}</div>
            </div>
            <div class="f"><span style="font-weight:600;font-size:13.5px">Deep Anal Pressure</span>
              <div class="chips" style="margin-top:6px">${["NT","Yes","No"].map(v => `<button type="button" class="chip ${(asia.dap || "NT") === v ? "on" : ""}" data-act="setasia" data-p="${p.id}" data-k="dap" data-v="${v}">${v}</button>`).join("")}</div>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="row wrap" style="margin-bottom:8px"><h3 style="margin:0">Myotomes / ASIA Key Muscles (0–5)</h3><span class="sp"></span>${weakMyo.length ? `<span class="pill warn">Weak: ${esc(weakMyo.map(m => m.root).join(", "))}</span>` : `<span class="pill grey">Tap to grade L / R</span>`}</div>
          <div class="scroll"><table class="t"><thead><tr><th>Root</th><th>Key Muscle Action</th><th>Left (0–5)</th><th>Right (0–5)</th></tr></thead><tbody>
            ${MYOTOMES.map(m => {
              const lv = (myo[m.root] && myo[m.root].L) ?? "";
              const rv = (myo[m.root] && myo[m.root].R) ?? "";
              const mk = v => ["", "0", "1", "2", "3", "4", "5"].map(o => `<option value="${o}" ${String(v) === o ? "selected" : ""}>${o || "–"}</option>`).join("");
              return `<tr><td><b class="mono">${m.root}</b></td><td>${esc(m.action)}</td>
                <td><select class="inp" style="min-height:32px;padding:4px 8px;width:70px" data-myo="${m.root}" data-side="L" data-p="${p.id}">${mk(lv)}</select></td>
                <td><select class="inp" style="min-height:32px;padding:4px 8px;width:70px" data-myo="${m.root}" data-side="R" data-p="${p.id}">${mk(rv)}</select></td></tr>`;
            }).join("")}
          </tbody></table></div>
        </div>

        <div class="panel">
          <div class="row wrap" style="margin-bottom:8px"><h3 style="margin:0">Dermatomes (Tap L / R: 2 Normal · 1 Impaired · 0 Absent)</h3><span class="sp"></span>${impairedDerm.length ? `<span class="pill warn">Impaired: ${esc(impairedDerm.join(", "))}</span>` : `<span class="pill grey">All normal / NT</span>`}</div>
          <div class="grid g3">${DERMATOMES.map(lv => {
            const d = derm[lv] || {};
            const st = v => v === "0" ? { t: "0", c: "crit" } : v === "1" ? { t: "1", c: "warn" } : v === "2" ? { t: "2", c: "good" } : { t: "–", c: "grey" };
            const ls = st(d.L), rs = st(d.R);
            return `<div class="row" style="justify-content:space-between;padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg)">
              <b class="mono">${lv}</b>
              <div class="row" style="gap:6px">
                <button type="button" class="pill ${ls.c}" style="border:0;cursor:pointer" data-act="cyclederm" data-p="${p.id}" data-lv="${lv}" data-side="L">L:${ls.t}</button>
                <button type="button" class="pill ${rs.c}" style="border:0;cursor:pointer" data-act="cyclederm" data-p="${p.id}" data-lv="${lv}" data-side="R">R:${rs.t}</button>
              </div>
            </div>`;
          }).join("")}</div>
        </div>

        <div class="panel"><h3>Hoehn &amp; Yahr Staging (Parkinson’s Disease)</h3>
          <div class="grid g2">${HOEHN_YAHR.map(h => `<button type="button" class="panel" style="text-align:left;cursor:pointer;padding:12px;background:${a.hoehnYahr === h.stage ? "var(--brand-soft)" : "var(--bg)"};border-color:${a.hoehnYahr === h.stage ? "var(--brand)" : "var(--line)"}" data-act="cset" data-p="${p.id}" data-k="hoehnYahr" data-v="${h.stage}">
            <b>Stage ${h.stage}</b><div class="mute" style="font-size:12.5px;margin-top:2px">${esc(h.desc)}</div>
          </button>`).join("")}</div>
        </div>`;
    }

    // 5. RADIOGRAPHIC DATA (WITH PRIVATE FILE UPLOAD) & CUSTOM PATIENT FIELDS
    else {
      const studies = Array.isArray(a.imaging) ? a.imaging : [];
      const customFields = Array.isArray(a.customFields) ? a.customFields : [];
      inner = `
        <div class="panel"><h3>Add Radiographic / Imaging Record</h3>
          <form data-form="addimaging" data-p="${p.id}" class="grid" style="gap:12px" novalidate>
            <div class="grid g3">
              <label class="f">Type<select class="inp" name="type"><option>X-ray</option><option>MRI</option><option>CT</option><option>Ultrasound</option></select></label>
              <label class="f">Body region<select class="inp" name="region">${REGIONS.map(r => `<option>${esc(r)}</option>`).join("")}</select></label>
              <label class="f">Date<input class="inp" name="date" type="date" value="${TODAY()}"></label>
            </div>
            <label class="f">Facility / Lab <small>Optional</small><input class="inp" name="facility" placeholder="e.g. Aga Khan Lab, Hyderabad"></label>
            <label class="f">Findings (in your clinical words)<textarea class="inp" name="findings" placeholder="e.g. L4–L5 posterolateral disc bulge, no cord compression"></textarea></label>
            <label class="f">Attach report image or PDF <small>Optional · stored privately</small><input class="inp" name="file" type="file" accept="image/*,.pdf"></label>
            <div class="row"><span class="sp"></span><button type="submit" class="btn sm" ${busy ? "disabled" : ""}>${busy ? "Uploading…" : "+ Add imaging record"}</button></div>
          </form>
        </div>

        <div class="panel"><h3>Saved Imaging Records (${studies.length})</h3>
          ${studies.length ? `<div class="list">${studies.map((st, i) => `<div class="li" style="flex-wrap:wrap;gap:8px">
            <div class="tx"><b>${esc(st.type)} · ${esc(st.region)}</b><span>${st.date ? esc(fmt(st.date)) : ""}${st.facility ? " · " + esc(st.facility) : ""} — ${esc(st.findings || "No notes")}</span></div>
            ${st.filePath ? `<button type="button" class="btn sm soft" data-act="openimg" data-path="${esc(st.filePath)}">View file</button>` : ""}
            <button type="button" class="btn sm quiet" data-act="rmimaging" data-p="${p.id}" data-i="${i}">Remove</button>
          </div>`).join("")}</div>` : `<div class="empty" style="padding:12px 0">No radiographic records attached yet.</div>`}
        </div>

        <div class="panel"><h3>Custom Patient Fields</h3>
          <p class="mute" style="font-size:13px;margin-bottom:10px">Add extra fields specific to this patient (e.g. Occupation, Dominant hand, Pain-provoking activity).</p>
          ${customFields.length ? `<div class="list" style="margin-bottom:12px">${customFields.map((cf, i) => `<div class="li"><span class="mute">${esc(cf.label)}</span><span class="sp"></span><b>${esc(cf.value)}</b><button type="button" class="btn sm quiet" data-act="rmcfield" data-p="${p.id}" data-i="${i}">Remove</button></div>`).join("")}</div>` : ""}
          <form data-form="addcfield" data-p="${p.id}" class="two" novalidate>
            <label class="f">Field label<input class="inp" name="label" placeholder="e.g. Dominant hand" required></label>
            <label class="f">Value<input class="inp" name="value" placeholder="e.g. Right" required></label>
            <div class="row" style="grid-column:1/-1"><span class="sp"></span><button type="submit" class="btn sm soft">+ Add custom field</button></div>
          </form>
        </div>`;
    }

    return `<div class="grid" style="gap:16px">
      <div class="row wrap" style="gap:8px">
        <div class="chips">${subTabs.map(t => `<button type="button" class="chip ${sec === t[0] ? "on" : ""}" data-act="asec" data-v="${t[0]}">${t[1]}</button>`).join("")}</div>
        <span class="sp"></span>
        <button type="button" class="btn sm" data-act="saveassess" data-p="${p.id}" ${busy ? "disabled" : ""}>${busy ? "Saving…" : "Save all changes"}</button>
      </div>
      ${inner}
    </div>`;
  }

  window.PWClinical = {
    CASE_TYPES,
    SPECIALTIES,
    REGIONS,
    CAUSES_BY_REGION,
    INTERVENTIONS,
    MODALITIES,
    SPECIAL_TESTS_BY_REGION,
    INTERVALS,
    mergeList,
    renderProgressComparison,
    renderAssessmentWorkspace
  };
})(window);
