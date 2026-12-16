<script setup>
import { computed, ref } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseInput from "@/components/common/BaseInput.vue";
import BaseModal from "@/components/common/BaseModal.vue";
import BaseRadio from "@/components/common/BaseRadio.vue";
import qrisKoperasiImg from "@/assets/qris-koperasi.jpeg";
import {
  PAYMENT_METHOD_OPTIONS,
  formatCurrency,
  formatQuantity,
  getPaymentMethodLabel,
} from "../utils/cooperative.formatters";

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  paymentMethod: {
    type: String,
    default: "cash",
  },
  submitting: {
    type: Boolean,
    default: false,
  },
  submitError: {
    type: String,
    default: "",
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits([
  "update-qty",
  "update-custom-name",
  "remove-item",
  "clear-cart",
  "update:paymentMethod",
  "submit",
]);

const confirmOpen = ref(false);

const totalItemsCount = computed(() =>
  props.items.reduce((sum, item) => sum + item.qty, 0),
);

const grandTotal = computed(() =>
  props.items.reduce((sum, item) => sum + item.product.price * item.qty, 0),
);

const currency = computed(() => props.items[0]?.product?.currency || "IDR");

const missingCustomNameItems = computed(() =>
  props.items.filter(
    (item) => item.product.requires_custom_name && !String(item.custom_name_text || "").trim(),
  ),
);

const canCheckout = computed(
  () =>
    !props.disabled &&
    !props.submitting &&
    props.items.length > 0 &&
    missingCustomNameItems.value.length === 0,
);

function maxQuantity(item) {
  if (item.product.is_storable && !item.product.is_preorder_item) {
    return Math.max(1, Math.floor(item.product.free_qty));
  }
  return null;
}

function stepQuantity(item, delta) {
  const next = item.qty + delta;
  if (next <= 0) {
    emit("remove-item", item.product.id);
    return;
  }
  const max = maxQuantity(item);
  const clamped = max !== null ? Math.min(max, next) : next;
  emit("update-qty", { productId: item.product.id, qty: clamped });
}

function handleManualQty(item, rawValue) {
  const parsed = Number.parseInt(String(rawValue || ""), 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    emit("update-qty", { productId: item.product.id, qty: 1 });
    return;
  }
  const max = maxQuantity(item);
  const clamped = max !== null ? Math.min(max, parsed) : parsed;
  emit("update-qty", { productId: item.product.id, qty: clamped });
}

function openConfirm() {
  if (!canCheckout.value) return;
  confirmOpen.value = true;
}

function confirmSubmit() {
  if (!canCheckout.value) return;
  confirmOpen.value = false;
  emit("submit");
}
</script>

<template>
  <BaseCard padding="md" class="kop-cart">
    <template #header>
      <div class="kop-cart__header">
        <div>
          <h2>Keranjang Belanja</h2>
          <p>{{ items.length }} produk · {{ formatQuantity(totalItemsCount) }} item</p>
        </div>
        <BaseButton
          v-if="items.length > 0"
          size="sm"
          variant="ghost"
          :disabled="submitting"
          @click="emit('clear-cart')"
        >
          Kosongkan
        </BaseButton>
      </div>
    </template>

    <BaseAlert v-if="submitError" variant="danger" title="Pesanan gagal dikirim" class="kop-cart__alert">
      {{ submitError }}
    </BaseAlert>

    <BaseEmptyState
      v-if="items.length === 0"
      size="sm"
      title="Keranjang masih kosong"
      description="Pilih atribut atau produk koperasi di katalog untuk mulai memesan."
    />

    <div v-else class="kop-cart__body">
      <div class="kop-cart__scroll-area">
        <ul class="kop-cart__list">
          <li v-for="item in items" :key="item.product.id" class="kop-cart__item">
            <div class="kop-cart__item-top">
              <div class="kop-cart__item-title">
                <strong>{{ item.product.name }}</strong>
                <div class="kop-cart__item-meta">
                  <span>{{ formatCurrency(item.product.price, item.product.currency) }} / pcs</span>
                  <BaseBadge v-if="item.product.is_preorder_item" variant="info" size="sm" pill>
                    Pre-Order
                  </BaseBadge>
                </div>
              </div>
              <button
                type="button"
                class="kop-cart__remove"
                :disabled="submitting"
                :aria-label="`Hapus ${item.product.name}`"
                @click="emit('remove-item', item.product.id)"
              >
                ×
              </button>
            </div>

            <div class="kop-cart__qty-row">
              <div class="kop-cart__stepper">
                <button
                  type="button"
                  class="kop-cart__step-btn"
                  :disabled="submitting"
                  aria-label="Kurangi jumlah"
                  @click="stepQuantity(item, -1)"
                >
                  −
                </button>
                <input
                  type="number"
                  class="kop-cart__qty-input"
                  min="1"
                  :max="maxQuantity(item) ?? undefined"
                  :value="item.qty"
                  :disabled="submitting"
                  :aria-label="`Jumlah ${item.product.name}`"
                  @change="handleManualQty(item, $event.target.value)"
                />
                <button
                  type="button"
                  class="kop-cart__step-btn"
                  :disabled="submitting || (maxQuantity(item) !== null && item.qty >= maxQuantity(item))"
                  aria-label="Tambah jumlah"
                  @click="stepQuantity(item, 1)"
                >
                  +
                </button>
              </div>
              <strong class="kop-cart__subtotal">
                {{ formatCurrency(item.product.price * item.qty, item.product.currency) }}
              </strong>
            </div>

            <div v-if="item.product.requires_custom_name" class="kop-cart__custom-name">
              <BaseInput
                size="sm"
                label="Nama pada Bed / Bordir"
                placeholder="Contoh: BUDI SANTOSO"
                required
                :disabled="submitting"
                :model-value="item.custom_name_text"
                :error="!String(item.custom_name_text || '').trim() ? 'Nama bordir wajib diisi.' : ''"
                @update:model-value="emit('update-custom-name', { productId: item.product.id, customName: $event })"
              />
            </div>
          </li>
        </ul>

        <div class="kop-cart__payment">
          <span class="kop-cart__section-label">Metode Pembayaran</span>
          <div class="kop-cart__radios">
            <BaseRadio
              v-for="option in PAYMENT_METHOD_OPTIONS"
              :key="option.value"
              name="kop-payment-method"
              :value="option.value"
              :model-value="paymentMethod"
              :label="option.label"
              :description="option.description"
              :disabled="submitting"
              @update:model-value="emit('update:paymentMethod', $event)"
            />
          </div>
        </div>

        <BaseAlert
          variant="info"
          :title="paymentMethod === 'transfer' ? 'Pembayaran via QRIS Koperasi' : 'Pembayaran Tunai di Loket Koperasi'"
        >
          {{
            paymentMethod === "transfer"
              ? "Setelah klik konfirmasi pesanan, pop-up kode QRIS Koperasi langsung terbuka. Scan QRIS sesuai nominal, cetak/unduh Invoice + QRIS, lalu tunjukkan bukti bayar saat mengambil barang di loket."
              : "Pesanan akan tercatat dengan status Menunggu Pembayaran. Unduh Invoice PDF dan bayar tunai langsung di loket Koperasi pada saat pengambilan barang."
          }}
        </BaseAlert>

        <BaseAlert v-if="missingCustomNameItems.length > 0" variant="warning" title="Lengkapi nama bordir">
          Isi nama custom pada semua item berlabel Nama Bordir sebelum membuat pesanan.
        </BaseAlert>
      </div>

      <div class="kop-cart__checkout-bar">
        <div class="kop-cart__summary">
          <span>Total Pembayaran</span>
          <strong>{{ formatCurrency(grandTotal, currency) }}</strong>
        </div>

        <BaseButton
          block
          size="lg"
          :loading="submitting"
          :disabled="!canCheckout"
          @click="openConfirm"
        >
          Buat Pesanan
        </BaseButton>
      </div>
    </div>

    <BaseModal
      v-model="confirmOpen"
      title="Konfirmasi Pesanan Koperasi"
      width="md"
      :closeable="!submitting"
      :close-on-overlay="!submitting"
      :close-on-escape="!submitting"
    >
      <div class="kop-confirm">
        <p class="kop-confirm__intro">
          Periksa kembali rincian item, ejaan nama bordir, dan metode pembayaran sebelum membuat pesanan resmi.
        </p>

        <ul class="kop-confirm__list">
          <li v-for="item in items" :key="item.product.id">
            <div>
              <strong>{{ item.product.name }}</strong>
              <small>
                {{ formatQuantity(item.qty) }} × {{ formatCurrency(item.product.price, item.product.currency) }}
              </small>
              <small v-if="item.product.requires_custom_name && item.custom_name_text" class="kop-confirm__badge-text">
                Nama Bordir: "{{ item.custom_name_text.trim() }}"
              </small>
            </div>
            <strong>{{ formatCurrency(item.product.price * item.qty, item.product.currency) }}</strong>
          </li>
        </ul>

        <div class="kop-confirm__meta">
          <div>
            <span>Metode Pembayaran</span>
            <strong>{{ getPaymentMethodLabel(paymentMethod) }}</strong>
          </div>
          <div>
            <span>Total Tagihan</span>
            <strong>{{ formatCurrency(grandTotal, currency) }}</strong>
          </div>
        </div>

        <div v-if="paymentMethod === 'transfer'" class="kop-confirm__qris-preview">
          <img :src="qrisKoperasiImg" alt="Pratinjau QRIS Koperasi" />
          <div>
            <strong>Pembayaran via QRIS Koperasi</strong>
            <p>
              Setelah Anda menekan <strong>Ya, Konfirmasi &amp; Buat Pesanan</strong>, pop-up kode QRIS ukuran penuh
              beserta tombol <strong>Cetak Invoice + QRIS</strong> akan langsung tampil di layar.
            </p>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="kop-confirm__actions">
          <BaseButton variant="outline" :disabled="submitting" @click="confirmOpen = false">
            Periksa Lagi
          </BaseButton>
          <BaseButton variant="primary" :loading="submitting" @click="confirmSubmit">
            Ya, Konfirmasi &amp; Buat Pesanan
          </BaseButton>
        </div>
      </template>
    </BaseModal>
  </BaseCard>
</template>

<style scoped>
.kop-cart {
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 104px);
  overflow: hidden;
}

