require("dotenv").config();

const bcrypt = require("bcrypt");
const prisma = require("../src/prisma/client");
const approvalFlow = require("../src/services/approvalFlow");

const DEMO_PASSWORD = "Demo123!";

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

async function main() {
  const existing = await prisma.schoolClass.findUnique({
    where: { name: "X IPA 1 (Demo)" },
  });

  if (existing) {
    console.log("Data demo sudah ada, seed dilewati.");
    return;
  }

  const admin = await prisma.user.findUnique({
    where: { email: "admin@smartschool.local" },
  });

  if (!admin) {
    throw new Error("Admin belum ada. Jalankan npm run seed terlebih dahulu.");
  }

  const password = await bcrypt.hash(DEMO_PASSWORD, 10);

  const activePeriod = await prisma.academicPeriod.create({
    data: {
      name: "2026/2027 Ganjil (Demo)",
      startDate: new Date("2026-07-01"),
      endDate: new Date("2026-12-31"),
      isActive: true,
    },
  });

  await prisma.academicPeriod.create({
    data: {
      name: "2026/2027 Genap (Demo)",
      startDate: new Date("2027-01-02"),
      endDate: new Date("2027-06-30"),
      isActive: false,
    },
  });

  const classNames = ["X IPA 1 (Demo)", "XI IPA 1 (Demo)", "XI IPS 1 (Demo)"];
  const classes = {};

  for (const name of classNames) {
    classes[name] = await prisma.schoolClass.create({ data: { name } });
  }

  const subjectNames = [
    "Matematika (Demo)",
    "Fisika (Demo)",
    "Bahasa Indonesia (Demo)",
  ];
  const subjects = {};

  for (const name of subjectNames) {
    subjects[name] = await prisma.subject.create({ data: { name } });
  }

  async function createTeacher({ name, email, nip, phone }) {
    return prisma.user.create({
      data: {
        name,
        email,
        password,
        role: "teacher",
        teacher: { create: { nip, phone } },
      },
      include: { teacher: true },
    });
  }

  async function createStudent({ name, email, classId, nisn }) {
    return prisma.user.create({
      data: {
        name,
        email,
        password,
        role: "student",
        student: { create: { classId, nisn, phone: "081200000000" } },
      },
      include: { student: true },
    });
  }

  const budi = await createTeacher({
    name: "Budi Santoso",
    email: "guru.matematika@smartschool.local",
    nip: "198501012010011001",
    phone: "081211111111",
  });

  const siti = await createTeacher({
    name: "Siti Aminah",
    email: "guru.fisika@smartschool.local",
    nip: "198703152012022002",
    phone: "081222222222",
  });

  const ahmad = await createTeacher({
    name: "Ahmad Fauzi",
    email: "guru.bahasa@smartschool.local",
    nip: "199001202015031003",
    phone: "081233333333",
  });

  await prisma.user.create({
    data: {
      name: "Drs. Hendra Wijaya",
      email: "kepala.sekolah@smartschool.local",
      password,
      role: "kepala_sekolah",
    },
  });

  const andi = await createStudent({
    name: "Andi Pratama",
    email: "siswa1@smartschool.local",
    classId: classes["X IPA 1 (Demo)"].id,
    nisn: "0012345671",
  });

  const bunga = await createStudent({
    name: "Bunga Lestari",
    email: "siswa2@smartschool.local",
    classId: classes["X IPA 1 (Demo)"].id,
    nisn: "0012345672",
  });

  const citra = await createStudent({
    name: "Citra Dewi",
    email: "siswa3@smartschool.local",
    classId: classes["X IPA 1 (Demo)"].id,
    nisn: "0012345673",
  });

  const dimas = await createStudent({
    name: "Dimas Saputra",
    email: "siswa4@smartschool.local",
    classId: classes["XI IPA 1 (Demo)"].id,
    nisn: "0012345674",
  });

  const eka = await createStudent({
    name: "Eka Wulandari",
    email: "siswa5@smartschool.local",
    classId: classes["XI IPA 1 (Demo)"].id,
    nisn: "0012345675",
  });

  const fajar = await createStudent({
    name: "Fajar Nugroho",
    email: "siswa6@smartschool.local",
    classId: classes["XI IPS 1 (Demo)"].id,
    nisn: "0012345676",
  });

  const teachingMathX = await prisma.teaching.create({
    data: {
      teacherId: budi.teacher.id,
      subjectId: subjects["Matematika (Demo)"].id,
      classId: classes["X IPA 1 (Demo)"].id,
    },
  });

  const teachingMathXI = await prisma.teaching.create({
    data: {
      teacherId: budi.teacher.id,
      subjectId: subjects["Matematika (Demo)"].id,
      classId: classes["XI IPA 1 (Demo)"].id,
    },
  });

  const teachingPhysX = await prisma.teaching.create({
    data: {
      teacherId: siti.teacher.id,
      subjectId: subjects["Fisika (Demo)"].id,
      classId: classes["X IPA 1 (Demo)"].id,
    },
  });

  const teachingIndoXI = await prisma.teaching.create({
    data: {
      teacherId: ahmad.teacher.id,
      subjectId: subjects["Bahasa Indonesia (Demo)"].id,
      classId: classes["XI IPS 1 (Demo)"].id,
    },
  });

  await prisma.material.createMany({
    data: [
      {
        teachingId: teachingMathX.id,
        title: "Modul Persamaan Linear",
        description: "Ringkasan materi dan contoh soal persamaan linear satu variabel.",
        fileUrl: "https://example.com/materi/persamaan-linear.pdf",
      },
      {
        teachingId: teachingMathX.id,
        title: "Video Pembelajaran Aljabar",
        description: "Rekaman penjelasan operasi aljabar dasar.",
        fileUrl: "https://example.com/materi/aljabar.mp4",
      },
      {
        teachingId: teachingMathXI.id,
        title: "Modul Fungsi Kuadrat",
        description: "Grafik dan sifat fungsi kuadrat.",
        fileUrl: "https://example.com/materi/fungsi-kuadrat.pdf",
      },
      {
        teachingId: teachingPhysX.id,
        title: "Modul Hukum Newton",
        description: "Hukum gerak Newton beserta contoh penerapan.",
        fileUrl: "https://example.com/materi/hukum-newton.pdf",
      },
      {
        teachingId: teachingIndoXI.id,
        title: "Modul Teks Eksposisi",
        description: "Struktur dan kaidah kebahasaan teks eksposisi.",
        fileUrl: "https://example.com/materi/teks-eksposisi.pdf",
      },
    ],
  });

  const assignmentMathX = await prisma.assignment.create({
    data: {
      teachingId: teachingMathX.id,
      periodId: activePeriod.id,
      title: "Latihan Persamaan Linear",
      description: "Kerjakan soal 1-10 pada modul, kumpulkan dalam bentuk PDF.",
      fileUrl: "https://example.com/tugas/persamaan-linear.pdf",
      deadline: daysFromNow(-2),
    },
  });

  const assignmentMathXNext = await prisma.assignment.create({
    data: {
      teachingId: teachingMathX.id,
      periodId: activePeriod.id,
      title: "Kuis Aljabar",
      description: "Kuis singkat operasi aljabar.",
      deadline: daysFromNow(5),
    },
  });

  const assignmentMathXI = await prisma.assignment.create({
    data: {
      teachingId: teachingMathXI.id,
      periodId: activePeriod.id,
      title: "Tugas Fungsi Kuadrat",
      description: "Gambarkan grafik dan tentukan titik puncak.",
      deadline: daysFromNow(-1),
    },
  });

  const assignmentPhysX = await prisma.assignment.create({
    data: {
      teachingId: teachingPhysX.id,
      periodId: activePeriod.id,
      title: "Laporan Praktikum Hukum Newton",
      description: "Tulis laporan hasil praktikum sesuai format.",
      deadline: daysFromNow(3),
    },
  });

  await prisma.submission.createMany({
    data: [
      {
        assignmentId: assignmentMathX.id,
        studentId: andi.student.id,
        fileUrl: "https://example.com/jawaban/andi-persamaan.pdf",
        score: 88,
      },
      {
        assignmentId: assignmentMathX.id,
        studentId: bunga.student.id,
        fileUrl: "https://example.com/jawaban/bunga-persamaan.pdf",
        score: 92,
      },
      {
        assignmentId: assignmentMathX.id,
        studentId: citra.student.id,
        fileUrl: "https://example.com/jawaban/citra-persamaan.pdf",
      },
      {
        assignmentId: assignmentMathXI.id,
        studentId: dimas.student.id,
        fileUrl: "https://example.com/jawaban/dimas-kuadrat.pdf",
        score: 80,
      },
      {
        assignmentId: assignmentMathXI.id,
        studentId: eka.student.id,
        fileUrl: "https://example.com/jawaban/eka-kuadrat.pdf",
      },
    ],
  });

  await prisma.attendance.createMany({
    data: [
      {
        teachingId: teachingMathX.id,
        periodId: activePeriod.id,
        studentId: andi.student.id,
        date: daysFromNow(-1),
        status: "present",
      },
      {
        teachingId: teachingMathX.id,
        periodId: activePeriod.id,
        studentId: bunga.student.id,
        date: daysFromNow(-1),
        status: "late",
        note: "Terlambat 10 menit",
      },
      {
        teachingId: teachingMathX.id,
        periodId: activePeriod.id,
        studentId: citra.student.id,
        date: daysFromNow(-1),
        status: "excused",
        note: "Izin acara keluarga",
      },
      {
        teachingId: teachingMathXI.id,
        periodId: activePeriod.id,
        studentId: dimas.student.id,
        date: daysFromNow(-1),
        status: "present",
      },
      {
        teachingId: teachingMathXI.id,
        periodId: activePeriod.id,
        studentId: eka.student.id,
        date: daysFromNow(-1),
        status: "absent",
        note: "Tanpa keterangan",
      },
      {
        teachingId: teachingPhysX.id,
        periodId: activePeriod.id,
        studentId: andi.student.id,
        date: daysFromNow(-1),
        status: "present",
      },
    ],
  });

  await prisma.teachingJournal.createMany({
    data: [
      {
        teachingId: teachingMathX.id,
        periodId: activePeriod.id,
        date: daysFromNow(-3),
        topic: "Pengenalan persamaan linear",
        activity: "Penjelasan konsep dan latihan terbimbing",
        note: "Siswa aktif bertanya",
      },
      {
        teachingId: teachingMathX.id,
        periodId: activePeriod.id,
        date: daysFromNow(-1),
        topic: "Latihan soal persamaan linear",
        activity: "Kerja kelompok mengerjakan soal",
        note: "Perlu pendampingan untuk 3 siswa",
      },
      {
        teachingId: teachingPhysX.id,
        periodId: activePeriod.id,
        date: daysFromNow(-2),
        topic: "Hukum Newton",
        activity: "Demonstrasi dan diskusi",
        note: "Alat peraga lengkap",
      },
      {
        teachingId: teachingIndoXI.id,
        periodId: activePeriod.id,
        date: daysFromNow(-1),
        topic: "Struktur teks eksposisi",
        activity: "Menganalisis contoh teks",
        note: "Tugas menulis dikumpulkan pekan depan",
      },
    ],
  });

  await prisma.supervision.createMany({
    data: [
      {
        supervisorId: admin.id,
        targetUserId: budi.id,
        periodId: activePeriod.id,
        title: "Supervisi administrasi pembelajaran",
        date: daysFromNow(-4),
        findings: "RPP dan daftar hadir lengkap, media pembelajaran variatif.",
        followUp: "Pertahankan dan bagikan praktik baik ke guru lain.",
        status: "done",
      },
      {
        supervisorId: admin.id,
        targetUserId: siti.id,
        periodId: activePeriod.id,
        title: "Supervisi pelaksanaan praktikum",
        date: daysFromNow(-2),
        findings: "Persiapan alat baik, namun lembar kerja siswa belum lengkap.",
        followUp: "Lengkapi LKS sebelum praktikum berikutnya.",
        status: "in_progress",
      },
      {
        supervisorId: budi.id,
        targetUserId: andi.id,
        periodId: activePeriod.id,
        title: "Pembinaan kedisiplinan belajar",
        date: daysFromNow(-1),
        findings: "Beberapa tugas dikumpulkan mendekati deadline.",
        followUp: "Buat jadwal belajar mandiri dan pantau setiap pekan.",
        status: "submitted",
      },
    ],
  });

  await prisma.staffAssignment.create({
    data: {
      userId: siti.id,
      position: "kurikulum",
      periodId: activePeriod.id,
    },
  });

  await prisma.schedule.createMany({
    data: [
      {
        teachingId: teachingMathX.id,
        periodId: activePeriod.id,
        dayOfWeek: 1,
        startTime: "07:30",
        endTime: "09:00",
        room: "Ruang X IPA 1",
      },
      {
        teachingId: teachingMathX.id,
        periodId: activePeriod.id,
        dayOfWeek: 3,
        startTime: "07:30",
        endTime: "09:00",
        room: "Ruang X IPA 1",
      },
      {
        teachingId: teachingPhysX.id,
        periodId: activePeriod.id,
        dayOfWeek: 2,
        startTime: "09:15",
        endTime: "10:45",
        room: "Lab Fisika",
      },
      {
        teachingId: teachingMathXI.id,
        periodId: activePeriod.id,
        dayOfWeek: 4,
        startTime: "07:30",
        endTime: "09:00",
        room: "Ruang XI IPA 1",
      },
      {
        teachingId: teachingIndoXI.id,
        periodId: activePeriod.id,
        dayOfWeek: 5,
        startTime: "09:15",
        endTime: "10:45",
        room: "Ruang XI IPS 1",
      },
    ],
  });

  await prisma.teachingDocument.createMany({
    data: [
      {
        teachingId: teachingMathX.id,
        periodId: activePeriod.id,
        title: "RPP Persamaan Linear",
        type: "rpp",
        fileUrl: "https://example.com/dokumen/rpp-persamaan-linear.pdf",
        status: "approved",
      },
      {
        teachingId: teachingMathX.id,
        periodId: activePeriod.id,
        title: "Modul Ajar Aljabar",
        type: "modul",
        fileUrl: "https://example.com/dokumen/modul-aljabar.pdf",
        status: "submitted",
      },
      {
        teachingId: teachingPhysX.id,
        periodId: activePeriod.id,
        title: "RPP Hukum Newton",
        type: "rpp",
        fileUrl: "https://example.com/dokumen/rpp-hukum-newton.pdf",
        status: "submitted",
      },
    ],
  });

  await prisma.staffAssignment.createMany({
    data: [
      {
        userId: budi.id,
        position: "sarpras",
        periodId: activePeriod.id,
      },
      {
        userId: budi.id,
        position: "bp_bk",
        periodId: activePeriod.id,
      },
      {
        userId: budi.id,
        position: "kesiswaan",
        periodId: activePeriod.id,
      },
      {
        userId: siti.id,
        position: "wali_kelas",
        classId: classes["XI IPS 1 (Demo)"].id,
        periodId: activePeriod.id,
      },
      {
        userId: ahmad.id,
        position: "guru",
        periodId: activePeriod.id,
      },
      {
        userId: siti.id,
        position: "kepala_program",
        periodId: activePeriod.id,
      },
    ],
  });

  await prisma.inventoryItem.createMany({
    data: [
      {
        code: "INV-001",
        name: "Proyektor Epson",
        category: "Elektronik",
        locationType: "school",
        quantity: 2,
        condition: "good",
        acquiredAt: new Date("2024-07-10"),
        note: "Disimpan di ruang rapat",
      },
      {
        code: "INV-002",
        name: "Papan Tulis",
        category: "Furnitur",
        locationType: "class",
        classId: classes["X IPA 1 (Demo)"].id,
        quantity: 1,
        condition: "good",
        acquiredAt: new Date("2024-07-15"),
      },
      {
        code: "INV-003",
        name: "Komputer Praktik",
        category: "Elektronik",
        locationType: "school",
        quantity: 10,
        condition: "good",
        acquiredAt: new Date("2025-01-20"),
        note: "Lab Komputer",
      },
      {
        code: "INV-004",
        name: "Kursi Siswa",
        category: "Furnitur",
        locationType: "class",
        classId: classes["X IPA 1 (Demo)"].id,
        quantity: 30,
        condition: "minor_damage",
        acquiredAt: new Date("2024-07-15"),
        note: "5 kursi perlu dirapikan",
      },
      {
        code: "INV-005",
        name: "Meja Guru",
        category: "Furnitur",
        locationType: "school",
        quantity: 2,
        condition: "broken",
        acquiredAt: new Date("2022-07-01"),
        note: "Perlu perbaikan",
      },
    ],
  });

  await prisma.procurementRequest.createMany({
    data: [
      {
        requestedById: budi.id,
        periodId: activePeriod.id,
        title: "Pengadaan 10 Laptop Praktik",
        description: "Penambahan perangkat untuk lab komputer.",
        estimatedCost: 85000000,
        status: "submitted",
      },
      {
        requestedById: budi.id,
        periodId: activePeriod.id,
        title: "Perbaikan Atap Laboratorium",
        description: "Atap bocor di sisi barat ruang laboratorium.",
        estimatedCost: 7500000,
        status: "draft",
      },
    ],
  });

  const submittedDocs = await prisma.teachingDocument.findMany({
    where: { status: "submitted" },
    include: { teaching: { include: { teacher: true } } },
  });

  for (const doc of submittedDocs) {
    await approvalFlow.createRequest(prisma, {
      requesterId: doc.teaching.teacher.userId,
      type: "teaching_document",
      title: `Dokumen pembelajaran: ${doc.title}`,
      description: doc.type,
      refModel: "TeachingDocument",
      refId: doc.id,
      periodId: activePeriod.id,
    });
  }

  const submittedProcurement = await prisma.procurementRequest.findFirst({
    where: { status: "submitted" },
  });

  if (submittedProcurement) {
    await approvalFlow.createRequest(prisma, {
      requesterId: budi.id,
      type: "procurement",
      title: `Pengadaan: ${submittedProcurement.title}`,
      description: submittedProcurement.description,
      refModel: "ProcurementRequest",
      refId: submittedProcurement.id,
      periodId: activePeriod.id,
    });
  }

  await approvalFlow.createRequest(prisma, {
    requesterId: siti.id,
    type: "class_activity",
    title: "Studi lapangan kelas XI IPS 1",
    description: "Kunjungan industri untuk mata pelajaran terkait.",
    periodId: activePeriod.id,
  });

  const summary = {
    periods: await prisma.academicPeriod.count(),
    classes: await prisma.schoolClass.count(),
    subjects: await prisma.subject.count(),
    teachers: await prisma.teacher.count(),
    students: await prisma.student.count(),
    teachings: await prisma.teaching.count(),
    materials: await prisma.material.count(),
    assignments: await prisma.assignment.count(),
    submissions: await prisma.submission.count(),
    attendances: await prisma.attendance.count(),
    journals: await prisma.teachingJournal.count(),
    supervisions: await prisma.supervision.count(),
    schedules: await prisma.schedule.count(),
    teachingDocuments: await prisma.teachingDocument.count(),
    inventoryItems: await prisma.inventoryItem.count(),
    procurementRequests: await prisma.procurementRequest.count(),
    approvalRequests: await prisma.approvalRequest.count(),
    notifications: await prisma.notification.count(),
  };

  console.log("Seed demo selesai.");
  console.log(summary);
  console.log(`Password semua akun demo: ${DEMO_PASSWORD}`);
  console.log("Kepala sekolah: kepala.sekolah@smartschool.local");
  console.log("Guru: guru.matematika@smartschool.local, guru.fisika@smartschool.local, guru.bahasa@smartschool.local");
  console.log("Siswa: siswa1..siswa6@smartschool.local");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
