<script setup>
import { computed } from "vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import { getKoperasiStatusMeta, getPaymentStateMeta } from "../utils/cooperative.formatters";

const props = defineProps({
  status: {
    type: String,
    required: true,
  },
  kind: {
    type: String,
    default: "order",
    validator: (value) => ["order", "payment"].includes(value),
  },
  size: {
    type: String,
    default: "sm",
    validator: (value) => ["sm", "md", "lg"].includes(value),
  },
  pill: {
    type: Boolean,
    default: true,
  },
  dot: {
    type: Boolean,
    default: false,
  },
});

const meta = computed(() =>
  props.kind === "payment"
    ? getPaymentStateMeta(props.status)
    : getKoperasiStatusMeta(props.status),
);
</script>

<template>
  <BaseBadge :variant="meta.variant" :size="size" :pill="pill" :dot="dot">
    {{ meta.label }}
  </BaseBadge>
</template>
