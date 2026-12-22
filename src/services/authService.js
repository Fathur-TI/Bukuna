import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { normalizePlanTier, PLAN_TIERS } from '../utils/planTier';

/**
 * Lapisan Layanan Autentikasi BUKUNA (/src/services/authService.js)
 * - Komponen UI tidak memanggil Supabase secara langsung, melainkan melalui fungsi di modul ini.
 * - Menyediakan fungsi: daftar (registerWithEmail), masuk (loginWithEmail), keluar (logoutUser),
 *   lupa kata sandi (sendPasswordReset), ambil sesi (getCurrentSessionUser),
 *   pembaruan kata sandi saat reset (updateUserPassword), dan langganan perubahan sesi (subscribeAuthChanges).
 * - Jika VITE_SUPABASE_URL kosong atau server Supabase tidak dapat dihubungi (offline/preview.html),
 *   otomatis beralih ke Mode Demo (simulasi lokal) secara mulus.
 */

const DEMO_STORAGE_KEYS = {
  USER: 'bukuna_demo_user_v1',
  USERS_DB: 'bukuna_users_db_v1',
};

let runtimeConnectionFailed = false;

export function isAuthInDemoMode() {
  return !isSupabaseConfigured || runtimeConnectionFailed || !supabase;
}

function isNetworkOrFetchError(err) {
  if (!err) return false;
  const msg = String(err.message || err.error_description || err).toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('err_name_not_resolved') ||
    msg.includes('fetch')
  );
}

/**
 * Menerjemahkan pesan error Supabase Auth ke Bahasa Indonesia yang ramah untuk guru & orang tua
 */
export function translateAuthError(err) {
  if (!err) return 'Terjadi kendala saat memproses akun. Silakan coba lagi ya.';
  const raw = String(err.message || err.error_description || err).trim();
  const lower = raw.toLowerCase();

  if (
    lower.includes('invalid login credentials') ||
    lower.includes('invalid_credentials') ||
    lower.includes('invalid email or password')
  ) {
    return 'Email atau Kata Sandi belum tepat. Silakan periksa kembali atau klik "Lupa kata sandi?".';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email Anda belum dikonfirmasi. Silakan buka kotak masuk email Anda dan klik tautan verifikasi terlebih dahulu.';
  }
  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered') ||
    lower.includes('already exists')
  ) {
    return 'Alamat email ini sudah terdaftar. Silakan masuk menggunakan halaman Masuk atau gunakan fitur Lupa Kata Sandi.';
  }
  if (
    lower.includes('password should be at least') ||
    lower.includes('weak_password')
  ) {
    return 'Password minimal harus terdiri dari 6 karakter.';
  }
  if (
    lower.includes('unable to validate email address') ||
    lower.includes('invalid format') ||
    lower.includes('anonymous_provider_disabled')
  ) {
    return 'Format alamat Email belum valid (contoh: nama@email.com).';
  }
  if (
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('over_email_send_rate_limit') ||
    lower.includes('for security purposes, you can only request this')
  ) {
    return 'Terlalu banyak permintaan dalam waktu singkat. Mohon tunggu sekitar 1 menit sebelum mencoba kembali.';
  }
  if (isNetworkOrFetchError(err)) {
    return 'Tidak dapat terhubung ke layanan akun. Periksa koneksi internet Anda dan coba lagi.';
  }

  return raw || 'Terjadi kendala saat memproses permintaan akun Anda.';
}

function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key, value) {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Abaikan jika penyimpanan lokal penuh
  }
}

