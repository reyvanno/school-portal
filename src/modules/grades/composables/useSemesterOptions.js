import { onBeforeUnmount, onMounted, ref } from "vue";
import { getAllAcademicYears, getAllSemesters } from "@/services/academic-reference.service";

const semesterNames = { odd: "Ganjil", even: "Genap" };

export function useSemesterOptions() {
  const semesters = ref([]);
  const academicYears = ref([]);
  const loadingSemesters = ref(false);
  const semesterError = ref("");
  let requestId = 0;

  async function loadSemesters() {
    const current = ++requestId;
    loadingSemesters.value = true;
    semesterError.value = "";
    try {
      const [semesterResult, yearResult] = await Promise.allSettled([getAllSemesters(), getAllAcademicYears()]);
      if (current !== requestId) return;
      if (semesterResult.status === "rejected") throw semesterResult.reason;
      semesters.value = semesterResult.value;
      if (yearResult.status === "fulfilled") academicYears.value = yearResult.value;
      else console.error("Nama tahun ajaran belum dapat dimuat:", yearResult.reason);
    } catch (error) {
      if (current !== requestId) return;
      console.error("Gagal memuat pilihan semester:", error);
      semesterError.value = "Pilihan semester belum dapat dimuat. Daftar tetap dapat dilihat tanpa filter.";
    } finally {
      if (current === requestId) loadingSemesters.value = false;
    }
  }

  function semesterLabel(semester) {
    const year = academicYears.value.find((item) => Number(item.id) === Number(semester.academic_year_id));
    const name = semesterNames[semester.name] || "Semester";
    return year?.name ? `${year.name} · ${name}` : name;
  }

  onMounted(loadSemesters);
  onBeforeUnmount(() => { requestId += 1; });

  return { semesters, academicYears, loadingSemesters, semesterError, loadSemesters, semesterLabel };
}
