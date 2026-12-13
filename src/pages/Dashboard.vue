<script setup>
import { computed, defineAsyncComponent } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import RoleDashboard from "@/modules/dashboard/pages/RoleDashboard.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
const HomeroomDashboardPage = defineAsyncComponent(() => import("@/modules/homeroom/pages/HomeroomDashboardPage.vue"));

const auth = useAuthStore();
const isStudent = computed(() => auth.hasRole("student"));
const isTeacher = computed(() => auth.hasRole("subject_teacher"));
const isHomeroom = computed(() => auth.hasRole("homeroom_teacher"));
</script>

<template>
  <RoleDashboard v-if="isStudent" audience="student" />
  <RoleDashboard v-else-if="isTeacher" audience="teacher" />
  <HomeroomDashboardPage v-else-if="isHomeroom" />
  <DashboardLayout v-else>
    <section class="dashboard-unavailable">
      <span class="welcome-kicker">SCHOOL PORTAL</span>
      <h2>Dashboard belum tersedia untuk role ini</h2>
      <p>Akun berhasil masuk, tetapi dashboard untuk role yang terdeteksi belum termasuk dalam modul frontend ini.</p>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.dashboard-unavailable{padding:30px;border:1px solid #e9edf4;border-radius:14px;background:#fff}.dashboard-unavailable h2{margin:9px 0;color:#1b2c50;font:800 20px 'Plus Jakarta Sans',sans-serif}.dashboard-unavailable p{margin:0;color:#697b9a;font-size:12px;line-height:1.7}
.dashboard-unavailable { max-width: 780px; margin: clamp(18px,4vw,48px) auto; padding: clamp(22px,4vw,38px); border: 1px solid #e0e7ed; border-radius: 15px; background: #fff; box-shadow: 0 2px 10px rgb(26 48 69 / 4%); }
.dashboard-unavailable h1 { color: #172d43; font-size: clamp(25px,3vw,32px); letter-spacing: -.04em; }
.dashboard-unavailable p { color: #687b8e; line-height: 1.65; }
</style>