function buildNormalizedUser(authUser, profileRow = null) {
  if (!authUser) return null;
  const meta = authUser.user_metadata || {};
  const displayName =
    (profileRow && (profileRow.nama_akun || profileRow.full_name || profileRow.nama || profileRow.name)) ||
    meta.nama_akun ||
    meta.full_name ||
    meta.nama ||
    meta.name ||
    (authUser.email ? authUser.email.split('@')[0] : 'Sahabat Bukuna');

  // Keamanan: role, peran, isAdmin, dan plan_tier HANYA boleh bersumber dari baris `public.profiles`
  // (JANGAN PERNAH membaca role / plan_tier dari authUser.user_metadata yang dapat diubah dari sisi klien).
  const dbRole = profileRow ? String(profileRow.role || '').trim() : '';
  const dbPeran = profileRow ? String(profileRow.peran || '').trim() : '';

  const isAdmin =
    Boolean(profileRow) &&
    (dbRole.toLowerCase() === 'admin' || dbPeran.toLowerCase() === 'admin');

  const normalizedRole = isAdmin
    ? 'ADMIN'
    : (dbRole || dbPeran || 'ORANG TUA').toUpperCase();
  const normalizedPeran = isAdmin
    ? 'admin'
    : (dbPeran || dbRole || 'guru').toLowerCase();

  const planTier = profileRow
    ? normalizePlanTier(profileRow.plan_tier || profileRow.plan || PLAN_TIERS.FREE)
    : PLAN_TIERS.FREE;

  const avatarUrl =
    (profileRow && typeof profileRow.avatar_url === 'string' && profileRow.avatar_url.trim()) ||
    '';

  const dibuat =
    (profileRow && (profileRow.dibuat || profileRow.created_at)) ||
    authUser.created_at ||
    new Date().toISOString();

  return {
    id: authUser.id,
    nama: displayName,
    name: displayName,
    nama_akun: displayName,
    full_name: displayName,
    email: authUser.email || '',
    peran: normalizedPeran,
    role: normalizedRole,
    plan_tier: planTier,
    isAdmin,
    dibuat,
    created_at: dibuat,
    avatar: meta.avatar || 'orange-cat',
    avatar_url: avatarUrl,
    isDemo: false,
    _profileSynced: Boolean(profileRow),
  };
}

/**
 * Hanya untuk Mode Demo / preview offline: mengubah paket aktif akun demo di localStorage
 */
export function setDemoUserPlanTier(nextTier) {
  if (!isAuthInDemoMode()) return null;
  const validTier = normalizePlanTier(nextTier);
  const current = readLocalJson(DEMO_STORAGE_KEYS.USER, {
    id: 'usr-1',
    nama: 'Ibu Guru Rina',
    name: 'Ibu Guru Rina',
    nama_akun: 'Ibu Guru Rina',
    email: 'rina.guru@bukuna.id',
    peran: 'guru',
    role: 'ORANG TUA',
    plan_tier: PLAN_TIERS.FREE,
    avatar: 'orange-cat',
    isDemo: true,
  });
  const updated = { ...current, plan_tier: validTier };
  writeLocalJson(DEMO_STORAGE_KEYS.USER, updated);
  return updated;
}

/**
 * Mengambil atau membuat baris profil pengguna terbaru (`select('*')` termasuk `plan_tier`)
 * langsung dari tabel `public.profiles` Supabase (tanpa mengandalkan cache localStorage).
 */
