import { api } from '@/lib/api-client';
import type { Campus, CampusLocation, Category } from '@/types/api';

export const taxonomyApi = {
  campuses: () => api.get<Campus[]>('/campuses'),
  campus: (slugOrId: string) => api.get<Campus>(`/campuses/${slugOrId}`),
  locations: (campusId: string) => api.get<CampusLocation[]>(`/campuses/${campusId}/locations`),
  categories: () => api.get<Category[]>('/categories'),
};
