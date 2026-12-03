import { apiClient } from '@/lib/api-client';

export interface MyQuota {
  quotaId: string;
  courseId: string;
  courseTitle: string;
  totalSeats: number;
  usedSeats: number;
  remainingSeats: number;
  maxDurationMonths: number;
}

export interface MyDelivery {
  type: 'enrollment' | 'activation_code';
  id: string;
  courseId: string;
  courseTitle: string;
  durationMonths: number | null;
  userId: string | null;
  userEmail: string | null;
  status: string;
  code: string | null;
  createdAt: string;
}

export interface MyActivation {
  enrollmentId: string;
  courseId: string;
  courseTitle: string;
  userId: string;
  userEmail: string;
  userFirstName: string;
  userLastName: string;
  status: string;
  startsAt: string;
  expiresAt: string;
}

export interface AssignCourseToClientResult {
  enrollmentId: string;
  userId: string;
  userCreated: boolean;
  tempPassword?: string;
  startsAt: string;
  expiresAt: string;
  quotaRemaining: number;
}

export interface GenerateSellerCodeResult {
  code: string;
  courseId: string;
  durationMonths: number;
  quotaRemaining: number;
}

export interface CancelSellerActivationCodeResult {
  codeId: string;
  code: string;
  courseId: string;
  quotaRemaining: number;
}

export interface QuotaAdmin {
  id: string;
  sellerProfileId: string;
  sellerEmail: string;
  courseId: string;
  courseTitle: string;
  totalSeats: number;
  usedSeats: number;
  remainingSeats: number;
  maxDurationMonths: number;
}

export const courseQuotaService = {
  // ── Revendedor ──────────────────────────────────────────────────────────
  async assignCourseToClient(input: {
    courseId: string;
    email?: string;
    phoneNumber?: string;
    firstName?: string;
    lastName?: string;
    startsAt?: string;
    durationMonths: number;
  }): Promise<{ success: boolean; data: AssignCourseToClientResult }> {
    const { data } = await apiClient.post('/seller/course-deliveries/assign', input);
    return data;
  },

  async generateSellerActivationCode(input: {
    courseId: string;
    durationMonths: number;
    redeemExpiresAt?: string;
  }): Promise<{ success: boolean; data: GenerateSellerCodeResult }> {
    const { data } = await apiClient.post('/seller/course-deliveries/generate-code', input);
    return data;
  },

  async listMyQuotas(): Promise<{ success: boolean; data: MyQuota[] }> {
    const { data } = await apiClient.get('/seller/course-quotas');
    return data;
  },

  async listMyDeliveries(params?: { courseId?: string; page?: number; limit?: number }) {
    const { data } = await apiClient.get('/seller/course-deliveries', { params });
    return data;
  },

  async listMyActivations(params?: { courseId?: string; page?: number; limit?: number }) {
    const { data } = await apiClient.get('/seller/course-activations', { params });
    return data;
  },

  async cancelSellerActivationCode(codeId: string): Promise<{ success: boolean; data: CancelSellerActivationCodeResult }> {
    const { data } = await apiClient.post(`/seller/course-deliveries/codes/${codeId}/cancel`);
    return data;
  },

  // ── Admin ────────────────────────────────────────────────────────────────
  async adjustQuota(input: {
    sellerProfileId: string;
    courseId: string;
    seatsDelta: number;
    maxDurationMonths?: number;
    note?: string;
  }) {
    const { data } = await apiClient.post('/admin/course-quotas/adjust', input);
    return data;
  },

  async listQuotas(params?: { sellerProfileId?: string; courseId?: string; page?: number; limit?: number }) {
    const { data } = await apiClient.get('/admin/course-quotas', { params });
    return data;
  },
};
