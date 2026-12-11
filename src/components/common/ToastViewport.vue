<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { useToastStore } from "@/stores/toast.store";

const toast = useToastStore();
const route = useRoute();
const topOffset = computed(() => route.meta.requiresAuth ? "82px" : "16px");
</script>

<template>
  <Teleport to="body">
    <TransitionGroup
      name="toast"
      tag="section"
      class="toast-viewport"
      :style="{ '--toast-top-offset': topOffset }"
      role="region"
      aria-label="Notifikasi"
      aria-live="polite"
      aria-relevant="additions text"
      aria-atomic="false"
    >
      <article
        v-for="item in toast.items"
        :key="item.id"
        class="toast-item"
        :class="`toast-item--${item.type}`"
        :role="item.type === 'error' || item.type === 'warning' ? 'alert' : 'status'"
      >
        <span class="toast-item__icon" aria-hidden="true">
          <svg v-if="item.type === 'success'" viewBox="0 0 24 24" fill="none"><path d="m5 12.5 4.5 4.5L19 7" /></svg>
          <svg v-else-if="item.type === 'error' || item.type === 'warning'" viewBox="0 0 24 24" fill="none"><path d="M12 8v5m0 3h.01M10.3 3.9 2.9 17a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg>
          <svg v-else viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01" /></svg>
        </span>
        <p class="toast-item__message">{{ item.message }}</p>
        <button
          type="button"
          class="toast-item__close"
          aria-label="Tutup notifikasi"
          @click="toast.dismiss(item.id)"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </article>
    </TransitionGroup>
  </Teleport>
</template>

<style scoped>
.toast-viewport{position:fixed;z-index:2000;top:max(var(--toast-top-offset,16px),env(safe-area-inset-top));right:18px;display:grid;width:min(390px,calc(100vw - 28px));max-height:min(65vh,520px);gap:10px;overflow-x:hidden;overflow-y:auto;padding:2px;pointer-events:none;scrollbar-width:thin;overscroll-behavior:contain}
.toast-item{display:flex;align-items:flex-start;gap:11px;padding:14px 13px;border:1px solid #e4e9f2;border-radius:12px;background:#fff;box-shadow:0 14px 38px #1b2c5024;color:#263654;pointer-events:auto}
.toast-item__icon{display:grid;place-items:center;width:25px;height:25px;flex:0 0 25px;border-radius:50%;background:#edf2ff;color:#315fe8}
.toast-item__icon svg{width:16px;height:16px;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.toast-item__message{flex:1;margin:2px 0 0;font-size:12px;line-height:1.55;overflow-wrap:anywhere}
.toast-item__close{display:grid;place-items:center;width:29px;height:29px;flex:0 0 29px;border:0;border-radius:7px;background:transparent;color:#7b879a}
.toast-item__close svg{width:17px;height:17px;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.toast-item__close:hover{background:#f2f4f7;color:#344054}.toast-item__close:focus-visible{outline:3px solid #a9c0ff;outline-offset:2px}
.toast-item--success{border-left:4px solid #12a66a}.toast-item--success .toast-item__icon{background:#e7f8ef;color:#07804f}
.toast-item--error{border-left:4px solid #d92d20}.toast-item--error .toast-item__icon{background:#fff0ee;color:#b42318}
.toast-item--warning{border-left:4px solid #dc9b18}.toast-item--warning .toast-item__icon{background:#fff7e5;color:#9a6700}
.toast-item--info{border-left:4px solid #315fe8}
.toast-enter-active,.toast-leave-active,.toast-move{transition:opacity .2s ease,transform .2s ease}
.toast-enter-from,.toast-leave-to{opacity:0;transform:translateY(-8px) translateX(8px)}
.toast-leave-active{position:absolute;right:2px;left:2px}
@media(max-width:600px){.toast-viewport{top:max(var(--toast-top-offset,12px),env(safe-area-inset-top));right:10px;width:calc(100vw - 20px);max-height:55vh}.toast-item{padding:12px}}
@media(prefers-reduced-motion:reduce){.toast-enter-active,.toast-leave-active,.toast-move{transition:none}}
</style>
