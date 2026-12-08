
<script setup>
import BaseTable from '@/components/common/BaseTable.vue'
import BaseBadge from '@/components/common/BaseBadge.vue'

defineProps({
  students: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

const columns = [
  { key: 'nis', label: 'NIS', width: '140px' },
  { key: 'name', label: 'Nama Siswa', width: '220px' },
  { key: 'gender', label: 'Jenis Kelamin', width: '130px' },
  { key: 'class_name', label: 'Kelas', width: '160px' },
  { key: 'department_name', label: 'Jurusan', width: '180px' },
  { key: 'status', label: 'Status', width: '110px' },
  { key: 'account_status', label: 'Akun Login', width: '130px' },
]

const genderLabels = {
  male: 'Laki-laki',
  female: 'Perempuan',
}

const statusConfig = {
  active: { label: 'Aktif', variant: 'success' },
  inactive: { label: 'Nonaktif', variant: 'secondary' },
}
</script>

<template>
  <BaseTable
    :columns="columns"
    :rows="students"
    :loading="loading"
    row-key="id"
    empty-text="Belum ada data siswa."
    min-width="940px"
  >
    <template #cell-name="{ row }">
      <span class="student-name">{{ row.name }}</span>
    </template>

    <template #cell-gender="{ value }">
      {{ genderLabels[value] || '-' }}
    </template>

    <template #cell-class_name="{ value }">
      {{ value || '-' }}
    </template>

    <template #cell-department_name="{ value }">
      {{ value || '-' }}
    </template>

    <template #cell-status="{ value }">
      <BaseBadge
        :variant="statusConfig[value]?.variant || 'secondary'"
        size="sm"
      >
        {{ statusConfig[value]?.label || value || 'Tidak diketahui' }}
      </BaseBadge>
    </template>

    <template #cell-account_status="{ value }">
      {{ value === 'active' ? 'Aktif' : value === 'inactive' ? 'Nonaktif' : 'Belum ada' }}
    </template>
  </BaseTable>
</template>

<style scoped>
.student-name {
  color: var(--text-primary, #344054);
  font-weight: 600;
}
</style>
