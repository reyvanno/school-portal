<script setup>
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseTable from "@/components/common/BaseTable.vue";
import { formatCurrency, formatQuantity } from "../utils/cooperative.formatters";

defineProps({
  lines: {
    type: Array,
    default: () => [],
  },
  currency: {
    type: String,
    default: "IDR",
  },
});

const columns = [
  { key: "product_name", label: "Produk" },
  { key: "custom_name_text", label: "Nama Bordir" },
  { key: "qty", label: "Dipesan", align: "right" },
  { key: "pickup", label: "Diambil", align: "center" },
  { key: "price_unit", label: "Harga Satuan", align: "right" },
  { key: "price_subtotal", label: "Subtotal", align: "right" },
];

function pickupVariant(line) {
  if (line.qty_delivered >= line.qty) return "success";
  if (line.qty_delivered > 0) return "info";
  return "secondary";
}
</script>

<template>
  <BaseTable
    :columns="columns"
    :rows="lines"
    empty-text="Tidak ada rincian item pada pesanan ini."
    min-width="640px"
  >
    <template #cell-product_name="{ row }">
      <div class="kop-line-product">
        <strong>{{ row.product_name }}</strong>
        <BaseBadge v-if="row.is_preorder_item" variant="info" size="sm" pill>
          Pre-Order
        </BaseBadge>
      </div>
    </template>

    <template #cell-custom_name_text="{ row }">
      <span v-if="row.custom_name_text" class="kop-line-custom">
        {{ row.custom_name_text }}
      </span>
      <span v-else class="kop-line-muted">—</span>
    </template>

    <template #cell-qty="{ row }">
      {{ formatQuantity(row.qty) }}
    </template>

    <template #cell-pickup="{ row }">
      <div class="kop-line-pickup">
        <BaseBadge :variant="pickupVariant(row)" size="sm" pill>
          {{ formatQuantity(row.qty_delivered) }} / {{ formatQuantity(row.qty) }}
        </BaseBadge>
        <small v-if="row.qty_remaining > 0" class="kop-line-remaining">
          Sisa {{ formatQuantity(row.qty_remaining) }}
        </small>
      </div>
    </template>

    <template #cell-price_unit="{ row }">
      {{ formatCurrency(row.price_unit, currency) }}
    </template>

    <template #cell-price_subtotal="{ row }">
      <strong>{{ formatCurrency(row.price_subtotal, currency) }}</strong>
    </template>
  </BaseTable>
</template>

<style scoped>
.kop-line-product {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.kop-line-product strong {
  color: #1b2c50;
  font-weight: 600;
}

.kop-line-custom {
  color: #3157d5;
  font-weight: 600;
}

.kop-line-muted {
  color: #98a2b3;
}

.kop-line-pickup {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}

.kop-line-remaining {
  color: #697b9a;
  font-size: 10px;
}
</style>
