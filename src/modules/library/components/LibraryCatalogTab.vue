<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseModal from "@/components/common/BaseModal.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSearch from "@/components/common/BaseSearch.vue";
import BaseTable from "@/components/common/BaseTable.vue";
import { useToastStore } from "@/stores/toast.store";
import {
  createLibraryLoan,
  createLibraryReservation,
  extractErrorMessage,
  getLibraryBookDetail,
  getLibraryBooks,
  getLibraryCategories,
} from "../services/library.service";

const emit = defineEmits(["loan-created", "reservation-created"]);

const toast = useToastStore();

const search = ref("");
const selectedCategoryId = ref("");
const availableOnly = ref(false);
const page = ref(1);

const categories = ref([]);
const books = ref([]);
const meta = ref(null);
const loading = ref(false);
const errorMessage = ref("");

// Multi-book loan cart
const cart = ref([]);
const loanNote = ref("");
const submittingLoan = ref(false);

// Book detail modal
const detailModalOpen = ref(false);
const detailLoading = ref(false);
const selectedBook = ref(null);

// FIFO Reservation modal
const reserveModalOpen = ref(false);
const reserveTarget = ref(null);
const reserveNote = ref("");
const submittingReserve = ref(false);

let requestId = 0;
let searchTimer;

const columns = [
  { key: "title", label: "Judul & Kategori" },
  { key: "author", label: "Penulis" },
  { key: "publication_year", label: "Tahun / Rak" },
  { key: "available_copies", label: "Ketersediaan" },
  { key: "actions", label: "Aksi" },
];

const cartBookIds = computed(() => new Set(cart.value.map((item) => item.id)));

async function loadCategories() {
  try {
    const result = await getLibraryCategories({ page: 1, perPage: 100 });
    categories.value = result.data || [];
  } catch {
    // Kategori bersifat opsional untuk filter; kegagalan tidak memblokir katalog.
  }
}

async function loadBooks() {
  const currentId = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  try {
    const categoryId = selectedCategoryId.value ? Number(selectedCategoryId.value) : null;
    const result = await getLibraryBooks({
      page: page.value,
      perPage: 20,
      search: search.value,
      categoryId,
      availableOnly: availableOnly.value,
    });
    if (currentId !== requestId) return;
    books.value = result.data;
    meta.value = result.meta;
  } catch (error) {
    if (currentId !== requestId) return;
    errorMessage.value = extractErrorMessage(error, "Katalog buku gagal dimuat.");
  } finally {
    if (currentId === requestId) loading.value = false;
  }
}

function toggleCart(book) {
  if (cartBookIds.value.has(book.id)) {
    cart.value = cart.value.filter((item) => item.id !== book.id);
    return;
  }
  if (book.available_copies < 1) {
    toast.warning("Stok buku sedang kosong. Gunakan tombol Reservasi FIFO.");
    return;
  }
  cart.value = [...cart.value, { id: book.id, title: book.title, author: book.author }];
}

function removeFromCart(bookId) {
  cart.value = cart.value.filter((item) => item.id !== bookId);
}

async function submitLoanCart() {
  if (!cart.value.length || submittingLoan.value) return;
  submittingLoan.value = true;
  try {
    const loan = await createLibraryLoan({
      bookIds: cart.value.map((item) => item.id),
      note: loanNote.value,
    });
    toast.success(
      `Pengajuan pinjaman ${loan?.name || ""} berhasil dikirim ke antrean petugas.`,
    );
    cart.value = [];
    loanNote.value = "";
    await loadBooks();
    emit("loan-created", loan);
  } catch (error) {
    toast.error(extractErrorMessage(error, "Gagal mengirim pengajuan pinjaman."));
  } finally {
    submittingLoan.value = false;
  }
}

