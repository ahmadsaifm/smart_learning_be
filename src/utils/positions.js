const prisma = require("../prisma/client");

async function getActivePositions(actor) {
  if (!actor) return [];
  if (actor.role === "admin") return ["admin"];
  if (actor.role === "kepala_sekolah") return ["kepala_sekolah"];
  if (actor.role !== "teacher") return [];

  const activePeriod = await prisma.academicPeriod.findFirst({
    where: { isActive: true },
    select: { id: true },
  });

  if (!activePeriod) return [];

  const rows = await prisma.staffAssignment.findMany({
    where: { userId: actor.id, periodId: activePeriod.id },
    select: { position: true },
  });

  return [...new Set(rows.map((row) => row.position))].filter(
    (position) => position !== "kepala_sekolah",
  );
}

async function hasAnyPosition(actor, ...positions) {
  if (actor.role === "admin") return true;

  const active = await getActivePositions(actor);

  return positions.some((position) => active.includes(position));
}

async function isHomeroomOf(actor, classId) {
  if (actor.role === "admin") return true;
  if (actor.role !== "teacher") return false;

  const assignment = await prisma.staffAssignment.findFirst({
    where: {
      userId: actor.id,
      position: "wali_kelas",
      classId,
      period: { isActive: true },
    },
    select: { id: true },
  });

  return Boolean(assignment);
}

module.exports = { getActivePositions, hasAnyPosition, isHomeroomOf };
