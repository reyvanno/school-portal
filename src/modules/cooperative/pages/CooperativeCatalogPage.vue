<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink, useRouter } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseModal from "@/components/common/BaseModal.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSearch from "@/components/common/BaseSearch.vue";
import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { useAuthStore } from "@/stores/auth.store";
import { useToastStore } from "@/stores/toast.store";
import CooperativeCartPanel from "../components/CooperativeCartPanel.vue";
import CooperativeProductCard from "../components/CooperativeProductCard.vue";
import { createOrder, getCatalog } from "../services/cooperative.service";
import {
  extractApiErrorMessage,
  formatQuantity,
  markOrderAsQrisSelected,
} from "../utils/cooperative.formatters";

const router = useRouter();
const auth = useAuthStore();
const toast = useToastStore();

const student = ref(null);
const categories = ref([]);
const items = ref([]);
const metadata = ref(null);

const selectedCategory = ref("all");
const searchQuery = ref("");
const debouncedSearch = ref("");
const currentPage = ref(1);
const perPage = 12;

const loading = ref(false);
const errorMessage = ref("");
const isForbidden = ref(false);

const cartItems = ref([]);
const paymentMethod = ref("cash");
const submitting = ref(false);
const submitError = ref("");
const mobileCartOpen = ref(false);

let requestId = 0;
let searchTimer = null;

const categoryOptions = computed(() => [
  { value: "all", label: "Semua Kategori" },
  ...categories.value.map((cat) => ({ value: cat.value, label: cat.label })),
]);

const cartQtyByProductId = computed(() => {
  const map = {};
  for (const entry of cartItems.value) {
    map[entry.product.id] = entry.qty;
  }
  return map;
});

const totalCartUnits = computed(() =>
  cartItems.value.reduce((sum, entry) => sum + entry.qty, 0),
);

const hasActiveFilter = computed(
  () => selectedCategory.value !== "all" || Boolean(debouncedSearch.value.trim()),
);

async function loadCatalog() {
  const id = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  isForbidden.value = false;

  try {
    const result = await getCatalog({
      category: selectedCategory.value,
      search: debouncedSearch.value,
      page: currentPage.value,
      per_page: perPage,
    });
    if (id !== requestId) return;
    student.value = result.data.student;
    categories.value = result.data.categories;
    items.value = result.data.items;
    metadata.value = result.meta;
  } catch (error) {
    if (id !== requestId) return;
    isForbidden.value = error.response?.status === 403;
    errorMessage.value = extractApiErrorMessage(error, "Katalog koperasi gagal dimuat.");
  } finally {
    if (id === requestId) loading.value = false;
  }
}

function handleCategoryChange(value) {
  selectedCategory.value = value || "all";
  currentPage.value = 1;
}

function handleSearchInput(value) {
  searchQuery.value = value;
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    debouncedSearch.value = value.trim();
    currentPage.value = 1;
  }, 350);
}

function handleSearchSubmit(value) {
  if (searchTimer) clearTimeout(searchTimer);
  debouncedSearch.value = String(value || "").trim();
  currentPage.value = 1;
}

function handleSearchClear() {
  if (searchTimer) clearTimeout(searchTimer);
  searchQuery.value = "";
  debouncedSearch.value = "";
  currentPage.value = 1;
}

function resetFilters() {
  if (searchTimer) clearTimeout(searchTimer);
  selectedCategory.value = "all";
  searchQuery.value = "";
  debouncedSearch.value = "";
  currentPage.value = 1;
}

function changePage(page) {
  if (page !== currentPage.value) {
    currentPage.value = page;
  }
}

function addToCart(product) {
  submitError.value = "";
  const existing = cartItems.value.find((entry) => entry.product.id === product.id);
  const stockLimited = product.is_storable && !product.is_preorder_item;
  const maxAllowed = stockLimited ? Math.floor(product.free_qty) : Number.POSITIVE_INFINITY;

  if (stockLimited && maxAllowed <= 0) return;

  if (existing) {
    if (existing.qty + 1 > maxAllowed) {
      toast.warning(`Stok "${product.name}" tersisa ${formatQuantity(maxAllowed)}.`);
      return;
    }
    existing.qty += 1;
    return;
  }

  const defaultCustomName = product.requires_custom_name
    ? student.value?.name || auth.user?.name || ""
    : "";

  cartItems.value.push({
    product,
    qty: 1,
    custom_name_text: defaultCustomName,
  });
}

function updateCartQty({ productId, qty }) {
  submitError.value = "";
  const entry = cartItems.value.find((item) => item.product.id === productId);
  if (!entry) return;
  entry.qty = qty;
}

