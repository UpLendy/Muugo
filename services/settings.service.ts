import { apiClient } from '@/lib/api-client';

export interface PublicSettings {
  supportWhatsapp: string | null;
}

export const settingsService = {
  async getPublicSettings(): Promise<PublicSettings> {
    const { data } = await apiClient.get('/settings/public');
    return data.data;
  },
  async updateSetting(key: string, value: string) {
    const { data } = await apiClient.patch('/admin/settings', { key, value });
    return data;
  },
};
