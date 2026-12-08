<template>
  <RouterView />
  <ToastViewport />
</template>

<script setup>
import { onBeforeUnmount, onMounted } from "vue";
import ToastViewport from "@/components/common/ToastViewport.vue";
import { useToastStore } from "@/stores/toast.store";

const toast = useToastStore();
function onSessionExpired() {
  toast.warning("Sesi berakhir. Silakan masuk kembali.", { key: "session-expired" });
}
onMounted(() => window.addEventListener("school-portal:session-expired", onSessionExpired));
onBeforeUnmount(() => window.removeEventListener("school-portal:session-expired", onSessionExpired));
</script>