function updateCustomName({ productId, customName }) {
  submitError.value = "";
  const entry = cartItems.value.find((item) => item.product.id === productId);
  if (!entry) return;
  entry.custom_name_text = customName;
}

function removeCartItem(productId) {
  submitError.value = "";
  cartItems.value = cartItems.value.filter((item) => item.product.id !== productId);
}

function clearCart() {
  submitError.value = "";
  cartItems.value = [];
}

async function handleSubmitOrder() {
  if (submitting.value || cartItems.value.length === 0) return;
  submitError.value = "";
  submitting.value = true;
  const selectedMethod = paymentMethod.value;

  try {
    const order = await createOrder({
      payment_method_choice: selectedMethod,
      items: cartItems.value.map((entry) => ({
        product_id: entry.product.id,
        qty: entry.qty,
        ...(entry.product.requires_custom_name
          ? { custom_name_text: String(entry.custom_name_text || "").trim() }
          : {}),
      })),
    });

    if (selectedMethod === "transfer") {
      markOrderAsQrisSelected(order.id);
    }

    cartItems.value = [];
    mobileCartOpen.value = false;
    toast.success(`Pesanan ${order.name} berhasil dibuat.`);
    await router.push({
      name: "cooperative-order-detail",
      params: { id: order.id },
      query: {
        created: "1",
        ...(selectedMethod === "transfer" ? { qris: "1" } : {}),
      },
    });
  } catch (error) {
    submitError.value = extractApiErrorMessage(error, "Pesanan gagal diproses. Coba kembali.");
  } finally {
    submitting.value = false;
  }
}

watch([selectedCategory, debouncedSearch, currentPage], loadCatalog, { immediate: true });

onBeforeUnmount(() => {
  requestId++;
  if (searchTimer) clearTimeout(searchTimer);
});
</script>

