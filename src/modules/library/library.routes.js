const BORROWER_ROLES = ["student", "subject_teacher", "homeroom_teacher"];
const LibraryPage = () => import("./pages/LibraryPage.vue");

const libraryRoutes = [
  {
    path: "/library",
    name: "library",
    component: LibraryPage,
    meta: {
      requiresAuth: true,
      allowedRoles: BORROWER_ROLES,
      title: "Katalog Buku",
      libraryTab: "catalog",
    },
  },
  {
    path: "/library/loans",
    name: "library-loans",
    component: LibraryPage,
    meta: {
      requiresAuth: true,
      allowedRoles: BORROWER_ROLES,
      title: "Pinjaman Saya",
      libraryTab: "my-loans",
    },
  },
  {
    path: "/library/reservations",
    name: "library-reservations",
    component: LibraryPage,
    meta: {
      requiresAuth: true,
      allowedRoles: BORROWER_ROLES,
      title: "Reservasi FIFO",
      libraryTab: "my-reservations",
    },
  },
  {
    path: "/library/fines",
    name: "library-fines",
    component: LibraryPage,
    meta: {
      requiresAuth: true,
      allowedRoles: BORROWER_ROLES,
      title: "Tagihan & Denda",
      libraryTab: "my-fines",
    },
  },
  {
    path: "/library/notifications",
    name: "library-notifications",
    component: LibraryPage,
    meta: {
      requiresAuth: true,
      allowedRoles: BORROWER_ROLES,
      title: "Notifikasi",
      libraryTab: "notifications",
    },
  },
];

export default libraryRoutes;
