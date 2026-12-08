<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import BaseTable from "@/components/common/BaseTable.vue";
import { useAuthStore } from "@/stores/auth.store";
import { getTeachers } from "../services/teachers.service";

const auth = useAuthStore();
const canCreate = computed(
  () => auth.hasRole("academic_admin") || auth.hasRole("system_admin"),
);
const teachers = ref([]);
const loading = ref(false);
const errorMessage = ref("");
let requestId = 0;

const columns = [
  { key: "name", label: "Nama Guru" },
  { key: "nip", label: "NIP" },
  { key: "account_status", label: "Akun Login" },
];

async function loadTeachers() {
  const currentRequestId = ++requestId;
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await getTeachers();
    if (currentRequestId !== requestId) return;
    if (response?.success !== true || !Array.isArray(response.data)) {
      throw new Error(response?.error?.message || "Respons daftar guru tidak sesuai kontrak API.");
    }
    teachers.value = response.data;
  } catch (error) {
    if (currentRequestId !== requestId) return;
    teachers.value = [];
    errorMessage.value = error.response?.data?.error?.message || error.response?.data?.message || error.message || "Gagal mengambil data guru.";
  } finally {
    if (currentRequestId === requestId) loading.value = false;
  }
}

onMounted(loadTeachers);
onBeforeUnmount(() => { requestId += 1; });
</script>

<template>
  <section class="teachers-page">
    <header class="teachers-page__header">
      <div>
        <h1>Manajemen Guru</h1>
        <p>Daftar guru dan pembuatan akun sesuai penugasan akses API.</p>
      </div>
    </header>

    <div v-if="canCreate" class="teachers-page__notice" role="status">
      Provisioning akun belum diaktifkan. Requirement final menetapkan username dan password awal guru sama dengan NIP. Source backend terbaru mendukung kebijakan password identitas yang dikonfigurasi per database, tetapi nilai konfigurasi aktif dan perilaku staging belum dibuktikan. Tidak ada operasi pembuatan akun yang dikirim.
    </div>

    <div v-if="errorMessage" class="teachers-page__error" role="alert">
      <span>{{ errorMessage }}</span>
      <button type="button" @click="loadTeachers">Coba lagi</button>
    </div>
    <BaseTable
      :columns="columns"
      :rows="teachers"
      :loading="loading"
      row-key="id"
      empty-text="Belum ada data guru."
      min-width="620px"
    >
      <template #cell-account_status="{ value }">
        {{ value === "active" ? "Aktif" : value === "inactive" ? "Nonaktif" : "Belum ada" }}
      </template>
    </BaseTable>
  </section>
</template>

<style scoped>
.teachers-page { display: flex; flex-direction: column; gap: 20px; }
.teachers-page__header { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.teachers-page__header h1 { margin: 0; color: var(--text-primary, #101828); }
.teachers-page__header p { margin: 6px 0 0; color: var(--text-secondary, #667085); font-size: 14px; }
.teachers-page__notice, .teachers-page__error { padding: 12px 14px; border-radius: 8px; font-size: 13px; line-height: 1.5; }
.teachers-page__notice { color: #6941c6; background: #f4f3ff; }
.teachers-page__error { display: flex; justify-content: space-between; gap: 12px; color: #b42318; background: #fef3f2; }
.teachers-page__error button { border: 1px solid currentColor; border-radius: 6px; color: inherit; background: transparent; cursor: pointer; }
@media (max-width: 640px) { .teachers-page__header { align-items: flex-start; flex-direction: column; } }
</style>