export async function fetchOrEnsureProfile(authUser, fallbackName = '') {
  if (!supabase || !authUser || !authUser.id) {
    return buildNormalizedUser(authUser);
  }

  try {
    const { data: existingProfile, error: selectErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (!selectErr && existingProfile) {
      return buildNormalizedUser(authUser, existingProfile);
    }

    // Jika query pertama gagal karena kendala sesaat (mis. pergantian token), coba tarik ulang 1x
    if (selectErr) {
      const { data: retryProfile, error: retryErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (!retryErr && retryProfile) {
        return buildNormalizedUser(authUser, retryProfile);
      }

      // Jangan melakukan INSERT bila SELECT error agar tidak menimpa plan_tier yang sudah ada di DB
      return buildNormalizedUser(authUser, null);
    }

    const meta = authUser.user_metadata || {};
    const candidateName =
      (fallbackName && fallbackName.trim()) ||
      meta.nama_akun ||
      meta.full_name ||
      meta.nama ||
      meta.name ||
      (authUser.email ? authUser.email.split('@')[0] : 'Guru & Orang Tua Bukuna');

    const { data: insertedProfile, error: insertErr } = await supabase
      .from('profiles')
      .insert({
        id: authUser.id,
        nama_akun: candidateName,
      })
      .select('*')
      .maybeSingle();

    if (!insertErr && insertedProfile) {
      return buildNormalizedUser(authUser, insertedProfile);
    }

    // Jika gagal insert (mis. baris sudah dibuat oleh trigger handle_new_bukuna_user), tarik ulang baris asli
    const { data: refetchedProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (refetchedProfile) {
      return buildNormalizedUser(authUser, refetchedProfile);
    }

    return buildNormalizedUser(authUser, null);
  } catch {
    return buildNormalizedUser(authUser, null);
  }
}

/**
 * 1. AMBIL SESI PENGGUNA SAAT INI (Selalu menarik ulang `select('*')` dari tabel `profiles` Supabase)
 */
export async function getCurrentSessionUser() {
  // Bersihkan key legacy lama jika Supabase sudah dikonfigurasi agar cache profil lama di localStorage tidak dipakai
  if (isSupabaseConfigured) {
    try {
      localStorage.removeItem('bukuna_user_v1');
    } catch {
      // Abaikan
    }
  }

  if (isAuthInDemoMode()) {
    const storedDemo = readLocalJson(DEMO_STORAGE_KEYS.USER, {
      id: 'usr-1',
      nama: 'Ibu Guru Rina',
      name: 'Ibu Guru Rina',
      nama_akun: 'Ibu Guru Rina',
      email: 'rina.guru@bukuna.id',
      peran: 'guru',
      role: 'ORANG TUA',
      plan_tier: PLAN_TIERS.FREE,
      avatar: 'orange-cat',
      isDemo: true,
    });
    if (storedDemo && !storedDemo.plan_tier) {
      storedDemo.plan_tier = PLAN_TIERS.FREE;
    }
    return {
      user: storedDemo,
      isDemoMode: true,
      error: null,
    };
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      if (isNetworkOrFetchError(error)) {
        runtimeConnectionFailed = true;
        const fallbackDemo = readLocalJson(DEMO_STORAGE_KEYS.USER, null);
        return { user: fallbackDemo, isDemoMode: true, error: null };
      }
      return { user: null, isDemoMode: false, error: translateAuthError(error) };
    }

    const sessionUser = data && data.session ? data.session.user : null;
    if (!sessionUser) {
      return { user: null, isDemoMode: false, error: null };
    }

    const profileUser = await fetchOrEnsureProfile(sessionUser);
    return {
      user: profileUser,
      isDemoMode: false,
      error: null,
    };
  } catch (err) {
    if (isNetworkOrFetchError(err)) {
      runtimeConnectionFailed = true;
      const fallbackDemo = readLocalJson(DEMO_STORAGE_KEYS.USER, null);
      return { user: fallbackDemo, isDemoMode: true, error: null };
    }
    return { user: null, isDemoMode: false, error: translateAuthError(err) };
  }
}

/**
 * 2. DAFTAR AKUN BARU (Email + Kata Sandi + Nama Akun)
 */
export async function registerWithEmail({ nama, email, password }) {
  const cleanName = String(nama || '').trim() || 'Guru & Orang Tua Bukuna';
  const cleanEmail = String(email || '').trim();

  if (isAuthInDemoMode()) {
    const newUser = {
      id: `usr-${Date.now()}`,
      nama: cleanName,
      name: cleanName,
      nama_akun: cleanName,
      email: cleanEmail,
      peran: 'guru',
      dibuat: new Date().toISOString(),
      avatar: 'orange-cat',
      isDemo: true,
    };
    const usersDb = readLocalJson(DEMO_STORAGE_KEYS.USERS_DB, []);
    const updatedDb = [
      ...usersDb.filter(
        (u) => (u.email || '').toLowerCase() !== cleanEmail.toLowerCase()
      ),
      { ...newUser, password },
    ];
    writeLocalJson(DEMO_STORAGE_KEYS.USERS_DB, updatedDb);
    writeLocalJson(DEMO_STORAGE_KEYS.USER, newUser);
    return {
      ok: true,
      user: newUser,
      needsEmailConfirmation: false,
      isDemoMode: true,
    };
  }

  try {
    const redirectUrl =
      typeof window !== 'undefined' && window.location
        ? `${window.location.origin}/beranda`
        : undefined;

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: cleanName,
          nama_akun: cleanName,
          nama: cleanName,
          name: cleanName,
        },
      },
    });

    if (error) {
      if (isNetworkOrFetchError(error)) {
        runtimeConnectionFailed = true;
        return registerWithEmail({ nama: cleanName, email: cleanEmail, password });
      }
      return {
        ok: false,
        error: translateAuthError(error),
      };
    }

    // Deteksi jika Supabase mengembalikan user dengan identities kosong (email sudah terdaftar)
    if (
      data &&
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        ok: false,
        error:
          'Alamat email ini sudah terdaftar. Silakan masuk melalui halaman Masuk atau gunakan Lupa Kata Sandi.',
      };
    }

    const hasActiveSession = Boolean(data && data.session && data.user);
    if (hasActiveSession) {
      const profileUser = await fetchOrEnsureProfile(data.user, cleanName);
      return {
        ok: true,
        user: profileUser,
        needsEmailConfirmation: false,
        isDemoMode: false,
      };
    }

    // Jika sesi belum otomatis dikembalikan dari signUp, coba signInWithPassword langsung
    const signInAttempt = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (!signInAttempt.error && signInAttempt.data && signInAttempt.data.user) {
      const profileUser = await fetchOrEnsureProfile(
        signInAttempt.data.user,
        cleanName
      );
      return {
        ok: true,
        user: profileUser,
        needsEmailConfirmation: false,
        isDemoMode: false,
      };
    }

    // Fallback auto-login langsung menggunakan objek user yang baru dibuat agar tidak tertahan di halaman verifikasi
    if (data && data.user) {
      const profileUser = await fetchOrEnsureProfile(data.user, cleanName);
      return {
        ok: true,
        user: profileUser,
        needsEmailConfirmation: false,
        isDemoMode: false,
      };
    }

    return {
      ok: true,
      user: buildNormalizedUser({
        id: `pending-${Date.now()}`,
        email: cleanEmail,
        user_metadata: { full_name: cleanName, nama_akun: cleanName },
      }),
      needsEmailConfirmation: false,
      isDemoMode: false,
    };
  } catch (err) {
    if (isNetworkOrFetchError(err)) {
      runtimeConnectionFailed = true;
      return registerWithEmail({ nama: cleanName, email: cleanEmail, password });
    }
    return {
      ok: false,
      error: translateAuthError(err),
    };
  }
}

