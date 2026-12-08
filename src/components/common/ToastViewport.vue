<script setup>
import { useToastStore } from "@/stores/toast.store";

const toast = useToastStore();
const icons = { success: "✓", error: "!", warning: "⚠", info: "i" };
</script>

<template>
  <Teleport to="body">
    <TransitionGroup
      v-if="toast.items.length"
      name="toast"
      tag="section"
      class="toast-viewport"
      aria-label="Notifikasi"
      aria-live="polite"
      aria-relevant="additions removals"
    >
      <article
        v-for="item in toast.items"
        :key="item.id"
        class="toast-item"
        :class="`toast-item--${item.type}`"
        :role="item.type === 'error' || item.type === 'warning' ? 'alert' : 'status'"
      >
        <span class="toast-item__icon" aria-hidden="true">{{ icons[item.type] }}</span>
        <p class="toast-item__message">{{ item.message }}</p>
        <button
          type="button"
          class="toast-item__close"
          aria-label="Tutup notifikasi"
          @click="toast.dismiss(item.id)"
        >
          ×
        </button>
      </article>
    </TransitionGroup>
  </Teleport>
</template>

<style scoped>
.toast-viewport{position:fixed;z-index:2000;right:18px;bottom:18px;display:grid;width:min(390px,calc(100vw - 28px));max-height:min(65vh,520px);gap:10px;overflow-x:hidden;overflow-y:auto;padding:2px;pointer-events:none;scrollbar-width:thin}
.toast-item{display:flex;align-items:flex-start;gap:11px;padding:14px 13px;border:1px solid #e4e9f2;border-radius:12px;background:#fff;box-shadow:0 14px 38px #1b2c5024;color:#263654;pointer-events:auto}
.toast-item__icon{display:grid;place-items:center;width:23px;height:23px;flex:0 0 23px;border-radius:50%;background:#edf2ff;color:#315fe8;font-size:13px;font-weight:800}
.toast-item__message{flex:1;margin:2px 0 0;font-size:12px;line-height:1.55;overflow-wrap:anywhere}
.toast-item__close{display:grid;place-items:center;width:25px;height:25px;flex:0 0 25px;border:0;border-radius:7px;background:transparent;color:#7b879a;font-size:19px;line-height:1}
.toast-item__close:hover{background:#f2f4f7;color:#344054}
.toast-item--success{border-left:4px solid #12a66a}.toast-item--success .toast-item__icon{background:#e7f8ef;color:#07804f}
.toast-item--error{border-left:4px solid #d92d20}.toast-item--error .toast-item__icon{background:#fff0ee;color:#b42318}
.toast-item--warning{border-left:4px solid #dc9b18}.toast-item--warning .toast-item__icon{background:#fff7e5;color:#9a6700}
.toast-item--info{border-left:4px solid #315fe8}
.toast-enter-active,.toast-leave-active,.toast-move{transition:opacity .18s ease,transform .18s ease}
.toast-enter-from,.toast-leave-to{opacity:0;transform:translateX(12px)}
.toast-leave-active{position:absolute;right:2px;left:2px}
@media(max-width:600px){.toast-viewport{right:10px;bottom:max(10px,env(safe-area-inset-bottom));width:calc(100vw - 20px);max-height:55vh}.toast-item{padding:12px}}
@media(prefers-reduced-motion:reduce){.toast-enter-active,.toast-leave-active,.toast-move{transition:none}}
</style>
