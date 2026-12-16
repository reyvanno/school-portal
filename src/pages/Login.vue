<script setup>
import { ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import { useToastStore } from "@/stores/toast.store";
import AuthLayout from "@/layouts/AuthLayout.vue";
import { userFacingError } from "@/utils/user-facing-error";

const accountType = ref("student");
const identifier = ref("");
const password = ref("");
const showPassword = ref(false);
const errorMessage = ref("");
const identifierError = ref("");
const passwordError = ref("");

const auth = useAuthStore();
const toast = useToastStore();
const router = useRouter();
const route = useRoute();

async function handleLogin() {
  errorMessage.value = "";
  identifierError.value = "";
  passwordError.value = "";
  const normalizedIdentifier = identifier.value.trim();

  if (!normalizedIdentifier || !password.value) {
    errorMessage.value =
      "Masukkan identitas akun dan password terlebih dahulu.";
    if (!normalizedIdentifier) identifierError.value = errorMessage.value;
    if (!password.value) passwordError.value = "Masukkan password akun.";
    return;
  }
  if (
    accountType.value === "student" &&
    !/^\d{10}$/.test(normalizedIdentifier)
  ) {
    errorMessage.value = "NISN siswa harus terdiri dari 10 digit.";
    identifierError.value = errorMessage.value;
    return;
  }
  if (
    accountType.value === "teacher" &&
    !/^\d{18}$/.test(normalizedIdentifier)
  ) {
    errorMessage.value = "NIP guru harus terdiri dari 18 digit.";
    identifierError.value = errorMessage.value;
    return;
  }

  try {
    const authenticatedUser = await auth.login(
      normalizedIdentifier,
      password.value,
    );
    const isPortalRole = authenticatedUser.roles.some((role) =>
      ["student", "subject_teacher", "homeroom_teacher"].includes(role),
    );
    if (!isPortalRole) {
      await auth.logout();
      throw new Error("Akun ini tidak memiliki akses ke School Portal.");
    }
    toast.success("Login berhasil.");

    const requestedRedirect = route.query.redirect;
    const redirect =
      typeof requestedRedirect === "string" &&
      requestedRedirect.startsWith("/") &&
      !requestedRedirect.startsWith("//")
        ? requestedRedirect
        : "/dashboard";
    await router.replace(redirect);
  } catch (error) {
    errorMessage.value =
      "Login tidak berhasil. Periksa identitas dan password, lalu coba lagi.";
    toast.error(
      userFacingError(error, "Login gagal. Periksa identitas dan password."),
    );
  }
}
</script>

<template>
  <AuthLayout>
    <div class="auth-heading">
      <span class="welcome-kicker">SELAMAT DATANG KEMBALI</span>
      <h1>Masuk ke akunmu</h1>
      <p>Gunakan identitas yang terdaftar di sekolah untuk melanjutkan.</p>
    </div>

    <form class="auth-form" @submit.prevent="handleLogin">
      <div class="auth-field">
        <label for="account-type">Jenis akun</label>
        <select
          id="account-type"
          v-model="accountType"
          :disabled="auth.loading"
          @change="
            identifierError = '';
            errorMessage = '';
          "
        >
          <option value="student">Siswa</option>
          <option value="teacher">Guru</option>
        </select>
      </div>

      <div class="auth-field">
        <label for="identifier">{{
          accountType === "student" ? "NISN" : "NIP"
        }}</label>
        <input
          id="identifier"
          v-model.trim="identifier"
          type="text"
          inputmode="numeric"
          autocomplete="username"
          :maxlength="accountType === 'student' ? 10 : 18"
          :placeholder="
            accountType === 'student'
              ? 'Masukkan NISN 10 digit'
              : 'Masukkan NIP 18 digit'
          "
          :aria-invalid="Boolean(identifierError)"
          :aria-describedby="identifierError ? 'login-error' : undefined"
          @input="
            identifierError = '';
            errorMessage = '';
          "
          required
          :disabled="auth.loading"
        />
      </div>

      <div class="auth-field">
        <label for="password">Password</label>
        <div class="password-field">
          <input
            id="password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="Masukkan password"
            :aria-invalid="Boolean(passwordError)"
            :aria-describedby="passwordError ? 'password-error' : undefined"
            required
            :disabled="auth.loading"
            @input="
              passwordError = '';
              errorMessage = '';
            "
          />
          <button
            type="button"
            :aria-pressed="showPassword"
            :aria-label="
              showPassword ? 'Sembunyikan password' : 'Tampilkan password'
            "
            :disabled="auth.loading"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? "Sembunyikan" : "Tampilkan" }}
          </button>
        </div>
      </div>
      <p v-if="passwordError" id="password-error" class="auth-field-error">
        {{ passwordError }}
      </p>

      <p v-if="errorMessage" id="login-error" class="auth-error" role="alert">
        {{ errorMessage }}
      </p>

      <button class="auth-submit" type="submit" :disabled="auth.loading">
        <span>{{ auth.loading ? "Memeriksa akun…" : "Masuk ke Portal" }}</span>
        <svg
          v-if="!auth.loading"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path d="M5 12h14m-6-6 6 6-6 6" />
        </svg>
        <span v-else class="auth-spinner" aria-hidden="true"></span>
      </button>
    </form>

    <p class="auth-footnote">
      Mengalami kendala saat masuk? Hubungi administrator sekolah.
    </p>
    <RouterLink class="back-home" to="/">Kembali ke halaman utama</RouterLink>
  </AuthLayout>
</template>

<style scoped>
:deep(.auth-page) {
  min-height: 100dvh;
  padding: clamp(18px, 4vw, 48px);
  background: #f2f5f8;
}
:deep(.auth-layout) {
  width: min(100%, 1080px);
  min-height: min(680px, calc(100dvh - 48px));
  overflow: hidden;
  border: 1px solid #e0e7ed;
  border-radius: 20px;
  box-shadow: 0 18px 50px rgb(26 48 69 / 9%);
}
:deep(.auth-showcase) {
  padding: clamp(25px, 4vw, 50px);
  background: linear-gradient(150deg, #172d43, #24577f);
}
:deep(.auth-card) {
  width: min(100%, 460px);
  padding: clamp(24px, 4vw, 40px);
  border: 0;
  border-radius: 0;
  box-shadow: none;
}
:deep(.auth-heading h1) {
  color: #172d43;
  font-size: clamp(26px, 4vw, 32px);
  letter-spacing: -0.04em;
}
:deep(.auth-field label) {
  color: #465c70;
  font-weight: 700;
}
:deep(.auth-submit) {
  min-height: 48px;
  border-radius: 10px;
  background: #3479b7;
}
:deep(.auth-footnote) {
  color: #687b8e;
  line-height: 1.6;
}
@media (max-width: 760px) {
  :deep(.auth-layout) {
    min-height: calc(100dvh - 36px);
    grid-template-columns: 1fr;
  }
  :deep(.auth-showcase) {
    min-height: 190px;
    padding: 22px;
  }
  :deep(.auth-showcase-visual),
  :deep(.auth-showcase-footnote) {
    display: none;
  }
}
@media (max-width: 480px) {
  :deep(.auth-card) {
    padding: 23px 19px;
    border-radius: 14px;
  }
}
</style>
