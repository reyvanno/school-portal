<script setup>
import { ref, onMounted, watch, onBeforeUnmount, computed } from "vue";

import StudentTable from "../components/StudentTable.vue";
import BaseSearch from "@/components/common/BaseSearch.vue";
import BasePagination from "@/components/common/BasePagination.vue";

import { getStudents } from "../services/students.service";
import { getDepartments } from "../services/reference.service";
import { useAuthStore } from "@/stores/auth.store";

const students = ref([]);
const departments = ref([]);

const loading = ref(false);
const errorMessage = ref("");
const referenceWarning = ref("");

const search = ref("");
const currentPage = ref(1);
const perPage = ref(10);
const totalItems = ref(0);
const auth = useAuthStore();
const canCreate = computed(() => auth.hasRole("academic_admin") || auth.hasRole("system_admin"));

let searchTimeout = null;
let requestId = 0;

function getDepartmentName(departmentId) {
  if (departmentId == null) return "-";

  const department = departments.value.find(
    (item) => String(item.id) === String(departmentId),
  );

  return department?.name || "-";
}

async function fetchStudents() {
  const currentRequestId = ++requestId;

  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await getStudents({
      page: currentPage.value,
      perPage: perPage.value,
      search: search.value,
    });

    if (currentRequestId !== requestId) return;

    if (!response?.success) {
      throw new Error(
        response?.error?.message || "Gagal mengambil data siswa.",
      );
    }

    students.value = (response.data || []).map((student) => ({
      ...student,
      department_name: getDepartmentName(student.department_id),
    }));

    totalItems.value = Number(response.meta?.total ?? 0);
  } catch (error) {
    if (currentRequestId !== requestId) return;

    console.error("Gagal mengambil data siswa:", error);

    students.value = [];
    totalItems.value = 0;

    errorMessage.value =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      "Terjadi kesalahan saat mengambil data siswa.";
  } finally {
    if (currentRequestId === requestId) {
      loading.value = false;
    }
  }
}

async function fetchDepartments() {
  try {
    const response = await getDepartments({
      page: 1,
      per_page: 100,
    });

    if (!response?.success) {
      throw new Error(
        response?.error?.message || "Gagal mengambil data jurusan.",
      );
    }

    departments.value = response.data || [];
    referenceWarning.value = "";
  } catch (error) {
    console.error("Gagal mengambil referensi jurusan:", error);

    departments.value = [];
    referenceWarning.value = "Data jurusan belum berhasil dimuat.";
  }
}

function handlePageChange(page) {
  if (page === currentPage.value) return;

  currentPage.value = page;
  fetchStudents();
}

watch(search, () => {
  clearTimeout(searchTimeout);

  searchTimeout = setTimeout(() => {
    currentPage.value = 1;
    fetchStudents();
  }, 400);
});

onMounted(async () => {
  await fetchDepartments();
  await fetchStudents();
});

onBeforeUnmount(() => {
  clearTimeout(searchTimeout);
  requestId++;
});
</script>

<template>
  <section class="students-page">
    <div class="students-page__header">
      <div>
        <h1>Manajemen Siswa</h1>
        <p>Kelola dan pantau data seluruh siswa.</p>
      </div>
    </div>

    <div v-if="canCreate" class="students-page__notice" role="status">
      Provisioning akun belum diaktifkan. Requirement final menetapkan username dan password awal siswa sama dengan NISN. Source backend terbaru mendukung kebijakan password identitas yang dikonfigurasi per database, tetapi nilai konfigurasi aktif dan perilaku staging belum dibuktikan. Tidak ada operasi pembuatan akun yang dikirim.
    </div>

    <div class="students-page__content">
      <div class="students-page__toolbar">
        <BaseSearch v-model="search" placeholder="Cari nama siswa..." />

        <span class="students-page__total"> Total {{ totalItems }} siswa </span>
      </div>

      <div v-if="referenceWarning" class="students-page__error">
        {{ referenceWarning }}
      </div>

      <div v-if="errorMessage" class="students-page__error">
        {{ errorMessage }}
        <button type="button" @click="fetchStudents">Coba lagi</button>
      </div>

      <StudentTable :students="students" :loading="loading" />

      <BasePagination
        v-model="currentPage"
        :total-items="totalItems"
        :per-page="perPage"
        @page-change="handlePageChange"
      />
    </div>
  </section>
</template>

<style scoped>
.students-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.students-page__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.students-page__header h1 {
  margin: 0;
  color: var(--text-primary, #101828);
  font-size: 24px;
  font-weight: 700;
}

.students-page__header p {
  margin: 6px 0 0;
  color: var(--text-secondary, #667085);
  font-size: 14px;
}

.students-page__notice { padding: 12px 14px; border-radius: 8px; color: #6941c6; background: #f4f3ff; font-size: 13px; line-height: 1.5; }

.students-page__content {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 20px;
  background: var(--surface-primary, #fff);
  border: 1px solid var(--border-primary, #eaecf0);
  border-radius: 12px;
}

.students-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.students-page__total {
  color: var(--text-secondary, #667085);
  font-size: 13px;
  white-space: nowrap;
}

.students-page__error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  color: #b42318;
  background: #fef3f2;
  border: 1px solid #fecdca;
  border-radius: 8px;
  font-size: 13px;
}

.students-page__error button {
  padding: 6px 10px;
  color: inherit;
  background: transparent;
  border: 1px solid currentColor;
  border-radius: 6px;
  cursor: pointer;
}
</style>
