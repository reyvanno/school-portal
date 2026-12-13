<script setup>
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
</script>

<template>
  <DashboardLayout>
    <section class="schedule-page">
      <header class="schedule-page__header">
        <div>
          <span class="welcome-kicker">AKADEMIK</span>
          <h1>Jadwal Pelajaran</h1>
          <p>Jadwal lengkap untuk tahun ajaran aktif.</p>
        </div>
      </header>
      <BaseCard>
        <BaseAlert variant="info" title="Jadwal tahunan belum tersedia">
          Informasi jadwal yang tersedia saat ini belum mencakup seluruh tahun ajaran. Jadwal belum dapat ditampilkan sebagai satu rangkaian tahunan.
        </BaseAlert>
      </BaseCard>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.schedule-page { display: flex; flex-direction: column; gap: 24px; min-width: 0; }
.schedule-page__header h1 { margin: 8px 0 6px; color: #1b2c50; font: 800 24px 'Plus Jakarta Sans', sans-serif; }
.schedule-page__header p { margin: 0; color: #697b9a; font-size: 13px; }
.schedule-page { gap: 21px; }
.schedule-page__header { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.schedule-page__header h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.schedule-page > .base-card { max-width: 980px; min-height: 230px; border-top: 3px solid #3479b7; }
.schedule-page > .base-card :deep(.base-alert) { margin-top: 4px; padding: 20px; }
</style>