async function openBookDetail(book) {
  selectedBook.value = book;
  detailModalOpen.value = true;
  detailLoading.value = true;
  try {
    const fresh = await getLibraryBookDetail(book.id);
    selectedBook.value = fresh;
  } catch (error) {
    toast.error(extractErrorMessage(error, "Detail buku gagal dimuat."));
  } finally {
    detailLoading.value = false;
  }
}

function openReserveModal(book) {
  reserveTarget.value = book;
  reserveNote.value = "";
  reserveModalOpen.value = true;
}

async function submitReservation() {
  if (!reserveTarget.value || submittingReserve.value) return;
  submittingReserve.value = true;
  try {
    const reservation = await createLibraryReservation({
      bookId: reserveTarget.value.id,
      note: reserveNote.value,
    });
    toast.success(
      `Reservasi FIFO berhasil dibuat (antrean #${reservation?.queue_position ?? "-"}).`,
    );
    reserveModalOpen.value = false;
    reserveTarget.value = null;
    reserveNote.value = "";
    emit("reservation-created", reservation);
  } catch (error) {
    toast.error(extractErrorMessage(error, "Gagal membuat reservasi buku."));
  } finally {
    submittingReserve.value = false;
  }
}

function onPageChange(nextPage) {
  page.value = nextPage;
  loadBooks();
}

watch([search, selectedCategoryId, availableOnly], () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    page.value = 1;
    loadBooks();
  }, 300);
});

onMounted(() => {
  loadCategories();
  loadBooks();
});

onBeforeUnmount(() => {
  clearTimeout(searchTimer);
  requestId += 1;
});
</script>