.kop-cart :deep(.base-card__header) {
  flex: 0 0 auto;
}

.kop-cart :deep(.base-card__body) {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.kop-cart__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}

.kop-cart__header h2 {
  margin: 0;
  color: #1b2c50;
  font-size: 16px;
  font-weight: 700;
}

.kop-cart__header p {
  margin: 3px 0 0;
  color: #697b9a;
  font-size: 12px;
}

.kop-cart__alert {
  margin-bottom: 12px;
}

.kop-cart__body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.kop-cart__scroll-area {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-gutter: stable;
  padding-right: 4px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.kop-cart__checkout-bar {
  flex: 0 0 auto;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #edf0f5;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.kop-cart__list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.kop-cart__item {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px solid #e9edf4;
  border-radius: 10px;
  background: #fbfcfe;
}

.kop-cart__item-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.kop-cart__item-title strong {
  display: block;
  color: #1b2c50;
  font-size: 13px;
  line-height: 1.4;
}

.kop-cart__item-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 3px;
  color: #718096;
  font-size: 11px;
}

.kop-cart__remove {
  border: none;
  background: transparent;
  color: #98a2b3;
  font-size: 18px;
  line-height: 1;
  padding: 2px 6px;
  border-radius: 6px;
  cursor: pointer;
}

.kop-cart__remove:hover:not(:disabled) {
  background: #fef3f2;
  color: #b42318;
}