/**
 * 3. MASUK AKUN (Email + Kata Sandi)
 */
export async function loginWithEmail({ email, password }) {
  const cleanEmail = String(email || '').trim();

  if (isAuthInDemoMode()) {
    const usersDb = readLocalJson(DEMO_STORAGE_KEYS.USERS_DB, []);
    const found = usersDb.find(
      (u) =>
        u.email && u.email.toLowerCase() === cleanEmail.toLowerCase()
    );

    if (found && found.password && found.password !== password) {
      return {
        ok: false,
        error: 'Email atau Kata Sandi belum tepat. Silakan periksa kembali.',
      };
    }

    const displayName =
      (found && (found.nama_akun || found.nama || found.name)) ||
      (cleanEmail.includes('@') ? cleanEmail.split('@')[0] : cleanEmail) ||
      'Guru Bukuna';

    const loggedUser = {
      id: (found && found.id) || `usr-${Date.now()}`,
      nama: displayName,
      name: displayName,
      nama_akun: displayName,
      email: cleanEmail,
      peran: (found && found.peran) || 'guru',
      avatar: 'orange-cat',
      isDemo: true,
    };

    writeLocalJson(DEMO_STORAGE_KEYS.USER, loggedUser);
    return {
      ok: true,
      user: loggedUser,
      isDemoMode: true,
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      if (isNetworkOrFetchError(error)) {
        runtimeConnectionFailed = true;
        return loginWithEmail({ email: cleanEmail, password });
      }
      return {
        ok: false,
        error: translateAuthError(error),
      };
    }

    const authUser = data && data.user ? data.user : null;
    if (!authUser) {
      return {
        ok: false,
        error: 'Gagal memuat sesi pengguna. Silakan coba masuk kembali.',
      };
    }

    const profileUser = await fetchOrEnsureProfile(authUser);
    return {
      ok: true,
      user: profileUser,
      isDemoMode: false,
    };
  } catch (err) {
    if (isNetworkOrFetchError(err)) {
      runtimeConnectionFailed = true;
      return loginWithEmail({ email: cleanEmail, password });
    }
    return {
      ok: false,
      error: translateAuthError(err),
    };
  }
}

/**
 * 4. MASUK AKUN DEMO (Hanya aktif di Mode Demo)
 */
