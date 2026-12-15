import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Lock, AlertCircle, CheckCircle2, BookOpen } from 'lucide-react';
import Logo from '../components/Logo';
import TextInput from '../components/TextInput';
import { useBukuna } from '../context/BukunaContext';

/**
 * Halaman 3: Masuk (sesuai File 1 Halaman 1 kanan)
 * - Masuk menggunakan Email + Kata Sandi melalui Supabase Auth (minimal 8 karakter)
 * - Mendukung fitur "Lupa kata sandi?" (mengirim tautan reset ke email)
 * - Mendukung pengaturan kata sandi baru jika pengguna membuka tautan recovery dari email
 * - Tombol "Akun Demo" hanya ditampilkan jika aplikasi berjalan di Mode Demo
 */
export default function LoginPage() {
  const navigate = useNavigate();
  const {
    login,
    loginDemo,
    isDemoMode,
    requestPasswordReset,
    isPasswordRecovery,
    confirmNewPassword,
    showToast,
  } = useBukuna();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);

  const validateAndSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Mohon isi alamat Email terlebih dahulu.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError('Format alamat Email belum valid (contoh: nama@email.com).');
      return;
    }

    if (!password) {
      setError('Mohon isi Kata Sandi (Password) terlebih dahulu.');
      return;
    }

    if (password.length < 6) {
      setError('Password minimal terdiri dari 6 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await login({ email: trimmedEmail, password });
      if (!res || !res.ok) {
        setError((res && res.error) || 'Gagal masuk ke akun. Silakan periksa email dan kata sandi Anda.');
        return;
      }
      navigate('/beranda');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Mohon isi alamat Email Anda untuk menerima tautan reset kata sandi.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError('Format alamat Email belum valid (contoh: nama@email.com).');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await requestPasswordReset(trimmedEmail);
      if (!res || !res.ok) {
        setError((res && res.error) || 'Gagal mengirim tautan reset kata sandi.');
        return;
      }
      setInfoMessage(
        res.message ||
          `Tautan untuk mengatur ulang kata sandi telah dikirim ke ${trimmedEmail}. Silakan periksa kotak masuk atau folder spam email Anda.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRecoveryNewPassword = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!newPassword || newPassword.length < 6) {
      setError('Kata Sandi baru minimal terdiri dari 6 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await confirmNewPassword(newPassword);
      if (!res || !res.ok) {
        setError((res && res.error) || 'Gagal memperbarui kata sandi.');
        return;
      }
      navigate('/beranda');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillDemo = () => {
    setEmail('bukuna@gmail.com');
    setPassword('password123');
    setError('');
    setInfoMessage('');
  };

  return (
    <main className="bukuna-doodle-bg min-h-screen w-full flex flex-col items-center justify-center px-4 sm:px-6 py-8">
      <div className="w-full max-w-md bg-white border-2 border-[#DBEAFE] rounded-[32px] px-5 sm:px-8 py-6 sm:py-8 shadow-xl">
        {/* Tombol Kembali */}
        <div className="flex items-center justify-between mb-2">
          <button
            type="button"
            onClick={() => {
              if (forgotMode) {
                setForgotMode(false);
                setError('');
                setInfoMessage('');
              } else {
                navigate('/auth');
              }
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#E0F2FE] hover:bg-[#BFDBFE] text-sm font-bold text-[#1574FF] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{forgotMode ? 'Kembali Masuk' : 'Kembali'}</span>
          </button>

          {isDemoMode && !forgotMode && (
            <button
              type="button"
              onClick={handleFillDemo}
              className="text-xs font-bold text-[#1574FF] hover:underline cursor-pointer min-h-[44px] px-2"
            >
              Isi Akun Demo
            </button>
          )}
        </div>

        {/* Logo resmi Bukuna di tengah atas */}
        <div className="flex flex-col items-center text-center">
          <Logo size="auth" className="mb-4" />
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#1574FF]">
            {isPasswordRecovery
              ? 'Atur Kata Sandi Baru'
              : forgotMode
              ? 'Lupa Kata Sandi'
              : 'Masuk ke Bukuna'}
          </h1>
          <p className="sub-section mt-1 text-[#475569]">
            {isPasswordRecovery
              ? 'Masukkan kata sandi baru (minimal 6 karakter) untuk akun BUKUNA Anda'
              : forgotMode
              ? 'Masukkan alamat email akun Anda, kami akan mengirimkan tautan untuk mengatur ulang kata sandi'
              : 'Masukkan email dan kata sandi akun Guru atau Orang Tua untuk mulai membaca cerita seru'}
          </p>
        </div>

        {/* Pesan Error Validasi */}
        {error && (
          <div
            role="alert"
            className="sub-help mt-5 p-3.5 rounded-2xl bg-[#FEE2E2] border-2 border-[#FCA5A5] text-[#B91C1C] flex items-start gap-2.5 text-left"
          >
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Pesan Sukses / Info */}
        {infoMessage && (
          <div
            role="status"
            className="sub-help mt-5 p-3.5 rounded-2xl bg-[#DCFCE7] border-2 border-[#86EFAC] text-[#065F46] flex items-start gap-2.5 text-left"
          >
            <CheckCircle2 className="w-5 h-5 text-[#00D614] shrink-0 mt-0.5" />
            <span>{infoMessage}</span>
          </div>
        )}

        {isPasswordRecovery ? (
          /* Form Pengaturan Kata Sandi Baru dari Tautan Email */
          <form onSubmit={handleRecoveryNewPassword} noValidate className="mt-6 flex flex-col gap-4 w-full">
            <TextInput
              id="recovery-new-password"
              name="newPassword"
              label="Kata Sandi Baru"
              type="password"
              inputMode="text"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              icon={Lock}
              showPasswordToggle={true}
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full min-h-[52px] py-3.5 px-6 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-lg tracking-wider shadow-lg hover:shadow-xl transition-all cursor-pointer"
            >
              {isSubmitting ? 'MENYIMPAN...' : 'SIMPAN KATA SANDI BARU'}
            </button>
          </form>
        ) : forgotMode ? (
          /* Form Lupa Kata Sandi */
          <form onSubmit={handleForgotPasswordSubmit} noValidate className="mt-6 flex flex-col gap-4 w-full">
            <TextInput
              id="reset-email"
              name="email"
              label="Alamat Email Terdaftar"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              icon={Mail}
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full min-h-[52px] py-3.5 px-6 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-lg tracking-wider shadow-lg hover:shadow-xl transition-all cursor-pointer"
            >
              {isSubmitting ? 'MENGIRIM TAUTAN...' : 'KIRIM TAUTAN RESET'}
            </button>

            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setError('');
                setInfoMessage('');
              }}
              className="w-full min-h-[44px] py-2 text-center text-sm font-bold text-[#1574FF] hover:underline cursor-pointer"
            >
              Kembali ke Halaman Masuk
            </button>
          </form>
        ) : (
          /* Form Masuk Utama */
          <form onSubmit={validateAndSubmit} noValidate className="mt-6 flex flex-col gap-4 w-full">
            <TextInput
              id="login-email"
              name="email"
              label="Alamat Email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              icon={Mail}
            />

            <div>
              <TextInput
                id="login-password"
                name="password"
                label="Kata Sandi (Password)"
                type="password"
                inputMode="text"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                icon={Lock}
                showPasswordToggle={true}
              />

              <div className="mt-1.5 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setError('');
                    setInfoMessage('');
                  }}
                  className="text-xs font-extrabold text-[#1574FF] hover:underline cursor-pointer py-1 px-1"
                >
                  Lupa kata sandi?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 w-full min-h-[52px] py-3.5 px-6 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-lg tracking-wider shadow-lg hover:shadow-xl transition-all cursor-pointer"
            >
              {isSubmitting ? 'MEMPROSES...' : 'MASUK'}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              if (showToast) {
                showToast('Selamat menjelajahi cerita & kuis Bukuna sebagai Tamu!');
              }
              navigate('/beranda');
            }}
            className="w-full min-h-[48px] py-2.5 px-5 rounded-full bg-[#FFF200] hover:bg-[#FEF08A] text-[#1E293B] border-2 border-[#1574FF] font-heading font-extrabold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#1574FF] shrink-0" />
            <span>Masuk sebagai Tamu (Jelajahi Dulu)</span>
          </button>

          <div className="text-center text-sm text-[#475569]">
            Belum punya akun?{' '}
            <Link to="/daftar" className="font-extrabold text-[#1574FF] hover:underline">
              Daftar Sekarang
            </Link>
          </div>
        </div>

        {isDemoMode && (
          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => {
                const res = loginDemo();
                if (res && res.ok) {
                  navigate('/beranda');
                }
              }}
              className="text-xs font-bold text-[#475569] hover:text-[#1574FF] underline cursor-pointer py-2"
            >
              Lewati & Masuk dengan Akun Demo Bukuna Study
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
