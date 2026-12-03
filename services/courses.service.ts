import { apiClient } from '@/lib/api-client';

export type CourseStatus = 'draft' | 'published' | 'archived';
export type LessonStatus = 'draft' | 'ready';

export interface LessonAdmin {
  id: string;
  moduleId: string;
  title: string;
  description: string | null;
  position: number;
  videoKey: string | null;
  durationSeconds: number | null;
  status: LessonStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ModuleAdmin {
  id: string;
  courseId: string;
  title: string;
  position: number;
  createdAt: string;
  updatedAt: string;
  lessons: LessonAdmin[];
}

export interface CourseAdmin {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverImageKey: string | null;
  coverImageUrl: string | null;
  basePriceCents: string | number | null;
  status: CourseStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CourseAdminWithStructure extends CourseAdmin {
  modules: ModuleAdmin[];
}

export const coursesService = {
  async listCourses(params?: { status?: CourseStatus; search?: string; page?: number; limit?: number }) {
    const { data } = await apiClient.get('/admin/courses', { params });
    return data;
  },
  async getCourse(courseId: string) {
    const { data } = await apiClient.get(`/admin/courses/${courseId}`);
    return data;
  },
  async createCourse(input: { slug: string; title: string; description?: string; basePriceCents?: number }) {
    const { data } = await apiClient.post('/admin/courses', input);
    return data;
  },
  async updateCourse(courseId: string, input: {
    slug?: string; title?: string; description?: string; basePriceCents?: number;
    coverImageKey?: string; status?: CourseStatus;
  }) {
    const { data } = await apiClient.patch(`/admin/courses/${courseId}`, input);
    return data;
  },
  async archiveCourse(courseId: string) {
    const { data } = await apiClient.post(`/admin/courses/${courseId}/archive`);
    return data;
  },

  // ── Módulos ──────────────────────────────────────────────────────────
  async createModule(courseId: string, title: string) {
    const { data } = await apiClient.post(`/admin/courses/${courseId}/modules`, { title });
    return data;
  },
  async updateModule(moduleId: string, title: string) {
    const { data } = await apiClient.patch(`/admin/modules/${moduleId}`, { title });
    return data;
  },
  async deleteModule(moduleId: string) {
    const { data } = await apiClient.delete(`/admin/modules/${moduleId}`);
    return data;
  },
  async reorderModules(courseId: string, order: { id: string; position: number }[]) {
    const { data } = await apiClient.post(`/admin/courses/${courseId}/modules/reorder`, { order });
    return data;
  },

  // ── Lecciones ────────────────────────────────────────────────────────
  async createLesson(moduleId: string, input: { title: string; description?: string; durationSeconds?: number }) {
    const { data } = await apiClient.post(`/admin/modules/${moduleId}/lessons`, input);
    return data;
  },
  async updateLesson(lessonId: string, input: {
    title?: string; description?: string; durationSeconds?: number; status?: LessonStatus;
  }) {
    const { data } = await apiClient.patch(`/admin/lessons/${lessonId}`, input);
    return data;
  },
  async deleteLesson(lessonId: string) {
    const { data } = await apiClient.delete(`/admin/lessons/${lessonId}`);
    return data;
  },
  async reorderLessons(moduleId: string, order: { id: string; position: number }[]) {
    const { data } = await apiClient.post(`/admin/modules/${moduleId}/lessons/reorder`, { order });
    return data;
  },

  // ── Video (multipart) ───────────────────────────────────────────────
  async initiateVideoUpload(lessonId: string, input: { filename: string; contentType: string; fileSizeBytes: number }) {
    const { data } = await apiClient.post(`/admin/lessons/${lessonId}/video/initiate`, input);
    return data;
  },
  async getVideoUploadPartUrls(lessonId: string, key: string, uploadId: string, partNumbers: number[]) {
    const { data } = await apiClient.post(`/admin/lessons/${lessonId}/video/part-urls`, { key, uploadId, partNumbers });
    return data;
  },
  async completeVideoUpload(lessonId: string, key: string, uploadId: string, parts: { partNumber: number; eTag: string }[]) {
    const { data } = await apiClient.post(`/admin/lessons/${lessonId}/video/complete`, { key, uploadId, parts });
    return data;
  },
  async abortVideoUpload(lessonId: string, key: string, uploadId: string) {
    const { data } = await apiClient.post(`/admin/lessons/${lessonId}/video/abort`, { key, uploadId });
    return data;
  },
};
