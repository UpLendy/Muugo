import { apiClient } from '@/lib/api-client';

export type EnrollmentStatus = 'active' | 'expired' | 'revoked';
export type ActivationCodeStatus = 'available' | 'redeemed' | 'disabled';

export interface EnrollmentAdmin {
  id: string;
  status: EnrollmentStatus;
  source: 'code' | 'manual' | 'payment';
  startsAt: string;
  expiresAt: string;
  revokedAt: string | null;
  revokeReason: string | null;
  user: { id: string; email: string; firstName: string; lastName: string };
  course: { id: string; title: string; slug: string };
}

export interface AssignCourseResult {
  enrollmentId: string;
  userId: string;
  userCreated: boolean;
  tempPassword?: string;
  startsAt: string;
  expiresAt: string;
}

export interface ActivationCodeAdmin {
  id: string;
  code: string;
  courseId: string;
  courseTitle: string;
  durationMonths: number;
  status: ActivationCodeStatus;
  batchId: string | null;
  redeemedByUserId: string | null;
  redeemedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export const enrollmentsService = {
  async assignCourse(input: {
    courseId: string;
    email?: string;
    phoneNumber?: string;
    firstName?: string;
    lastName?: string;
    startsAt?: string;
    durationMonths: number;
  }): Promise<{ success: boolean; data: AssignCourseResult }> {
    const { data } = await apiClient.post('/admin/enrollments/assign', input);
    return data;
  },

  async listEnrollments(params?: {
    courseId?: string;
    userId?: string;
    status?: EnrollmentStatus;
    expiringWithinDays?: number;
    page?: number;
    limit?: number;
  }) {
    const { data } = await apiClient.get('/admin/enrollments', { params });
    return data;
  },

  async renewEnrollment(enrollmentId: string, input: { durationMonths: number; startsAt?: string }) {
    const { data } = await apiClient.post(`/admin/enrollments/${enrollmentId}/renew`, input);
    return data;
  },

  async revokeEnrollment(enrollmentId: string, reason?: string) {
    const { data } = await apiClient.post(`/admin/enrollments/${enrollmentId}/revoke`, { reason });
    return data;
  },

  async generateActivationCodes(input: {
    courseId: string;
    durationMonths: number;
    quantity: number;
    redeemExpiresAt?: string;
  }) {
    const { data } = await apiClient.post('/admin/activation-codes', input);
    return data;
  },

  async listActivationCodes(params?: {
    batchId?: string;
    courseId?: string;
    status?: ActivationCodeStatus;
    page?: number;
    limit?: number;
  }) {
    const { data } = await apiClient.get('/admin/activation-codes', { params });
    return data;
  },

  async exportActivationCodes(params?: { batchId?: string; courseId?: string; status?: ActivationCodeStatus }) {
    const response = await apiClient.get('/admin/activation-codes/export', {
      params,
      responseType: 'blob',
    });
    return response.data as Blob;
  },

  async disableActivationCode(codeId: string) {
    const { data } = await apiClient.post(`/admin/activation-codes/${codeId}/disable`);
    return data;
  },
};
