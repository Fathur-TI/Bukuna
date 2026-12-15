import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, User, Mail, Lock, AlertCircle, BookOpen } from 'lucide-react';
import Logo from '../components/Logo';
import TextInput from '../components/TextInput';
import { useBukuna } from '../context/BukunaContext';

/**
 * Halaman 4: Daftar Akun Baru (Ringkas & Ramah)
 * - Hanya meminta Nama Lengkap, Email, dan Password (minimal 6 karakter).
 * - Setelah signUp Supabase berhasil, langsung auto-login dan mengarahkan ke /beranda.
 */
export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, showToast } = useBukuna();

  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = nama.trim();
    if (!cleanName || cleanName.length < 2) {
      setError('Mohon isi Nama Lengkap minimal 2 karakter.');
      return;
    }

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

    if (!password || password.length < 6) {
      setError('Password minimal terdiri dari 6 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await register({
        nama: cleanName,
        email: trimmedEmail,
        password,
      });
      if (!res || !res.ok) {
        setError(
          (res && res.error) || 'Pendaftaran belum berhasil. Silakan coba lagi.'
        );
        return;
      }

      // Langsung arahkan ke /beranda (auto-login) tanpa menahan di layar tunggu verifikasi email
      navigate('/beranda', { replace: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="bukuna-doodle-bg min-h-screen w-full flex flex-col items-center justify-center px-4 sm:px-6 py-8">
      <div className="w-full max-w-md bg-white border-2 border-[#DBEAFE] rounded-[32px] px-5 sm:px-8 py-6 sm:py-8 shadow-xl">
        {/* Tombol Kembali */}
        <div className="flex items-center justify-between mb-2">
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#E0F2FE] hover:bg-[#BFDBFE] text-sm font-bold text-[#1574FF] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        </div>

        {/* Logo resmi Bukuna di tengah atas */}
        <div className="flex flex-col items-center text-center">
          <Logo size="auth" className="mb-4" />
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#1574FF]">
            Daftar Akun Baru
          </h1>
          <p className="sub-section mt-1 text-[#475569]">
            Daftar cepat untuk menyimpan favorit, koleksi, dan membuat cerita sendiri
          </p>
        </div>

        {/* Pesan Error Validasi */}
        {error && (
          <div
            role="alert"
            className="sub-help mt-4 p-3.5 rounded-2xl bg-[#FEE2E2] border-2 border-[#FCA5A5] text-[#B91C1C] flex items-start gap-2.5 text-left"
          >
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Daftar Ringkas: Nama Lengkap, Email, Password */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-5 flex flex-col gap-4 w-full"
        >
          <TextInput
            id="reg-nama"
            name="nama"
            label="Nama Lengkap"
            type="text"
            inputMode="text"
            autoComplete="name"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Contoh: Ibu Rini Susanti"
            icon={User}
          />

          <TextInput
            id="reg-email"
            name="email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            icon={Mail}
          />

          <TextInput
            id="reg-password"
            name="password"
            label="Password"
            type="password"
            inputMode="text"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            icon={Lock}
            showPasswordToggle={true}
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 w-full min-h-[52px] py-3.5 px-6 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-lg tracking-wider shadow-lg hover:shadow-xl transition-all cursor-pointer"
          >
            {isSubmitting ? 'MENDAFTARKAN...' : 'DAFTAR & MULAI BACA'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              if (showToast) {
                showToast('Selamat menjelajahi cerita & kuis Bukuna sebagai Tamu!');
              }
              navigate('/beranda');
            }}
            className="w-full min-h-[46px] py-2.5 px-5 rounded-full bg-[#FFF200] hover:bg-[#FEF08A] text-[#1E293B] border-2 border-[#1574FF] font-heading font-extrabold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#1574FF] shrink-0" />
            <span>Masuk sebagai Tamu (Jelajahi Dulu)</span>
          </button>

          <div className="text-center text-sm text-[#475569]">
            Sudah punya akun?{' '}
            <Link
              to="/masuk"
              className="font-extrabold text-[#1574FF] hover:underline"
            >
              Masuk di sini
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
