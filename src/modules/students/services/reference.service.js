import api from "@/api/client";

export async function getDepartments(params = {}) {
  const response = await api.get("/api/v1/academy/departments", {
    params,
  });

  return response.data;
}

export async function getClasses(params = {}) {
  const response = await api.get("/api/v1/academy/classes", {
    params,
  });

  return response.data;
}

export async function getAcademicYears(params = {}) {
  const response = await api.get("/api/v1/academy/academic-years", {
    params,
  });

  return response.data;
}
