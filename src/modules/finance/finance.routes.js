const financeRoutes = [
  {
    path: "/finance/payments",
    name: "finance-payments",
    component: () => import("./pages/FeePaymentsPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student"],
      title: "Riwayat Pembayaran",
    },
  },
  {
    path: "/finance/bills",
    name: "finance-bills",
    component: () => import("./pages/FeeBillsPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student"],
      title: "Tagihan SPP",
    },
  },
  {
    path: "/finance/bills/:id",
    name: "finance-bill-detail",
    component: () => import("./pages/FeeBillDetailPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student"],
      title: "Detail Tagihan",
    },
  },
  {
    path: "/finance/receipts/:id",
    name: "finance-receipt-detail",
    component: () => import("./pages/FeeReceiptPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student"],
      title: "Kuitansi Pembayaran",
    },
  },
];

export default financeRoutes;
