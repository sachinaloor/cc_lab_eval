// src/lib/api.ts
import { Student, Room, Exam, Allocation, User } from "../types";

// Use backend base without /api — easier to manage in code and env
const API_BASE = import.meta.env.VITE_API_URL || "";

// internal helper: always call backend's /api namespace
const apiCall = async <T>(endpoint: string, options?: RequestInit): Promise<T> => {
  const url = `${API_BASE}/api${endpoint}`; // endpoint should start with '/'

  // Inject Token
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json",
    ...options?.headers,
  };
  if (token) {
    (headers as any)["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => response.statusText);
    // Handle 401 Unauthorized globally if needed (e.g. redirect to login)
    if (response.status === 401) {
      window.location.href = "/auth";
    }
    throw new Error(`API call failed: ${response.status} ${text}`);
  }

  // some endpoints may return empty body (204) — handle that
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) return null as any;
  return response.json();
};

// Auth API
export const login = async (credentials: Pick<User, 'username'> & { password: string }) =>
  apiCall<{ token: string; user: User }>("/auth/login", { method: "POST", body: JSON.stringify(credentials) });

export const signup = async (data: Pick<User, 'username'> & { password: string; role?: string }) =>
  apiCall<{ message: string; user: User }>("/auth/signup", { method: "POST", body: JSON.stringify(data) });

export const validateToken = async () => apiCall<{ user: User }>("/auth/validate");

// Students API
export const getStudents = async () => apiCall<Student[]>("/students");
export const postStudent = async (student: Omit<Student, 'id' | 'created_at'>) =>
  apiCall<Student>("/students", { method: "POST", body: JSON.stringify(student) });

// Rooms API
export const getRooms = async () => apiCall<Room[]>("/rooms");
export const postRoom = async (room: Omit<Room, 'id' | 'created_at'>) =>
  apiCall<Room>("/rooms", { method: "POST", body: JSON.stringify(room) });

// Exams API
export const getExams = async () => apiCall<Exam[]>("/exams");
export const postExam = async (exam: Omit<Exam, 'id' | 'created_at'>) =>
  apiCall<Exam>("/exams", { method: "POST", body: JSON.stringify(exam) });

// Seating Allocations — match backend route name exactly
export const getSeatingAllocations = async (query?: string) => {
  const endpoint = query ? `/seating_allocations?${query}` : "/seating_allocations";
  return apiCall<Allocation[]>(endpoint);
};

export const postSeatingAllocations = async (data: { allocations: Allocation[] }) =>
  apiCall<{ inserted: number; rows: Allocation[] }>("/seating_allocations", { method: "POST", body: JSON.stringify(data) });

export const deleteSeatingAllocations = async (query: string) =>
  apiCall<{ deleted: number }>(`/seating_allocations?${query}`, { method: "DELETE" });

// Stats API
export const getStats = async () => apiCall<any>("/stats"); // TODO: Define Stats interface

// Server-side Seating Generation
export const generateSeating = async (data: { examId: string; strategy?: string; sparse?: boolean }) =>
  apiCall<{ message: string; totalAllocated: number }>("/seating/generate", { method: "POST", body: JSON.stringify(data) });
