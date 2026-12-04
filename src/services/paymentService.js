import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const MIDTRANS_SNAP_SANDBOX_URL =
  'https://app.sandbox.midtrans.com/snap/snap.js';

function readMidtransClientKey() {
  try {
    const metaEnv =
      typeof import.meta !== 'undefined' && import.meta.env
        ? import.meta.env
        : {};
    const winEnv =
      typeof window !== 'undefined' && window.__BUKUNA_ENV__
        ? window.__BUKUNA_ENV__
        : {};

    const raw = String(
      metaEnv.VITE_MIDTRANS_CLIENT_KEY ||
        winEnv.VITE_MIDTRANS_CLIENT_KEY ||
        ''
    ).trim();

    if (!raw || raw.includes('VITE_MIDTRANS_CLIENT_KEY')) {
      return '';
    }
    return raw;
  } catch {
    return '';
  }
}

/**
 * Memastikan script Midtrans Snap Sandbox (`window.snap`) siap digunakan
 * dan memiliki `data-client-key` yang valid dari `VITE_MIDTRANS_CLIENT_KEY`.
 */
export function ensureMidtransSnapLoaded() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }

  const clientKey = readMidtransClientKey();

  const existingScript = document.querySelector(
    `script[src="${MIDTRANS_SNAP_SANDBOX_URL}"]`
  );
  const existingAttr = existingScript
    ? String(existingScript.getAttribute('data-client-key') || '').trim()
    : '';
  const hasUnresolvedPlaceholder =
    !existingAttr || existingAttr.includes('VITE_MIDTRANS_CLIENT_KEY');

  if (
    window.snap &&
    typeof window.snap.pay === 'function' &&
    (!clientKey || !hasUnresolvedPlaceholder)
  ) {
    return Promise.resolve(window.snap);
  }

  if (!clientKey && hasUnresolvedPlaceholder) {
    if (window.snap && typeof window.snap.pay === 'function') {
      return Promise.resolve(window.snap);
    }
    return Promise.resolve(null);
  }

  return new Promise((resolve, reject) => {
    if (existingScript && hasUnresolvedPlaceholder && clientKey) {
      existingScript.remove();
    }

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = MIDTRANS_SNAP_SANDBOX_URL;
    if (clientKey) {
      script.setAttribute('data-client-key', clientKey);
    }
    script.onload = () => {
      if (window.snap && typeof window.snap.pay === 'function') {
        resolve(window.snap);
      } else {
        reject(new Error('Modul Midtrans Snap tidak ditemukan setelah dimuat.'));
      }
    };
    script.onerror = () => {
      reject(
        new Error(
          'Gagal memuat script Midtrans Snap Sandbox. Periksa koneksi internet Anda.'
        )
      );
    };
    document.head.appendChild(script);
  });
}

async function extractFunctionsErrorMessage(error, fallbackMsg) {
  if (!error) return fallbackMsg;
  try {
    if (error.context && typeof error.context.json === 'function') {
      const errJson = await error.context.json();
      if (errJson && errJson.error) {
        return String(errJson.error);
      }
    }
  } catch {
    // Abaikan jika body bukan JSON
  }
  return error.message || fallbackMsg;
}

/**
 * Memanggil Supabase Edge Function `create-payment` untuk membuat transaksi Midtrans Snap
 */
export async function createMidtransPayment(planTier) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Koneksi Supabase belum aktif.',
    };
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;

    if (!accessToken) {
      return {
        ok: false,
        error: 'Sesi login Anda tidak ditemukan. Silakan masuk kembali.',
      };
    }

    const { data, error } = await supabase.functions.invoke('create-payment', {
      body: { plan_tier: planTier },
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (error) {
      const msg = await extractFunctionsErrorMessage(
        error,
        'Gagal membuat sesi pembayaran Midtrans.'
      );
      return { ok: false, error: msg };
    }

    if (!data || !data.snap_token) {
      return {
        ok: false,
        error:
          (data && data.error) ||
          'Token pembayaran (snap_token) tidak diterima dari server.',
      };
    }

    return {
      ok: true,
      snap_token: data.snap_token,
      order_id: data.order_id,
      gross_amount: data.gross_amount,
      redirect_url: data.redirect_url || null,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        (err && err.message) ||
        'Terjadi kendala jaringan saat menghubungi layanan pembayaran.',
    };
  }
}

/**
 * Verifikasi cepat pasca `onSuccess` Snap ke Edge Function agar `profiles.plan_tier`
 * langsung sinkron meskipun notifikasi webhook Midtrans masih dalam antrean kirim.
 */
export async function verifyMidtransPaymentOrder(orderId) {
  if (!isSupabaseConfigured || !supabase || !orderId) {
    return { ok: false };
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;
    if (!accessToken) return { ok: false };

    const { data, error } = await supabase.functions.invoke('create-payment', {
      body: { action: 'verify', order_id: orderId },
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (error) return { ok: false };
    return { ok: true, ...(data || {}) };
  } catch {
    return { ok: false };
  }
}
