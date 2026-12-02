<script setup>
import DashboardLayout from "../layouts/DashboardLayout.vue";
</script>

<template>
  <DashboardLayout>
    <section class="unauthorized-page" aria-labelledby="unauthorized-title">
      <div class="unauthorized-page__icon" aria-hidden="true">!</div>
      <p class="unauthorized-page__eyebrow">AKSES DITOLAK</p>
      <h2 id="unauthorized-title">Anda tidak memiliki izin</h2>
      <p class="unauthorized-page__message">
        Akun Anda tidak memiliki izin untuk membuka halaman tersebut.
      </p>
      <RouterLink class="unauthorized-page__button" :to="{ name: 'dashboard' }">
        Kembali ke Dashboard
      </RouterLink>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.unauthorized-page {
  display: flex;
  min-height: 55vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  text-align: center;
}

.unauthorized-page__icon {
  display: grid;
  width: 56px;
  height: 56px;
  place-items: center;
  border-radius: 18px;
  background: #fff2df;
  color: #d58a25;
  font-size: 27px;
  font-weight: 800;
}

.unauthorized-page__eyebrow {
  margin: 22px 0 8px;
  color: #8090aa;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.4px;
}

.unauthorized-page h2 {
  margin: 0;
  color: #1a2a49;
  font: 800 22px 'Plus Jakarta Sans', sans-serif;
}

.unauthorized-page__message {
  max-width: 440px;
  margin: 10px 0 22px;
  color: #697b9a;
  font-size: 13px;
  line-height: 1.6;
}

.unauthorized-page__button {
  display: inline-flex;
  min-height: 42px;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  border-radius: 10px;
  background: #315fe8;
  color: white;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
}

.unauthorized-page__button:hover {
  background: #244fd0;
}
</style>
