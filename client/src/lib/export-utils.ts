import type { Dentist, Clinic, Evaluation, Skill } from "@shared/schema";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
// @ts-ignore
import autoTable from "jspdf-autotable";

export function generateStaffListExcel(
  dentists: Dentist[],
  clinics: Clinic[],
  evaluations: Evaluation[],
  skills: Skill[],
) {
  const clinicMap = new Map(clinics.map(c => [c.id, c]));
  const evalMap = new Map<number, Evaluation>();
  evaluations.forEach(e => {
    const existing = evalMap.get(e.dentistId);
    if (!existing || (e.evaluationDate && existing.evaluationDate && e.evaluationDate > existing.evaluationDate)) {
      evalMap.set(e.dentistId, e);
    }
  });

  const skillCategories = ["CR", "根管治療", "抜歯", "インプラント", "矯正", "審美", "小児", "歯周外科", "義歯", "予防"];
  const skillMap = new Map<string, number>();
  skills.filter(s => s.category === "スキル").forEach(s => {
    skillMap.set(`${s.dentistId}-${s.name}`, s.level ?? 0);
  });

  const headers = [
    "社員番号", "姓", "名", "姓カナ", "名カナ", "役職", "雇用形態",
    "拠点", "専門分野", "入職日", "評価ランク", "総合スコア",
    ...skillCategories,
  ];

  const rows = dentists.map(d => {
    const clinic = clinicMap.get(d.clinicId ?? 0);
    const ev = evalMap.get(d.id);
    return [
      d.employeeId,
      d.lastName,
      d.firstName,
      d.lastNameKana ?? "",
      d.firstNameKana ?? "",
      d.position ?? "",
      d.employmentType ?? "",
      clinic?.name?.replace("さくら歯科 ", "") ?? "",
      (d.specialties ?? []).join(", "),
      d.hireDate ?? "",
      ev?.overallRank ?? "未評価",
      ev?.overallScore ?? "",
      ...skillCategories.map(cat => skillMap.get(`${d.id}-${cat}`) ?? ""),
    ];
  });

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "スタッフ一覧");

  // Auto-size columns
  const colWidths = headers.map((h, i) => {
    const maxLen = Math.max(h.length, ...rows.map(r => String(r[i]).length));
    return { wch: Math.min(maxLen + 2, 30) };
  });
  ws["!cols"] = colWidths;

  XLSX.writeFile(wb, "スタッフ一覧.xlsx");
}

export function exportShuffleFaceExcel(
  matrix: { rowLabel: string; colLabel: string; dentists: { name: string; position: string }[] }[],
  rowLabels: string[],
  colLabels: string[],
) {
  const headers = ["", ...colLabels];
  const rows: string[][] = [];
  rowLabels.forEach(rowLabel => {
    const row = [rowLabel];
    colLabels.forEach(colLabel => {
      const cell = matrix.find(m => m.rowLabel === rowLabel && m.colLabel === colLabel);
      const names = cell?.dentists.map(d => d.name).join(", ") ?? "";
      row.push(names);
    });
    rows.push(row);
  });

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "シャッフルフェイス");
  XLSX.writeFile(wb, "シャッフルフェイス.xlsx");
}

