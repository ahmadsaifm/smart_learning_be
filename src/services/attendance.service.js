const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { ensureTeachingAccess } = require("../utils/teachingAccess");
const { STATUSES, parseDate, monthRange } = require("../utils/attendance");
const { resolvePeriodId } = require("../utils/resolvePeriod");

exports.findAll = async (teachingId, date, month) => {
  if (!teachingId) {
    throw new AppError(400, "teachingId wajib diisi");
  }

  const where = { teachingId };

  if (date) {
    where.date = parseDate(date);
  } else if (month) {
    where.date = monthRange(month);
  }

  return prisma.attendance.findMany({
    where,

    include: {
      student: {
        include: {
          user: true,
        },
      },

      period: true,
    },

    orderBy: {
      date: "desc",
    },
  });
};

exports.saveBulk = async (payload, actor) => {
  const teaching = await ensureTeachingAccess(payload.teachingId, actor);
  const date = parseDate(payload.date);
  const periodId = await resolvePeriodId();

  if (!Array.isArray(payload.records) || payload.records.length === 0) {
    throw new AppError(400, "records wajib berupa array dan tidak boleh kosong");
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
    where: {
      classId: teaching.classId,
    },

    select: {
      id: true,
    },
  });

  const allowedIds = new Set(classStudents.map((student) => student.id));

  if (payload.records.some((record) => !allowedIds.has(record.studentId))) {
    throw new AppError(400, "Ada siswa yang bukan anggota kelas pengajaran ini");
  }

  await prisma.$transaction(
    payload.records.map((record) =>
      prisma.attendance.upsert({
        where: {
          teachingId_studentId_date: {
            teachingId: payload.teachingId,
            studentId: record.studentId,
            date,
          },
        },

        update: {
          status: record.status,
          note: record.note ?? null,
        },

        create: {
          teachingId: payload.teachingId,
          periodId,
          studentId: record.studentId,
          date,
          status: record.status,
          note: record.note ?? null,
        },
      }),
    ),
  );

  return exports.findAll(payload.teachingId, date.toISOString());
};

exports.findMine = async (userId) => {
  const student = await prisma.student.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!student) return [];

  return prisma.attendance.findMany({
    where: { studentId: student.id },

    include: {
      teaching: {
        include: {
          subject: true,
          class: true,
        },
      },

      period: true,
    },

    orderBy: {
      date: "desc",
    },
  });
};
