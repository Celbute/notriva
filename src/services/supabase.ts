import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
// Chave pública (publishable/anon). A chave secreta/service_role NUNCA entra no app.
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const CHUNK = 1800;

/** Keychain/Keystore aceitam valores pequenos; a sessão é guardada em pedaços. */
const secureStorage = {
  async getItem(name: string): Promise<string | null> {
    const count = Number(await SecureStore.getItemAsync(`${name}.n`));
    if (!count) return null;
    const chunks = await Promise.all(
      Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${name}.${i}`)),
    );
    return chunks.includes(null) ? null : chunks.join('');
  },
  async setItem(name: string, value: string): Promise<void> {
    const old = Number(await SecureStore.getItemAsync(`${name}.n`)) || 0;
    const count = Math.ceil(value.length / CHUNK);
    for (let i = 0; i < count; i++) {
      await SecureStore.setItemAsync(`${name}.${i}`, value.slice(i * CHUNK, (i + 1) * CHUNK));
    }
    await SecureStore.setItemAsync(`${name}.n`, String(count));
    for (let i = count; i < old; i++) await SecureStore.deleteItemAsync(`${name}.${i}`);
  },
  async removeItem(name: string): Promise<void> {
    const count = Number(await SecureStore.getItemAsync(`${name}.n`)) || 0;
    await SecureStore.deleteItemAsync(`${name}.n`);
    for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${name}.${i}`);
  },
};

/** `null` enquanto o projeto Supabase não estiver configurado em .env.local. */
export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: {
          persistSession: true, autoRefreshToken: true, detectSessionInUrl: false,
          ...(Platform.OS !== 'web' && { storage: secureStorage }),
        },
      })
    : null;
