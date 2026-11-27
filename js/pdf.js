/* ---------- Home Plan PDF generator ----------
   Generates a real downloadable .pdf file in the browser using jsPDF,
   including clinic header, patient info, vector exercise diagrams (Start/Finish),
   dosage, cues, precautions, and next visit date.
*/
(function (window) {
  "use strict";

  const { EXV } = window.PWExercises;
  const { fmtL, tm, TODAY } = window.PWUtils;

  function drawPose(doc, E, poseIndex, ox, oy, scale) {
    const p = E.p[poseIndex];
    const sx = x => ox + x * scale;
    const sy = y => oy + y * scale;

    // Box background
    doc.setFillColor(240, 247, 245);
    doc.setDrawColor(201, 220, 215);
    doc.setLineWidth(0.3);
    doc.roundedRect(ox, oy, 120 * scale, 70 * scale, 1.5, 1.5, "FD");

    // Floor
    doc.setDrawColor(190, 210, 205);
    doc.setLineWidth(0.35);
    doc.line(sx(4), sy(65), sx(116), sy(65));

    // Optional walls
    if (E.w && E.w.length) {
      doc.setDrawColor(120, 145, 140);
      doc.setLineWidth(0.5);
      E.w.forEach(w => doc.line(sx(w[0]), sy(w[1]), sx(w[2]), sy(w[3])));
    }

    // Body segments
    doc.setDrawColor(18, 48, 44);
    doc.setLineWidth(0.75);
    p.s.forEach(l => doc.line(sx(l[0]), sy(l[1]), sx(l[2]), sy(l[3])));

    // Head
    doc.setFillColor(248, 251, 250);
    doc.setDrawColor(18, 48, 44);
    doc.setLineWidth(0.65);
    doc.circle(sx(p.h[0]), sy(p.h[1]), (p.h[2] || 5.5) * scale, "FD");

    // Optional indicator circles
    if (p.c && p.c.length) {
      doc.setDrawColor(11, 127, 116);
      doc.setLineWidth(0.45);
      p.c.forEach(c => doc.circle(sx(c[0]), sy(c[1]), c[2] * scale, "S"));
    }

    // Optional motion arrows
    if (p.a && p.a.length) {
      doc.setDrawColor(11, 127, 116);
      doc.setLineWidth(0.55);
      p.a.forEach(([x1, y1, x2, y2]) => {
        doc.line(sx(x1), sy(y1), sx(x2), sy(y2));
        const a = Math.atan2(y2 - y1, x2 - x1);
        const L = 5;
        const d = 0.55;
        doc.line(sx(x2 - L * Math.cos(a + d)), sy(y2 - L * Math.sin(a + d)), sx(x2), sy(y2));
        doc.line(sx(x2 - L * Math.cos(a - d)), sy(y2 - L * Math.sin(a - d)), sx(x2), sy(y2));
      });
    }
  }

  function safeFilename(name) {
    const clean = String(name || "Patient")
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return `${clean || "Patient"}-Home-Plan-${TODAY()}.pdf`;
  }

  function buildHomePlanPDF(patient, user) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      throw new Error("PDF generator library failed to load. Check your internet connection and refresh.");
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentW = pageW - margin * 2;
    let y = 16;

    // Header band
    doc.setFillColor(11, 127, 116);
    doc.rect(0, 0, pageW, 28, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.text(String(user.clinic || "Physiowell Clinic"), margin, 12);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const subLeft = `Home Exercise Plan  |  Clinician: ${user.name || ""}`;
    doc.text(subLeft, margin, 19);

    doc.setFontSize(9.5);
    doc.text(fmtL(TODAY()), pageW - margin, 12, { align: "right" });
    if (user.clinicPhone) {
      doc.text(`Clinic: ${user.clinicPhone}`, pageW - margin, 19, { align: "right" });
    }

    y = 36;

    // Patient summary box
    doc.setFillColor(238, 245, 243);
    doc.setDrawColor(201, 220, 215);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, y, contentW, 20, 2.5, 2.5, "FD");

    doc.setTextColor(18, 48, 44);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(String(patient.name || "Patient"), margin + 4, y + 7.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(79, 105, 101);
    const details = [
      patient.age && patient.age !== "–" ? `${patient.age} y` : null,
      patient.sex || null,
      patient.complaint || null
    ].filter(Boolean).join(" · ");
    doc.text(details, margin + 4, y + 14.5);

    if (patient.phone) {
      doc.text(`Phone: ${patient.phone}`, pageW - margin - 4, y + 7.5, { align: "right" });
    }
    if (patient.next && patient.next.date) {
      doc.setTextColor(11, 127, 116);
      doc.setFont("helvetica", "bold");
      doc.text(`Next visit: ${fmtL(patient.next.date)}, ${tm(patient.next.time)}`, pageW - margin - 4, y + 14.5, { align: "right" });
    }

    y += 27;

    // Exercises section title
    doc.setTextColor(18, 48, 44);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Prescribed Exercises", margin, y);
    y += 6;

    const exercises = (patient.plan && patient.plan.exercises) || [];
    if (!exercises.length) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(79, 105, 101);
      doc.text("No exercises added to this plan yet.", margin, y + 4);
      y += 12;
    } else {
      exercises.forEach((ex, idx) => {
        const E = EXV[ex.name];
        const cardH = E ? 32 : 20;
        if (y + cardH > pageH - 28) {
          doc.addPage();
          y = 18;
        }

        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(201, 220, 215);
        doc.setLineWidth(0.35);
        doc.roundedRect(margin, y, contentW, cardH, 2.5, 2.5, "FD");

        let textX = margin + 4;
        if (E) {
          const scale = 0.27; // 120 * 0.27 = 32.4mm wide, 70 * 0.27 = 18.9mm tall
          drawPose(doc, E, 0, margin + 3.5, y + 4, scale);
          drawPose(doc, E, 1, margin + 3.5 + 34.5, y + 4, scale);

          doc.setFont("helvetica", "bold");
          doc.setFontSize(7);
          doc.setTextColor(79, 105, 101);
          doc.text("START", margin + 3.5 + 16.2, y + 27.5, { align: "center" });
          doc.text("FINISH", margin + 3.5 + 34.5 + 16.2, y + 27.5, { align: "center" });

          textX = margin + 75;
        }

        const textW = pageW - margin - textX - 4;
        doc.setTextColor(18, 48, 44);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11.5);
        doc.text(`${idx + 1}. ${ex.name}`, textX, y + 8);

        doc.setTextColor(11, 127, 116);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text(`${ex.sets} sets × ${ex.reps} reps  ·  ${ex.freq}`, textX, y + 14.5);

        if (E && E.cue) {
          doc.setTextColor(79, 105, 101);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          const cueLines = doc.splitTextToSize(E.cue, textW);
          doc.text(cueLines.slice(0, 3), textX, y + 20.5);
        }

        y += cardH + 4;
      });
    }

    // Precautions box
    if (patient.plan && patient.plan.precautions) {
      const precLines = doc.splitTextToSize(String(patient.plan.precautions), contentW - 8);
      const boxH = Math.max(16, 10 + precLines.length * 4.8);
      if (y + boxH > pageH - 22) {
        doc.addPage();
        y = 18;
      }
      doc.setFillColor(252, 235, 211);
      doc.setDrawColor(217, 120, 15);
      doc.setLineWidth(0.4);
      doc.roundedRect(margin, y + 2, contentW, boxH, 2.5, 2.5, "FD");

      doc.setTextColor(145, 74, 6);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("Precautions", margin + 4, y + 8);

      doc.setTextColor(18, 48, 44);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.text(precLines, margin + 4, y + 13.5);
      y += boxH + 6;
    }

    // Footer on last page
    doc.setDrawColor(201, 220, 215);
    doc.setLineWidth(0.3);
    doc.line(margin, pageH - 16, pageW - margin, pageH - 16);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(79, 105, 101);
    doc.text(
      "Follow exercises within comfortable range. Stop and contact your physiotherapist if symptoms worsen.",
      margin,
      pageH - 10.5
    );
    doc.text("Physiowell", pageW - margin, pageH - 10.5, { align: "right" });

    const filename = safeFilename(patient.name);
    const blob = doc.output("blob");
    return { doc, blob, filename };
  }

  window.PWPdf = { buildHomePlanPDF };
})(window);
