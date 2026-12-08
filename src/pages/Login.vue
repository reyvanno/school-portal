
<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '../stores/auth.store'
import AuthLayout from '../layouts/AuthLayout.vue'
import { useToastStore } from '../stores/toast.store'

const accountType = ref('student')
const identifier = ref('')
const password = ref('')
const showPassword = ref(false)
const errorMessage = ref('')

const auth = useAuthStore()
const toast = useToastStore()
const router = useRouter()
const route = useRoute()

async function handleLogin() {
  errorMessage.value = ''

  const normalizedIdentifier = identifier.value.trim()

  if (!normalizedIdentifier || !password.value) {
    errorMessage.value = 'Masukkan identitas akun dan password terlebih dahulu.'
    return
  }

  if (accountType.value === 'student' && !/^\d{10}$/.test(normalizedIdentifier)) {
    errorMessage.value = 'NISN siswa harus terdiri dari 10 digit.'
    return
  }

  if (accountType.value === 'teacher' && !/^\d{18}$/.test(normalizedIdentifier)) {
    errorMessage.value = 'NIP guru harus terdiri dari 18 digit.'
    return
  }

  try {
    const authenticatedUser = await auth.login(normalizedIdentifier, password.value)
    const isPortalRole = authenticatedUser.roles.some((role) =>
      ['student', 'subject_teacher', 'homeroom_teacher'].includes(role),
    )
    if (!isPortalRole) {
      await auth.logout()
      throw new Error('Akun ini tidak memiliki akses ke School Portal.')
    }
    toast.success('Login berhasil.')

    const requestedRedirect = route.query.redirect

    // Pastikan redirect tetap berada di dalam aplikasi.
    const redirect =
      typeof requestedRedirect === 'string' &&
      requestedRedirect.startsWith('/') &&
      !requestedRedirect.startsWith('//')
        ? requestedRedirect
        : '/dashboard'

    await router.replace(redirect)
  } catch (error) {
    errorMessage.value = ''
    toast.error(
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      'Login gagal. Periksa identitas dan password.',
    )
  }
}
</script>

<template>
  <AuthLayout>

      <RouterLink to="/" class="auth-brand">
        <span class="brand-mark">S</span>

        <span>
          <strong>School Portal</strong>
          <small>Portal Sekolah Digital</small>
        </span>
      </RouterLink>

      <div class="auth-heading">
        <span class="welcome-kicker">
          SELAMAT DATANG KEMBALI
        </span>

        <h1>Masuk ke akunmu</h1>

        <p>Masuk menggunakan identitas yang terdaftar pada akun sekolah.</p>
      </div>

      <form class="auth-form" @submit.prevent="handleLogin">

        <label for="account-type">
          Jenis akun
        </label>

        <select id="account-type" v-model="accountType" :disabled="auth.loading">
          <option value="student">Siswa</option>
          <option value="teacher">Guru</option>
        </select>

        <label for="identifier">
          {{ accountType === 'student' ? 'NISN' : 'NIP' }}
        </label>

        <input
          id="identifier"
          v-model.trim="identifier"
          type="text"
          inputmode="numeric"
          autocomplete="username"
          :maxlength="accountType === 'student' ? 10 : 18"
          :placeholder="accountType === 'student' ? 'Masukkan NISN 10 digit' : 'Masukkan NIP 18 digit'"
          required
          :disabled="auth.loading"
        />

        <label for="password">
          Password
        </label>

        <div class="password-field">
          <input
            id="password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="Masukkan password"
            required
            :disabled="auth.loading"
          />

          <button
            type="button"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Sembunyikan' : 'Lihat' }}
          </button>
        </div>

        <p
          v-if="errorMessage"
          class="auth-error"
          role="alert"
        >
          {{ errorMessage }}
        </p>

        <button
          class="auth-submit"
          type="submit"
          :disabled="auth.loading"
        >
          {{
            auth.loading
              ? 'Memeriksa akun...'
              : 'Masuk ke Portal'
          }}

          <span>→</span>
        </button>

      </form>

      <p class="auth-footnote">
        Mengalami kendala saat masuk?
        Hubungi administrator sekolah.
      </p>

      <RouterLink class="back-home" to="/">
        ← Kembali ke halaman utama
      </RouterLink>

  </AuthLayout>
</template>
