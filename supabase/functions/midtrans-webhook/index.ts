import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

async function computeSha512Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-512', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode HTTP tidak diizinkan.' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseServiceRoleKey =
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const midtransServerKey = Deno.env.get('MIDTRANS_SERVER_KEY') ?? '';

    if (!supabaseUrl || !supabaseServiceRoleKey || !midtransServerKey) {
      return jsonResponse(
        { error: 'Konfigurasi environment Midtrans / Supabase belum lengkap.' },
        500
      );
    }

    const notification = await req.json();

    const orderId = String(notification?.order_id ?? '').trim();
    const statusCode = String(notification?.status_code ?? '').trim();
    const grossAmount = String(notification?.gross_amount ?? '').trim();
    const signatureKey = String(notification?.signature_key ?? '')
      .trim()
      .toLowerCase();
    const transactionStatus = String(
      notification?.transaction_status ?? ''
    )
      .trim()
      .toLowerCase();
    const fraudStatus = String(notification?.fraud_status ?? '')
      .trim()
      .toLowerCase();

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return jsonResponse(
        { error: 'Payload notifikasi Midtrans tidak lengkap.' },
        400
      );
    }

    // 1. Validasi SHA-512 signature_key dari `${order_id}${status_code}${gross_amount}${MIDTRANS_SERVER_KEY}`
    const expectedSignature = await computeSha512Hex(
      `${orderId}${statusCode}${grossAmount}${midtransServerKey}`
    );

    if (expectedSignature.toLowerCase() !== signatureKey) {
      return jsonResponse({ error: 'Signature key Midtrans tidak valid.' }, 403);
    }

    // 2. Inisialisasi klien Supabase dengan SUPABASE_SERVICE_ROLE_KEY
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: txRow, error: txErr } = await supabaseAdmin
      .from('transactions')
      .select('*')
      .eq('order_id', orderId)
      .maybeSingle();

    if (txErr) {
      return jsonResponse(
        { error: `Gagal membaca transaksi: ${txErr.message}` },
        500
      );
    }

    if (!txRow) {
      return jsonResponse(
        { error: `Transaksi dengan order_id ${orderId} tidak ditemukan.` },
        404
      );
    }

    // 3. Evaluasi status pembayaran Midtrans
    const isSuccessPayment =
      transactionStatus === 'settlement' ||
      (transactionStatus === 'capture' && fraudStatus === 'accept');

    if (isSuccessPayment) {
      const paidAtIso = new Date().toISOString();

      // (a) Ubah status transaksi menjadi PAID dan isi paid_at
      const { error: updateTxErr } = await supabaseAdmin
        .from('transactions')
        .update({
          status: 'PAID',
          paid_at: paidAtIso,
        })
        .eq('order_id', orderId);

      if (updateTxErr) {
        const fallbackTx = await supabaseAdmin
          .from('transactions')
          .update({ status: 'PAID' })
          .eq('order_id', orderId);

        if (fallbackTx.error) {
          return jsonResponse(
            { error: `Gagal mengupdate status PAID: ${fallbackTx.error.message}` },
            500
          );
        }
      }

      // (b) Update kolom `plan_tier` pada tabel `public.profiles` milik `user_id` tersebut
      if (txRow.user_id && txRow.plan_tier) {
        const { error: profileUpdateErr } = await supabaseAdmin
          .from('profiles')
          .update({ plan_tier: txRow.plan_tier })
          .eq('id', txRow.user_id);

        if (profileUpdateErr) {
          return jsonResponse(
            {
              error: `Transaksi PAID tercatat, namun gagal memperbarui profiles.plan_tier: ${profileUpdateErr.message}`,
            },
            500
          );
        }
      }

      return jsonResponse({
        ok: true,
        order_id: orderId,
        status: 'PAID',
        plan_tier: txRow.plan_tier,
      });
    }

    // 4. Tangani transaksi gagal / dibatalkan / kedaluwarsa
    if (transactionStatus === 'expire') {
      await supabaseAdmin
        .from('transactions')
        .update({ status: 'EXPIRED' })
        .eq('order_id', orderId);

      return jsonResponse({
        ok: true,
        order_id: orderId,
        status: 'EXPIRED',
      });
    }

    if (transactionStatus === 'cancel' || transactionStatus === 'deny') {
      await supabaseAdmin
        .from('transactions')
        .update({ status: 'FAILED' })
        .eq('order_id', orderId);

      return jsonResponse({
        ok: true,
        order_id: orderId,
        status: 'FAILED',
      });
    }

    return jsonResponse({
      ok: true,
      order_id: orderId,
      status: txRow.status ?? 'PENDING',
      transaction_status: transactionStatus,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan pada webhook Midtrans.';
    return jsonResponse({ error: message }, 500);
  }
});
