<script setup>
import { onBeforeUnmount, ref, watch } from "vue";
import { useRoute } from "vue-router";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { userFacingError } from "@/utils/user-facing-error";
import { getHomeroomStudent } from "../services/homeroom.service";

const route = useRoute(); const student = ref(null); const loading = ref(false); const error = ref(""); let requestId = 0;
const { classLabel, departmentLabel } = useAcademicLabels({ include: ["classes", "departments"] });
const genderLabels = { male: "Laki-laki", female: "Perempuan" };
const studentStatusLabels = { active: "Aktif", inactive: "Tidak aktif", graduated: "Lulus", archived: "Diarsipkan" };
async function load() { const request = ++requestId; loading.value = true; error.value = ""; student.value = null; try { const result = await getHomeroomStudent(route.params.id); if (request === requestId) student.value = result; } catch (cause) { if (request !== requestId) return; console.error("Gagal memuat biodata siswa:", cause); error.value = userFacingError(cause, "Biodata siswa tidak tersedia dalam cakupan kelas ini."); } finally { if (request === requestId) loading.value = false; } }
watch(() => route.params.id, load, { immediate: true }); onBeforeUnmount(() => { requestId++; });
const fields = (row) => [
  { label: "Nama lengkap", value: row.name },
  { label: "NIS", value: row.nis },
  { label: "NISN", value: row.nisn },
  { label: "Jenis kelamin", value: genderLabels[row.gender] },
  { label: "Kelas", value: row.class_name || (row.class_id ? classLabel(row.class_id) : "") },
  { label: "Program keahlian", value: row.department_id ? departmentLabel(row.department_id) : "" },
  { label: "Status", value: studentStatusLabels[row.status] },
].filter((item) => typeof item.value === "string" && item.value.trim());
</script>

<template><DashboardLayout><main class="homeroom-page"><header class="page-heading"><RouterLink to="/homeroom/students">← Kembali ke Data Siswa</RouterLink><h1>Biodata Siswa</h1><p>Informasi baca-saja sesuai hak akses Wali Kelas.</p></header><BaseAlert v-if="error" variant="danger" title="Biodata tidak dapat dimuat"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="load">Coba lagi</BaseButton></div></BaseAlert><div v-else-if="loading" class="skeletons"><BaseSkeleton variant="rounded" height="250px" /></div><BaseCard v-else-if="student"><dl class="detail-grid"><div v-for="item in fields(student)" :key="item.label"><dt>{{ item.label }}</dt><dd>{{ item.value || "—" }}</dd></div></dl></BaseCard></main></DashboardLayout></template>

<style scoped>
.homeroom-page{display:grid;gap:18px;min-width:0}.page-heading h1{margin:10px 0 5px;color:#1b2c50;font-size:24px}.page-heading p{margin:0;color:#697b9a;font-size:13px}.page-heading a{color:#3157d5;text-decoration:none;font-size:12px;font-weight:700}.detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 24px;margin:0}.detail-grid div{padding:14px 0;border-bottom:1px solid #edf0f5}.detail-grid dt{color:#7b879b;font-size:11px}.detail-grid dd{margin:6px 0 0;color:#263654;font-size:14px;font-weight:700}.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}.skeletons{display:grid}@media(max-width:600px){.detail-grid{grid-template-columns:1fr}.alert-row{align-items:flex-start;flex-direction:column}}
</style>