export function loginAsDemoAccount() {
  const demoUser = {
    id: 'usr-demo',
    nama: 'Bukuna Study',
    name: 'Bukuna Study',
    nama_akun: 'Bukuna Study',
    email: 'bukuna@gmail.com',
    peran: 'guru',
    avatar: 'orange-cat',
    isDemo: true,
  };
  writeLocalJson(DEMO_STORAGE_KEYS.USER, demoUser);
  return {
    ok: true,
    user: demoUser,
    isDemoMode: true,
  };
}

/**
 * 5. KELUAR AKUN (Logout)
 */
export async function logoutUser() {
  writeLocalJson(DEMO_STORAGE_KEYS.USER, null);
  try {
    localStorage.removeItem('bukuna_user_v1');
  } catch {
    // Abaikan
  }

  if (!isAuthInDemoMode() && supabase) {
    try {
      await supabase.auth.signOut();
    } catch {
      // Abaikan jika gagal signOut jaringan
    }
  }
  return { ok: true };
}

/**
 * 6. LUPA KATA SANDI (Kirim Tautan Reset ke Email)
 */
export async function sendPasswordReset(email) {
  const cleanEmail = String(email || '').trim();
  if (!cleanEmail) {
    return {
      ok: false,
      error: 'Mohon isi alamat Email terlebih dahulu untuk menerima tautan reset kata sandi.',
    };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    return {
      ok: false,
      error: 'Format alamat Email belum valid (contoh: nama@email.com).',
    };
  }

  if (isAuthInDemoMode()) {
    return {
      ok: true,
      isDemoMode: true,
      message: `Mode Demo: Simulasi tautan pengaturan ulang kata sandi telah dikirim ke ${cleanEmail}.`,
    };
  }

  try {
    const redirectTo =
      typeof window !== 'undefined' && window.location
        ? `${window.location.origin}/masuk?reset=1`
        : undefined;

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo,
    });

    if (error) {
      if (isNetworkOrFetchError(error)) {
        runtimeConnectionFailed = true;
        return sendPasswordReset(cleanEmail);
      }
      return {
        ok: false,
        error: translateAuthError(error),
      };
    }

    return {
      ok: true,
      isDemoMode: false,
      message: `Tautan untuk mengatur ulang kata sandi telah dikirim ke ${cleanEmail}. Silakan periksa kotak masuk atau folder spam email Anda.`,
    };
  } catch (err) {
    if (isNetworkOrFetchError(err)) {
      runtimeConnectionFailed = true;
      return sendPasswordReset(cleanEmail);
    }
    return {
      ok: false,
      error: translateAuthError(err),
    };
  }
}

/**
 * 7. PERBARUI KATA SANDI BARU (Saat pengguna kembali dari tautan email reset password)
 */
export async function updateUserPassword(newPassword) {
  if (!newPassword || String(newPassword).length < 6) {
    return {
      ok: false,
      error: 'Kata Sandi baru minimal terdiri dari 6 karakter.',
    };
  }

  if (isAuthInDemoMode()) {
    return {
      ok: true,
      message: 'Kata sandi berhasil diperbarui (Mode Demo).',
    };
  }

  try {
    const { error } = await supabase.auth.updateUser({
      password: String(newPassword),
    });
    if (error) {
      return {
        ok: false,
        error: translateAuthError(error),
      };
    }
    return {
      ok: true,
      message: 'Kata sandi Anda berhasil diperbarui! Silakan lanjutkan menggunakan BUKUNA.',
    };
  } catch (err) {
    return {
      ok: false,
      error: translateAuthError(err),
    };
  }
}

/**
 * Menyaring input pembaruan profil mandiri pengguna agar HANYA menyertakan kolom non-sensitif
 * (`full_name`, `nama_akun`, `avatar_url`) dan selalu membuang `role`, `peran`, `plan`, atau `plan_tier`.
 */
export function sanitizeSelfProfilePayload(rawUpdates = {}) {
  const safe = {};
  if (!rawUpdates || typeof rawUpdates !== 'object') return safe;

  const candidateName =
    typeof rawUpdates.full_name === 'string'
      ? rawUpdates.full_name.trim()
      : typeof rawUpdates.nama_akun === 'string'
      ? rawUpdates.nama_akun.trim()
      : typeof rawUpdates.nama === 'string'
      ? rawUpdates.nama.trim()
      : null;

  if (candidateName !== null && candidateName.length > 0) {
    const cleanName = candidateName.slice(0, 80);
    safe.full_name = cleanName;
    safe.nama_akun = cleanName;
  }

  if (typeof rawUpdates.avatar_url === 'string') {
    const cleanAvatarUrl = rawUpdates.avatar_url.trim().slice(0, 500);
    safe.avatar_url = cleanAvatarUrl || null;
  }

  // Pastikan kolom sensitif tidak pernah ikut terkirim dalam kondisi apa pun
  delete safe.role;
  delete safe.peran;
  delete safe.plan;
  delete safe.plan_tier;
  delete safe.id;
  delete safe.isAdmin;

  return safe;
}

