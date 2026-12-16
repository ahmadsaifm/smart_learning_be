require("dotenv").config();

const bcrypt = require("bcrypt");
const prisma = require("../src/prisma/client");

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL dan ADMIN_PASSWORD wajib diisi di .env");
  }

  const existingAdmin = await prisma.user.findUnique({
    where: { email },
  });

  if (existingAdmin) {
    console.log(`Admin ${email} sudah ada, seed dilewati`);
    return;
  }

  await prisma.user.create({
    data: {
      name: process.env.ADMIN_NAME || "Administrator",
      email,
      password: await bcrypt.hash(password, 10),
      role: "admin",

      admin: {
        create: {},
      },
    },
  });

  console.log(`Admin ${email} berhasil dibuat`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
