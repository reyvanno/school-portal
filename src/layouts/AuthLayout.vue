<template>
  <main class="auth-page">
    <div class="auth-layout">
      <section class="auth-showcase" aria-labelledby="auth-showcase-title">
        <RouterLink to="/" class="auth-brand" aria-label="School Portal, kembali ke beranda">
          <span class="brand-mark" aria-hidden="true">S</span>
          <span><strong>School Portal</strong><small>Portal Sekolah Digital</small></span>
        </RouterLink>

        <div class="auth-showcase-copy">
          <span class="auth-showcase-eyebrow">LINGKUNGAN BELAJAR DIGITAL</span>
          <h2 id="auth-showcase-title">Aktivitas sekolah, <span>lebih tertata.</span></h2>
          <p>Satu akses untuk layanan akademik yang tersedia bagi akun dan peran Anda.</p>
        </div>

        <div class="auth-showcase-visual" aria-hidden="true">
          <span class="auth-visual-orbit auth-visual-orbit--one"></span>
          <span class="auth-visual-orbit auth-visual-orbit--two"></span>
          <div class="auth-visual-window">
            <div class="auth-visual-window__top"><i></i><i></i><i></i><span>school portal</span></div>
            <div class="auth-visual-window__body">
              <div class="auth-visual-window__rail"><i></i><i></i><i></i></div>
              <div class="auth-visual-window__content"><b></b><i></i><i></i><span><strong>Jadwal</strong><strong>Tugas</strong><strong>Nilai</strong></span></div>
            </div>
          </div>
          <span class="auth-visual-spark" aria-hidden="true">✳</span>
        </div>

        <p class="auth-showcase-footnote">Data dan akses mengikuti profil sekolah Anda.</p>
      </section>
      <section class="auth-card" aria-label="Form masuk"><slot /></section>
    </div>
  </main>
</template>

<script setup>
import { RouterLink } from "vue-router";
</script>
