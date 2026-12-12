export const navigation = [
  {
    label: "Dashboard",
    icon: "dashboard",
    path: "/dashboard",
    requiresAuth: true,
    allowedRoles: ["student", "subject_teacher", "homeroom_teacher"],
  },
  {
    label: "Akademik",
    icon: "academic",
    children: [
      { label: "Profil Siswa", icon: "account", path: "/profile", requiresAuth: true, allowedRoles: ["student"] },
      { label: "Profil Guru", icon: "account", path: "/profile", requiresAuth: true, allowedRoles: ["subject_teacher"] },
      { label: "Jadwal Pelajaran", icon: "schedule", path: "/schedule", requiresAuth: true, allowedRoles: ["student", "subject_teacher"] },
      { label: "Kehadiran Saya", icon: "attendance", path: "/attendance", requiresAuth: true, allowedRoles: ["student"] },
      { label: "Sesi Kehadiran", icon: "attendance", path: "/teaching-attendance", requiresAuth: true, allowedRoles: ["subject_teacher"] },
      { label: "Tugas Pembelajaran", icon: "assignment", path: "/assignments", requiresAuth: true, allowedRoles: ["student", "subject_teacher"] },
      { label: "Nilai Akademik", icon: "grades", path: "/grades", requiresAuth: true, allowedRoles: ["student", "subject_teacher"] },
      { label: "Rapor Akademik", icon: "report", path: "/report-cards", requiresAuth: true, allowedRoles: ["student", "subject_teacher"] },
    ],
  },
  {
    label: "Keuangan",
    icon: "finance",
    children: [
      { label: "Tagihan Sekolah", icon: "bill", path: "/finance/bills", requiresAuth: true, allowedRoles: ["student"] },
      { label: "Riwayat Pembayaran", icon: "payment", path: "/finance/payments", requiresAuth: true, allowedRoles: ["student"] },
    ],
  },
  {
    label: "Koperasi",
    icon: "cooperative",
    children: [
      { label: "Katalog Koperasi", icon: "cooperative", path: "/cooperative", requiresAuth: true, allowedRoles: ["student"] },
      { label: "Pesanan Koperasi", icon: "bill", path: "/cooperative/orders", requiresAuth: true, allowedRoles: ["student"] },
    ],
  },
  {
    label: "Wali Kelas",
    icon: "homeroom",
    children: [
      { label: "Profil Wali Kelas", icon: "account", path: "/profile", requiresAuth: true, allowedRoles: ["homeroom_teacher"] },
      { label: "Dashboard Kelas", icon: "dashboard", path: "/homeroom", requiresAuth: true, allowedRoles: ["homeroom_teacher"] },
      { label: "Data Siswa", icon: "students", path: "/homeroom/students", requiresAuth: true, allowedRoles: ["homeroom_teacher"] },
      { label: "Absensi Kelas", icon: "attendance", path: "/homeroom/attendance", requiresAuth: true, allowedRoles: ["homeroom_teacher"] },
      { label: "Monitoring Nilai", icon: "grades", path: "/homeroom/grades", requiresAuth: true, allowedRoles: ["homeroom_teacher"] },
      { label: "Rapor Kelas", icon: "report", path: "/homeroom/reports", requiresAuth: true, allowedRoles: ["homeroom_teacher"] },
    ],
  },
];
