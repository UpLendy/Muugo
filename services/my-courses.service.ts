import { apiClient } from '@/lib/api-client';

export type MyCourseStatus = 'active' | 'expired' | 'revoked' | 'scheduled';

export interface MyCourse {
  enrollmentId: string;
  courseId: string;
  slug: string;
  title: string;
  coverImageKey: string | null;
  coverImageUrl: string | null;
  status: MyCourseStatus;
  startsAt: string;
  expiresAt: string;
  availableFrom: string | null;
  daysRemaining: number;
}

export interface MyCourseLesson {
  id: string;
  title: string;
  description: string | null;
  position: number;
  durationSeconds: number | null;
  hasVideo: boolean;
}

export interface MyCourseModule {
  id: string;
  title: string;
  position: number;
  lessons: MyCourseLesson[];
}

export interface MyCourseDetail {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverImageKey: string | null;
  coverImageUrl: string | null;
  modules: MyCourseModule[];
}

export interface LessonPlayback {
  url: string;
  expiresInSeconds: number;
}

export const myCoursesService = {
  async listMyCourses(): Promise<MyCourse[]> {
    const { data } = await apiClient.get<{ success: boolean; data: MyCourse[] }>('/me/courses');
    return data.data;
  },

  async getMyCourse(courseId: string): Promise<MyCourseDetail> {
    const { data } = await apiClient.get<{ success: boolean; data: MyCourseDetail }>(`/me/courses/${courseId}`);
    return data.data;
  },

  async getLessonPlayback(courseId: string, lessonId: string): Promise<LessonPlayback> {
    const { data } = await apiClient.get<{ success: boolean; data: LessonPlayback }>(
      `/me/courses/${courseId}/lessons/${lessonId}/playback`
    );
    return data.data;
  },

  async redeemActivationCode(code: string): Promise<{ enrollmentId: string; courseId: string }> {
    const { data } = await apiClient.post<{ success: boolean; data: { enrollmentId: string; courseId: string } }>(
      '/me/activation-codes/redeem',
      { code }
    );
    return data.data;
  },
};
