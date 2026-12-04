import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const PLAN_PRICING: Record<
  string,
  { amount: number; itemName: string }
> = {
  PREMIUM_GENERAL: {
    amount: 29000,
    itemName: 'Bukuna Premium General',
  },
  PREMIUM_GURU: {
    amount: 49000,
    itemName: 'Bukuna Premium Khusus Guru',
  },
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

Deno.serve(async (req: Request) => {
  // 1. Tangani preflight CORS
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

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return jsonResponse(
        { error: 'Konfigurasi SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum lengkap.' },
        500
      );
    }

    if (!midtransServerKey) {
      return jsonResponse(
        { error: 'Secret MIDTRANS_SERVER_KEY belum diatur pada Supabase Edge Functions.' },
        500
      );
    }

    // 2. Verifikasi user yang sedang login dari header Authorization
    const authHeader = req.headers.get('Authorization') ?? '';
    const accessToken = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!accessToken) {
      return jsonResponse(
        { error: 'Sesi login tidak ditemukan. Silakan masuk terlebih dahulu.' },
        401
      );
    }

    // Gunakan service_role client murni (tanpa override header Authorization user)
    // agar operasi database ke `transactions` & `profiles` berjalan sebagai service_role.
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !user) {
      return jsonResponse(
        { error: 'Sesi pengguna tidak valid atau telah kedaluwarsa. Silakan login kembali.' },
        401
      );
    }

    const payload = await req.json().catch(() => ({}));
    const action = String(payload?.action ?? 'create').toLowerCase();
    const basicAuth = btoa(`${midtransServerKey}:`);

    // Mode opsional: verifikasi langsung status order ke Midtrans Sandbox API saat `onSuccess` Snap dipanggil
    // sehingga aktivasi `plan_tier` langsung sinkron meskipun webhook Midtrans sedang dalam antrean kirim.
    if (action === 'verify') {
      const orderIdToVerify = String(payload?.order_id ?? '').trim();
      if (!orderIdToVerify) {
        return jsonResponse({ error: 'order_id wajib diisi untuk verifikasi.' }, 400);
      }

      const { data: txRow, error: txFetchErr } = await supabaseAdmin
        .from('transactions')
        .select('*')
        .eq('order_id', orderIdToVerify)
        .eq('user_id', user.id)
        .maybeSingle();

      if (txFetchErr || !txRow) {
        return jsonResponse({ error: 'Data transaksi tidak ditemukan.' }, 404);
      }

      const statusRes = await fetch(
        `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(orderIdToVerify)}/status`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: `Basic ${basicAuth}`,
          },
        }
      );

      const midtransStatus = await statusRes.json().catch(() => ({}));
      const txStatus = String(midtransStatus?.transaction_status ?? '').toLowerCase();
      const fraudStatus = String(midtransStatus?.fraud_status ?? '').toLowerCase();

      const isPaid =
        txStatus === 'settlement' ||
        (txStatus === 'capture' && (!fraudStatus || fraudStatus === 'accept'));

      if (isPaid) {
        const paidAtIso = new Date().toISOString();
        const { error: updatePaidErr } = await supabaseAdmin
          .from('transactions')
          .update({ status: 'PAID', paid_at: paidAtIso })
          .eq('order_id', orderIdToVerify);

        if (updatePaidErr) {
          await supabaseAdmin
            .from('transactions')
            .update({ status: 'PAID' })
            .eq('order_id', orderIdToVerify);
        }

        await supabaseAdmin
          .from('profiles')
          .update({ plan_tier: txRow.plan_tier })
          .eq('id', user.id);

        return jsonResponse({
          ok: true,
          status: 'PAID',
          plan_tier: txRow.plan_tier,
          order_id: orderIdToVerify,
        });
      }

      return jsonResponse({
        ok: true,
        status: txRow.status ?? 'PENDING',
        transaction_status: txStatus,
        order_id: orderIdToVerify,
      });
    }

    // 3. Validasi paket (`PREMIUM_GENERAL` atau `PREMIUM_GURU`) & nominal harga
    const rawPlanTier = String(payload?.plan_tier ?? '')
      .trim()
      .toUpperCase();
    const planInfo = PLAN_PRICING[rawPlanTier];

    if (!planInfo) {
      return jsonResponse(
        {
          error:
            'Pilihan plan_tier tidak valid. Gunakan PREMIUM_GENERAL atau PREMIUM_GURU.',
        },
        400
      );
    }

    // 4. Buat order_id unik
    const orderId = `BUKUNA-${Date.now()}-${user.id.slice(0, 6)}`;

    // Ambil nama profil user untuk detail pelanggan di Midtrans
    const { data: profileRow } = await supabaseAdmin
      .from('profiles')
      .select('nama_akun, full_name')
      .eq('id', user.id)
      .maybeSingle();

    const customerName =
      profileRow?.nama_akun ||
      profileRow?.full_name ||
      user.user_metadata?.nama_akun ||
      user.user_metadata?.full_name ||
      (user.email ? user.email.split('@')[0] : 'Sahabat Bukuna');

    // 5. Request Snap Token ke Midtrans Sandbox API
    const midtransBody = {
      transaction_details: {
        order_id: orderId,
        gross_amount: planInfo.amount,
      },
      item_details: [
        {
          id: rawPlanTier,
          price: planInfo.amount,
          quantity: 1,
          name: planInfo.itemName,
        },
      ],
      customer_details: {
        first_name: String(customerName).slice(0, 50),
        email: user.email || undefined,
      },
    };

    const midtransRes = await fetch(
      'https://app.sandbox.midtrans.com/snap/v1/transactions',
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Basic ${basicAuth}`,
        },
        body: JSON.stringify(midtransBody),
      }
    );

    const midtransData = await midtransRes.json().catch(() => ({}));

    if (!midtransRes.ok || !midtransData?.token) {
      const errDetail = Array.isArray(midtransData?.error_messages)
        ? midtransData.error_messages.join(', ')
        : midtransData?.message || 'Gagal membuat sesi pembayaran di Midtrans Sandbox.';
      return jsonResponse({ error: errDetail }, 502);
    }

    const snapToken = String(midtransData.token);

    // 6. Simpan transaksi berstatus PENDING ke tabel `public.transactions` menggunakan service_role
    let { error: insertErr } = await supabaseAdmin.from('transactions').insert({
      order_id: orderId,
      user_id: user.id,
      plan_tier: rawPlanTier,
      amount: planInfo.amount,
      snap_token: snapToken,
      status: 'PENDING',
    });

    // Fallback aman jika tabel transactions pengguna belum memiliki kolom opsional `snap_token`
    if (insertErr && String(insertErr.message || '').includes('snap_token')) {
      const retryInsert = await supabaseAdmin.from('transactions').insert({
        order_id: orderId,
        user_id: user.id,
        plan_tier: rawPlanTier,
        amount: planInfo.amount,
        status: 'PENDING',
      });
      insertErr = retryInsert.error;
    }

    if (insertErr) {
      return jsonResponse(
        {
          error: `Gagal menyimpan catatan transaksi di database: ${insertErr.message}`,
        },
        500
      );
    }

    // 7. Kembalikan snap_token & order_id ke frontend
    return jsonResponse({
      snap_token: snapToken,
      order_id: orderId,
      gross_amount: planInfo.amount,
      plan_tier: rawPlanTier,
      redirect_url: midtransData.redirect_url ?? null,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan internal server.';
    return jsonResponse({ error: message }, 500);
  }
});
