import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Crown,
  CheckCircle2,
  Sparkles,
  GraduationCap,
  BookOpen,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import ColorfulTitle from './ColorfulTitle';
import { useBukuna } from '../context/BukunaContext';
import { PLAN_CATALOG, PLAN_TIERS } from '../utils/planTier';

/**
 * Tampilan Perbandingan 3 Paket Keanggotaan BUKUNA ("General Gratis", "Premium General", "Premium Khusus Guru")
 * Digunakan di halaman `/paket` maupun di dalam `PricingModal`.
 */
export default function PricingPlansView({
  reason = '',
  inModal = false,
  onCloseModal = null,
}) {
  const navigate = useNavigate();
  const {
    user,
    planTier,
    isAdmin,
    isDemoMode,
    refreshUserProfile,
    switchDemoPlanTier,
    showToast,
  } = useBukuna();

  // Tarik ulang baris `profiles` (`select('*')` termasuk `plan_tier`) setiap kali modal/halaman Bukuna Premium dibuka
  useEffect(() => {
    if (!isDemoMode && refreshUserProfile) {
      refreshUserProfile().catch(() => {});
    }
  }, [isDemoMode, refreshUserProfile]);

  const handleSelectPlan = (plan) => {
    if (!user) {
      if (onCloseModal) onCloseModal();
      navigate('/masuk');
      return;
    }

    if (isDemoMode) {
      const res = switchDemoPlanTier(plan.id);
      if (res) {
        showToast(`Mode Demo: Paket aktif dialihkan ke "${plan.name}"!`);
      }
      return;
    }

    if (plan.id === planTier) {
      showToast(`Kamu sedang menggunakan paket "${plan.name}".`);
      return;
    }

    if (isAdmin) {
      showToast(
        'Akun Admin dapat mengubah plan_tier pengguna langsung melalui Dashboard Admin (/admin).'
      );
      if (onCloseModal) onCloseModal();
      navigate('/admin');
      return;
    }

    showToast(
      `Untuk beralih ke paket "${plan.name}", hubungi Admin BUKUNA atau tunggu aktivasi akun Premium Anda.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Judul Paket */}
      <div className="text-center max-w-3xl mx-auto">
        <span className="sub-chip inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#FF40E9] text-white font-extrabold uppercase tracking-wider mb-2.5 shadow-sm">
          <Crown className="w-4 h-4 text-[#FFF200]" />
          <span>BUKUNA PREMIUM &amp; KEANGGOTAAN</span>
        </span>

        <h1 className="font-heading font-extrabold text-2xl sm:text-3xl lg:text-4xl text-[#1574FF] leading-tight">
          Pilih Paket Pendampingan Terbaik
        </h1>

        <p className="sub-section mt-2 text-[#475569]">
          Tingkatkan pengalaman membaca anak bersama keluarga dan guru TK/PAUD dengan Audio Storybook, Personalisasi Nama, hingga Mode Proyektor Kelas.
        </p>

        {reason && (
          <div className="mt-4 bg-[#FFF200] border-2 border-[#FF4817] rounded-2xl px-4 py-3 text-xs sm:text-sm font-extrabold text-[#1E293B] inline-flex items-center gap-2 shadow-md">
            <Sparkles className="w-4 h-4 text-[#FF4817] shrink-0" />
            <span>{reason}</span>
          </div>
        )}
      </div>

      {/* 3 Kartu Paket Perbandingan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {PLAN_CATALOG.map((plan) => {
          const isCurrent = user && planTier === plan.id && !isAdmin;
          const isGuruTier = plan.id === PLAN_TIERS.PREMIUM_GURU;
          const isPremiumTier = plan.id === PLAN_TIERS.PREMIUM_GENERAL;

          return (
            <article
              key={plan.id}
              className={`rounded-[30px] p-5 sm:p-6 shadow-xl border-2 flex flex-col justify-between transition-transform ${
                plan.accentBg
              } ${
                isCurrent
                  ? 'border-[#1574FF] ring-2 ring-[#FFF200]'
                  : plan.borderClass
              }`}
            >
              <div>
                {/* Baris Badge Atas */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`sub-chip px-3 py-1 rounded-full font-extrabold inline-flex items-center gap-1.5 ${plan.badgeClass}`}
                  >
                    {isGuruTier ? (
                      <GraduationCap className="w-4 h-4" />
                    ) : isPremiumTier ? (
                      <Crown className="w-4 h-4 text-[#FFF200]" />
                    ) : (
                      <BookOpen className="w-4 h-4" />
                    )}
                    <span>{plan.badgeLabel}</span>
                  </span>

                  {isCurrent && (
                    <span className="px-3 py-1 rounded-full bg-[#00D614] text-white font-heading font-extrabold text-xs">
                      ✓ Paket Aktifmu
                    </span>
                  )}
                  {isAdmin && isGuruTier && (
                    <span className="px-3 py-1 rounded-full bg-[#1574FF] text-white font-heading font-extrabold text-xs inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Aktif (Admin)</span>
                    </span>
                  )}
                </div>

                {/* Nama Paket & Harga */}
                <h3 className="font-heading font-extrabold text-2xl text-[#1E293B]">
                  {plan.name}
                </h3>
                <p className="font-heading font-bold text-sm text-[#1574FF] mt-0.5">
                  {plan.priceLabel}
                </p>
                <p className="sub-help text-[#475569] mt-2 pb-4 border-b border-slate-200">
                  {plan.tagline}
                </p>

                {/* Daftar Fitur */}
                <ul className="mt-4 space-y-2.5 text-left">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-[#1E293B]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#00D614] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                  {Array.isArray(plan.limitations) &&
                    plan.limitations.map((lim) => (
                      <li
                        key={lim}
                        className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-slate-400"
                      >
                        <XCircle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                        <span>{lim}</span>
                      </li>
                    ))}
                </ul>
              </div>

              {/* Tombol Aksi Paket */}
              <div className="mt-6 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => handleSelectPlan(plan)}
                  className={`w-full min-h-[48px] px-5 py-2.5 rounded-full font-heading font-extrabold text-sm sm:text-base transition-all cursor-pointer shadow-md flex items-center justify-center gap-2 ${
                    isCurrent
                      ? 'bg-[#00D614] text-white'
                      : isGuruTier
                      ? 'bg-[#FFF200] hover:bg-[#FEF08A] text-[#1E293B] border-2 border-[#1574FF]'
                      : isPremiumTier
                      ? 'bg-[#FF40E9] hover:bg-[#E028CC] text-white'
                      : 'bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#1E293B]'
                  }`}
                >
                  {!user ? (
                    <span>Masuk untuk Memilih Paket</span>
                  ) : isCurrent ? (
                    <span>✓ Sedang Aktif</span>
                  ) : isDemoMode ? (
                    <span>Coba Paket Ini (Mode Demo)</span>
                  ) : isAdmin ? (
                    <span>Kelola Paket di Dashboard Admin</span>
                  ) : plan.id === PLAN_TIERS.FREE ? (
                    <span>Paket Dasar</span>
                  ) : (
                    <span>Upgrade ke {plan.shortLabel}</span>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Catatan Aktivasi Paket */}
      <div className="bg-[#E0F2FE] border-2 border-[#93C5FD] rounded-2xl p-4 text-center text-xs sm:text-sm text-[#1E293B]">
        {isDemoMode ? (
          <span>
            <strong className="text-[#1574FF]">Mode Demo Aktif:</strong> Anda dapat mengklik paket mana saja di atas untuk langsung menguji fitur Premium &amp; Khusus Guru.
          </span>
        ) : (
          <span>
            Ingin mengaktifkan paket Premium untuk keluarga atau sekolah? Hubungi tim Bukuna atau admin sekolah Anda untuk proses aktivasi akun.
          </span>
        )}
      </div>
    </div>
  );
}
