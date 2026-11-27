/* ---------- Zero-dependency Home Plan PDF generator ----------
   Builds a valid PDF 1.4 binary directly in the browser (no external CDN),
   including clinic header, patient summary, vector Start/Finish exercise
   pose diagrams, sets/reps/frequency, cues, precautions, and next visit.
*/
(function (window) {
  "use strict";

  const { EXV } = window.PWExercises;
  const { fmtL, tm, TODAY } = window.PWUtils;

  const MM = 2.83464567;
  const PAGE_W_MM = 210;
  const PAGE_H_MM = 297;
  const PAGE_W = PAGE_W_MM * MM;
  const PAGE_H = PAGE_H_MM * MM;
  const K = 0.55228475; // cubic Bezier circle constant

  function n(v) {
    return Number(v).toFixed(2);
  }

  function cleanText(str) {
    return String(str == null ? "" : str)
      .replace(/×/g, "x")
      .replace(/·/g, " - ")
      .replace(/[–—]/g, "-")
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/°/g, " deg")
      .replace(/→/g, "->")
      .replace(/[^\x20-\x7E]/g, " ");
  }

  function pdfStr(str) {
    return "(" + cleanText(str).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)") + ")";
  }

  function wrapLines(text, maxWidthMm, fontSizePt) {
    const words = cleanText(text).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const maxChars = Math.max(12, Math.floor((maxWidthMm * MM) / (fontSizePt * 0.52)));
    const lines = [];
    let cur = "";
    for (const w of words) {
      if (!cur) cur = w;
      else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
      else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function createDoc() {
    const pages = [[]];
    let ops = pages[0];

    const px = xMm => xMm * MM;
    const py = yMm => PAGE_H - yMm * MM;

    return {
      addPage() {
        ops = [];
        pages.push(ops);
      },
      fillRGB(r, g, b) {
        ops.push(`${n(r / 255)} ${n(g / 255)} ${n(b / 255)} rg`);
      },
      strokeRGB(r, g, b) {
        ops.push(`${n(r / 255)} ${n(g / 255)} ${n(b / 255)} RG`);
      },
      lineWidth(mm) {
        ops.push(`${n(mm * MM)} w 1 J 1 j`);
      },
      rect(xMm, yMm, wMm, hMm, mode) {
        const op = mode === "F" ? "f" : mode === "FD" ? "B" : "S";
        ops.push(`${n(px(xMm))} ${n(py(yMm + hMm))} ${n(wMm * MM)} ${n(hMm * MM)} re ${op}`);
      },
      line(x1, y1, x2, y2) {
        ops.push(`${n(px(x1))} ${n(py(y1))} m ${n(px(x2))} ${n(py(y2))} l S`);
      },
      circle(cxMm, cyMm, rMm, mode) {
        const cx = px(cxMm), cy = py(cyMm), r = rMm * MM, c = r * K;
        const op = mode === "F" ? "f" : mode === "FD" ? "B" : "S";
        ops.push(
          `${n(cx + r)} ${n(cy)} m ` +
          `${n(cx + r)} ${n(cy + c)} ${n(cx + c)} ${n(cy + r)} ${n(cx)} ${n(cy + r)} c ` +
          `${n(cx - c)} ${n(cy + r)} ${n(cx - r)} ${n(cy + c)} ${n(cx - r)} ${n(cy)} c ` +
          `${n(cx - r)} ${n(cy - c)} ${n(cx - c)} ${n(cy - r)} ${n(cx)} ${n(cy - r)} c ` +
          `${n(cx + c)} ${n(cy - r)} ${n(cx + r)} ${n(cy - c)} ${n(cx + r)} ${n(cy)} c ${op}`
        );
      },
      text(str, xMm, yMm, sizePt, bold, align) {
        const font = bold ? "/F2" : "/F1";
        const cleaned = cleanText(str);
        const estW = cleaned.length * sizePt * (bold ? 0.54 : 0.50);
        let xPt = px(xMm);
        if (align === "right") xPt -= estW;
        else if (align === "center") xPt -= estW / 2;
        const yPt = py(yMm);
        ops.push(`BT ${font} ${n(sizePt)} Tf ${n(xPt)} ${n(yPt)} Td ${pdfStr(cleaned)} Tj ET`);
      },
      toBlob() {
        const encoder = new TextEncoder();
        const chunks = [];
        let offset = 0;
        const offsets = [0];

        const pushStr = s => {
          const bytes = encoder.encode(s);
          chunks.push(bytes);
          offset += bytes.length;
        };

        pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");

        const pageObjIds = [];
        const baseObjId = 5;
        for (let i = 0; i < pages.length; i++) {
          pageObjIds.push(baseObjId + i * 2);
        }

        const writeObj = (id, body) => {
          offsets[id] = offset;
          pushStr(`${id} 0 obj\n${body}\nendobj\n`);
        };

        writeObj(1, `<< /Type /Catalog /Pages 2 0 R >>`);
        writeObj(2, `<< /Type /Pages /Kids [${pageObjIds.map(id => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`);
        writeObj(3, `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`);
        writeObj(4, `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`);

        for (let i = 0; i < pages.length; i++) {
          const pageId = baseObjId + i * 2;
          const contentId = pageId + 1;
          const streamStr = pages[i].join("\n") + "\n";
          const streamLen = encoder.encode(streamStr).length;

          writeObj(
            pageId,
            `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(PAGE_W)} ${n(PAGE_H)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`
          );
          writeObj(contentId, `<< /Length ${streamLen} >>\nstream\n${streamStr}endstream`);
        }

        const totalObjs = baseObjId + pages.length * 2;
        const xrefOffset = offset;
        pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
        for (let id = 1; id < totalObjs; id++) {
          pushStr(String(offsets[id]).padStart(10, "0") + " 00000 n \n");
        }
        pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

        return new Blob(chunks, { type: "application/pdf" });
      }
    };
  }

  function drawPose(doc, E, poseIndex, ox, oy, scale) {
    const p = E.p[poseIndex];
    const sx = x => ox + x * scale;
    const sy = y => oy + y * scale;

    doc.fillRGB(240, 247, 245);
    doc.strokeRGB(201, 220, 215);
    doc.lineWidth(0.3);
    doc.rect(ox, oy, 120 * scale, 70 * scale, "FD");

    doc.strokeRGB(190, 210, 205);
    doc.lineWidth(0.35);
    doc.line(sx(4), sy(65), sx(116), sy(65));

    if (E.w && E.w.length) {
      doc.strokeRGB(120, 145, 140);
      doc.lineWidth(0.5);
      E.w.forEach(w => doc.line(sx(w[0]), sy(w[1]), sx(w[2]), sy(w[3])));
    }

    doc.strokeRGB(18, 48, 44);
    doc.lineWidth(0.75);
    p.s.forEach(l => doc.line(sx(l[0]), sy(l[1]), sx(l[2]), sy(l[3])));

    doc.fillRGB(248, 251, 250);
    doc.strokeRGB(18, 48, 44);
    doc.lineWidth(0.65);
    doc.circle(sx(p.h[0]), sy(p.h[1]), (p.h[2] || 5.5) * scale, "FD");

    if (p.c && p.c.length) {
      doc.strokeRGB(11, 127, 116);
      doc.lineWidth(0.45);
      p.c.forEach(c => doc.circle(sx(c[0]), sy(c[1]), c[2] * scale, "S"));
    }

    if (p.a && p.a.length) {
      doc.strokeRGB(11, 127, 116);
      doc.lineWidth(0.55);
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

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function buildHomePlanPDF(patient, user) {
    const doc = createDoc();
    const margin = 15;
    const contentW = PAGE_W_MM - margin * 2;
    let y = 16;

    // Header band
    doc.fillRGB(11, 127, 116);
    doc.rect(0, 0, PAGE_W_MM, 28, "F");

    doc.fillRGB(255, 255, 255);
    doc.text(String(user.clinic || "Physiowell Clinic"), margin, 12, 17, true, "left");
    doc.text(`Home Exercise Plan  |  Clinician: ${user.name || ""}`, margin, 19.5, 10, false, "left");
    doc.text(fmtL(TODAY()), PAGE_W_MM - margin, 12, 9.5, false, "right");
    if (user.clinicPhone) {
      doc.text(`Clinic: ${user.clinicPhone}`, PAGE_W_MM - margin, 19.5, 9.5, false, "right");
    }

    y = 35;

    // Patient summary box
    doc.fillRGB(238, 245, 243);
    doc.strokeRGB(201, 220, 215);
    doc.lineWidth(0.35);
    doc.rect(margin, y, contentW, 20, "FD");

    doc.fillRGB(18, 48, 44);
    doc.text(String(patient.name || "Patient"), margin + 4, y + 7.5, 13, true, "left");

    doc.fillRGB(79, 105, 101);
    const details = [
      patient.age && patient.age !== "–" ? `${patient.age} y` : null,
      patient.sex || null,
      patient.complaint || null
    ].filter(Boolean).join(" - ");
    doc.text(details, margin + 4, y + 14.5, 9.5, false, "left");

    if (patient.phone) {
      doc.text(`Phone: ${patient.phone}`, PAGE_W_MM - margin - 4, y + 7.5, 9.5, false, "right");
    }
    if (patient.next && patient.next.date) {
      doc.fillRGB(11, 127, 116);
      doc.text(`Next visit: ${fmtL(patient.next.date)}, ${tm(patient.next.time)}`, PAGE_W_MM - margin - 4, y + 14.5, 9.5, true, "right");
    }

    y += 28;

    // Exercises section
    doc.fillRGB(18, 48, 44);
    doc.text("Prescribed Exercises", margin, y, 12, true, "left");
    y += 6;

    const exercises = (patient.plan && patient.plan.exercises) || [];
    if (!exercises.length) {
      doc.fillRGB(79, 105, 101);
      doc.text("No exercises added to this plan yet.", margin, y + 5, 10, false, "left");
      y += 14;
    } else {
      exercises.forEach((ex, idx) => {
        const E = EXV[ex.name];
        const cardH = E ? 32 : 20;
        if (y + cardH > PAGE_H_MM - 28) {
          doc.addPage();
          y = 18;
        }

        doc.fillRGB(255, 255, 255);
        doc.strokeRGB(201, 220, 215);
        doc.lineWidth(0.35);
        doc.rect(margin, y, contentW, cardH, "FD");

        let textX = margin + 4;
        if (E) {
          const scale = 0.27;
          drawPose(doc, E, 0, margin + 3.5, y + 4, scale);
          drawPose(doc, E, 1, margin + 3.5 + 34.5, y + 4, scale);

          doc.fillRGB(79, 105, 101);
          doc.text("START", margin + 3.5 + 16.2, y + 27.5, 7, true, "center");
          doc.text("FINISH", margin + 3.5 + 34.5 + 16.2, y + 27.5, 7, true, "center");
          textX = margin + 75;
        }

        const textW = PAGE_W_MM - margin - textX - 4;
        doc.fillRGB(18, 48, 44);
        doc.text(`${idx + 1}. ${ex.name}`, textX, y + 8, 11.5, true, "left");

        doc.fillRGB(11, 127, 116);
        doc.text(`${ex.sets} sets x ${ex.reps} reps  -  ${ex.freq}`, textX, y + 14.5, 10, true, "left");

        if (E && E.cue) {
          doc.fillRGB(79, 105, 101);
          const cueLines = wrapLines(E.cue, textW, 9).slice(0, 3);
          cueLines.forEach((line, li) => {
            doc.text(line, textX, y + 20.5 + li * 4.2, 9, false, "left");
          });
        }

        y += cardH + 4;
      });
    }

    // Precautions box
    if (patient.plan && patient.plan.precautions) {
      const precLines = wrapLines(patient.plan.precautions, contentW - 8, 9.5);
      const boxH = Math.max(16, 10 + precLines.length * 4.6);
      if (y + boxH > PAGE_H_MM - 22) {
        doc.addPage();
        y = 18;
      }
      doc.fillRGB(252, 235, 211);
      doc.strokeRGB(217, 120, 15);
      doc.lineWidth(0.4);
      doc.rect(margin, y + 2, contentW, boxH, "FD");

      doc.fillRGB(145, 74, 6);
      doc.text("Precautions", margin + 4, y + 8, 10, true, "left");

      doc.fillRGB(18, 48, 44);
      precLines.forEach((line, li) => {
        doc.text(line, margin + 4, y + 13.5 + li * 4.6, 9.5, false, "left");
      });
      y += boxH + 6;
    }

    // Footer
    doc.strokeRGB(201, 220, 215);
    doc.lineWidth(0.3);
    doc.line(margin, PAGE_H_MM - 16, PAGE_W_MM - margin, PAGE_H_MM - 16);
    doc.fillRGB(79, 105, 101);
    doc.text(
      "Follow exercises within comfortable range. Stop and contact your physiotherapist if symptoms worsen.",
      margin,
      PAGE_H_MM - 10.5,
      8.5,
      false,
      "left"
    );
    doc.text("Physiowell", PAGE_W_MM - margin, PAGE_H_MM - 10.5, 8.5, true, "right");

    const filename = safeFilename(patient.name);
    const blob = doc.toBlob();
    return {
      doc: { save: name => triggerDownload(blob, name || filename) },
      blob,
      filename
    };
  }

  window.PWPdf = { buildHomePlanPDF };
})(window);
