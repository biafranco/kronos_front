import { apiFetch } from "./client"
import type { Category } from "@/lib/types/task"

type CategoryData = {
  name: string
  color?: string
  icon?: string
}

export const categoriesApi = {
  list: () => apiFetch<Category[]>("/categories"),

  create: (data: CategoryData) =>
    apiFetch<Category>("/categories", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<CategoryData>) =>
    apiFetch<Category>(`/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  remove: (id: string) =>
    apiFetch<{ success: boolean }>(`/categories/${id}`, {
      method: "DELETE",
    }),
}