/**
 * 9. PERBARUI PROFIL MANDIRI PENGGUNA (Hanya kolom non-sensitif: `full_name` / `nama_akun` & `avatar_url`)
 */
export async function updateOwnUserProfile(rawUpdates = {}) {
  const safePayload = sanitizeSelfProfilePayload(rawUpdates);

  if (Object.keys(safePayload).length === 0) {
    return {
      ok: false,
      error: 'Mohon isi Nama Lengkap yang valid untuk memperbarui profil.',
    };
  }

  if (
    safePayload.full_name !== undefined &&
    safePayload.full_name.length < 2
  ) {
    return {
      ok: false,
      error: 'Nama Lengkap minimal terdiri dari 2 karakter.',
    };
  }

  if (isAuthInDemoMode()) {
    const current = readLocalJson(DEMO_STORAGE_KEYS.USER, null);
    if (!current) {
      return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
    }
    const updatedDemo = {
      ...current,
      ...(safePayload.full_name
        ? {
            full_name: safePayload.full_name,
            nama_akun: safePayload.full_name,
            nama: safePayload.full_name,
            name: safePayload.full_name,
          }
        : {}),
      ...(safePayload.avatar_url !== undefined
        ? { avatar_url: safePayload.avatar_url || '' }
        : {}),
    };
    writeLocalJson(DEMO_STORAGE_KEYS.USER, updatedDemo);
    return { ok: true, user: updatedDemo };
  }

  if (!supabase) {
    return { ok: false, error: 'Koneksi layanan akun belum aktif.' };
  }

  try {
    const { data: sessionData, error: sessionErr } =
      await supabase.auth.getSession();
    const sessionUser = sessionData?.session?.user || null;

    if (sessionErr || !sessionUser || !sessionUser.id) {
      return {
        ok: false,
        error: 'Sesi login tidak ditemukan. Silakan masuk terlebih dahulu.',
      };
    }

    let payloadToSend = { ...safePayload };
    let { data: updatedRow, error: updateErr } = await supabase
      .from('profiles')
      .update(payloadToSend)
      .eq('id', sessionUser.id)
      .select('*')
      .maybeSingle();

    // Fallback aman apabila tabel `profiles` belum memiliki kolom opsional `avatar_url`
    if (
      updateErr &&
      'avatar_url' in payloadToSend &&
      String(updateErr.message || '').includes('avatar_url')
    ) {
      const retryPayload = { ...payloadToSend };
      delete retryPayload.avatar_url;
      if (Object.keys(retryPayload).length > 0) {
        const retryRes = await supabase
          .from('profiles')
          .update(retryPayload)
          .eq('id', sessionUser.id)
          .select('*')
          .maybeSingle();
        updatedRow = retryRes.data;
        updateErr = retryRes.error;
      }
    }

    if (updateErr) {
      return {
        ok: false,
        error:
          updateErr.message || 'Gagal memperbarui data profil di database.',
      };
    }

    const normalizedUser = updatedRow
      ? buildNormalizedUser(sessionUser, updatedRow)
      : await fetchOrEnsureProfile(sessionUser, safePayload.full_name || '');

    return { ok: true, user: normalizedUser };
  } catch (err) {
    return {
      ok: false,
      error: translateAuthError(err),
    };
  }
}

/**
 * 8. LANGGANAN PERUBAHAN SESI AUTH SUPABASE
 */
export function subscribeAuthChanges(callback) {
  if (isAuthInDemoMode() || !supabase) {
    return () => {};
  }

  const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
    const authUser = session && session.user ? session.user : null;
    if (!authUser) {
      callback(event, null);
      return;
    }
    const profileUser = await fetchOrEnsureProfile(authUser);
    callback(event, profileUser);
  });

  return () => {
    if (data && data.subscription) {
      data.subscription.unsubscribe();
    }
  };
}
