const prisma = require("../prisma/client");
const bcrypt = require("bcrypt");
const AppError = require("../utils/appError");
const { validateEmail, validatePassword } = require("../utils/validation");

//////////////////////////////////////////////////////////
// CREATE USER
//////////////////////////////////////////////////////////

exports.create = async (payload) => {
  validateEmail(payload.email);
  validatePassword(payload.password);

  const hashedPassword = await bcrypt.hash(payload.password, 10);

  return prisma.$transaction(async (tx) => {
    //////////////////////////////////////////////////////
    // CREATE USER
    //////////////////////////////////////////////////////

    const user = await tx.user.create({
      data: {
        name: payload.name,
        email: payload.email,
        password: hashedPassword,
        role: payload.role,
      },
    });

    //////////////////////////////////////////////////////
    // CREATE TEACHER
    //////////////////////////////////////////////////////

    if (payload.role === "teacher") {
      await tx.teacher.create({
        data: {
          userId: user.id,
          nip: payload.nip,
          phone: payload.phone,
        },
      });
    }

    //////////////////////////////////////////////////////
    // CREATE STUDENT
    //////////////////////////////////////////////////////

    if (payload.role === "student") {
      await tx.student.create({
        data: {
          userId: user.id,
          classId: payload.classId,
          nisn: payload.nisn,
          phone: payload.phone,
        },
      });
    }

    //////////////////////////////////////////////////////
    // CREATE ADMIN
    //////////////////////////////////////////////////////

    if (payload.role === "admin") {
      await tx.admin.create({
        data: {
          userId: user.id,
        },
      });
    }

    //////////////////////////////////////////////////////
    // RETURN USER
    //////////////////////////////////////////////////////

    return tx.user.findUnique({
      where: {
        id: user.id,
      },

      select: {
        id: true,
        name: true,
        email: true,
        role: true,

        teacher: true,
        student: true,
        admin: true,
      },
    });
  });
};

//////////////////////////////////////////////////////////
// FIND ALL USERS
//////////////////////////////////////////////////////////

exports.findAll = async () => {
  return prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,

      teacher: true,
      admin: true,

      student: {
        include: {
          class: true,
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });
};

//////////////////////////////////////////////////////////
// FIND USER BY ID
//////////////////////////////////////////////////////////

exports.findById = async (id) => {
  const [user, activePeriod] = await Promise.all([
    prisma.user.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        name: true,
        email: true,
        role: true,

        teacher: true,
        admin: true,

        student: {
          include: {
            class: true,
          },
        },

        staffAssignments: {
          include: {
            period: true,
            class: true,
          },

          orderBy: {
            createdAt: "asc",
          },
        },
      },
    }),

    prisma.academicPeriod.findFirst({
      where: { isActive: true },
      select: { id: true },
    }),
  ]);

  if (!user) {
    return null;
  }

  const activeAssignments = (user.staffAssignments || []).filter(
    (assignment) => !activePeriod || assignment.periodId === activePeriod.id,
  );

  let positions = [...new Set(activeAssignments.map((item) => item.position))]
    .filter((position) => position !== "kepala_sekolah");

  if (user.role === "kepala_sekolah") {
    positions = ["kepala_sekolah"];
  } else if (user.role === "admin") {
    positions = ["admin"];
  }

  return {
    ...user,
    positions,
  };
};

//////////////////////////////////////////////////////////
// UPDATE USER
//////////////////////////////////////////////////////////

exports.update = async (id, payload) => {
  validateEmail(payload.email);

  return prisma.$transaction(async (tx) => {
    //////////////////////////////////////////////////////
    // GET USER
    //////////////////////////////////////////////////////

    const user = await tx.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new AppError(404, "User tidak ditemukan");
    }

    //////////////////////////////////////////////////////
    // UPDATE USER
    //////////////////////////////////////////////////////

    await tx.user.update({
      where: { id },

      data: {
        name: payload.name,
        email: payload.email,
      },
    });

    //////////////////////////////////////////////////////
    // UPDATE TEACHER
    //////////////////////////////////////////////////////

    if (user.role === "teacher") {
      await tx.teacher.update({
        where: {
          userId: id,
        },

        data: {
          nip: payload.nip,
          phone: payload.phone,
        },
      });
    }

    //////////////////////////////////////////////////////
    // UPDATE STUDENT
    //////////////////////////////////////////////////////

    if (user.role === "student") {
      await tx.student.update({
        where: {
          userId: id,
        },

        data: {
          nisn: payload.nisn,
          phone: payload.phone,
          classId: payload.classId,
        },
      });
    }

    //////////////////////////////////////////////////////
    // RETURN UPDATED USER
    //////////////////////////////////////////////////////

    return tx.user.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        name: true,
        email: true,
        role: true,

        teacher: true,
        admin: true,

        student: {
          include: {
            class: true,
          },
        },
      },
    });
  });
};

//////////////////////////////////////////////////////////
// DELETE USER
//////////////////////////////////////////////////////////

exports.remove = async (id) => {
  return prisma.$transaction(async (tx) => {
    //////////////////////////////////////////////////////
    // GET USER
    //////////////////////////////////////////////////////

    const user = await tx.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new AppError(404, "User tidak ditemukan");
    }

    //////////////////////////////////////////////////////
    // DELETE TEACHER PROFILE
    //////////////////////////////////////////////////////

    if (user.role === "teacher") {
      await tx.teacher.delete({
        where: {
          userId: id,
        },
      });
    }

    //////////////////////////////////////////////////////
    // DELETE STUDENT PROFILE
    //////////////////////////////////////////////////////

    if (user.role === "student") {
      await tx.student.delete({
        where: {
          userId: id,
        },
      });
    }

    //////////////////////////////////////////////////////
    // DELETE ADMIN PROFILE 
    //////////////////////////////////////////////////////

    if (user.role === "admin") {
      await tx.admin.delete({
        where: {
          userId: id,
        },
      });
    }

    //////////////////////////////////////////////////////
    // DELETE USER
    //////////////////////////////////////////////////////

    await tx.user.delete({
      where: {
        id,
      },
    });

    return {
      message: "User deleted successfully",
    };
  });
};
