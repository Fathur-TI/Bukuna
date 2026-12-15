import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { isAuthInDemoMode } from './authService';
import { normalizePlanTier } from '../utils/planTier';

export const DEMO_TRANSACTIONS_KEY = 'bukuna_qris_transactions_v1';

/**
 * Format angka nominal ke format Rupiah (contoh: 50000 -> "Rp50.000")
 */
export function formatRupiahNominal(amount) {
  const numeric = Math.max(0, Math.round(Number(amount) || 0));
  return `Rp${numeric.toLocaleString('id-ID')}`;
}

/**
 * Membuat URL gambar QR Code otomatis untuk Simulasi Pembayaran QRIS Bukuna
 * Format wajib: https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=BUKUNA-SIMULASI-QRIS-{PLAN}-{AMOUNT}
 */
export function buildQrisSimulationUrl(planTier, amount) {
  const cleanPlan = normalizePlanTier(planTier);
  const cleanAmount = Math.max(0, Math.round(Number(amount) || 0));
  const qrPayload = `BUKUNA-SIMULASI-QRIS-${cleanPlan}-${cleanAmount}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
    qrPayload
  )}`;
}

export function readDemoTransactions() {
  try {
    const raw = localStorage.getItem(DEMO_TRANSACTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeDemoTransactions(list) {
  try {
    localStorage.setItem(DEMO_TRANSACTIONS_KEY, JSON.stringify(list || []));
  } catch {
    // Abaikan jika localStorage penuh / tidak tersedia
  }
}

/**
 * Menyimpan pengajuan pembayaran Simulasi QRIS ke tabel `public.transactions` Supabase
 * dengan status `'PENDING'` untuk diverifikasi oleh Admin di `/admin`.
 */
export async function submitQrisPaymentRequest({
  userId,
  userEmail,
  plan,
  amount,
  senderName,
}) {
  const cleanPlan = normalizePlanTier(plan);
  const cleanAmount = Math.max(0, Math.round(Number(amount) || 0));
  const cleanSender = String(senderName || '').trim();
  const cleanEmail = String(userEmail || '').trim();

  if (!userId) {
    return {
      ok: false,
      error: 'Sesi pengguna tidak ditemukan. Silakan masuk terlebih dahulu.',
    };
  }

  if (!cleanSender) {
    return {
      ok: false,
      error: 'Mohon isi nama pengirim atau catatan pembayaran terlebih dahulu.',
    };
  }

  const orderId = `BUKUNA-QRIS-${Date.now()}-${String(userId).slice(0, 6)}`;
  const nowIso = new Date().toISOString();

  // Mode Demo / Offline preview.html
  if (isAuthInDemoMode() || !isSupabaseConfigured || !supabase) {
    const demoEntry = {
      id: `tx-demo-${Date.now()}`,
      order_id: orderId,
      user_id: String(userId),
      user_email: cleanEmail || 'demo@bukuna.id',
      plan: cleanPlan,
      plan_tier: cleanPlan,
      amount: cleanAmount,
      sender_name: cleanSender,
      status: 'PENDING',
      created_at: nowIso,
    };
    const existing = readDemoTransactions();
    writeDemoTransactions([demoEntry, ...existing]);
    return {
      ok: true,
      transaction: demoEntry,
      isDemoMode: true,
    };
  }

  try {
    // Payload lengkap yang mendukung baik kolom baru (`plan`, `user_email`, `sender_name`)
    // maupun kolom skema awal (`order_id`, `plan_tier`) pada `public.transactions`.
    let payload = {
      order_id: orderId,
      user_id: userId,
      user_email: cleanEmail,
      plan: cleanPlan,
      plan_tier: cleanPlan,
      amount: cleanAmount,
      sender_name: cleanSender,
      status: 'PENDING',
    };

    let lastError = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const { data, error } = await supabase
        .from('transactions')
        .insert(payload)
        .select('*')
        .maybeSingle();

      if (!error) {
        return {
          ok: true,
          transaction: data || payload,
          isDemoMode: false,
        };
      }

      lastError = error;
      const errMsg = String(error.message || '');
      // Jika database belum memiliki salah satu kolom opsional, hapus kolom tsb lalu coba lagi
      const missingColMatch =
        errMsg.match(/Could not find the '([^']+)' column/i) ||
        errMsg.match(/column "([^"]+)" of relation "transactions" does not exist/i);

      if (missingColMatch && missingColMatch[1] && missingColMatch[1] in payload) {
        const missingCol = missingColMatch[1];
        const nextPayload = { ...payload };
        delete nextPayload[missingCol];
        payload = nextPayload;
        continue;
      }

      break;
    }

    return {
      ok: false,
      error:
        (lastError && lastError.message) ||
        'Gagal menyimpan konfirmasi pembayaran ke tabel transactions. Pastikan skema SQL terbaru pada supabase/schema.sql sudah dijalankan.',
    };
  } catch (err) {
    return {
      ok: false,
      error:
        (err && err.message) ||
        'Terjadi kendala jaringan saat mengirim konfirmasi pembayaran.',
    };
  }
}
