<script setup>
import { onBeforeUnmount, ref } from "vue";
import { RouterLink } from "vue-router";

const menuOpen = ref(false);

function closeMenuOnEscape(event) {
  if (event.key === "Escape") menuOpen.value = false;
}

window.addEventListener("keydown", closeMenuOnEscape);
onBeforeUnmount(() => window.removeEventListener("keydown", closeMenuOnEscape));

const services = [
  {
    number: "01",
    icon: "schedule",
    title: "Aktivitas akademik",
    description: "Akses jadwal, tugas, dan informasi pembelajaran sesuai akun sekolah.",
  },
  {
    number: "02",
    icon: "assessment",
    title: "Nilai dan hasil belajar",
    description: "Tinjau penilaian dan rapor yang tersedia untuk peran Anda.",
  },
  {
    number: "03",
    icon: "attendance",
    title: "Kehadiran",
    description: "Lihat riwayat pribadi atau kelola sesi mengajar sesuai kewenangan.",
  },
  {
    number: "04",
    icon: "finance",
    title: "Informasi tagihan",
    description: "Siswa dapat memeriksa tagihan dan riwayat pembayaran pada akunnya.",
  },
];

const roles = [
  { initials: "S", title: "Siswa", text: "Jadwal, tugas, kehadiran, nilai, rapor, dan informasi tagihan pribadi." },
  { initials: "G", title: "Guru mata pelajaran", text: "Jadwal mengajar, tugas, penilaian, dan sesi kehadiran sesuai penugasan." },
];
</script>

