const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { parseDate, monthRange, STATUSES } = require("../utils/attendance");
const { resolvePeriodId } = require("../utils/resolvePeriod");
const { isHomeroomOf } = require("../utils/positions");

const include = {
  student: {
    include: {
      user: true,
    },
  },
  period: true,
};

async function ensureClassAccess(actor, classId) {
  if (!classId) {
    throw new AppError(400, "classId wajib diisi");
  }

  const schoolClass = await prisma.schoolClass.findUnique({
    where: { id: classId },
    select: { id: true },
  });

  if (!schoolClass) {
    throw new AppError(404, "Kelas tidak ditemukan");
  }

  if (!(await isHomeroomOf(actor, classId))) {
    throw new AppError(
      403,
      "Hanya wali kelas atau admin yang dapat mengelola absensi kelas ini",
    );
  }
}

exports.findAll = async (actor, classId, date, month) => {
  await ensureClassAccess(actor, classId);

  const where = { classId };

  if (date) {
    where.date = parseDate(date);
  } else if (month) {
    where.date = monthRange(month);
  }

  return prisma.dailyAttendance.findMany({
    where,
    include,
    orderBy: { date: "desc" },
  });
};

exports.saveBulk = async (payload, actor) => {
  await ensureClassAccess(actor, payload.classId);

  const date = parseDate(payload.date);

  if (!Array.isArray(payload.records) || payload.records.length === 0) {
    throw new AppError(
      400,
      "records wajib berupa array dan tidak boleh kosong",
    );
  }

  for (const record of payload.records) {
    if (!record.studentId) {
      throw new AppError(400, "studentId wajib diisi untuk setiap record");
    }

    if (!STATUSES.includes(record.status)) {
      throw new AppError(400, `Status absensi tidak valid: ${record.status}`);
    }
  }

  const classStudents = await prisma.student.findMany({
    where: { classId: payload.classId },
    select: { id: true },
  });

  const allowedIds = new Set(classStudents.map((student) => student.id));

  if (payload.records.some((record) => !allowedIds.has(record.studentId))) {
    throw new AppError(400, "Ada siswa yang bukan anggota kelas ini");
  }

  const periodId = await resolvePeriodId();

  await prisma.$transaction(
    payload.records.map((record) =>
      prisma.dailyAttendance.upsert({
        where: {
          classId_studentId_date: {
            classId: payload.classId,
            studentId: record.studentId,
            date,
          },
        },

        update: {
          status: record.status,
          note: record.note ?? null,
          recordedById: actor.id,
        },

        create: {
          classId: payload.classId,
          studentId: record.studentId,
          date,
          status: record.status,
          note: record.note ?? null,
          periodId,
          recordedById: actor.id,
        },
      }),
    ),
  );

  return exports.findAll(actor, payload.classId, date.toISOString());
};
