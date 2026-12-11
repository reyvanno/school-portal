import { onBeforeUnmount, onMounted, ref } from "vue";
import {
  getAllAcademicYears,
  getAllClasses,
  getAllDepartments,
  getAllSemesters,
  getAllSubjects,
  getAllTeachers,
} from "@/services/academic-reference.service";

const semesterNames = { odd: "Ganjil", even: "Genap" };

export function useAcademicLabels({ include = ["classes", "academicYears", "semesters", "subjects", "teachers"] } = {}) {
  const classes = ref([]);
  const academicYears = ref([]);
  const semesters = ref([]);
  const subjects = ref([]);
  const teachers = ref([]);
  const departments = ref([]);
  const loading = ref(false);
  const errors = ref([]);
  let requestId = 0;

  async function load() {
    const current = ++requestId;
    loading.value = true;
    errors.value = [];
    const loaders = {
      classes: getAllClasses,
      academicYears: getAllAcademicYears,
      semesters: getAllSemesters,
      subjects: getAllSubjects,
      teachers: getAllTeachers,
      departments: getAllDepartments,
    };
    const requests = await Promise.allSettled(include.map((key) => loaders[key]()));
    if (current !== requestId) return;

    const targets = { classes, academicYears, semesters, subjects, teachers, departments };
    requests.forEach((result, index) => {
      const key = include[index];
      if (result.status === "fulfilled") targets[key].value = result.value;
      else errors.value.push(result.reason);
    });

    errors.value.forEach((error) => console.error("Referensi nama akademik belum dapat dimuat:", error));
    loading.value = false;
  }

  function findLabel(rows, id) {
    if (id === null || id === undefined || id === "") return "";
    return rows.value.find((row) => Number(row.id) === Number(id))?.name || "";
  }

  function classLabel(id) { return findLabel(classes, id) || "Informasi kelas belum tersedia"; }
  function academicYearLabel(id) { return findLabel(academicYears, id) || "Informasi tahun ajaran belum tersedia"; }
  function subjectLabel(id) { return findLabel(subjects, id) || "Informasi mata pelajaran belum tersedia"; }
  function teacherLabel(id) { return findLabel(teachers, id) || "Informasi guru belum tersedia"; }
  function departmentLabel(id) { return findLabel(departments, id) || "Informasi program keahlian belum tersedia"; }
  function semesterLabel(id) {
    const semester = semesters.value.find((row) => Number(row.id) === Number(id));
    if (!semester) return "Informasi semester belum tersedia";
    const year = findLabel(academicYears, semester.academic_year_id);
    const name = semesterNames[semester.name] || "Semester";
    return year ? `${year} · ${name}` : name;
  }

  onMounted(load);
  onBeforeUnmount(() => { requestId += 1; });

  return { classes, academicYears, semesters, subjects, teachers, departments, loading, errors, load, classLabel, academicYearLabel, semesterLabel, subjectLabel, teacherLabel, departmentLabel };
}