<template>
  <div class="catalog-tab">
    <!-- Filter Bar -->
    <div class="catalog-filters">
      <BaseSearch
        v-model="search"
        placeholder="Cari judul, penulis, atau ISBN..."
        aria-label="Cari katalog buku"
      />
      <select
        v-model="selectedCategoryId"
        class="filter-select"
        aria-label="Filter kategori buku"
      >
        <option value="">Semua kategori</option>
        <option v-for="cat in categories" :key="cat.id" :value="String(cat.id)">
          {{ cat.name }}
        </option>
      </select>
      <label class="available-toggle">
        <input v-model="availableOnly" type="checkbox" />
        <span>Hanya buku tersedia</span>
      </label>
    </div>

    <!-- Multi-book Loan Cart -->
    <section v-if="cart.length > 0" class="loan-cart" aria-label="Keranjang pengajuan pinjaman">
      <div class="loan-cart__header">
        <div>
          <h3>Keranjang Pengajuan Pinjaman ({{ cart.length }} buku)</h3>
          <p>Pengajuan akan masuk ke antrean persetujuan petugas perpustakaan.</p>
        </div>
        <BaseButton variant="ghost" size="sm" @click="cart = []">
          Kosongkan
        </BaseButton>
      </div>

      <ul class="loan-cart__items">
        <li v-for="item in cart" :key="item.id" class="loan-cart__item">
          <span>
            <strong>{{ item.title }}</strong>
            <small v-if="item.author"> — {{ item.author }}</small>
          </span>
          <button
            type="button"
            class="loan-cart__remove"
            :aria-label="`Hapus ${item.title} dari keranjang`"
            @click="removeFromCart(item.id)"
          >
            Hapus
          </button>
        </li>
      </ul>

      <div class="loan-cart__footer">
        <textarea
          v-model="loanNote"
          rows="2"
          class="cart-note"
          placeholder="Catatan tambahan untuk petugas (opsional)..."
        />
        <BaseButton
          variant="primary"
          :loading="submittingLoan"
          :disabled="cart.length < 1 || submittingLoan"
          @click="submitLoanCart"
        >
          Ajukan Peminjaman ({{ cart.length }} Buku)
        </BaseButton>
      </div>
    </section>

    <BaseAlert v-if="errorMessage" variant="danger" title="Katalog gagal dimuat">
      <div class="error-row">
        <span>{{ errorMessage }}</span>
        <BaseButton variant="outline" size="sm" @click="loadBooks">Coba lagi</BaseButton>
      </div>
    </BaseAlert>

    <BaseTable
      :columns="columns"
      :rows="books"
      :loading="loading"
      row-key="id"
      empty-text="Belum ada buku yang sesuai dengan pencarian."
      min-width="780px"
    >
      <template #cell-title="{ row }">
        <div class="book-cell">
          <button type="button" class="book-link" @click="openBookDetail(row)">
            {{ row.title }}
          </button>
          <div class="book-meta">
            <BaseBadge v-if="row.category_name" variant="secondary" size="sm">
              {{ row.category_name }}
            </BaseBadge>
            <small v-if="row.isbn">ISBN {{ row.isbn }}</small>
          </div>
        </div>
      </template>

      <template #cell-author="{ value }">
        {{ value || "—" }}
      </template>

      <template #cell-publication_year="{ row }">
        <div class="year-rack">
          <span>{{ row.publication_year || "—" }}</span>
          <small v-if="row.shelf_location">Rak {{ row.shelf_location }}</small>
        </div>
      </template>

      <template #cell-available_copies="{ row }">
        <BaseBadge :variant="row.available_copies > 0 ? 'success' : 'danger'" size="sm" pill>
          {{ row.available_copies }} / {{ row.total_copies }} tersedia
        </BaseBadge>
      </template>

      <template #cell-actions="{ row }">
        <div class="action-group">
          <BaseButton variant="ghost" size="sm" @click="openBookDetail(row)">
            Detail
          </BaseButton>
          <BaseButton
            v-if="row.available_copies > 0"
            :variant="cartBookIds.has(row.id) ? 'secondary' : 'primary'"
            size="sm"
            @click="toggleCart(row)"
          >
            {{ cartBookIds.has(row.id) ? "Di Keranjang ✓" : "+ Pilih" }}
          </BaseButton>
          <BaseButton
            v-else
            variant="outline"
            size="sm"
            @click="openReserveModal(row)"
          >
            Reservasi FIFO
          </BaseButton>
        </div>
      </template>
    </BaseTable>

    <BasePagination
      v-if="meta && meta.total > 0"
      :model-value="page"
      :total-items="meta.total"
      :per-page="meta.per_page"
      @page-change="onPageChange"
    />

    <!-- Book Detail Modal -->
    <BaseModal v-model="detailModalOpen" :title="selectedBook?.title || 'Detail Buku'" width="md">
      <div v-if="detailLoading" class="modal-loading">Memuat detail buku...</div>
      <dl v-else-if="selectedBook" class="detail-grid">
        <div>
          <dt>Penulis</dt>
          <dd>{{ selectedBook.author || "—" }}</dd>
        </div>
        <div>
          <dt>Penerbit</dt>
          <dd>{{ selectedBook.publisher || "—" }}</dd>
        </div>
        <div>
          <dt>Tahun Terbit</dt>
          <dd>{{ selectedBook.publication_year || "—" }}</dd>
        </div>
        <div>
          <dt>ISBN</dt>
          <dd>{{ selectedBook.isbn || "—" }}</dd>
        </div>
        <div>
          <dt>Kategori</dt>
          <dd>{{ selectedBook.category_name || "—" }}</dd>
        </div>
        <div>
          <dt>Lokasi Rak</dt>
          <dd>{{ selectedBook.shelf_location || "—" }}</dd>
        </div>
        <div>
          <dt>Eksemplar Tersedia</dt>
          <dd>{{ selectedBook.available_copies }} dari {{ selectedBook.total_copies }}</dd>
        </div>
        <div v-if="selectedBook.description" class="detail-full">
          <dt>Deskripsi</dt>
          <dd>{{ selectedBook.description }}</dd>
        </div>
      </dl>

      <template #footer>
        <BaseButton variant="secondary" @click="detailModalOpen = false">Tutup</BaseButton>
        <BaseButton
          v-if="selectedBook && selectedBook.available_copies > 0"
          variant="primary"
          @click="toggleCart(selectedBook); detailModalOpen = false"
        >
          {{ cartBookIds.has(selectedBook.id) ? "Hapus dari Keranjang" : "Tambah ke Keranjang" }}
        </BaseButton>
        <BaseButton
          v-else-if="selectedBook"
          variant="primary"
          @click="detailModalOpen = false; openReserveModal(selectedBook)"
        >
          Buat Reservasi FIFO
        </BaseButton>
      </template>
    </BaseModal>

    <!-- FIFO Reservation Modal -->
    <BaseModal v-model="reserveModalOpen" title="Buat Reservasi Antrean (FIFO)" width="sm">
      <div v-if="reserveTarget" class="reserve-form">
        <p class="reserve-intro">
          Stok eksemplar untuk <strong>{{ reserveTarget.title }}</strong> sedang kosong.
          Anda akan dimasukkan ke antrean reservasi FIFO dan diberi tahu saat buku siap diambil.
        </p>
        <label class="field-label" for="reserve-note">Catatan (opsional)</label>
        <textarea
          id="reserve-note"
          v-model="reserveNote"
          rows="3"
          class="cart-note"
          placeholder="Contoh: Untuk keperluan tugas semester..."
        />
      </div>

      <template #footer>
        <BaseButton variant="secondary" @click="reserveModalOpen = false">Batal</BaseButton>
        <BaseButton
          variant="primary"
          :loading="submittingReserve"
          @click="submitReservation"
        >
          Kirim Reservasi
        </BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.catalog-tab { display: flex; flex-direction: column; gap: 16px; }
