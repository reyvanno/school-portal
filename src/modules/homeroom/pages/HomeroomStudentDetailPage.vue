<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useRoute } from "vue-router";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { getHomeroomStudent } from "../services/homeroom.service";

const route = useRoute(); const student = ref(null); const loading = ref(false); const error = ref(""); let requestId = 0;
async function load() { const request = ++requestId; loading.value = true; error.value = ""; student.value = null; try { const result = await getHomeroomStudent(route.params.id); if (request === requestId) student.value = result; } catch (cause) { if (request !== requestId) return; console.error("Gagal memuat biodata siswa:", cause); error.value = cause.response?.data?.error?.message || "Biodata siswa tidak tersedia dalam cakupan kelas ini."; } finally { if (request === requestId) loading.value = false; } }
watch(() => route.params.id, load, { immediate: true }); onBeforeUnmount(() => { requestId++; });
const fields = (row) => [{ label: "Nama", value: row.name }, { label: "NIS", value: row.nis }, { label: "NISN", value: row.nisn }, { label: "Jenis kelamin", value: row.gender }, { label: "Kelas", value: row.class_name || (row.class_id ? `Kelas #${row.class_id}` : null) }, { label: "Status", value: row.status }];

// Tampilan header identitas: inisial dari nama dan keterangan kelas, hanya dari data yang dikembalikan server.
const initials = computed(() => (student.value?.name || "").split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "S");
const subtitle = computed(() => {
  const row = student.value;
  if (!row) return "";
  const kelas = row.class_name || (row.class_id ? `Kelas #${row.class_id}` : "");
  return ["Siswa", kelas].filter(Boolean).join(" · ");
});
</script>

<template>
  <DashboardLayout>
    <main class="homeroom-page">
      <header class="page-header">
        <RouterLink to="/homeroom/students" class="back-link">← Kembali ke Data Siswa</RouterLink>
        <h1>Biodata Siswa</h1>
        <p>Informasi baca-saja sesuai hak akses Wali Kelas.</p>
      </header>

      <BaseAlert v-if="error" variant="danger" title="Biodata tidak dapat dimuat"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="load">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="skeletons"><BaseSkeleton variant="rounded" height="96px" /><BaseSkeleton variant="rounded" height="250px" /></div>

      <template v-else-if="student">
        <section class="identity-card">
          <span class="identity-avatar" aria-hidden="true">{{ initials }}</span>
          <div class="identity-copy">
            <h2>{{ student.name || "—" }}</h2>
            <p>{{ subtitle }}</p>
          </div>
          <span class="identity-chip">Hanya baca</span>
        </section>

        <BaseCard>
          <template #header><div><h2>Data pribadi siswa</h2></div></template>
          <dl class="info-list">
            <div v-for="item in fields(student)" :key="item.label" class="info-row"><dt>{{ item.label }}</dt><dd>{{ item.value || "—" }}</dd></div>
          </dl>
        </BaseCard>
      </template>
    </main>
  </DashboardLayout>
</template>

<style scoped>
.homeroom-page{display:grid;gap:24px;min-width:0}
.page-header h1{margin:8px 0 0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.page-header p{margin:4px 0 0;color:#64748b;font-size:14px}
.back-link{color:#1d4ed8;font-size:13px;font-weight:500;text-decoration:none}
.back-link:hover{text-decoration:underline}
:deep(.base-card__heading h2){margin:0;color:#0f172a;font-size:16px;font-weight:600}

.identity-card{display:flex;flex-wrap:wrap;align-items:center;gap:16px;padding:20px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
.identity-avatar{display:flex;align-items:center;justify-content:center;flex:0 0 64px;width:64px;height:64px;border-radius:50%;background:#2563eb;color:#fff;font-size:20px;font-weight:600}
.identity-copy{flex:1;min-width:0}
.identity-copy h2{margin:0;overflow:hidden;color:#0f172a;font-size:20px;font-weight:700;text-overflow:ellipsis}
.identity-copy p{margin:2px 0 0;color:#475569;font-size:14px}
.identity-chip{padding:4px 12px;border-radius:999px;background:#eff6ff;color:#1e40af;font-size:12px;font-weight:500}

.info-list{display:grid;margin:0}
.info-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 16px;padding:10px 0;border-bottom:1px solid #e2e8f0;font-size:14px}
.info-row:last-child{border-bottom:0}
.info-row dt{color:#64748b}
.info-row dd{margin:0;color:#0f172a;font-weight:500;text-align:right}

.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.skeletons{display:grid;gap:16px}

@media(max-width:600px){.alert-row{align-items:flex-start;flex-direction:column}.identity-chip{order:3}}
</style>