<template>
  <DashboardLayout>
    <section class="kop-page">
      <header class="kop-page__header">
        <div>
          <span class="kop-eyebrow">KOPERASI SEKOLAH</span>
          <h1>Katalog Koperasi</h1>
          <p>Pesan seragam, dasi, bed nama, dan perlengkapan sekolah secara daring.</p>
        </div>

        <div class="kop-page__header-actions">
          <BaseButton
            class="kop-mobile-cart-btn"
            variant="primary"
            size="sm"
            @click="mobileCartOpen = true"
          >
            Keranjang ({{ formatQuantity(totalCartUnits) }})
          </BaseButton>
          <RouterLink :to="{ name: 'cooperative-orders' }" class="kop-link-btn">
            <BaseButton variant="outline" size="sm">
              Pesanan Saya →
            </BaseButton>
          </RouterLink>
        </div>
      </header>

      <BaseCard v-if="student" padding="sm" class="kop-student-bar">
        <div class="kop-student-bar__inner">
          <div class="kop-student-bar__identity">
            <strong>{{ student.name }}</strong>
            <div class="kop-student-bar__badges">
              <BaseBadge v-if="student.nis" variant="secondary" size="sm" pill>
                NIS: {{ student.nis }}
              </BaseBadge>
              <BaseBadge v-if="student.student_class" variant="primary" size="sm" pill>
                {{ student.student_class }}
              </BaseBadge>
              <BaseBadge v-if="student.major" variant="info" size="sm" pill>
                {{ student.major }}
              </BaseBadge>
            </div>
          </div>
          <span v-if="student.cohort" class="kop-student-bar__cohort">
            Tahun Ajaran {{ student.cohort }}
          </span>
        </div>
      </BaseCard>

      <div class="kop-layout">
        <div class="kop-layout__main">
          <BaseCard padding="md">
            <div class="kop-filters">
              <div class="kop-filters__search">
                <BaseSearch
                  :model-value="searchQuery"
                  placeholder="Cari produk koperasi..."
                  aria-label="Cari produk koperasi"
                  :disabled="isForbidden"
                  @update:model-value="handleSearchInput"
                  @search="handleSearchSubmit"
                  @clear="handleSearchClear"
                />
              </div>
              <div class="kop-filters__category">
                <BaseSelect
                  :model-value="selectedCategory"
                  :options="categoryOptions"
                  placeholder="Semua Kategori"
                  :disabled="isForbidden"
                  @update:model-value="handleCategoryChange"
                />
              </div>
            </div>

            <BaseAlert
              v-if="errorMessage"
              :variant="isForbidden ? 'warning' : 'danger'"
              :title="isForbidden ? 'Akses Koperasi Dibatasi' : 'Katalog gagal dimuat'"
              class="kop-alert-gap"
            >
              <div class="kop-error-row">
                <span>{{ errorMessage }}</span>
                <BaseButton v-if="!isForbidden" size="sm" variant="outline" @click="loadCatalog">
                  Coba lagi
                </BaseButton>
              </div>
            </BaseAlert>

            <div v-else-if="loading" class="kop-skeleton-grid">
              <BaseSkeleton variant="rounded" height="240px" :count="3" />
            </div>

            <BaseEmptyState
              v-else-if="items.length === 0"
              title="Produk tidak ditemukan"
              :description="
                hasActiveFilter
                  ? 'Tidak ada produk koperasi yang sesuai dengan filter atau kata kunci pencarian.'
                  : 'Belum ada produk koperasi yang tersedia saat ini.'
              "
            >
              <template v-if="hasActiveFilter" #action>
                <BaseButton size="sm" variant="outline" @click="resetFilters">
                  Reset Filter
                </BaseButton>
              </template>
            </BaseEmptyState>

            <template v-else>
              <div class="kop-product-grid">
                <CooperativeProductCard
                  v-for="item in items"
                  :key="item.id"
                  :product="item"
                  :cart-qty="cartQtyByProductId[item.id] || 0"
                  :disabled="submitting || isForbidden"
                  @add="addToCart"
                />
              </div>

              <BasePagination
                v-if="metadata && metadata.total > 0"
                class="kop-pagination"
                :model-value="currentPage"
                :total-items="metadata.total"
                :per-page="metadata.per_page"
                @page-change="changePage"
              />
            </template>
          </BaseCard>
        </div>

        <aside class="kop-layout__cart" aria-label="Keranjang Belanja">
          <CooperativeCartPanel
            :items="cartItems"
            :payment-method="paymentMethod"
            :submitting="submitting"
            :submit-error="submitError"
            :disabled="isForbidden"
            @update:payment-method="paymentMethod = $event"
            @update-qty="updateCartQty"
            @update-custom-name="updateCustomName"
            @remove-item="removeCartItem"
            @clear-cart="clearCart"
            @submit="handleSubmitOrder"
          />
        </aside>
      </div>

      <BaseModal
        v-model="mobileCartOpen"
        title="Keranjang & Checkout Koperasi"
        width="lg"
        :closeable="!submitting"
        :close-on-overlay="!submitting"
        :close-on-escape="!submitting"
      >
        <CooperativeCartPanel
          :items="cartItems"
          :payment-method="paymentMethod"
          :submitting="submitting"
          :submit-error="submitError"
          :disabled="isForbidden"
          @update:payment-method="paymentMethod = $event"
          @update-qty="updateCartQty"
          @update-custom-name="updateCustomName"
          @remove-item="removeCartItem"
          @clear-cart="clearCart"
          @submit="handleSubmitOrder"
        />
      </BaseModal>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.kop-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.kop-page__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.kop-eyebrow {
  color: #3157d5;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
}

.kop-page__header h1 {
  margin: 8px 0 6px;
  color: #1b2c50;
  font: 800 24px "Plus Jakarta Sans", sans-serif;
}

.kop-page__header p {
  margin: 0;
  color: #697b9a;
  font-size: 13px;
  line-height: 1.6;
}

.kop-page__header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.kop-link-btn {
  text-decoration: none;
}

.kop-mobile-cart-btn {
  display: none;
}

.kop-student-bar__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.kop-student-bar__identity {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.kop-student-bar__identity strong {
  color: #1b2c50;
  font-size: 14px;
}

.kop-student-bar__badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.kop-student-bar__cohort {
  color: #697b9a;
  font-size: 12px;
  font-weight: 600;
}

.kop-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 18px;
  align-items: start;
}

.kop-layout__main {
  min-width: 0;
}

.kop-layout__cart {
  position: sticky;
  top: 16px;
  max-height: calc(100dvh - 104px);
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.kop-filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 230px;
  gap: 12px;
  margin-bottom: 18px;
}

.kop-alert-gap {
  margin-top: 6px;
}

.kop-error-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.kop-skeleton-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.kop-product-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.kop-pagination {
  margin-top: 20px;
}

@media (max-width: 1240px) {
  .kop-product-grid,
  .kop-skeleton-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 1060px) {
  .kop-layout {
    grid-template-columns: 1fr;
  }

  .kop-layout__cart {
    display: none;
  }

  .kop-mobile-cart-btn {
    display: inline-flex;
  }
}

@media (max-width: 650px) {
  .kop-filters {
    grid-template-columns: 1fr;
  }

  .kop-product-grid,
  .kop-skeleton-grid {
    grid-template-columns: 1fr;
  }
}
</style>
