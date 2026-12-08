import { onBeforeUnmount, onMounted, ref } from "vue";
import { getAllSemesters } from "@/services/academic-reference.service";

const semesterNames = { odd: "Ganjil", even: "Genap" };

export function useSemesterOptions() {
  const semesters = ref([]);
  const loadingSemesters = ref(false);
  const semesterError = ref("");
  let requestId = 0;

  async function loadSemesters() {
    const current = ++requestId;
    loadingSemesters.value = true;
    semesterError.value = "";
    try {
      const result = await getAllSemesters();
      if (current === requestId) semesters.value = result;
    } catch (error) {
      if (current !== requestId) return;
      console.error("Gagal memuat pilihan semester:", error);
      semesterError.value = "Pilihan semester belum dapat dimuat. Daftar tetap dapat dilihat tanpa filter.";
    } finally {
      if (current === requestId) loadingSemesters.value = false;
    }
  }

  function semesterLabel(semester) {
    return `Tahun ajaran #${semester.academic_year_id} · ${semesterNames[semester.name] || "Semester"}`;
  }

  onMounted(loadSemesters);
  onBeforeUnmount(() => { requestId += 1; });

  return { semesters, loadingSemesters, semesterError, loadSemesters, semesterLabel };
}
