<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/auth.store'
import { navigation } from '../../config/navigation'

defineProps({
  open: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'logout'])

const route = useRoute()
const auth = useAuthStore()

function canAccess(item) {
  if (!auth.isAuthenticated) return false

  if (!Array.isArray(item.allowedRoles) || item.allowedRoles.length === 0) {
    return true
  }

  return item.allowedRoles.some((role) => auth.hasRole(role))
}

const menuItems = computed(() =>
  navigation.reduce((visibleItems, item) => {
    if (Array.isArray(item.children)) {
      const children = item.children.filter(canAccess)

      if (children.length > 0) {
        visibleItems.push({ ...item, children })
      }

      return visibleItems
    }

    if (canAccess(item)) visibleItems.push(item)
    return visibleItems
  }, []),
)

function isItemActive(item) {
  if (item.path) {
    return route.path === item.path || route.path.startsWith(`${item.path}/`)
  }

  return item.children?.some(isItemActive) || false
}
</script>

<template>
  <button
    v-if="open"
    class="sidebar-overlay"
    aria-label="Tutup navigasi"
    @click="emit('close')"
  ></button>

  <aside
    class="sidebar"
    :class="{ 'sidebar--open': open }"
  >
    <div class="sidebar-brand">
      <span class="brand-mark">S</span>

      <span>
        <strong>School Portal</strong>
        <small>Portal Sekolah Digital</small>
      </span>

      <button
        type="button"
        class="icon-button sidebar-close"
        aria-label="Tutup menu"
        @click="emit('close')"
      >
        ×
      </button>
    </div>

    <div class="nav-caption">MENU UTAMA</div>

    <nav class="side-nav">
      <template v-for="item in menuItems" :key="item.label">
        <RouterLink
          v-if="item.path"
          :to="item.path"
          class="side-link"
          :class="{ 'side-link--active': isItemActive(item) }"
          :aria-current="isItemActive(item) ? 'page' : undefined"
          @click="emit('close')"
        >
          <span class="side-icon">{{ item.icon }}</span>
          <span>{{ item.label }}</span>
        </RouterLink>

        <div v-else class="side-nav-group">
          <div
            class="side-link side-nav-group__title"
            :class="{ 'side-link--active': isItemActive(item) }"
          >
            <span class="side-icon">{{ item.icon }}</span>
            <span>{{ item.label }}</span>
          </div>

          <RouterLink
            v-for="child in item.children"
            :key="child.path"
            :to="child.path"
            class="side-link side-nav-child"
            :class="{ 'side-link--active': isItemActive(child) }"
            :aria-current="isItemActive(child) ? 'page' : undefined"
            @click="emit('close')"
          >
            <span class="side-icon">{{ child.icon }}</span>
            <span>{{ child.label }}</span>
          </RouterLink>
        </div>
      </template>
    </nav>

    <div class="sidebar-bottom">
      <div class="sidebar-help">
        <strong>Butuh bantuan?</strong>
        <p>
          Hubungi administrator sekolah untuk bantuan akses portal.
        </p>
      </div>

      <button
        class="side-link logout-link"
        @click="emit('logout')"
      >
        <span class="side-icon">↪</span>
        <span>Keluar</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.side-nav-group__title {
  cursor: default;
}

.side-nav-child {
  min-height: 36px;
  margin-left: 20px;
  padding-left: 12px;
  border-left: 1px solid #1e40af;
  border-radius: 0 8px 8px 0;
  font-size: 13px;
}

.side-nav-child.side-link--active {
  border-left-color: #2563eb;
}
</style>