<template>
  <div class="lobby">
    <a class="lobby-skip-link" href="#konten">Lewati ke konten utama</a>
    <header class="lobby-header">
      <a class="lobby-brand" href="#beranda" aria-label="School Portal, beranda">
        <span class="lobby-brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none"><path d="M4 12.2 16 6l12 6.2L16 18.5 4 12.2Z"/><path d="M9 15v6.1c4.2 3 9.8 3 14 0V15M28 12v8"/></svg>
        </span>
        <span class="lobby-brand-copy"><strong>School Portal</strong><small>Ruang belajar terhubung</small></span>
      </a>

      <button class="lobby-menu-toggle" type="button" :aria-expanded="menuOpen" aria-controls="lobby-navigation" :aria-label="menuOpen ? 'Tutup navigasi' : 'Buka navigasi'" @click="menuOpen = !menuOpen">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path v-if="!menuOpen" d="M4 6h16M4 12h16M4 18h16"/><path v-else d="m6 6 12 12M18 6 6 18"/></svg>
      </button>

      <nav id="lobby-navigation" class="lobby-nav" :class="{ 'lobby-nav-open': menuOpen }" aria-label="Navigasi utama">
        <a href="#beranda" @click="menuOpen = false">Beranda</a>
        <a href="#layanan" @click="menuOpen = false">Layanan</a>
        <a href="#akses" @click="menuOpen = false">Untuk pengguna</a>
        <RouterLink class="lobby-login" to="/login" @click="menuOpen = false">Masuk <span aria-hidden="true">↗</span></RouterLink>
      </nav>
    </header>

    <main id="konten">
      <section id="beranda" class="lobby-hero">
        <div class="hero-copy">
          <span class="hero-eyebrow"><span class="hero-eyebrow-dot" aria-hidden="true"></span> SATU RUANG UNTUK AKTIVITAS SEKOLAH</span>
          <h1>Belajar, mengajar, <span>terhubung.</span></h1>
          <p class="hero-description">School Portal membantu siswa dan guru mengakses layanan akademik dalam pengalaman digital yang lebih teratur—sesuai akun dan kewenangan masing-masing.</p>
          <div class="hero-actions">
            <RouterLink class="button-primary" to="/login">Masuk ke portal <span aria-hidden="true">→</span></RouterLink>
            <a class="button-secondary" href="#layanan">Jelajahi layanan</a>
          </div>
          <div class="hero-assurance"><span aria-hidden="true">✓</span> Informasi mengikuti akun dan data sekolah</div>
        </div>

        <div class="hero-visual" role="img" aria-label="Ilustrasi ruang kerja digital School Portal">
          <div class="visual-orbit visual-orbit-one"></div><div class="visual-orbit visual-orbit-two"></div>
          <div class="visual-window">
            <div class="visual-window-top"><span class="window-brand"><i></i><i></i><i></i></span><span>school portal</span><span class="window-avatar">SP</span></div>
            <div class="visual-window-body">
              <div class="visual-rail"><i></i><i></i><i></i><i></i></div>
              <div class="visual-content">
                <span class="visual-caption">RUANG AKADEMIK</span>
                <div class="visual-heading"><b></b><i></i></div>
                <div class="visual-feature-card"><span class="visual-card-icon">✦</span><span><b></b><i></i></span><em></em></div>
                <div class="visual-lines"><i></i><i></i><i></i></div>
                <div class="visual-bottom"><span><i></i><b></b></span><span><i></i><b></b></span><span><i></i><b></b></span></div>
              </div>
            </div>
          </div>
          <div class="visual-note visual-note-left"><span class="note-symbol">✓</span><span><b>Terstruktur</b><small>Informasi dalam satu ruang</small></span></div>
          <div class="visual-note visual-note-right"><span class="note-symbol note-symbol-gold">↗</span><span><b>Sesuai peran</b><small>Akses yang relevan</small></span></div>
          <span class="hero-spark hero-spark-one" aria-hidden="true">✳</span><span class="hero-spark hero-spark-two" aria-hidden="true">·</span>
        </div>
      </section>

      <section class="lobby-intro" aria-label="Tentang portal">
        <span class="intro-symbol" aria-hidden="true">✳</span>
        <div><strong>Teknologi yang mendukung keseharian sekolah.</strong><p>Temukan layanan akademik dari satu titik akses yang ringkas dan mudah digunakan.</p></div>
        <a href="#akses">Lihat untuk siapa <span aria-hidden="true">↓</span></a>
      </section>

      <section id="layanan" class="services-section">
        <div class="section-heading"><div><span class="section-eyebrow">LAYANAN PORTAL</span><h2>Hal penting, lebih mudah dijangkau.</h2></div><p>Temukan layanan belajar yang sesuai dengan akun sekolahmu.</p></div>
        <div class="service-grid">
          <article v-for="service in services" :key="service.number" class="service-card">
            <div class="service-card-top"><span class="service-icon" :class="`service-icon-${service.icon}`" aria-hidden="true">
              <svg v-if="service.icon === 'schedule'" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 17h6"/></svg>
              <svg v-else-if="service.icon === 'assessment'" viewBox="0 0 24 24" fill="none"><path d="M7 3h8l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M15 3v5h5M9 13h6M9 17h6"/></svg>
              <svg v-else-if="service.icon === 'attendance'" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></svg>
              <svg v-else viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-13 5h3"/></svg>
            </span><span class="service-number">{{ service.number }}</span></div>
            <h3>{{ service.title }}</h3><p>{{ service.description }}</p><span class="service-card-rule" aria-hidden="true"></span>
          </article>
        </div>
      </section>

      <section id="akses" class="roles-section">
        <div class="roles-copy"><span class="section-eyebrow">AKSES YANG RELEVAN</span><h2>Satu portal.<br><span>Peran yang berbeda.</span></h2><p>Setiap pengguna masuk dengan akun sekolahnya. Data dan tindakan yang tersedia mengikuti profil serta penugasan yang diberikan.</p><RouterLink to="/login" class="roles-link">Masuk dengan akun sekolah <span aria-hidden="true">→</span></RouterLink></div>
        <div class="roles-list"><article v-for="role in roles" :key="role.title" class="role-card"><span class="role-initials">{{ role.initials }}</span><span class="role-card-copy"><strong>{{ role.title }}</strong><small>{{ role.text }}</small></span><span class="role-arrow" aria-hidden="true">↗</span></article></div>
        <div class="roles-decoration" aria-hidden="true"></div>
      </section>

      <section class="closing-section"><span class="closing-eyebrow">SCHOOL PORTAL</span><h2>Mulai dari ruang belajar Anda.</h2><p>Masuk untuk melihat layanan yang tersedia bagi akun sekolah Anda.</p><RouterLink to="/login" class="closing-button">Masuk ke portal <span aria-hidden="true">→</span></RouterLink><span class="closing-decoration" aria-hidden="true"></span></section>
    </main>

    <footer class="lobby-footer"><a class="lobby-brand footer-brand" href="#beranda"><span class="lobby-brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M4 12.2 16 6l12 6.2L16 18.5 4 12.2Z"/><path d="M9 15v6.1c4.2 3 9.8 3 14 0V15M28 12v8"/></svg></span><span class="lobby-brand-copy"><strong>School Portal</strong><small>Ruang belajar terhubung</small></span></a><p>Informasi dan layanan mengikuti data sekolah yang tersedia.</p><a class="footer-back" href="#beranda">Kembali ke atas ↑</a></footer>
  </div>
</template>

<style>
@import './Lobby.css';
</style>

<style scoped>
.lobby { --lobby-navy: #172d43; --lobby-blue: #3479b7; --lobby-muted: #6d7d8d; --lobby-line: #e0e7ed; }
.lobby-header { max-width: 1440px; min-height: 76px; padding-inline: clamp(20px,5vw,64px); }
.lobby-hero { max-width: 1440px; min-height: 570px; grid-template-columns: minmax(0,1.02fr) minmax(350px,.98fr); padding-inline: clamp(24px,6vw,84px); }
.hero-copy h1 { max-width: 660px; font-size: clamp(44px,5.6vw,70px); letter-spacing: -.045em; }
.hero-description { max-width: 540px; font-size: 16px; line-height: 1.8; }
.services-section { max-width: 1280px; padding: 88px clamp(20px,5vw,64px); }
.service-grid { gap: 16px; }
.service-card { min-height: 210px; padding: 23px 21px 25px; }
.roles-section { max-width: 1280px; border: 1px solid #e0e7ed; background: #f6f9fb; }
.closing-section { max-width: 1280px; background: linear-gradient(115deg,#172d43,#22557f 76%,#3479b7); }
@media(max-width:760px){.lobby-hero{min-height:0;grid-template-columns:1fr;padding:42px 22px 34px}.hero-copy h1{font-size:clamp(40px,9vw,58px)}.hero-description{font-size:14px}.services-section{padding:62px 18px 72px}}
</style>
