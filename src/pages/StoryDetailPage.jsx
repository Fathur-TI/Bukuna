import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronLeft,
  Heart,
  Bookmark,
  Sparkles,
  Play,
  Edit3,
  Download,
  Plus,
  Check,
  GraduationCap,
  Printer,
  FileText,
  Lock,
  Crown,
} from 'lucide-react';
import StoryIllustration from '../components/StoryIllustration';
import Navigation from '../components/Navigation';
import ParentReviewsSection from '../components/ParentReviewsSection';
import { useBukuna } from '../context/BukunaContext';
import { getTeacherGuideForStory } from '../utils/planTier';
import {
  printStoryHdPdf,
  printActivityWorksheet,
} from '../utils/printStoryKit';

/**
 * Halaman 9: Detail Cerita (sesuai File 1 Hal 4 tengah & File 2 Hal 2 kanan)
 * - Tombol kembali (<)
 * - Cover besar persegi membulat
 * - Judul cerita, baris info: Kategori • Rentang Usia • Jumlah Halaman
 * - Sinopsis lengkap
 * - Tombol ikon Favorit & Tambah ke Koleksi (+ Edit / Ekspor JSON untuk cerita buatan pengguna)
 * - Tombol besar oranye "Mulai Membaca"
 */
export default function StoryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    user,
    getAnyStoryById,
    isFavorite,
    toggleFavorite,
    isInCollection,
    toggleCollection,
    userCollections = [],
    createCollection,
    getStoryProgress,
    hasQuizForStory,
    hasPremiumGuru,
    openPricingModal,
    exportUserStory,
    showToast,
  } = useBukuna();

  const [showColPicker, setShowColPicker] = useState(false);
  const [quickColName, setQuickColName] = useState('');

  const story = getAnyStoryById(id);
  const fav = isFavorite(story.id);
  const inCol = isInCollection(story.id);
  const progress = getStoryProgress(story.id);
  const isUserStory = Boolean(
    user &&
      user.id &&
      story &&
      story.created_by &&
      String(story.created_by) === String(user.id)
  );
  const hasQuiz = hasQuizForStory ? hasQuizForStory(story.id) : false;
  const teacherGuide = getTeacherGuideForStory(story);

  const handlePrintPdfClick = () => {
    if (!hasPremiumGuru) {
      openPricingModal(
        'Cetak PDF Cerita HD & Lembar Aktivitas tersedia eksklusif untuk Paket Premium Khusus Guru.'
      );
      return;
    }
    const res = printStoryHdPdf(story);
    if (!res.ok && res.error) showToast(res.error);
  };

  const handlePrintWorksheetClick = () => {
    if (!hasPremiumGuru) {
      openPricingModal(
        'Lembar Aktivitas Siswa & Panduan Guru tersedia eksklusif untuk Paket Premium Khusus Guru.'
      );
      return;
    }
    const res = printActivityWorksheet(story, teacherGuide);
    if (!res.ok && res.error) showToast(res.error);
  };

  const handleQuickCreateAndAdd = async (e) => {
    e.preventDefault();
    const trimmed = quickColName.trim();
    if (!trimmed) return;
    try {
      const created = await createCollection({ name: trimmed, description: '' });
      if (created && created.id) {
        await toggleCollection(story.id, created.id);
      }
      setQuickColName('');
    } catch {
      // Abaikan
    }
  };

  const handleExportBackup = async () => {
    try {
      const jsonStr = await exportUserStory(story.id);
      window.__LAST_EXPORTED_STORY_JSON__ = jsonStr;
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${story.id}.bukuna.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Abaikan
        }
      }, 1500);
      showToast('File cadangan cerita (.json) berhasil diunduh!');
    } catch {
      showToast('Gagal mengekspor cerita.');
    }
  };

  return (
    <div className="bukuna-doodle-bg min-h-screen flex flex-col pb-24 lg:pb-12">
      {/* Bar Atas dengan Tombol Kembali (<) */}
      <header className="w-full max-w-[1000px] mx-auto px-4 sm:px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Kembali"
          className="min-w-[44px] min-h-[44px] px-4 rounded-full bg-[#1574FF] hover:bg-[#0D5EDB] text-white flex items-center gap-1.5 font-bold text-sm shadow-sm transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
          <span className="hidden sm:inline">Kembali</span>
        </button>

        {/* Aksi Cepat Favorit, Koleksi, & Edit (jika cerita pengguna) di Kanan Atas */}
        <div className="flex flex-wrap items-center gap-2">
          {isUserStory && (
            <Link
              to={`/cerita/${story.id}/edit`}
              className="min-h-[44px] px-4 py-2 rounded-full font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all bg-[#93C5FD] hover:bg-[#60A5FA] text-[#1E293B] shadow-sm"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Cerita</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => toggleFavorite(story.id)}
            aria-label={fav ? 'Hapus dari Favorit' : 'Tambahkan ke Favorit'}
            className={`min-h-[44px] px-4 py-2 rounded-full font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all cursor-pointer border-2 shadow-sm ${
              fav
                ? 'bg-[#FF40E9] border-[#FFF200] text-white'
                : 'bg-white border-[#DBEAFE] text-[#1E293B] hover:bg-[#E0F2FE]'
            }`}
          >
            <Heart className={`w-4 h-4 ${fav ? 'fill-[#FFF200] text-[#FFF200]' : 'text-[#FF40E9]'}`} />
            <span>{fav ? 'Favorit ✓' : 'Favorit'}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (userCollections.length > 1) {
                  setShowColPicker((prev) => !prev);
                } else {
                  toggleCollection(story.id);
                }
              }}
              aria-label={inCol ? 'Hapus dari Koleksi' : 'Simpan ke Koleksi'}
              className={`min-h-[44px] px-4 py-2 rounded-full font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all cursor-pointer border-2 shadow-sm ${
                inCol
                  ? 'bg-[#00D614] border-white text-white'
                  : 'bg-white border-[#DBEAFE] text-[#1E293B] hover:bg-[#E0F2FE]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${inCol ? 'fill-white' : 'text-[#1574FF]'}`} />
              <span>{inCol ? 'Tersimpan di Koleksi' : '+ Koleksi'}</span>
            </button>

            {showColPicker && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border-2 border-[#1574FF] shadow-2xl p-3 z-40 text-[#1E293B] space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <span className="font-heading font-extrabold text-xs text-[#1574FF]">
                    Simpan ke Koleksi
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowColPicker(false)}
                    className="text-xs font-bold text-slate-500 hover:text-[#FF4817] cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1.5">
                  {userCollections.map((col) => {
                    const checked = isInCollection(story.id, col.id);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => toggleCollection(story.id, col.id)}
                        className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#00D614] text-white'
                            : 'bg-[#F8FAFC] hover:bg-[#E0F2FE] text-[#1E293B]'
                        }`}
                      >
                        <span className="truncate">{col.name}</span>
                        {checked ? (
                          <Check className="w-4 h-4 shrink-0" />
                        ) : (
                          <Plus className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {user && (
                  <form
                    onSubmit={handleQuickCreateAndAdd}
                    className="pt-2 border-t border-slate-200 flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={quickColName}
                      onChange={(e) => setQuickColName(e.target.value)}
                      placeholder="Buat koleksi baru..."
                      maxLength={50}
                      className="flex-1 min-w-0 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE] px-2.5 py-1.5 text-xs font-bold text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:border-[#1574FF]"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1.5 rounded-xl bg-[#FF4817] hover:bg-[#E0390B] text-white font-heading font-extrabold text-xs cursor-pointer shrink-0"
                    >
                      + Buat
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1000px] mx-auto px-4 sm:px-6 pt-2 pb-8">
        <div className="bg-white border-2 border-[#DBEAFE] rounded-[32px] p-5 sm:p-8 shadow-xl grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
          {/* Sampul Cerita Besar */}
          <div className="md:col-span-5 lg:col-span-5">
            <div className="w-full max-w-[340px] mx-auto aspect-square rounded-[26px] overflow-hidden shadow-lg border-4 border-[#1574FF]/30 relative">
              <StoryIllustration
                variant={story.cover}
                title={story.judul}
                alt={story.coverAlt || story.judul}
                showCoverTitle={true}
                sizeVariant="lg"
                fit="cover"
                loading="eager"
                objectPosition={story.objectPosition || 'center center'}
              />
              <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                {Boolean(story.is_premium) && (
                  <div className="sub-chip px-3 py-1 rounded-full bg-[#FF40E9] border-2 border-[#FFF200] text-white font-extrabold inline-flex items-center gap-1 shadow-md">
                    <Crown className="w-3.5 h-3.5 text-[#FFF200]" />
                    <span>PREMIUM</span>
                  </div>
                )}
                {isUserStory && (
                  <div className="sub-chip px-3 py-1 rounded-full bg-[#FF4817] text-white shadow-md">
                    Buatanku ({story.status === 'terbit' ? 'Terbit' : 'Draf'})
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Detail Informasi Cerita & Sinopsis */}
          <div className="md:col-span-7 lg:col-span-7 flex flex-col text-left">
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl lg:text-4xl text-[#1574FF] leading-tight">
              {story.judul}
            </h1>

            {/* Baris Kategori, Rentang Usia, Jumlah Halaman */}
            <div className="sub-chip mt-3 flex flex-wrap items-center justify-between sm:justify-start gap-2 sm:gap-4 py-2.5 px-4 rounded-2xl bg-[#E0F2FE] border border-[#93C5FD] text-[#1E293B] font-extrabold">
              <span className="text-[#1574FF]">{story.kategori}</span>
              <span className="text-slate-400">•</span>
              <span className="text-[#FF4817]">{story.usia}</span>
              <span className="text-slate-400">•</span>
              <span>{story.pages.length} Halaman</span>
            </div>

            {/* Sinopsis */}
            <div className="mt-5">
              <h2 className="sub-label uppercase tracking-wider text-[#1574FF] font-extrabold mb-1.5">
                Sinopsis Cerita
              </h2>
              <p className="sub-body text-[#334155]">
                {story.sinopsis || 'Mari ikuti kisah seru dan penuh makna ini bersama-sama!'}
              </p>
            </div>

            {/* Pesan Moral Cerita */}
            {(story.pesanMoral || story.moral_value || story.moral_lesson) && (
              <div className="mt-4 rounded-2xl bg-[#FEFCE8] border-2 border-[#FFF200] p-3.5">
                <span className="sub-label block uppercase tracking-wider text-[#FF4817] font-extrabold mb-1">
                  ✨ Pesan Moral Cerita
                </span>
                <p className="sub-help text-[#1E293B]">
                  {story.moral_lesson || story.pesanMoral || story.moral_value}
                </p>
              </div>
            )}

            {progress && (
              <div className="sub-help mt-4 inline-flex items-center gap-2 text-[#1574FF] bg-[#E0F2FE] px-3.5 py-2 rounded-xl self-start font-bold">
                <Sparkles className="w-4 h-4 text-[#FF4817]" />
                <span>
                  {progress.completed
                    ? 'Kamu sudah pernah menyelesaikan cerita ini!'
                    : `Terakhir dibaca sampai Halaman ${progress.lastPage} dari ${progress.totalPages}`}
                </span>
              </div>
            )}

            {/* Tombol Besar Oranye "Mulai Membaca" & Tombol "Main Kuis" */}
            <div className="mt-7 flex flex-col sm:flex-row flex-wrap items-center gap-3">
              <Link
                to={`/baca/${story.id}`}
                className="w-full sm:flex-1 min-h-[56px] py-4 px-8 rounded-full bg-[#FF4817] hover:bg-[#E0390B] text-white font-heading font-extrabold text-xl tracking-wide shadow-[0_8px_20px_rgba(255,72,23,0.35)] transition-all flex items-center justify-center gap-2.5"
              >
                <Play className="w-6 h-6 fill-white" />
                <span>Mulai Membaca</span>
              </Link>

              {hasQuiz && (
                <Link
                  to={`/kuis/${story.id}`}
                  className="w-full sm:w-auto min-h-[56px] py-3.5 px-6 rounded-full bg-[#00D614] hover:bg-[#00B811] text-white border-2 border-white font-heading font-extrabold text-lg shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <span className="text-xl leading-none">🎯</span>
                  <span>Main Kuis</span>
                </Link>
              )}

              {isUserStory && (
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="w-full sm:w-auto min-h-[56px] px-5 py-3 rounded-full bg-[#93C5FD] hover:bg-[#60A5FA] text-[#1E293B] font-heading font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer shrink-0"
                >
                  <Download className="w-5 h-5" />
                  <span>Ekspor (.json)</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Panel Panduan Guru, Cetak PDF Cerita HD, & Lembar Aktivitas (Eksklusif PREMIUM_GURU / ADMIN) */}
        <section
          aria-labelledby="panduan-guru-heading"
          className="mt-7 bg-white border-2 border-[#1574FF] rounded-[32px] p-5 sm:p-7 shadow-xl"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <span className="sub-chip inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF4817] text-white font-extrabold uppercase tracking-wider mb-1.5">
                <GraduationCap className="w-4 h-4" />
                <span>Fitur Eksklusif Guru &amp; Sekolah</span>
              </span>
              <h2
                id="panduan-guru-heading"
                className="font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF]"
              >
                Panduan Guru, Cetak PDF HD &amp; Lembar Aktivitas
              </h2>
              <p className="sub-help text-[#475569] mt-0.5">
                Dilengkapi tujuan belajar, pertanyaan diskusi kelas, kegiatan lanjutan, serta cetakan PDF HD ramah proyektor &amp; kertas.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handlePrintPdfClick}
                className={`min-h-[44px] px-4 py-2 rounded-full font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer border-2 ${
                  hasPremiumGuru
                    ? 'bg-[#FFF200] hover:bg-[#FEF08A] border-[#1574FF] text-[#1E293B]'
                    : 'bg-[#F8FAFC] border-slate-300 text-[#1E293B]'
                }`}
              >
                {hasPremiumGuru ? (
                  <Printer className="w-4 h-4 text-[#1574FF]" />
                ) : (
                  <Lock className="w-4 h-4 text-[#FF4817]" />
                )}
                <span>Cetak PDF Cerita HD</span>
              </button>

              <button
                type="button"
                onClick={handlePrintWorksheetClick}
                className={`min-h-[44px] px-4 py-2 rounded-full font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer border-2 ${
                  hasPremiumGuru
                    ? 'bg-[#1574FF] hover:bg-[#0D5EDB] border-[#1574FF] text-white'
                    : 'bg-[#F8FAFC] border-slate-300 text-[#1E293B]'
                }`}
              >
                {hasPremiumGuru ? (
                  <FileText className="w-4 h-4 text-white" />
                ) : (
                  <Lock className="w-4 h-4 text-[#FF4817]" />
                )}
                <span>Cetak Lembar Aktivitas</span>
              </button>
            </div>
          </div>

          {hasPremiumGuru ? (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-[#DCFCE7] border-2 border-[#00D614] rounded-2xl p-4 space-y-2">
                <h3 className="font-heading font-extrabold text-base text-[#15803D]">
                  1. Tujuan Belajar
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#1E293B] list-disc pl-4">
                  {(teacherGuide.tujuanBelajar || []).map((item, idx) => (
                    <li key={`tb-${idx}`}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#DBEAFE] border-2 border-[#1574FF] rounded-2xl p-4 space-y-2">
                <h3 className="font-heading font-extrabold text-base text-[#1574FF]">
                  2. Pertanyaan Diskusi
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#1E293B] list-disc pl-4">
                  {(teacherGuide.pertanyaanDiskusi || []).map((item, idx) => (
                    <li key={`pd-${idx}`}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#FFEDD5] border-2 border-[#FF4817] rounded-2xl p-4 space-y-2">
                <h3 className="font-heading font-extrabold text-base text-[#C2410C]">
                  3. Kegiatan Lanjutan
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#1E293B] list-disc pl-4">
                  {(teacherGuide.kegiatanLanjutan || []).map((item, idx) => (
                    <li key={`kl-${idx}`}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="mt-5 bg-[#E0F2FE] border-2 border-dashed border-[#1574FF]/60 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Lock className="w-6 h-6 text-[#FF4817] shrink-0 mt-0.5" />
                <div>
                  <p className="font-heading font-extrabold text-base text-[#1574FF]">
                    Khusus Paket Premium Khusus Guru
                  </p>
                  <p className="sub-help text-[#334155] mt-0.5">
                    Buka rincian Tujuan Belajar, Pertanyaan Diskusi Kelas, Kegiatan Lanjutan, Mode Presentasi Proyektor, serta Cetak PDF HD &amp; Lembar Aktivitas Siswa.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  openPricingModal(
                    'Panduan Guru, Cetak PDF Cerita HD, Lembar Aktivitas, dan Mode Presentasi Kelas tersedia di Paket Premium Khusus Guru.'
                  )
                }
                className="min-h-[44px] px-5 py-2 rounded-full bg-[#FF40E9] hover:bg-[#E028CC] text-white border-2 border-[#FFF200] font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-md shrink-0 cursor-pointer"
              >
                <Crown className="w-4 h-4 text-[#FFF200]" />
                <span>Buka Fitur Khusus Guru</span>
              </button>
            </div>
          )}
        </section>

        {/* Bagian Bawah: Catatan & Ulasan Orang Tua (Terintegrasi Supabase story_comments & profiles) */}
        <ParentReviewsSection storyId={story.id} storyTitle={story.judul} />
      </main>

      <Navigation />
    </div>
  );
}
