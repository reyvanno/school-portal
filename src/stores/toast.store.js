import { defineStore } from "pinia";
import { ref } from "vue";

let nextToastId = 0;
const timers = new Map();

function safeMessage(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/\b(password|csrf(?:_token)?|session(?:_id)?|access_token|refresh_token|authorization|cookie)\s*[:=]\s*[^\s,;]+/gi, "$1=[disembunyikan]")
    .replace(/\bBearer\s+[^\s,;]+/gi, "Bearer [disembunyikan]")
    .trim()
    .slice(0, 280);
}

export const useToastStore = defineStore("toast", () => {
  const items = ref([]);

  function dismiss(id) {
    const timer = timers.get(id);
    if (timer) clearTimeout(timer);
    timers.delete(id);
    items.value = items.value.filter((toast) => toast.id !== id);
  }

  function add({ type = "info", message, duration, key } = {}) {
    const text = safeMessage(message);
    if (!text || !["success", "error", "warning", "info"].includes(type)) return null;

    if (key) {
      const existing = items.value.find((toast) => toast.key === key);
      if (existing) return existing.id;
    }

    const id = ++nextToastId;
    const delay = Number.isFinite(duration)
      ? duration
      : type === "error" || type === "warning" ? 6500 : 4500;
    items.value.push({ id, type, message: text, key: key || null });

    if (delay > 0) timers.set(id, setTimeout(() => dismiss(id), delay));
    return id;
  }

  return {
    items,
    add,
    dismiss,
    success: (message, options = {}) => add({ ...options, type: "success", message }),
    error: (message, options = {}) => add({ ...options, type: "error", message }),
    warning: (message, options = {}) => add({ ...options, type: "warning", message }),
    info: (message, options = {}) => add({ ...options, type: "info", message }),
  };
});
