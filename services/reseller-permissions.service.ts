import { apiClient } from '@/lib/api-client';

export type SalesChannel = 'whatsapp' | 'social_media' | 'physical_store' | 'other';
export type ResellerApplicationStatus = 'pending' | 'approved' | 'rejected';
export type SellerPermissionStatus = 'active' | 'suspended' | 'revoked';

export interface CreateApplicationInput {
  fullName: string;
  whatsapp: string;
  city: string;
  country: string;
  isExistingCustomer: boolean;
  existingCustomerWhatsapp?: string;
  referralSource: string;
  requestedScopeText: string;
  isAlreadySelling: boolean;
  channels: SalesChannel[];
}

export interface ResellerApplication {
  id: string;
  sellerProfileId: string;
  fullName: string;
  whatsapp: string;
  city: string;
  country: string;
  isExistingCustomer: boolean;
  existingCustomerWhatsapp: string | null;
  referralSource: string;
  requestedScopeText: string;
  isAlreadySelling: boolean;
  channels: SalesChannel[];
  status: ResellerApplicationStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface PermissionScopeItem {
  categoryId?: number;
  productId?: number;
  courseId?: string;
}

export interface SellerPermission {
  id: string;
  sellerProfileId: string;
  categoryId: number | null;
  productId: number | null;
  courseId: string | null;
  categoryName: string | null;
  productName: string | null;
  courseTitle: string | null;
  status: SellerPermissionStatus;
  grantedAt: string;
  suspendedAt: string | null;
  suspensionReason: string | null;
  revokedAt: string | null;
}

export const resellerPermissionsService = {
  // ── Revendedor ──────────────────────────────────────────────────────────
  async createApplication(input: CreateApplicationInput) {
    const { data } = await apiClient.post('/seller/reseller-applications', input);
    return data;
  },

  async listMyApplications(): Promise<{ success: boolean; data: ResellerApplication[] }> {
    const { data } = await apiClient.get('/seller/reseller-applications');
    return data;
  },

  async listMyPermissions(): Promise<{ success: boolean; data: SellerPermission[] }> {
    const { data } = await apiClient.get('/seller/permissions');
    return data;
  },

  // ── Admin ────────────────────────────────────────────────────────────────
  async listApplications(params?: { status?: ResellerApplicationStatus; page?: number; limit?: number }) {
    const { data } = await apiClient.get('/admin/reseller-applications', { params });
    return data;
  },

  async approveApplication(applicationId: string, input: { permissions: PermissionScopeItem[]; note?: string }) {
    const { data } = await apiClient.post(`/admin/reseller-applications/${applicationId}/approve`, input);
    return data;
  },

  async rejectApplication(applicationId: string, note: string) {
    const { data } = await apiClient.post(`/admin/reseller-applications/${applicationId}/reject`, { note });
    return data;
  },

  async grantPermission(input: PermissionScopeItem & { sellerProfileId: string }) {
    const { data } = await apiClient.post('/admin/seller-permissions', input);
    return data;
  },

  async listPermissions(params?: { sellerProfileId?: string; status?: SellerPermissionStatus; page?: number; limit?: number }) {
    const { data } = await apiClient.get('/admin/seller-permissions', { params });
    return data;
  },

  async suspendPermission(permissionId: string, reason?: string) {
    const { data } = await apiClient.post(`/admin/seller-permissions/${permissionId}/suspend`, { reason });
    return data;
  },

  async revokePermission(permissionId: string) {
    const { data } = await apiClient.post(`/admin/seller-permissions/${permissionId}/revoke`);
    return data;
  },
};
