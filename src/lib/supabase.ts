import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DataMode } from '../types/taf';

const ENV_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const ENV_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const ENV_MODE = (import.meta.env.VITE_DATA_MODE as string | undefined) || 'auto';

const MODE_STORAGE_KEY = 'taf_preferred_data_mode';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    ENV_URL &&
      ENV_KEY &&
      ENV_URL.startsWith('http') &&
      !ENV_URL.includes('seu-projeto') &&
      !ENV_KEY.includes('sua-anon-key'),
  );
}

export function getActiveDataMode(): DataMode {
  if (ENV_MODE === 'local') return 'local';
  if (ENV_MODE === 'supabase' && isSupabaseConfigured()) return 'supabase';

  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(MODE_STORAGE_KEY);
    if (stored === 'local') return 'local';
    if (stored === 'supabase' && isSupabaseConfigured()) return 'supabase';
  }

  return isSupabaseConfigured() ? 'supabase' : 'local';
}

export function setActiveDataMode(mode: DataMode) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  }
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient && ENV_URL && ENV_KEY) {
    cachedClient = createClient(ENV_URL, ENV_KEY);
  }
  return cachedClient;
}

export const APP_CONFIG = {
  supabaseUrl: ENV_URL || '',
  supportWhatsapp: (import.meta.env.VITE_SUPPORT_WHATSAPP as string | undefined) || '5511976239181',
  loginSupportWhatsapp: (import.meta.env.VITE_LOGIN_SUPPORT_WHATSAPP as string | undefined) || '5511910620140',
  vipGroupUrl: (import.meta.env.VITE_VIP_GROUP_URL as string | undefined) || '',
};
