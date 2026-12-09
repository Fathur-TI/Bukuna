import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MoreVertical, Info, BookOpen, Heart, User, LogOut, Sparkles, ShieldCheck, Crown } from 'lucide-react';
import Logo from './Logo';
import { useBukuna } from '../context/BukunaContext';
import { PLAN_TIERS } from '../utils/planTier';

/**
 * Header BUKUNA sesuai File 1 & File 2:
 * Logo di kiri, ikon Cari (Q) dan menu titik tiga (⋮) di kanan.
 * Menampilkan tombol "Bukuna Premium", badge status paket aktif milik user,
 * serta tombol/link "Dashboard Admin" khusus apabila user yang login memiliki role === 'ADMIN'.
 */
export default function Header({ showSearch = true, showMenu = true }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const { user, isAdmin, planTier, planShortLabel, logout } = useBukuna();

  const badgeToneClass =
    isAdmin || planTier === PLAN_TIERS.PREMIUM_GURU
      ? 'bg-[#1574FF] text-white border border-white/60'
      : planTier === PLAN_TIERS.PREMIUM_GENERAL
      ? 'bg-[#FF40E9] text-white border border-white/60'
      : 'bg-[#00D614] text-[#052625]';

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/auth');
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-[#1574FF] border-b-2 border-white/25 shadow-md">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 h-16 sm:h-18 lg:h-20 flex items-center justify-between gap-2 lg:gap-3">
        {/* Logo Kiri */}
        <Link
          to="/beranda"
          className="inline-flex items-center shrink-0 py-1 rounded-xl focus:outline-none"
          aria-label="Kembali ke Beranda Bukuna"
        >
          <Logo size="navbar" />
        </Link>

        {/* Navigasi Desktop (tampil di layar besar >1024px) */}
        <nav aria-label="Navigasi Utama Desktop" className="hidden lg:flex items-center lg:gap-1.5 xl:gap-2.5 flex-nowrap whitespace-nowrap">
          <Link
            to="/beranda"
            className="sub-top-nav px-2 xl:px-2.5 py-1.5 rounded-full text-xs xl:text-sm whitespace-nowrap font-bold text-white hover:bg-white/20 transition-colors"
          >
            Beranda
          </Link>
          <Link
            to="/koleksi"
            className="sub-top-nav px-2 xl:px-2.5 py-1.5 rounded-full text-xs xl:text-sm whitespace-nowrap font-bold text-white hover:bg-white/20 transition-colors"
          >
            Koleksi Cerita
          </Link>
          <Link
            to="/favorit"
            className="sub-top-nav px-2 xl:px-2.5 py-1.5 rounded-full text-xs xl:text-sm whitespace-nowrap font-bold text-white hover:bg-white/20 transition-colors"
          >
            Cerita Favorit
          </Link>
          <Link
            to="/kuis"
            className="sub-top-nav px-2 xl:px-2.5 py-1.5 rounded-full text-xs xl:text-sm whitespace-nowrap font-bold text-[#FFF200] hover:bg-white/20 transition-colors inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>Main Kuis</span>
          </Link>
          <Link
            to="/tentang"
            className="sub-top-nav px-2 xl:px-2.5 py-1.5 rounded-full text-xs xl:text-sm whitespace-nowrap font-bold text-white hover:bg-white/20 transition-colors"
          >
            Tentang Kami
          </Link>
          <Link
            to="/paket"
            className="sub-top-nav px-2 xl:px-2.5 py-1.5 rounded-full text-xs xl:text-sm whitespace-nowrap font-extrabold text-white bg-[#FF40E9] hover:bg-[#E028CC] border-2 border-[#FFF200] shadow-sm transition-colors inline-flex items-center gap-1.5"
          >
            <Crown className="w-4 h-4 text-[#FFF200]" />
            <span>Bukuna Premium</span>
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="sub-top-nav px-2 xl:px-2.5 py-1.5 rounded-full text-xs xl:text-sm whitespace-nowrap font-extrabold text-white bg-[#FF4817] hover:bg-[#E0390B] border-2 border-[#FFF200] shadow-md transition-all inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Dashboard Admin</span>
            </Link>
          )}
          <Link
            to="/akun"
            className="sub-top-nav px-2 xl:px-2.5 py-1 rounded-full text-xs xl:text-sm font-extrabold text-[#1E293B] bg-[#FFF200] whitespace-nowrap hover:bg-[#FEF08A] border-2 border-white shadow-sm transition-colors inline-flex items-center gap-1.5 xl:gap-2"
          >
            <span className="truncate max-w-[96px] xl:max-w-[110px]">{user ? (String(user.nama || '').trim().split(/\s+/)[0] || 'Akun') : 'Akun Saya'}</span>
            {user && (
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${badgeToneClass}`}>
                {planShortLabel}
              </span>
            )}
          </Link>
        </nav>

        {/* Ikon Kanan: Tombol Paket & Admin (mobile), Cari (Q) & Menu Titik Tiga (⋮) */}
        <div className="flex items-center gap-1.5 sm:gap-2" ref={menuRef}>
          <Link
            to="/paket"
            className="lg:hidden min-h-[38px] px-2.5 py-1.5 rounded-full bg-[#FF40E9] hover:bg-[#E028CC] border-2 border-[#FFF200] text-white font-heading font-extrabold text-xs inline-flex items-center gap-1 shadow-md"
          >
            <Crown className="w-3.5 h-3.5 text-[#FFF200]" />
            <span>{user ? planShortLabel : 'Premium'}</span>
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="lg:hidden min-h-[38px] px-3 py-1.5 rounded-full bg-[#FF4817] hover:bg-[#E0390B] border-2 border-[#FFF200] text-white font-heading font-extrabold text-xs inline-flex items-center gap-1 shadow-md"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
          )}
          {showSearch && (
            <button
              type="button"
              onClick={() => navigate('/pencarian')}
              aria-label="Cari cerita"
              className="w-11 h-11 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <Search className="w-6 h-6 stroke-[2.5]" />
            </button>
          )}

          {showMenu && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Menu lainnya"
                aria-expanded={menuOpen}
                className="w-11 h-11 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                <MoreVertical className="w-6 h-6 stroke-[2.5]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border-2 border-[#93C5FD] shadow-2xl py-2 z-50 text-[#1E293B] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#E0F2FE]/70 border-b border-slate-200">
                    <p className="text-xs text-[#1574FF] font-extrabold uppercase tracking-wider">
                      Menu Bukuna
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-sm font-extrabold text-[#1E293B] truncate">
                        {user ? user.nama : 'Tamu Bukuna'}
                      </p>
                      {user && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${badgeToneClass}`}>
                          {planShortLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    to="/paket"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm font-extrabold bg-[#FF40E9]/10 text-[#C026D3] hover:bg-[#FF40E9] hover:text-white transition-colors border-b border-slate-100"
                  >
                    <Crown className="w-4 h-4 text-[#FF40E9]" />
                    <span>Bukuna Premium</span>
                  </Link>

                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm font-extrabold bg-[#FF4817] text-white hover:bg-[#E0390B] transition-colors border-b border-white/15"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#FFF200]" />
                      <span>Dashboard Admin</span>
                    </Link>
                  )}

                  <Link
                    to="/kuis"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm font-extrabold text-[#1574FF] hover:bg-[#E0F2FE] transition-colors"
                  >
                    <Sparkles className="w-4 h-4 text-[#FF4817]" />
                    <span>Main Kuis Interaktif</span>
                  </Link>

                  <Link
                    to="/tentang"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-[#1E293B] hover:bg-[#E0F2FE] transition-colors"
                  >
                    <Info className="w-4 h-4 text-[#1574FF]" />
                    <span>Tentang Kami</span>
                  </Link>

                  <Link
                    to="/koleksi"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-[#1E293B] hover:bg-[#E0F2FE] transition-colors"
                  >
                    <BookOpen className="w-4 h-4 text-[#00D614]" />
                    <span>Semua Cerita & Koleksi</span>
                  </Link>

                  <Link
                    to="/favorit"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-[#1E293B] hover:bg-[#E0F2FE] transition-colors"
                  >
                    <Heart className="w-4 h-4 text-[#FF40E9]" />
                    <span>Cerita Favorit</span>
                  </Link>

                  <Link
                    to="/akun"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-[#1E293B] hover:bg-[#E0F2FE] transition-colors"
                  >
                    <User className="w-4 h-4 text-[#1574FF]" />
                    <span>Profil & Riwayat Bacaan</span>
                  </Link>

                  <Link
                    to="/splash"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-[#1E293B] hover:bg-[#E0F2FE] transition-colors border-t border-slate-100"
                  >
                    <Sparkles className="w-4 h-4 text-[#FF4817]" />
                    <span>Lihat Splash Screen</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-extrabold text-[#FF4817] hover:bg-[#FF4817] hover:text-white transition-colors border-t border-slate-100 cursor-pointer text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{user ? 'Keluar Akun' : 'Masuk / Daftar'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

