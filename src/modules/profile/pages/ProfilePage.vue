<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { resolveApiUrl } from "@/api/client";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { useAuthStore } from "@/stores/auth.store";
import { useToastStore } from "@/stores/toast.store";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { userFacingError } from "@/utils/user-facing-error";
import { getStudentDetail } from "@/modules/students/services/students.service";
import { getTeacherDetail } from "@/modules/teachers/services/teachers.service";
import { getAllMyTeachingAssignments } from "@/modules/assignments/services/assignments.service";
import {
  uploadMyProfilePhoto,
  validateProfilePhotoFile,
} from "../services/profile.service";

const auth = useAuthStore();
const toast = useToastStore();
const user = computed(() => auth.user || {});
const isStudent = computed(() => auth.hasRole("student"));
const isTeacher = computed(() => auth.hasRole("subject_teacher") || auth.hasRole("homeroom_teacher"));
const canUploadPhoto = computed(() =>
  Boolean(profile.value) &&
  (Boolean(user.value.student_id) !== Boolean(user.value.teacher_id)),
);

const profile = ref(null);
const teachingAssignments = ref([]);
const profileLoading = ref(false);
const profileError = ref("");
const photoUploading = ref(false);
const photoError = ref("");
const photoLoadFailed = ref(false);
const photoInputRef = ref(null);
let requestId = 0;

const { classLabel, academicYearLabel, subjectLabel, departmentLabel } = useAcademicLabels({
  include: auth.hasRole("student") ? ["classes", "departments"] : ["classes", "academicYears", "subjects"],
});

const roleLabels = {
  student: "Siswa",
  subject_teacher: "Guru Mata Pelajaran",
  homeroom_teacher: "Wali Kelas",
};

const genderLabels = { male: "Laki-laki", female: "Perempuan" };
const studentStatusLabels = { active: "Aktif", graduated: "Lulus", transferred: "Pindah", inactive: "Tidak aktif" };
const religionLabels = {
  islam: "Islam",
  kristen: "Kristen",
  katolik: "Katolik",
  hindu: "Hindu",
  buddha: "Buddha",
  konghucu: "Konghucu",
};

const visibleRoles = computed(() =>
  (Array.isArray(user.value.roles) ? user.value.roles : []).filter((role) => roleLabels[role]).map((role) => ({
    key: role,
    label: roleLabels[role] || role,
  })),
);

const accountStatus = computed(() => {
  if (user.value.active === true) return "Aktif";
  if (user.value.active === false) return "Nonaktif";
  return "Status akun tersedia";
});

const accountType = computed(() => {
  if (auth.hasRole("student")) return "Siswa";
  if (auth.hasRole("subject_teacher")) return "Guru Mata Pelajaran";
  if (auth.hasRole("homeroom_teacher")) return "Wali Kelas";
  return "Pengguna";
});

const photoSrc = computed(() => resolveApiUrl(profile.value?.photo_url));
const photoKey = computed(() => profile.value?.photo_version || profile.value?.photo_url || "no-photo");

