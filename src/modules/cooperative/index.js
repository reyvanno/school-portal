const cooperativeRoutes = [
  {
    path: "/cooperative",
    name: "cooperative-catalog",
    component: () => import("./pages/CooperativeCatalogPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student"],
      title: "Katalog Koperasi",
    },
  },
  {
    path: "/cooperative/orders",
    name: "cooperative-orders",
    component: () => import("./pages/CooperativeOrdersPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student"],
      title: "Pesanan Koperasi",
    },
  },
  {
    path: "/cooperative/orders/:id",
    name: "cooperative-order-detail",
    component: () => import("./pages/CooperativeOrderDetailPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student"],
      title: "Detail Pesanan Koperasi",
    },
  },
];

export default cooperativeRoutes;
