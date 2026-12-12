<script setup>
import { computed, ref } from "vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import { formatCurrency, formatQuantity, resolveProductImageUrl } from "../utils/cooperative.formatters";

const props = defineProps({
  product: {
    type: Object,
    required: true,
  },
  cartQty: {
    type: Number,
    default: 0,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["add"]);

const imageBroken = ref(false);
const resolvedImage = computed(() => (imageBroken.value ? null : resolveProductImageUrl(props.product.image_url)));

const isStockLimited = computed(
  () => Boolean(props.product.is_storable && !props.product.is_preorder_item),
);

const isOutOfStock = computed(
  () => isStockLimited.value && props.product.free_qty <= 0,
);

const remainingAddable = computed(() => {
  if (!isStockLimited.value) return Number.POSITIVE_INFINITY;
  return Math.max(0, Math.floor(props.product.free_qty) - props.cartQty);
});

const canAdd = computed(() => !props.disabled && !isOutOfStock.value && remainingAddable.value >= 1);

const availabilityBadge = computed(() => {
  if (props.product.is_preorder_item) {
    return { variant: "info", label: "Pre-Order / Indent" };
  }
  if (props.product.is_storable) {
    if (props.product.free_qty > 0) {
      return { variant: "success", label: `Stok: ${formatQuantity(props.product.free_qty)}` };
    }
    return { variant: "danger", label: "Stok Habis" };
  }
  return { variant: "secondary", label: "Tersedia" };
});

function handleAdd() {
  if (!canAdd.value) return;
  emit("add", props.product);
}
</script>

<template>
  <BaseCard padding="md" hover class="kop-product-card">
    <div class="kop-product-card__media">
      <img
        v-if="resolvedImage"
        :src="resolvedImage"
        :alt="product.name"
        loading="lazy"
        @error="imageBroken = true"
      />
      <div v-else class="kop-product-card__placeholder" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M6 7h12l1 13H5L6 7Z" />
          <path d="M9 7a3 3 0 0 1 6 0" />
        </svg>
      </div>
    </div>

    <div class="kop-product-card__badges">
      <BaseBadge v-if="product.category_label" variant="secondary" size="sm" pill>
        {{ product.category_label }}
      </BaseBadge>
      <BaseBadge :variant="availabilityBadge.variant" size="sm" pill>
        {{ availabilityBadge.label }}
      </BaseBadge>
      <BaseBadge v-if="product.requires_custom_name" variant="primary" size="sm" pill>
        Nama Bordir
      </BaseBadge>
    </div>

    <h3 class="kop-product-card__title">{{ product.name }}</h3>

    <p v-if="product.requires_custom_name" class="kop-product-card__hint">
      Nama custom dapat disesuaikan di keranjang.
    </p>
    <p v-else-if="product.is_preorder_item" class="kop-product-card__hint">
      Dapat dipesan meski stok fisik sedang kosong.
    </p>

    <div class="kop-product-card__footer">
      <div class="kop-product-card__price">
        <span>Harga</span>
        <strong>{{ formatCurrency(product.price, product.currency) }}</strong>
      </div>

      <div class="kop-product-card__action">
        <span v-if="cartQty > 0" class="kop-product-card__in-cart">
          Di keranjang: {{ formatQuantity(cartQty) }}
        </span>
        <BaseButton
          size="sm"
          :variant="cartQty > 0 ? 'outline' : 'primary'"
          :disabled="!canAdd"
          @click="handleAdd"
        >
          {{ isOutOfStock ? "Habis" : remainingAddable < 1 ? "Maksimal Stok" : cartQty > 0 ? "+ Tambah" : "Tambah" }}
        </BaseButton>
      </div>
    </div>
  </BaseCard>
</template>

<style scoped>
.kop-product-card {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.kop-product-card :deep(.base-card__body) {
  display: flex;
  flex-direction: column;
  gap: 10px;
  height: 100%;
}

.kop-product-card__media {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 10px;
  overflow: hidden;
  background: #f5f7fb;
  border: 1px solid #edf0f5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.kop-product-card__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.kop-product-card__placeholder {
  color: #9aa7bd;
}

.kop-product-card__placeholder svg {
  width: 36px;
  height: 36px;
}

.kop-product-card__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.kop-product-card__title {
  margin: 0;
  color: #1b2c50;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
}

.kop-product-card__hint {
  margin: 0;
  color: #697b9a;
  font-size: 11px;
  line-height: 1.5;
}

.kop-product-card__footer {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid #edf0f5;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.kop-product-card__price {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.kop-product-card__price span {
  color: #718096;
  font-size: 10px;
  font-weight: 600;
}

.kop-product-card__price strong {
  color: #1b2c50;
  font-size: 15px;
  font-weight: 800;
}

.kop-product-card__action {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.kop-product-card__in-cart {
  color: #3157d5;
  font-size: 10px;
  font-weight: 700;
}
</style>
