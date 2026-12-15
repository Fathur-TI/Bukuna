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
  X,
  AlertCircle,
  Send,
} from 'lucide-react';
import { useBukuna } from '../context/BukunaContext';
import { PLAN_CATALOG, PLAN_TIERS } from '../utils/planTier';
import {
  buildQrisSimulationUrl,
  formatRupiahNominal,
  submitQrisPaymentRequest,
} from '../services/paymentService';

/**
 * Tampilan Perbandingan 3 Paket Keanggotaan BUKUNA ("General Gratis", "Premium General", "Premium Khusus Guru")
 * beserta Modal Simulasi Pembayaran QRIS dengan Konfirmasi Admin.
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
    showToast,
  } = useBukuna();

  // State Modal Simulasi Pembayaran QRIS
  const [qrisModalPlan, setQrisModalPlan] = useState(null);
  const [senderName, setSenderName] = useState('');
  const [qrisError, setQrisError] = useState('');
  const [submittingQris, setSubmittingQris] = useState(false);

  // Tarik ulang baris `profiles` (`select('*')` termasuk `plan_tier`) setiap kali modal/halaman Bukuna Premium dibuka
  useEffect(() => {
    if (!isDemoMode && refreshUserProfile) {
      refreshUserProfile().catch(() => {});
    }
  }, [isDemoMode, refreshUserProfile]);

  const handleOpenQrisModal = (plan) => {
    setQrisError('');
    setSenderName('');
    setQrisModalPlan(plan);
  };

  const handleCloseQrisModal = () => {
    if (submittingQris) return;
    setQrisModalPlan(null);
    setSenderName('');
    setQrisError('');
  };

  const handleSelectPlan = (plan) => {
    if (submittingQris) return;

    if (!user) {
      showToast('Silakan masuk terlebih dahulu untuk memilih paket Bukuna.');
      if (onCloseModal) onCloseModal();
      navigate('/masuk');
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

    // Buka Modal Simulasi Pembayaran QRIS (tanpa memanggil Midtrans Snap)
    handleOpenQrisModal(plan);
  };

  const handleConfirmQrisPaid = async (e) => {
    e.preventDefault();
    if (!qrisModalPlan || !user || submittingQris) return;

    const cleanSender = String(senderName || '').trim();
    if (!cleanSender) {
      setQrisError('Mohon isi nama pengirim atau catatan pembayaran terlebih dahulu.');
      return;
    }

    setQrisError('');
    setSubmittingQris(true);

    try {
      const res = await submitQrisPaymentRequest({
        userId: user.id,
        userEmail: user.email || '',
        plan: qrisModalPlan.id,
        amount: qrisModalPlan.priceAmount,
        senderName: cleanSender,
      });

      if (!res || !res.ok) {
        const errMsg =
          (res && res.error) ||
          'Gagal mengirim konfirmasi pembayaran. Silakan coba lagi.';
        setQrisError(errMsg);
        showToast(errMsg, 'error');
        return;
      }

      const chosenPlanName = qrisModalPlan.name;
      setQrisModalPlan(null);
      setSenderName('');
      setQrisError('');

      if (inModal && onCloseModal) {
        onCloseModal();
      }

      showToast(
        `Konfirmasi pembayaran "${chosenPlanName}" berhasil dikirim! Pembayaran sedang menunggu verifikasi Admin.`
      );
    } finally {
      setSubmittingQris(false);
    }
  };

  const activeQrUrl = qrisModalPlan
    ? buildQrisSimulationUrl(qrisModalPlan.id, qrisModalPlan.priceAmount)
    : '';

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
                  disabled={isCurrent}
                  onClick={() => handleSelectPlan(plan)}
                  className={`w-full min-h-[48px] px-5 py-2.5 rounded-full font-heading font-extrabold text-sm sm:text-base transition-all shadow-md flex items-center justify-center gap-2 ${
                    isCurrent
                      ? 'bg-[#00D614] text-white cursor-default'
                      : isGuruTier
                      ? 'bg-[#FFF200] hover:bg-[#FEF08A] text-[#1E293B] border-2 border-[#1574FF] cursor-pointer'
                      : isPremiumTier
                      ? 'bg-[#FF40E9] hover:bg-[#E028CC] text-white cursor-pointer'
                      : 'bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#1E293B] cursor-pointer'
                  }`}
                >
                  {isCurrent ? (
                    <span>✓ Sedang Aktif</span>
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
        <span>
          Pilih paket Premium di atas untuk membayar melalui <strong>Simulasi QRIS</strong>. Setelah Anda mengonfirmasi pembayaran, Admin Bukuna akan memverifikasi dan mengaktifkan paket Anda.
        </span>
      </div>

      {/* ===================================================================
          MODAL PEMBAYARAN SIMULASI QRIS
         =================================================================== */}
      {qrisModalPlan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Simulasi Pembayaran QRIS Bukuna"
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={handleCloseQrisModal}
        >
          <div
            className="w-full max-w-md bg-white border-4 border-[#1574FF] rounded-[32px] p-5 sm:p-7 shadow-2xl relative my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Tombol Tutup */}
            <button
              type="button"
              onClick={handleCloseQrisModal}
              disabled={submittingQris}
              aria-label="Tutup modal QRIS"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#E0F2FE] hover:bg-[#FF4817] text-[#1574FF] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Label Keterangan Simulasi Pembayaran QRIS */}
            <div className="text-center pr-6 sm:pr-0">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFF200] border-2 border-[#FF4817] text-[#1E293B] font-heading font-extrabold text-xs uppercase tracking-wider shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-[#FF4817]" />
                <span>Simulasi Pembayaran QRIS</span>
              </span>

              <h2 className="font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF] mt-2.5">
                {qrisModalPlan.name}
              </h2>
              {user?.email && (
                <p className="text-xs font-bold text-[#64748B] mt-0.5 truncate">
                  Akun: {user.email}
                </p>
              )}
            </div>

            {/* Kotak Gambar QR Code Otomatis (220x220) */}
            <div className="mt-4 bg-[#FFFDF5] border-2 border-[#DBEAFE] rounded-[24px] p-4 flex flex-col items-center text-center shadow-inner">
              <div className="bg-white p-3 rounded-2xl border-2 border-[#1574FF]/20 shadow-sm">
                <img
                  src={activeQrUrl}
                  alt={`QR Code Simulasi Pembayaran QRIS ${qrisModalPlan.name}`}
                  width={220}
                  height={220}
                  className="w-[220px] h-[220px] object-contain mx-auto select-none"
                />
              </div>
              <p className="text-xs font-bold text-[#475569] mt-2.5">
                Pindai kode QRIS simulasi di atas, lalu isi konfirmasi pembayaran di bawah ini.
              </p>
            </div>

            {/* Total Nominal Tagihan */}
            <div className="mt-4 bg-[#E0F2FE] border-2 border-[#93C5FD] rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-extrabold text-[#1E293B]">
                Total Nominal Tagihan
              </span>
              <span className="font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF]">
                {formatRupiahNominal(qrisModalPlan.priceAmount)}
              </span>
            </div>

            {/* Form Input Nama Pengirim / Catatan & Tombol Konfirmasi */}
            <form onSubmit={handleConfirmQrisPaid} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="qris-sender-name"
                  className="block font-heading font-bold text-xs sm:text-sm text-[#1E293B] mb-1.5 pl-1"
                >
                  Nama Pengirim / Catatan Pembayaran <span className="text-[#FF4817]">*</span>
                </label>
                <input
                  id="qris-sender-name"
                  name="sender_name"
                  type="text"
                  required
                  disabled={submittingQris}
                  value={senderName}
                  onChange={(e) => {
                    setSenderName(e.target.value);
                    if (qrisError) setQrisError('');
                  }}
                  placeholder="Contoh: Ibu Rina / QRIS BCA - Paket Guru"
                  className="w-full min-h-[46px] rounded-2xl bg-[#F8FAFC] border-2 border-[#CBD5E1] focus:border-[#1574FF] focus:outline-none px-4 py-2.5 text-sm font-bold text-[#1E293B]"
                />
              </div>

              {qrisError && (
                <div
                  role="alert"
                  className="p-3 rounded-2xl bg-[#FEE2E2] border-2 border-[#FCA5A5] text-[#B91C1C] text-xs font-bold flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                  <span>{qrisError}</span>
                </div>
              )}

              <div className="pt-1 flex flex-col sm:flex-row items-center gap-2.5">
                <button
                  type="submit"
                  disabled={submittingQris}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-full bg-[#00D614] hover:bg-[#00B811] disabled:opacity-70 text-white font-heading font-extrabold text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submittingQris ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                      <span>Mengirim Konfirmasi...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 shrink-0" />
                      <span>Konfirmasi Sudah Bayar</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
