const ExcelJS = require("exceljs");
const reportService = require("../services/report.service");
const AppError = require("../utils/appError");

function parseFilters(query) {
  return {
    classId: query.classId,
    subjectId: query.subjectId,
    teachingId: query.teachingId,
    periodId: query.periodId,
  };
}

function ensureFormat(format) {
  if (format && !["csv", "xlsx"].includes(format)) {
    throw new AppError(400, "Format laporan harus csv atau xlsx");
  }
}

function dateOnly(value) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

async function sendExport(res, { filename, sheetName, rows, format }) {
  if (format === "csv") {
    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}.csv"`,
    );
    return res.send(csv);
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);
  sheet.addRows(rows);

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename}.xlsx"`,
  );

  await workbook.xlsx.write(res);
  res.end();
}

exports.grades = async (req, res) => {
  const format = req.query.format;
  ensureFormat(format);

  const data = await reportService.grades(req.user, parseFilters(req.query));

  if (!format) {
    return res.json({ success: true, data });
  }

  const rows = [
    [
      "Nama",
      "NISN",
      ...data.assignments.map((assignment) => assignment.title),
      "Rata-rata",
      "Dikumpulkan",
    ],

    ...data.students.map((student) => [
      student.name,
      student.nisn || "",
      ...data.assignments.map((assignment) => {
        const entry = student.scores[assignment.id];
        if (!entry?.submitted) return "Belum";
        return entry.score ?? "Belum dinilai";
      }),
      student.average ?? "",
      student.submittedCount,
    ]),
  ];

  return sendExport(res, {
    filename: `rekap-nilai-${dateOnly(new Date())}`,
    sheetName: "Rekap Nilai",
    rows,
    format,
  });
};

exports.attendance = async (req, res) => {
  const format = req.query.format;
  ensureFormat(format);

  const data = await reportService.attendance(
    req.user,
    parseFilters(req.query),
  );

  if (!format) {
    return res.json({ success: true, data });
  }

  const rows = [
    [
      "Nama",
      "NISN",
      "Hadir",
      "Terlambat",
      "Izin",
      "Alpa",
      "Total",
      "Persentase Hadir",
    ],

    ...data.students.map((student) => [
      student.name,
      student.nisn || "",
      student.present,
      student.late,
      student.excused,
      student.absent,
      student.total,
      `${student.percentage}%`,
    ]),
  ];

  return sendExport(res, {
    filename: `rekap-kehadiran-${dateOnly(new Date())}`,
    sheetName: "Rekap Kehadiran",
    rows,
    format,
  });
};

exports.journals = async (req, res) => {
  const format = req.query.format;
  ensureFormat(format);

  const journals = await reportService.journals(
    req.user,
    parseFilters(req.query),
  );

  if (!format) {
    return res.json({ success: true, data: journals });
  }

  const rows = [
    ["Tanggal", "Mata Pelajaran", "Kelas", "Guru", "Topik", "Kegiatan", "Catatan"],

    ...journals.map((journal) => [
      dateOnly(journal.date),
      journal.teaching?.subject?.name || "",
      journal.teaching?.class?.name || "",
      journal.teaching?.teacher?.user?.name || "",
      journal.topic,
      journal.activity || "",
      journal.note || "",
    ]),
  ];

  return sendExport(res, {
    filename: `laporan-jurnal-${dateOnly(new Date())}`,
    sheetName: "Jurnal Mengajar",
    rows,
    format,
  });
};