export function generateStaffCardPDF(
  dentist: Dentist,
  clinic: Clinic | undefined,
  evaluation: Evaluation | undefined,
  dentistSkills: Skill[],
) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // Use built-in font - Japanese characters rendered via html2canvas approach
  doc.setFontSize(18);
  doc.text("Staff Card", 105, 20, { align: "center" });

  // Photo placeholder
  doc.setFillColor(200, 200, 200);
  doc.rect(20, 30, 40, 40, "F");
  doc.setFontSize(10);
  doc.text("Photo", 40, 52, { align: "center" });

  // Basic info
  doc.setFontSize(14);
  const nameText = `${dentist.lastName} ${dentist.firstName}`;
  doc.text(nameText, 70, 40);

  doc.setFontSize(10);
  const infoLines = [
    `ID: ${dentist.employeeId}`,
    `Position: ${dentist.position ?? ""}`,
    `Type: ${dentist.employmentType ?? ""}`,
    `Clinic: ${clinic?.name?.replace("sakura ", "") ?? ""}`,
    `Hire: ${dentist.hireDate ?? ""}`,
    `Specialties: ${(dentist.specialties ?? []).join(", ")}`,
  ];
  infoLines.forEach((line, i) => {
    doc.text(line, 70, 48 + i * 6);
  });

  // Skills table
  const skillRows = dentistSkills
    .filter(s => s.category === "スキル")
    .map(s => [s.name, String(s.level ?? 0), "★".repeat(s.level ?? 0)]);

  if (skillRows.length > 0) {
    doc.setFontSize(12);
    doc.text("Skills", 20, 85);
    autoTable(doc, {
      startY: 90,
      head: [["Skill", "Level", "Rating"]],
      body: skillRows,
      theme: "grid",
      styles: { fontSize: 9 },
      margin: { left: 20 },
    });
  }

  // Evaluation
  if (evaluation) {
    const evalY = (doc as any).lastAutoTable?.finalY + 10 || 160;
    doc.setFontSize(12);
    doc.text("Evaluation", 20, evalY);
    autoTable(doc, {
      startY: evalY + 5,
      head: [["Category", "Score"]],
      body: [
        ["Technical", String(evaluation.technicalScore ?? "")],
        ["Patient Care", String(evaluation.patientCareScore ?? "")],
        ["Teamwork", String(evaluation.teamworkScore ?? "")],
        ["Leadership", String(evaluation.leadershipScore ?? "")],
        ["Growth", String(evaluation.growthScore ?? "")],
        ["Overall", `${evaluation.overallScore ?? ""} (${evaluation.overallRank ?? ""})`],
      ],
      theme: "grid",
      styles: { fontSize: 9 },
      margin: { left: 20 },
    });
  }

  doc.save(`staff_card_${dentist.employeeId}.pdf`);
}

export function generateEvaluationSheetPDF(
  dentist: Dentist,
  evaluation: Evaluation,
) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  doc.setFontSize(16);
  doc.text("Evaluation Sheet", 105, 20, { align: "center" });

  doc.setFontSize(12);
  doc.text(`${dentist.lastName} ${dentist.firstName} (${dentist.employeeId})`, 20, 35);
  doc.setFontSize(10);
  doc.text(`Period: ${evaluation.period}`, 20, 42);
  doc.text(`Evaluator: ${evaluation.evaluatorName ?? ""}`, 20, 48);
  doc.text(`Date: ${evaluation.evaluationDate ?? ""}`, 20, 54);

  autoTable(doc, {
    startY: 62,
    head: [["Category", "Score (1-5)"]],
    body: [
      ["Technical Score", String(evaluation.technicalScore ?? "")],
      ["Patient Care Score", String(evaluation.patientCareScore ?? "")],
      ["Teamwork Score", String(evaluation.teamworkScore ?? "")],
      ["Leadership Score", String(evaluation.leadershipScore ?? "")],
      ["Growth Score", String(evaluation.growthScore ?? "")],
    ],
    theme: "grid",
    styles: { fontSize: 10 },
    margin: { left: 20, right: 20 },
  });

  const y2 = (doc as any).lastAutoTable?.finalY + 10 || 120;

  doc.setFontSize(12);
  doc.text(`Overall: ${evaluation.overallScore ?? ""} / Rank: ${evaluation.overallRank ?? ""}`, 20, y2);

  const textSections = [
    { label: "Strengths", text: evaluation.strengths ?? "" },
    { label: "Areas for Improvement", text: evaluation.improvements ?? "" },
    { label: "Goals", text: evaluation.goals ?? "" },
  ];

  let yPos = y2 + 10;
  textSections.forEach(({ label, text }) => {
    doc.setFontSize(11);
    doc.text(label, 20, yPos);
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(text, 170);
    doc.text(lines, 20, yPos + 6);
    yPos += 6 + lines.length * 5 + 5;
  });

  doc.save(`evaluation_${dentist.employeeId}_${evaluation.period}.pdf`);
}

export function exportToCSV(dentists: Dentist[], clinics: Clinic[]): string {
  const clinicMap = new Map(clinics.map(c => [c.id, c]));
  const headers = ["社員番号", "姓", "名", "姓カナ", "名カナ", "役職", "雇用形態", "拠点", "専門分野", "入職日"];
  const rows = dentists.map(d => [
    d.employeeId,
    d.lastName,
    d.firstName,
    d.lastNameKana ?? "",
    d.firstNameKana ?? "",
    d.position ?? "",
    d.employmentType ?? "",
    clinicMap.get(d.clinicId ?? 0)?.name ?? "",
    (d.specialties ?? []).join(";"),
    d.hireDate ?? "",
  ]);

  const csvContent = [headers, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "スタッフ一覧.csv";
  link.click();
  URL.revokeObjectURL(url);

  return csvContent;
}