.catalog-filters {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) minmax(180px, 240px) auto;
  gap: 12px;
  align-items: center;
}
.filter-select {
  min-height: 40px;
  padding: 0 12px;
  border: 1px solid #d0d5dd;
  border-radius: 8px;
  background: #fff;
  color: #344054;
  font: inherit;
  font-size: 13px;
}
.available-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #344054;
  cursor: pointer;
  white-space: nowrap;
}
.loan-cart {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 1px solid #c7d7fe;
  border-radius: 12px;
  background: #f5f8ff;
}
.loan-cart__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.loan-cart__header h3 { margin: 0 0 2px; font-size: 15px; color: #1b2c50; }
.loan-cart__header p { margin: 0; font-size: 12px; color: #667085; }
.loan-cart__items {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.loan-cart__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #e4e7ec;
  font-size: 13px;
}
.loan-cart__remove {
  border: 0;
  background: transparent;
  color: #b42318;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.loan-cart__footer {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: flex-end;
}
.cart-note {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d0d5dd;
  border-radius: 8px;
  background: #fff;
  font: inherit;
  font-size: 13px;
  resize: vertical;
}
.book-cell { display: flex; flex-direction: column; gap: 4px; }
.book-link {
  border: 0;
  padding: 0;
  background: transparent;
  color: #1b2c50;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
.book-link:hover { color: #315fe8; text-decoration: underline; }
.book-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.book-meta small, .year-rack small { color: #697b9a; font-size: 12px; }
.year-rack { display: flex; flex-direction: column; gap: 2px; }
.action-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.error-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.modal-loading { padding: 16px 0; color: #667085; font-size: 13px; }
.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 16px;
  margin: 0;
}
.detail-grid dt { font-size: 12px; color: #667085; margin-bottom: 2px; }
.detail-grid dd { margin: 0; font-size: 13px; color: #1b2c50; font-weight: 500; }
.detail-full { grid-column: 1 / -1; }
.reserve-form { display: flex; flex-direction: column; gap: 10px; }
.reserve-intro { margin: 0; font-size: 13px; color: #344054; line-height: 1.5; }
.field-label { font-size: 12px; font-weight: 600; color: #344054; }

@media (max-width: 760px) {
  .catalog-filters { grid-template-columns: 1fr; }
  .detail-grid { grid-template-columns: 1fr; }
}
</style>