function formatCalendarDate(value) {
  if (!value || typeof value !== "string") return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatBirthInfo(record) {
  const place = typeof record.birth_place === "string" ? record.birth_place.trim() : "";
  const dateText = formatCalendarDate(record.birth_date);
  if (place && dateText) return `${place}, ${dateText}`;
  return place || dateText || "";
}

function formatAddress(address) {
  if (!address || typeof address !== "object") return "";
  const parts = [
    address.street,
    address.street2,
    address.city,
    address.state_name,
    address.zip,
    address.country_name,
  ]
    .filter((part) => typeof part === "string" && part.trim() !== "")
    .map((part) => part.trim());
  return parts.join(", ");
}

const academicDetails = computed(() => {
  const record = profile.value || {};
  const academicInfo = record.academic_info && typeof record.academic_info === "object"
    ? record.academic_info
    : {};
  let items = [];

  if (isStudent.value) {
    items = [
      { label: "NIS", value: record.nis },
      { label: "NISN", value: record.nisn },
      { label: "Kelas saat ini", value: record.class_name || (record.class_id ? classLabel(record.class_id) : "") },
      {
        label: "Program keahlian",
        value: academicInfo.department_name || (record.department_id ? departmentLabel(record.department_id) : ""),
      },
      { label: "Tahun ajaran aktif", value: academicInfo.academic_year_name },
      { label: "Status siswa", value: studentStatusLabels[record.status] },
    ];
  } else if (isTeacher.value) {
    items = [
      { label: "NIP", value: record.nip },
      { label: "NUPTK", value: record.nuptk },
      { label: "Spesialisasi", value: academicInfo.specialization },
      {
        label: "Status kepegawaian",
        value: record.active === true ? "Aktif" : record.active === false ? "Nonaktif" : "",
      },
    ];
  }

  return items.filter((item) => item.value !== null && item.value !== undefined && String(item.value).trim() !== "");
});

const personalDetails = computed(() => {
  const record = profile.value || {};
  if (record.profile_details_visible === false) return [];

  const items = [
    { label: "Jenis kelamin", value: genderLabels[record.gender] },
    { label: "Tempat & tanggal lahir", value: formatBirthInfo(record) },
    { label: "Agama", value: religionLabels[record.religion] || record.religion },
    { label: "Email", value: record.email },
    { label: "Telepon", value: record.phone },
    { label: "Alamat", value: formatAddress(record.address), fullWidth: true },
  ];

  return items.filter((item) => item.value !== null && item.value !== undefined && String(item.value).trim() !== "");
});

const displayedTeachingAssignments = computed(() => {
  const fromProfile = profile.value?.academic_info?.teaching_assignments;
  if (Array.isArray(fromProfile) && fromProfile.length > 0) {
    return fromProfile
      .filter((item) => item && item.active !== false)
      .map((item) => ({
        id: item.id,
        subject: item.subject_name || (item.subject_id ? subjectLabel(item.subject_id) : "—"),
        meta: [
          item.class_name || (item.class_id ? classLabel(item.class_id) : ""),
          item.academic_year_name || (item.academic_year_id ? academicYearLabel(item.academic_year_id) : ""),
          item.semester_name || "",
        ].filter(Boolean).join(" · "),
      }));
  }
  return teachingAssignments.value.map((item) => ({
    id: item.id,
    subject: subjectLabel(item.subject_id),
    meta: `${classLabel(item.class_id)} · ${academicYearLabel(item.academic_year_id)}`,
  }));
});

async function loadProfile() {
  const current = ++requestId;
  profileLoading.value = true;
  profileError.value = "";
  photoLoadFailed.value = false;
  try {
    if (isStudent.value && user.value.student_id) {
      profile.value = await getStudentDetail(user.value.student_id);
    } else if (isTeacher.value && user.value.teacher_id) {
      profile.value = await getTeacherDetail(user.value.teacher_id);
    } else {
      profile.value = null;
      profileError.value = "Identitas akademik belum tersedia untuk akun ini.";
      return;
    }

    if (current === requestId) {
      auth.setProfilePhoto(profile.value?.photo_url, profile.value?.photo_version);
    }

    const hasEmbeddedAssignments =
      Array.isArray(profile.value?.academic_info?.teaching_assignments) &&
      profile.value.academic_info.teaching_assignments.length > 0;

    if (current === requestId && auth.hasRole("subject_teacher") && !hasEmbeddedAssignments) {
      try {
        teachingAssignments.value = (await getAllMyTeachingAssignments()).filter((item) => item.active);
      } catch (error) {
        if (current !== requestId) return;
        console.error("Gagal memuat penugasan mengajar untuk profil:", error);
        profileError.value = "Biodata tersedia, tetapi daftar penugasan mengajar belum dapat dimuat.";
      }
    }
  } catch (error) {
    if (current !== requestId) return;
    console.error("Gagal memuat biodata profil:", error);
    profileError.value = userFacingError(error, "Sebagian informasi profil belum dapat dimuat. Coba lagi.");
  } finally {
    if (current === requestId) profileLoading.value = false;
  }
}

function openPhotoPicker() {
  photoError.value = "";
  photoInputRef.value?.click();
}

async function handlePhotoSelected(event) {
  const input = event.target;
  const file = input?.files?.[0];
  if (!file) return;

  photoError.value = "";
  const validationError = validateProfilePhotoFile(file);
  if (validationError) {
    photoError.value = validationError;
    input.value = "";
    return;
  }

  photoUploading.value = true;
  try {
    const updatedProfile = await uploadMyProfilePhoto(file);
    profile.value = updatedProfile;
    photoLoadFailed.value = false;
    auth.setProfilePhoto(updatedProfile?.photo_url, updatedProfile?.photo_version);
    toast.success("Foto profil berhasil diperbarui.");
  } catch (error) {
    console.error("Gagal mengunggah foto profil:", error);
    const message = userFacingError(error, "Foto profil belum dapat diunggah. Pastikan format JPG/PNG maksimal 5 MiB.");
    photoError.value = message;
    toast.error(message);
  } finally {
    photoUploading.value = false;
    input.value = "";
  }
}

const initials = computed(() =>
  (profile.value?.name || user.value.name || "SP")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase(),
);

onMounted(loadProfile);
onBeforeUnmount(() => { requestId += 1; });
</script>

<template>
  <DashboardLayout>
    <div class="profile-page">
      <header class="profile-page__heading">
        <div>
          <p class="profile-page__eyebrow">PENGATURAN AKUN</p>
          <h1>Profil {{ accountType }}</h1>
          <p class="profile-page__description">
            Biodata, informasi akademik, dan foto profil yang terhubung ke akun School Portal.
          </p>
        </div>
      </header>

      <BaseAlert v-if="profileError" variant="info" title="Informasi profil terbatas">
        <div class="profile-page__retry">
          <span>{{ profileError }}</span>
          <BaseButton size="sm" variant="outline" :loading="profileLoading" @click="loadProfile">Coba lagi</BaseButton>
        </div>
      </BaseAlert>
      <p v-else-if="profileLoading" class="profile-page__loading" role="status">Memuat biodata akademik…</p>

      <div class="profile-page__grid">
        <section class="profile-card profile-card--identity">
          <div class="profile-card__identity">
            <div class="profile-card__avatar" :class="{ 'profile-card__avatar--image': photoSrc && !photoLoadFailed }">
              <img
                v-if="photoSrc && !photoLoadFailed"
                :key="photoKey"
                :src="photoSrc"
                alt="Foto profil"
                referrerpolicy="no-referrer"
                @error="photoLoadFailed = true"
              />
              <span v-else aria-hidden="true">{{ initials }}</span>
            </div>
            <div class="profile-card__identity-copy">
              <h2>{{ profile?.name || user.name || "Nama tidak tersedia" }}</h2>
              <p>{{ accountType }}</p>
              <span class="profile-card__status">
                <span class="profile-card__status-dot"></span>
                {{ accountStatus }}
              </span>
            </div>
          </div>

          <div v-if="canUploadPhoto" class="profile-photo-controls">
            <input
              ref="photoInputRef"
              type="file"
              class="profile-photo-controls__input"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              :disabled="photoUploading"
              @change="handlePhotoSelected"
            />
            <BaseButton
              size="sm"
              variant="outline"
              :loading="photoUploading"
              :disabled="photoUploading"
              @click="openPhotoPicker"
            >
              {{ photoSrc && !photoLoadFailed ? "Ganti Foto Profil" : "Unggah Foto Profil" }}
            </BaseButton>
            <p class="profile-photo-controls__hint">Format JPG atau PNG, maksimal 5 MiB.</p>
            <BaseAlert v-if="photoError" variant="danger" title="Unggah foto gagal">
              {{ photoError }}
            </BaseAlert>
          </div>

          <div class="profile-card__identity-note">
            Informasi biodata dikelola oleh sekolah. Kamu dapat memperbarui foto profil akunmu sendiri di sini.
          </div>
        </section>

        <div class="profile-page__details-column">
          <section class="profile-card profile-card--details">
            <div class="profile-card__section-heading">
              <h2>Informasi akademik</h2>
              <span>Data sekolah</span>
            </div>
            <dl class="profile-details">
              <div v-for="item in academicDetails" :key="item.label" class="profile-details__item">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
              </div>
              <div class="profile-details__item profile-details__item--roles">
                <dt>Peran</dt>
                <dd>
                  <span v-for="role in visibleRoles" :key="role.key" class="profile-role">
                    {{ role.label }}
                  </span>
                  <span v-if="visibleRoles.length === 0">Tidak tersedia</span>
                </dd>
              </div>
            </dl>
          </section>

          <section v-if="personalDetails.length > 0" class="profile-card profile-card--details">
            <div class="profile-card__section-heading">
              <h2>Biodata &amp; kontak</h2>
              <span>Data pribadi</span>
            </div>
            <dl class="profile-details">
              <div
                v-for="item in personalDetails"
                :key="item.label"
                class="profile-details__item"
                :class="{ 'profile-details__item--full': item.fullWidth }"
              >
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <section
        v-if="auth.hasRole('subject_teacher') && displayedTeachingAssignments.length"
        class="profile-card profile-card--details"
      >
        <div class="profile-card__section-heading">
          <h2>Penugasan mengajar</h2>
          <span>{{ displayedTeachingAssignments.length }} penugasan aktif</span>
        </div>
        <ul class="profile-assignment-list">
          <li v-for="assignment in displayedTeachingAssignments" :key="assignment.id">
            <strong>{{ assignment.subject }}</strong>
            <span>{{ assignment.meta }}</span>
          </li>
        </ul>
      </section>

      <section class="profile-notice">
        <div class="profile-notice__icon" aria-hidden="true">i</div>
        <div>
          <h3>Informasi profil</h3>
          <p>
            Data biodata dan akademik dikelola oleh sekolah dan ditampilkan sesuai informasi yang tersedia untuk akunmu.
          </p>
          <p>
            Hubungi bagian administrasi sekolah jika ada perubahan biodata yang perlu diperbarui.
          </p>
        </div>
      </section>
    </div>
  </DashboardLayout>
</template>

<style scoped>
.profile-page{display:grid;gap:22px;max-width:1100px}
.profile-page__loading{margin:0;padding:12px 0;color:#728099;font-size:12px}
.profile-page__retry{display:flex;align-items:center;justify-content:space-between;gap:12px}
.profile-page__details-column{display:grid;gap:16px;min-width:0}
.profile-assignment-list{display:grid;gap:9px;margin:17px 0 0;padding:0;list-style:none}
.profile-assignment-list li{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px;border:1px solid #e9edf4;border-radius:10px}
.profile-assignment-list strong{color:#263654;font-size:12px}.profile-assignment-list span{color:#718096;font-size:11px;text-align:right}
.profile-page__grid{display:grid;grid-template-columns:minmax(250px,.72fr) minmax(0,1.28fr);gap:17px;align-items:start}
.profile-page__heading{padding-bottom:18px;border-bottom:1px solid #dfe7ed}
.profile-page__heading h1{margin:5px 0 7px;color:#1e2d4a;font:800 clamp(27px,3vw,34px) 'Plus Jakarta Sans',sans-serif;letter-spacing:-.04em}
.profile-page__eyebrow{margin:0;color:#315fe8;font-size:10px;font-weight:800;letter-spacing:1.4px}
.profile-page__description{margin:0;color:#78869d;font-size:12px}
.profile-card{padding:25px;border:1px solid #e7ebf2;border-radius:16px;background:#fff;box-shadow:0 2px 10px rgb(26 48 69 / 4%)}
.profile-card--identity{position:sticky;top:20px;display:flex;flex-direction:column;justify-content:space-between;gap:20px;background:linear-gradient(155deg,#fff 0%,#f4f8fc 100%)}
.profile-card--details{min-width:0}
.profile-card__section-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:15px;border-bottom:1px solid #edf0f5}
.profile-card__section-heading h2{margin:0;color:#263654;font:800 15px 'Plus Jakarta Sans',sans-serif}
.profile-card__section-heading span{color:#8994a7;font-size:10px}
.profile-card__identity-note{padding:13px;border:1px solid #e5ebf2;border-radius:10px;background:#fff;color:#728099;font-size:11px;line-height:1.6}
.profile-card__identity{display:flex;align-items:center;gap:17px}
.profile-card__avatar{display:grid;place-items:center;width:72px;height:72px;flex:0 0 72px;border-radius:20px;background:#eaf0ff;color:#315fe8;font:800 22px 'Plus Jakarta Sans',sans-serif;overflow:hidden;border:2px solid #dfe8ff}
.profile-card__avatar--image{background:#f3f6fb}
.profile-card__avatar img{width:100%;height:100%;object-fit:cover;display:block}
.profile-card__identity-copy h2{margin:0;color:#1e2d4a;font:800 18px 'Plus Jakarta Sans',sans-serif}
.profile-card__identity-copy p{margin:5px 0 8px;color:#78869d;font-size:11px}
.profile-card__status{display:inline-flex;align-items:center;gap:6px;color:#16865d;font-size:10px;font-weight:700}
.profile-card__status-dot{width:7px;height:7px;border-radius:50%;background:#20ad78}
.profile-photo-controls{display:grid;gap:8px;padding-top:4px}
.profile-photo-controls__input{display:none}
.profile-photo-controls__hint{margin:0;color:#78869d;font-size:11px}
.profile-details{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 26px;margin:20px 0 0}
.profile-details__item{min-width:0;padding-bottom:12px;border-bottom:1px solid #edf1f4}
.profile-details__item dt{margin-bottom:7px;color:#8994a7;font-size:10px;font-weight:700}
.profile-details__item dd{margin:0;color:#263654;font-size:12px;font-weight:700;overflow-wrap:anywhere}
.profile-details__item--roles,.profile-details__item--full{grid-column:1/-1}
.profile-details__item--roles dd{display:flex;flex-wrap:wrap;gap:7px}
.profile-role{padding:6px 10px;border-radius:20px;background:#eef3ff;color:#315fe8;font-size:10px}
.profile-notice{display:flex;align-items:flex-start;gap:12px;padding:17px 18px;border:1px solid #e8edf5;border-radius:13px;background:#f8faff}
.profile-notice__icon{display:grid;place-items:center;width:25px;height:25px;flex:0 0 25px;border-radius:50%;background:#e8efff;color:#315fe8;font-weight:800}
.profile-notice h3{margin:2px 0 7px;color:#263654;font-size:12px}
.profile-notice p{margin:0 0 7px;color:#728099;font-size:11px;line-height:1.7}
.profile-notice p:last-child{margin-bottom:0}
@media(max-width:760px){.profile-page__grid{grid-template-columns:1fr}.profile-card--identity{position:static;gap:18px}}
@media(max-width:640px){.profile-card{padding:19px}.profile-details{grid-template-columns:1fr;gap:16px}.profile-details__item--roles,.profile-details__item--full{grid-column:auto}.profile-page__heading h1{font-size:22px}.profile-page__retry,.profile-assignment-list li{align-items:flex-start;flex-direction:column}.profile-assignment-list span{text-align:left}}
</style>
