import api from "@/api/client";
import { getCsrfToken } from "@/services/auth.service";

const OWN_PROFILE_PHOTO_ENDPOINT = "/api/v1/academy/profile/photo";

export const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PROFILE_PHOTO_EXTENSIONS = ["jpg", "jpeg", "png"];
export const PROFILE_PHOTO_MIME_TYPES = ["image/jpeg", "image/png"];

export function validateProfilePhotoFile(file) {
  if (!file || typeof file.name !== "string") {
    return "Pilih berkas gambar terlebih dahulu.";
  }

  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  if (!PROFILE_PHOTO_EXTENSIONS.includes(extension)) {
    return "Format foto harus JPG, JPEG, atau PNG.";
  }

  if (file.type && !PROFILE_PHOTO_MIME_TYPES.includes(file.type)) {
    return "Tipe berkas foto harus image/jpeg atau image/png.";
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    return "Berkas foto kosong dan tidak dapat diunggah.";
  }

  if (file.size > PROFILE_PHOTO_MAX_BYTES) {
    return "Ukuran foto maksimal 5 MiB.";
  }

  return "";
}

/**
 * Mengunggah atau mengganti foto profil akun sendiri (siswa/guru).
 * Identitas diturunkan penuh dari session Odoo; tidak mengirim ID target atau field biodata.
 */
export async function uploadMyProfilePhoto(file) {
  const validationError = validateProfilePhotoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const token = await getCsrfToken();
  const form = new FormData();
  form.append("photo", file, file.name);
  form.append("csrf_token", token);

  const response = await api.post(OWN_PROFILE_PHOTO_ENDPOINT, form, {
    headers: {
      "X-CSRF-Token": token,
      "Content-Type": undefined,
    },
  });

  const payload = response.data;
  if (payload?.success !== true || !payload.data || !Number.isSafeInteger(payload.data.id)) {
    throw new Error(payload?.error?.message || "Format respons foto profil tidak sesuai kontrak API.");
  }

  return payload.data;
}
