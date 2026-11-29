import { api } from '@/lib/api-client';
import type { College, CollegeLocation, Category } from '@/types/api';

export const taxonomyApi = {
  colleges: () => api.get<College[]>('/colleges'),
  college: (slugOrId: string) => api.get<College>(`/colleges/${slugOrId}`),
  locations: (collegeId: string) => api.get<CollegeLocation[]>(`/colleges/${collegeId}/locations`),
  categories: () => api.get<Category[]>('/categories'),
};
