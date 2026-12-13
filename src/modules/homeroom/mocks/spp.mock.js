// DATA CONTOH SEMENTARA untuk halaman SPP wali kelas.
// Dipakai hanya bila variabel lingkungan VITE_HOMEROOM_SPP_MOCK=true (lihat .env.local).
// Bentuknya mengikuti kontrak /spp/homeroom-summary, /spp/homeroom-bills, dan /spp/bills/{id}.
// Hapus file ini dan pemakaiannya di homeroom.service.js setelah endpoint Odoo terhubung ke kelas wali kelas.

const RAW_BILLS = [
  { id: 9004, student_id: 9101, student_name: "TEST HTTP Integrated Student 1", enrollment_id: 9201, period_year: 2026, period_month: 10, due_date: "2026-10-10", original_amount: 150000, discount_amount: 0, total_amount: 150000, paid_amount: 150000, balance_amount: 0, payment_status: "paid", overdue: false },
  { id: 9005, student_id: 9102, student_name: "TEST HTTP Integrated Student 2", enrollment_id: 9202, period_year: 2026, period_month: 11, due_date: "2026-11-10", original_amount: 150000, discount_amount: 0, total_amount: 150000, paid_amount: 50000, balance_amount: 100000, payment_status: "partial", overdue: true },
  { id: 9006, student_id: 9103, student_name: "TEST HTTP Integrated Student 3", enrollment_id: 9203, period_year: 2026, period_month: 11, due_date: "2026-11-10", original_amount: 150000, discount_amount: 0, total_amount: 150000, paid_amount: 0, balance_amount: 150000, payment_status: "unpaid", overdue: true },
  { id: 9007, student_id: 9101, student_name: "TEST HTTP Integrated Student 1", enrollment_id: 9201, period_year: 2026, period_month: 12, due_date: "2026-12-25", original_amount: 150000, discount_amount: 0, total_amount: 150000, paid_amount: 0, balance_amount: 150000, payment_status: "unpaid", overdue: false },
  { id: 9008, student_id: 9102, student_name: "TEST HTTP Integrated Student 2", enrollment_id: 9202, period_year: 2026, period_month: 12, due_date: "2026-12-25", original_amount: 150000, discount_amount: 25000, total_amount: 125000, paid_amount: 0, balance_amount: 125000, payment_status: "unpaid", overdue: false },
  { id: 9009, student_id: 9103, student_name: "TEST HTTP Integrated Student 3", enrollment_id: 9203, period_year: 2026, period_month: 12, due_date: "2026-12-25", original_amount: 150000, discount_amount: 0, total_amount: 150000, paid_amount: 150000, balance_amount: 0, payment_status: "paid", overdue: false },
];

const withClass = (classId) => RAW_BILLS.map((item) => ({ ...item, class_id: classId }));

export function mockSppSummary(classId) {
  const bills = withClass(classId);
  const counts = { unpaid: 0, partial: 0, paid: 0, cancelled: 0 };
  let outstanding = 0;
  for (const item of bills) {
    counts[item.payment_status] += 1;
    if (item.payment_status === "unpaid" || item.payment_status === "partial") outstanding += item.balance_amount;
  }
  return {
    class_id: classId,
    student_count: new Set(bills.map((item) => item.student_id)).size,
    bill_count: bills.length,
    status_counts: counts,
    outstanding_amount: outstanding,
  };
}

export function mockSppBills(classId, { page = 1, perPage = 20 } = {}) {
  const bills = withClass(classId);
  const start = (page - 1) * perPage;
  return {
    success: true,
    data: bills.slice(start, start + perPage),
    meta: { page, per_page: perPage, total: bills.length },
  };
}

export function mockSppBill(billId) {
  const found = RAW_BILLS.find((item) => item.id === billId);
  if (!found) throw new Error("Tagihan contoh tidak ditemukan.");
  return { ...found, class_id: 0 };
}