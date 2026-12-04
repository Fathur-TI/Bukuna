import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Crown,
  CheckCircle2,
  Sparkles,
  GraduationCap,
  BookOpen,
  ShieldCheck,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { useBukuna } from '../context/BukunaContext';
import { PLAN_CATALOG, PLAN_TIERS } from '../utils/planTier';
import {
  createMidtransPayment,
  ensureMidtransSnapLoaded,
  verifyMidtransPaymentOrder,
} from '../services/paymentService';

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

  const [processingPlanId, setProcessingPlanId] = useState(null);

  // Tarik ulang baris `profiles` (`select('*')` termasuk `plan_tier`) setiap kali modal/halaman Bukuna Premium dibuka
  useEffect(() => {
    if (!isDemoMode && refreshUserProfile) {
      refreshUserProfile().catch(() => {});
    }
  }, [isDemoMode, refreshUserProfile]);

  const handleSelectPlan = async (plan) => {
    if (processingPlanId) return;

    if (!user) {
      showToast('Silakan masuk terlebih dahulu untuk memilih paket Bukuna.');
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

    if (plan.id === planTier && !isAdmin) {
      showToast(`Kamu sedang menggunakan paket "${plan.name}".`);
      return;
    }

    if (plan.id === PLAN_TIERS.FREE) {
      showToast('Paket General (Gratis) adalah paket dasar bawaan akun Bukuna.');
      return;
    }

    // Pembayaran Otomatis Midtrans Snap Sandbox untuk `PREMIUM_GENERAL` & `PREMIUM_GURU`
    setProcessingPlanId(plan.id);

    try {
      const [paymentRes, snapInstance] = await Promise.all([
        createMidtransPayment(plan.id),
        ensureMidtransSnapLoaded().catch(() => null),
      ]);

      if (!paymentRes || !paymentRes.ok || !paymentRes.snap_token) {
        setProcessingPlanId(null);
        showToast(
          (paymentRes && paymentRes.error) ||
            'Gagal memulai sesi pembayaran Midtrans. Silakan coba lagi.',
          'error'
        );
        return;
      }

      const snap =
        snapInstance ||
        (typeof window !== 'undefined' && window.snap ? window.snap : null);

      if (!snap || typeof snap.pay !== 'function') {
        setProcessingPlanId(null);
        showToast(
          'Modul Midtrans Snap belum siap. Pastikan VITE_MIDTRANS_CLIENT_KEY sudah diatur dan koneksi internet stabil.',
          'error'
        );
        return;
      }

      snap.pay(paymentRes.snap_token, {
        onSuccess: async (result) => {
          try {
            const resolvedOrderId =
              (result && result.order_id) || paymentRes.order_id;
            if (resolvedOrderId) {
              await verifyMidtransPaymentOrder(resolvedOrderId).catch(() => {});
            }

            let updatedUser = refreshUserProfile
              ? await refreshUserProfile()
              : null;

            // Tunggu sejenak dan tarik ulang jika webhook Midtrans masih memproses update
            if (!updatedUser || updatedUser.plan_tier !== plan.id) {
              await new Promise((resolve) => setTimeout(resolve, 1500));
              if (resolvedOrderId) {
                await verifyMidtransPaymentOrder(resolvedOrderId).catch(
                  () => {}
                );
              }
              if (refreshUserProfile) {
                updatedUser = await refreshUserProfile();
              }
            }
          } finally {
            setProcessingPlanId(null);
          }

          showToast(
            `Pembayaran berhasil! Paket "${plan.name}" kamu kini aktif dan semua fitur telah terbuka.`
          );

          if (inModal && onCloseModal) {
            onCloseModal();
          }
        },
        onPending: (result) => {
          setProcessingPlanId(null);
          const pendingOrder =
            (result && result.order_id) || paymentRes.order_id || '';
          showToast(
            `Menunggu penyelesaian pembayaran${
              pendingOrder ? ` (${pendingOrder})` : ''
            }. Paket akan aktif otomatis setelah pembayaran terkonfirmasi.`
          );
        },
        onError: () => {
          setProcessingPlanId(null);
          showToast(
            'Pembayaran belum berhasil diproses. Silakan coba kembali.',
            'error'
          );
        },
        onClose: () => {
          setProcessingPlanId(null);
          showToast('Pop-up pembayaran ditutup sebelum transaksi selesai.');
        },
      });
    } catch (err) {
      setProcessingPlanId(null);
      showToast(
        (err && err.message) ||
          'Terjadi kendala saat membuka pembayaran Midtrans Snap.',
        'error'
      );
    }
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
          const isCurrent = Boolean(user && planTier === plan.id && !isAdmin);
          const isGuruTier = plan.id === PLAN_TIERS.PREMIUM_GURU;
          const isPremiumTier = plan.id === PLAN_TIERS.PREMIUM_GENERAL;
          const isPaidPlan = isPremiumTier || isGuruTier;
          const isProcessingThis = processingPlanId === plan.id;
          const isAnyProcessing = Boolean(processingPlanId);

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
                <p className="font-heading font-extrabold text-xl text-[#1574FF] mt-1">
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
                  disabled={isAnyProcessing || isCurrent}
                  onClick={() => handleSelectPlan(plan)}
                  className={`w-full min-h-[48px] px-5 py-2.5 rounded-full font-heading font-extrabold text-sm sm:text-base transition-all shadow-md flex items-center justify-center gap-2 ${
                    isCurrent
                      ? 'bg-[#00D614] text-white cursor-default'
                      : isAnyProcessing
                      ? 'opacity-70 cursor-wait bg-slate-200 text-slate-700'
                      : isGuruTier
                      ? 'bg-[#FFF200] hover:bg-[#FEF08A] text-[#1E293B] border-2 border-[#1574FF] cursor-pointer'
                      : isPremiumTier
                      ? 'bg-[#FF40E9] hover:bg-[#E028CC] text-white cursor-pointer'
                      : 'bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#1E293B] cursor-pointer'
                  }`}
                >
                  {isProcessingThis ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                      <span>Memproses Pembayaran...</span>
                    </>
                  ) : isCurrent ? (
                    <span>✓ Sedang Aktif</span>
                  ) : isDemoMode ? (
                    <span>
                      {isPaidPlan ? 'Pilih Paket (Mode Demo)' : 'Paket Dasar (Demo)'}
                    </span>
                  ) : isPaidPlan ? (
                    <span>Pilih Paket</span>
                  ) : !user ? (
                    <span>Masuk untuk Memulai</span>
                  ) : (
                    <span>Paket Dasar</span>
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
            Pembayaran diproses aman secara otomatis melalui Midtrans, dan paket langsung aktif begitu transaksi selesai. Butuh aktivasi kolektif sekolah? Hubungi tim Bukuna atau admin sekolah Anda.
          </span>
        )}
      </div>
    </div>
  );
}