.kop-cart__qty-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.kop-cart__stepper {
  display: inline-flex;
  align-items: center;
  border: 1px solid #dce3ef;
  border-radius: 8px;
  background: #fff;
  overflow: hidden;
}

.kop-cart__step-btn {
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: #344054;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}

.kop-cart__step-btn:hover:not(:disabled) {
  background: #f2f5fb;
}

.kop-cart__step-btn:disabled {
  color: #cbd5e1;
  cursor: not-allowed;
}

.kop-cart__qty-input {
  width: 44px;
  height: 28px;
  border: none;
  border-inline: 1px solid #edf0f5;
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  color: #1b2c50;
}

.kop-cart__subtotal {
  color: #1b2c50;
  font-size: 13px;
  font-weight: 700;
}

.kop-cart__payment {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid #edf0f5;
}

.kop-cart__section-label {
  color: #344054;
  font-size: 12px;
  font-weight: 700;
}

.kop-cart__radios {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.kop-cart__summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: #f3f6fd;
  border: 1px solid #dce6ff;
}

.kop-cart__summary span {
  color: #344563;
  font-size: 12px;
  font-weight: 600;
}

.kop-cart__summary strong {
  color: #1b2c50;
  font-size: 18px;
  font-weight: 800;
}

.kop-confirm {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.kop-confirm__intro {
  margin: 0;
  color: #697b9a;
  font-size: 13px;
  line-height: 1.55;
}

.kop-confirm__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.kop-confirm__list li {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid #e9edf4;
  border-radius: 8px;
}

.kop-confirm__list li > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.kop-confirm__list strong {
  color: #1b2c50;
  font-size: 13px;
}

.kop-confirm__list small {
  color: #697b9a;
  font-size: 11px;
}

.kop-confirm__badge-text {
  color: #3157d5 !important;
  font-weight: 600;
}

.kop-confirm__meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
  background: #f8fafd;
  border: 1px solid #e9edf4;
}

.kop-confirm__meta div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.kop-confirm__meta span {
  color: #718096;
  font-size: 11px;
}

.kop-confirm__meta strong {
  color: #1b2c50;
  font-size: 14px;
}

.kop-confirm__qris-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid #cfe0ff;
  border-radius: 10px;
  background: #f4f8ff;
}

.kop-confirm__qris-preview img {
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #dce6f5;
  background: #fff;
  flex-shrink: 0;
}

.kop-confirm__qris-preview strong {
  display: block;
  color: #1b2c50;
  font-size: 12.5px;
  margin-bottom: 3px;
}

.kop-confirm__qris-preview p {
  margin: 0;
  color: #4a5e7a;
  font-size: 11.5px;
  line-height: 1.45;
}

.kop-confirm__actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}

@media (max-width: 520px) {
  .kop-confirm__meta {
    grid-template-columns: 1fr;
  }
}
</style>
