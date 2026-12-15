import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, UserPlus, Sparkles, BookOpen } from 'lucide-react';
import Logo from '../components/Logo';
import { useBukuna } from '../context/BukunaContext';

/**
 * Halaman 2: Pilih Masuk / Daftar / Jelajahi sebagai Tamu
 * - Logo resmi di tengah, tombol "Masuk", "Daftar", serta opsi ramah "Masuk sebagai Tamu (Jelajahi Dulu)".
 */
export default function AuthChoicePage() {
  const navigate = useNavigate();
  const { loginDemo, isDemoMode, showToast } = useBukuna();

  const handleQuickDemo = () => {
    const res = loginDemo();
    if (res && res.ok) {
      navigate('/beranda');
    }
  };

  const handleEnterAsGuest = () => {
    if (showToast) {
      showToast('Selamat menjelajahi cerita & kuis Bukuna sebagai Tamu!');
    }
    navigate('/beranda');
  };

  return (
    <main className="bukuna-doodle-bg min-h-screen w-full flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md bg-white border-2 border-[#DBEAFE] rounded-[32px] p-7 sm:p-10 shadow-xl flex flex-col items-center text-center">
        {/* Logo resmi Bukuna di tengah atas */}
        <div className="flex flex-col items-center justify-center mb-6">
          <Logo size="choice" />
        </div>

        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#1574FF]">
          Selamat Datang di Bukuna!
        </h1>
        <p className="sub-section mt-2 text-[#475569]">
          Platform cerita anak digital yang seru, mendidik, dan aman untuk mendampingi belajar di sekolah maupun di rumah.
        </p>

        {/* Tombol Utama: MASUK, DAFTAR & MASUK SEBAGAI TAMU */}
        <div className="w-full mt-7 flex flex-col gap-3.5">
          <button
            type="button"
            onClick={() => navigate('/masuk')}
            className="w-full min-h-[52px] py-3.5 px-6 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-bold text-lg tracking-wide shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <LogIn className="w-5 h-5" />
            <span>MASUK</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/daftar')}
            className="w-full min-h-[52px] py-3.5 px-6 rounded-full bg-[#1574FF] hover:bg-[#0D5FD9] text-white font-heading font-extrabold text-lg tracking-wide shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <UserPlus className="w-5 h-5" />
            <span>DAFTAR</span>
          </button>

          <button
            type="button"
            onClick={handleEnterAsGuest}
            className="w-full min-h-[50px] py-3 px-5 rounded-full bg-[#FFF200] hover:bg-[#FEF08A] text-[#1E293B] border-2 border-[#1574FF] font-heading font-extrabold text-sm sm:text-base shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <BookOpen className="w-5 h-5 text-[#1574FF] shrink-0" />
            <span>Masuk sebagai Tamu (Jelajahi Dulu)</span>
          </button>
        </div>

        {/* Tautan Bawah */}
        <div className="w-full mt-6 pt-5 border-t border-slate-100">
          {isDemoMode && (
            <button
              type="button"
              onClick={handleQuickDemo}
              className="w-full mb-4 min-h-[46px] py-2.5 px-4 rounded-2xl bg-[#E0F2FE] hover:bg-[#BFDBFE] text-[#1574FF] text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Masuk Cepat sebagai Akun Demo (Bukuna Study)</span>
            </button>
          )}

          <div className="flex items-center justify-center gap-4 text-xs text-[#475569] font-semibold">
            <Link to="/tentang" className="hover:text-[#1574FF] underline">
              Tentang Bukuna
            </Link>
            <span>•</span>
            <Link to="/kuis" className="hover:text-[#1574FF] underline">
              Coba Kuis Anak
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
