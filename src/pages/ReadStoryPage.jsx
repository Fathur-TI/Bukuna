import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Menu,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Heart,
  Bookmark,
  Type,
  Home,
  Volume2,
  Play,
  Pause,
  Square,
  Lock,
  Sparkles,
  Maximize2,
  Minimize2,
  Printer,
  FileText,
  GraduationCap,
} from 'lucide-react';
import StoryIllustration, {
  resolvePublicStoryUrl,
  getSmallStoryUrl,
  isStaticStoryImagePath,
} from '../components/StoryIllustration';
import ParentReviewsSection from '../components/ParentReviewsSection';
import useSpeech from '../hooks/useSpeech';
import { useBukuna } from '../context/BukunaContext';
import {
  detectMainCharacterName,
  personalizeStoryText,
} from '../utils/planTier';
import {
  printStoryHdPdf,
  printActivityWorksheet,
} from '../utils/printStoryKit';

/**
 * Halaman 10: Halaman Membaca (sesuai File 1 Halaman 4 kanan)
 * - Tombol kembali (←) dan menu (☰) di atas
 * - Area gambar ilustrasi halaman di atas (atau kiri pada desktop 2 kolom)
 * - Kotak teks cerita di bawah (font besar dan nyaman dibaca anak)
 * - Navigasi "Sebelumnya", indikator "1/5", "Selanjutnya" (berubah jadi "Selesai" di halaman terakhir)
 * - Mendukung swipe kiri/kanan di layar sentuh & tombol panah keyboard
 * - Menyimpan progress ke Riwayat Bacaan
 */
export default function ReadStoryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    getAnyStoryById,
    updateReadingProgress,
    markStoryCompleted,
    isFavorite,
    toggleFavorite,
    isInCollection,
    toggleCollection,
    hasQuizForStory,
    hasPremiumGeneral,
    hasPremiumGuru,
    openPricingModal,
    showToast,
  } = useBukuna();

  const {
    speak,
    stopSpeaking,
    pauseSpeaking,
    resumeSpeaking,
    isSpeaking,
    isPaused,
  } = useSpeech();

  const story = getAnyStoryById(id);
  const totalPages = story.pages.length;
  const hasQuiz = hasQuizForStory ? hasQuizForStory(story.id) : false;

  const [pageState, setPageState] = useState({ storyId: story.id, page: 0 });
  const currentPage = pageState.storyId === story.id ? pageState.page : 0;
  const setCurrentPage = useCallback(
    (updater) => {
      setPageState((prev) => {
        const basePage = prev.storyId === story.id ? prev.page : 0;
        const nextPage = typeof updater === 'function' ? updater(basePage) : updater;
        return { storyId: story.id, page: nextPage };
      });
    },
    [story.id]
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [largeFont, setLargeFont] = useState(false);

  // Audio Storybook & Baca Otomatis (PREMIUM_GENERAL / PREMIUM_GURU / ADMIN)
  const [audioActive, setAudioActive] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const audioActiveRef = useRef(false);
  const autoAdvanceRef = useRef(false);
  const autoNextTimerRef = useRef(null);

  // Personalisasi Nama Anak menjadi Tokoh Utama (PREMIUM_GENERAL / PREMIUM_GURU / ADMIN)
  const detectedChar = detectMainCharacterName(story);
  const [showPersonalize, setShowPersonalize] = useState(false);
  const [childName, setChildName] = useState('');
  const [targetCharacter, setTargetCharacter] = useState(detectedChar || 'Rodri');

  useEffect(() => {
    setTargetCharacter(detectedChar || '');
  }, [story.id, detectedChar]);

  // Mode Presentasi Kelas Eksklusif Guru (PREMIUM_GURU / ADMIN)
  const [classroomMode, setClassroomMode] = useState(false);
  const [projectorFontLevel, setProjectorFontLevel] = useState(1); // 0, 1, 2

  useEffect(() => {
    audioActiveRef.current = audioActive;
  }, [audioActive]);

  useEffect(() => {
    autoAdvanceRef.current = autoAdvance;
  }, [autoAdvance]);

  const clearAutoTimer = useCallback(() => {
    if (autoNextTimerRef.current) {
      clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
  }, []);

  const stopAudioStorybook = useCallback(() => {
    clearAutoTimer();
    setAudioActive(false);
    stopSpeaking();
  }, [clearAutoTimer, stopSpeaking]);

  useEffect(() => {
    return () => {
      clearAutoTimer();
      stopSpeaking();
    };
  }, [clearAutoTimer, stopSpeaking]);

  const getDisplayedTextForPage = useCallback(
    (rawText) => {
      if (!hasPremiumGeneral || !childName.trim()) {
        return rawText || '';
      }
      return personalizeStoryText(
        rawText || '',
        targetCharacter || detectedChar,
        childName
      );
    },
    [hasPremiumGeneral, childName, targetCharacter, detectedChar]
  );

  const speakPageAtIndex = useCallback(
    (pageIdxToRead) => {
      clearAutoTimer();
      const targetPage = story.pages[pageIdxToRead];
      if (!targetPage) {
        setAudioActive(false);
        return;
      }
      const textToRead = getDisplayedTextForPage(targetPage.teks);
      if (!textToRead.trim()) {
        setAudioActive(false);
        return;
      }

      setAudioActive(true);
      speak(textToRead, {
        ignoreMute: true,
        rate: 0.92,
        pitch: 1.08,
        onEnd: () => {
          if (audioActiveRef.current && autoAdvanceRef.current) {
            if (pageIdxToRead < totalPages - 1) {
              autoNextTimerRef.current = setTimeout(() => {
                if (!audioActiveRef.current) return;
                const nextIdx = pageIdxToRead + 1;
                setCurrentPage(nextIdx);
                speakPageAtIndex(nextIdx);
              }, 900);
            } else {
              setAudioActive(false);
            }
          } else {
            setAudioActive(false);
          }
        },
      });
    },
    [clearAutoTimer, story.pages, getDisplayedTextForPage, speak, totalPages, setCurrentPage]
  );

  const handleToggleAudioPlayPause = () => {
    if (!hasPremiumGeneral) {
      openPricingModal(
        'Audio Storybook (suara Bahasa Indonesia) & Baca Otomatis tersedia untuk paket Premium General dan Premium Khusus Guru.'
      );
      return;
    }
    if (isSpeaking && !isPaused) {
      clearAutoTimer();
      pauseSpeaking();
      return;
    }
    if (isSpeaking && isPaused) {
      resumeSpeaking();
      return;
    }
    speakPageAtIndex(Math.min(currentPage, totalPages - 1));
  };

  const handleToggleAutoAdvance = () => {
    if (!hasPremiumGeneral) {
      openPricingModal(
        'Fitur Baca Otomatis (Ganti Halaman Otomatis) tersedia untuk paket Premium General dan Premium Khusus Guru.'
      );
      return;
    }
    setAutoAdvance((prev) => {
      const next = !prev;
      showToast(
        next
          ? 'Baca Otomatis aktif — halaman berganti otomatis setelah selesai dibacakan.'
          : 'Baca Otomatis dimatikan.'
      );
      return next;
    });
  };

  const handleEnterClassroomMode = () => {
    if (!hasPremiumGuru) {
      openPricingModal(
        'Mode Presentasi Kelas (layar penuh & teks proyektor) adalah fitur eksklusif Paket Premium Khusus Guru.'
      );
      return;
    }
    setClassroomMode(true);
    try {
      if (
        typeof document !== 'undefined' &&
        document.documentElement &&
        document.documentElement.requestFullscreen &&
        !document.fullscreenElement
      ) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // Abaikan jika fullscreen dibatasi browser
    }
  };

  const handleExitClassroomMode = useCallback(() => {
    setClassroomMode(false);
    try {
      if (
        typeof document !== 'undefined' &&
        document.fullscreenElement &&
        document.exitFullscreen
      ) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Abaikan
    }
  }, []);

  const handlePrintHdStory = () => {
    setMenuOpen(false);
    if (!hasPremiumGuru) {
      openPricingModal(
        'Cetak PDF Cerita HD adalah fitur eksklusif Paket Premium Khusus Guru.'
      );
      return;
    }
    const res = printStoryHdPdf(story, hasPremiumGeneral ? childName : '');
    if (!res.ok && res.error) {
      showToast(res.error);
    }
  };

  const handlePrintWorksheet = () => {
    setMenuOpen(false);
    if (!hasPremiumGuru) {
      openPricingModal(
        'Cetak Lembar Aktivitas Siswa adalah fitur eksklusif Paket Premium Khusus Guru.'
      );
      return;
    }
    const res = printActivityWorksheet(
      story,
      null,
      hasPremiumGeneral ? childName : ''
    );
    if (!res.ok && res.error) {
      showToast(res.error);
    }
  };

  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  // Simpan progress ke Riwayat Bacaan setiap halaman berubah
  useEffect(() => {
    updateReadingProgress(story.id, currentPage + 1, totalPages, false);
  }, [story.id, currentPage, totalPages, updateReadingProgress]);

  const goPrev = () => {
    if (currentPage > 0) {
      stopAudioStorybook();
      setCurrentPage((prev) => prev - 1);
    }
  };

  const goNext = () => {
    stopAudioStorybook();
    if (currentPage < totalPages - 1) {
      setCurrentPage((prev) => prev + 1);
    } else {
      markStoryCompleted(story.id, totalPages);
      if (classroomMode) {
        handleExitClassroomMode();
      }
      navigate(`/selesai/${story.id}`);
    }
  };

  // Dukungan tombol panah keyboard (ArrowLeft / ArrowRight / Escape)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && classroomMode) {
        handleExitClassroomMode();
        return;
      }
      if (
        e.target &&
        (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        if (currentPage > 0) {
          stopAudioStorybook();
          setCurrentPage((p) => p - 1);
        }
      } else if (e.key === 'ArrowRight') {
        stopAudioStorybook();
        if (currentPage < totalPages - 1) {
          setCurrentPage((p) => p + 1);
        } else {
          markStoryCompleted(story.id, totalPages);
          if (classroomMode) {
            handleExitClassroomMode();
          }
          navigate(`/selesai/${story.id}`);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentPage,
    totalPages,
    story.id,
    markStoryCompleted,
    navigate,
    classroomMode,
    handleExitClassroomMode,
    stopAudioStorybook,
    setCurrentPage,
  ]);

  // Dukungan swipe layar sentuh
  const handleTouchStart = (e) => {
    touchStartX.current = e.changedTouches[0].screenX;
  };

  const handleTouchEnd = (e) => {
    touchEndX.current = e.changedTouches[0].screenX;
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 45) {
      if (diff > 0) {
        // Swipe kiri -> halaman selanjutnya
        goNext();
      } else {
        // Swipe kanan -> halaman sebelumnya
        goPrev();
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const safeIdx = Math.min(currentPage, totalPages - 1);
  const pageData = story.pages[safeIdx] || story.pages[0];
  const isLastPage = safeIdx === totalPages - 1;
  const fav = isFavorite(story.id);
  const inCol = isInCollection(story.id);
  const displayedTitle =
    hasPremiumGeneral && childName.trim()
      ? personalizeStoryText(
          story.judul,
          targetCharacter || detectedChar,
          childName
        )
      : story.judul;
  const displayedPageText = getDisplayedTextForPage(pageData.teks);

  const projectorFontClasses = [
    'text-xl sm:text-2xl lg:text-3xl leading-[1.68]',
    'text-2xl sm:text-3xl lg:text-4xl leading-[1.65]',
    'text-3xl sm:text-4xl lg:text-5xl leading-[1.6]',
  ];

  // Preload gambar halaman berikutnya (dan sampul layar selesai saat di halaman terakhir)
  // agar perpindahan halaman mulus tanpa kedipan.
  useEffect(() => {
    const nextIdx = safeIdx + 1;
    const targetRaw =
      nextIdx < totalPages
        ? story.pages[nextIdx] && story.pages[nextIdx].gambar
        : story.cover;
    if (targetRaw && isStaticStoryImagePath(targetRaw)) {
      const lgUrl = resolvePublicStoryUrl(targetRaw);
      const smUrl = resolvePublicStoryUrl(getSmallStoryUrl(targetRaw));
      if (lgUrl) {
        const imgLg = new Image();
        imgLg.src = lgUrl;
      }
      if (smUrl && smUrl !== lgUrl) {
        const imgSm = new Image();
        imgSm.src = smUrl;
      }
    }
  }, [safeIdx, totalPages, story]);

  return (
    <div
      className="bukuna-doodle-bg min-h-screen flex flex-col justify-between px-4 sm:px-6 py-4 sm:py-6 select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Baris Atas: Toolbar Audio Storybook, Personalisasi Nama, & Mode Proyektor Kelas */}
      <div className="w-full max-w-[1100px] mx-auto">
        <div className="mb-4 bg-white border-2 border-[#DBEAFE] rounded-[24px] p-3 sm:p-4 shadow-xl space-y-3 text-[#1E293B]">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Kontrol Audio Storybook (Web Speech API id-ID) */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleAudioPlayPause}
                className={`min-h-[42px] px-4 py-1.5 rounded-full font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm transition-all cursor-pointer border-2 ${
                  hasPremiumGeneral
                    ? isSpeaking && !isPaused
                      ? 'bg-[#FFF200] border-[#1574FF] text-[#1E293B]'
                      : 'bg-[#FF4817] hover:bg-[#E0390B] border-white text-white'
                    : 'bg-[#F8FAFC] border-slate-200 text-[#1E293B]'
                }`}
              >
                {!hasPremiumGeneral ? (
                  <Lock className="w-4 h-4 text-[#FF4817]" />
                ) : isSpeaking && !isPaused ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
                <span>
                  {isSpeaking && !isPaused
                    ? 'Jeda Audio'
                    : isPaused
                    ? 'Lanjutkan Audio'
                    : 'Audio Storybook'}
                </span>
              </button>

              {hasPremiumGeneral && (isSpeaking || isPaused || audioActive) && (
                <button
                  type="button"
                  onClick={stopAudioStorybook}
                  aria-label="Hentikan Audio"
                  className="min-h-[42px] px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 border border-red-300 text-red-600 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleAutoAdvance}
                aria-pressed={autoAdvance}
                className={`min-h-[42px] px-3.5 py-1.5 rounded-full font-heading font-extrabold text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer border-2 ${
                  !hasPremiumGeneral
                    ? 'bg-[#F8FAFC] border-slate-200 text-[#475569]'
                    : autoAdvance
                    ? 'bg-[#00D614] border-white text-white shadow-sm'
                    : 'bg-[#E0F2FE] border-[#93C5FD] text-[#1574FF] hover:bg-[#BAE6FD]'
                }`}
              >
                {!hasPremiumGeneral ? (
                  <Lock className="w-3.5 h-3.5 text-[#FF4817]" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
                <span>Baca Otomatis {hasPremiumGeneral ? (autoAdvance ? 'ON' : 'OFF') : ''}</span>
              </button>
            </div>

            {/* Personalisasi Nama Anak & Mode Presentasi Kelas */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!hasPremiumGeneral) {
                    openPricingModal(
                      'Personalisasi nama anak menjadi tokoh utama cerita tersedia untuk paket Premium General dan Premium Khusus Guru.'
                    );
                    return;
                  }
                  setShowPersonalize((prev) => !prev);
                }}
                className={`min-h-[42px] px-3.5 py-1.5 rounded-full font-heading font-extrabold text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer border-2 ${
                  !hasPremiumGeneral
                    ? 'bg-[#F8FAFC] border-slate-200 text-[#475569]'
                    : childName.trim()
                    ? 'bg-[#FF40E9] border-[#FFF200] text-white'
                    : 'bg-[#E0F2FE] border-[#93C5FD] text-[#1574FF] hover:bg-[#BAE6FD]'
                }`}
              >
                {!hasPremiumGeneral ? (
                  <Lock className="w-3.5 h-3.5 text-[#FF4817]" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {childName.trim()
                    ? `Tokoh: ${childName.trim()}`
                    : 'Ganti Nama Anak'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleEnterClassroomMode}
                className={`min-h-[42px] px-4 py-1.5 rounded-full font-heading font-extrabold text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer border-2 ${
                  hasPremiumGuru
                    ? 'bg-[#FFF200] hover:bg-[#FEF08A] border-[#1574FF] text-[#1E293B] shadow-sm'
                    : 'bg-[#F8FAFC] border-slate-200 text-[#475569]'
                }`}
              >
                {hasPremiumGuru ? (
                  <Maximize2 className="w-4 h-4 text-[#1574FF]" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#FF4817]" />
                )}
                <span>Mode Presentasi Kelas</span>
                {!hasPremiumGuru && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FF40E9] text-white text-[10px]">
                    Khusus Guru
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Input Personalisasi Nama Anak (Khusus Premium) */}
          {showPersonalize && hasPremiumGeneral && (
            <div className="pt-2.5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-5">
                <label
                  htmlFor="personalize-child-name"
                  className="block text-xs font-extrabold text-[#1574FF] mb-1"
                >
                  Ganti Nama Tokoh Utama dengan Nama Anak:
                </label>
                <input
                  id="personalize-child-name"
                  type="text"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="Contoh: Arka / Aisyah"
                  maxLength={32}
                  className="w-full min-h-[40px] rounded-xl bg-[#F8FAFC] text-[#1E293B] font-bold text-xs sm:text-sm px-3.5 py-1.5 border-2 border-[#DBEAFE] focus:border-[#1574FF] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="personalize-target-char"
                  className="block text-xs font-extrabold text-[#475569] mb-1"
                >
                  Nama Tokoh Asli di Cerita (opsional):
                </label>
                <input
                  id="personalize-target-char"
                  type="text"
                  value={targetCharacter}
                  onChange={(e) => setTargetCharacter(e.target.value)}
                  placeholder="Contoh: Rodri / Langit"
                  maxLength={32}
                  className="w-full min-h-[40px] rounded-xl bg-[#F8FAFC] text-[#1E293B] font-bold text-xs sm:text-sm px-3.5 py-1.5 border-2 border-[#DBEAFE] focus:border-[#1574FF] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 flex items-center gap-2">
                {childName && (
                  <button
                    type="button"
                    onClick={() => setChildName('')}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-[#1E293B] text-xs font-bold cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-stretch">
          {/* AREA GAMBAR ILUSTRASI HALAMAN */}
          <div className="lg:col-span-6 relative rounded-[28px] overflow-hidden shadow-xl border-4 border-[#1574FF] bg-white aspect-[4/3.6] sm:aspect-[16/11] lg:aspect-auto lg:min-h-[480px]">
            {/* Tombol Kembali (←) dan Menu (☰) di atas area ilustrasi */}
            <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex items-center justify-between">
              <button
                type="button"
                onClick={() => navigate(`/cerita/${story.id}`)}
                aria-label="Kembali ke Detail Cerita"
                className="w-11 h-11 rounded-full bg-[#1574FF]/90 hover:bg-[#1574FF] text-white flex items-center justify-center transition-transform active:scale-95 cursor-pointer shadow-md"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>

              <span className="px-3.5 py-1 rounded-full bg-[#1574FF]/90 text-xs font-extrabold text-white truncate max-w-[60%] shadow-md">
                {displayedTitle}
              </span>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Menu Pengaturan Baca"
                  aria-expanded={menuOpen}
                  className="w-11 h-11 rounded-full bg-[#1574FF]/90 hover:bg-[#1574FF] text-white flex items-center justify-center transition-transform active:scale-95 cursor-pointer shadow-md"
                >
                  <Menu className="w-6 h-6" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border-2 border-[#1574FF] shadow-2xl p-2 z-30 text-[#1E293B]">
                    <button
                      type="button"
                      onClick={() => {
                        setLargeFont((prev) => !prev);
                        setMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold hover:bg-[#E0F2FE] transition-colors cursor-pointer text-left"
                    >
                      <Type className="w-4 h-4 text-[#1574FF]" />
                      <span>Ukuran Teks: {largeFont ? 'Sangat Besar' : 'Standar Anak'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        toggleFavorite(story.id);
                        setMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold hover:bg-[#E0F2FE] transition-colors cursor-pointer text-left"
                    >
                      <Heart className={`w-4 h-4 ${fav ? 'fill-[#FF40E9] text-[#FF40E9]' : 'text-[#FF40E9]'}`} />
                      <span>{fav ? 'Hapus dari Favorit' : 'Tambah ke Favorit'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        toggleCollection(story.id);
                        setMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold hover:bg-[#E0F2FE] transition-colors cursor-pointer text-left"
                    >
                      <Bookmark className={`w-4 h-4 ${inCol ? 'fill-[#00D614] text-[#00D614]' : 'text-[#00D614]'}`} />
                      <span>{inCol ? 'Hapus dari Koleksi' : 'Simpan ke Koleksi'}</span>
                    </button>

                    {hasQuiz && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate(`/kuis/${story.id}`);
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold hover:bg-[#FFF200]/40 transition-colors cursor-pointer text-left"
                      >
                        <span className="text-base leading-none">🎯</span>
                        <span>Kerjakan Kuis Cerita Ini</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handlePrintHdStory}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-bold hover:bg-[#E0F2FE] transition-colors cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-3">
                        <Printer className="w-4 h-4 text-[#1574FF]" />
                        <span>Cetak PDF Cerita HD</span>
                      </span>
                      {!hasPremiumGuru && <Lock className="w-3.5 h-3.5 text-[#FF4817]" />}
                    </button>

                    <button
                      type="button"
                      onClick={handlePrintWorksheet}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-bold hover:bg-[#E0F2FE] transition-colors cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-3">
                        <FileText className="w-4 h-4 text-[#FF4817]" />
                        <span>Cetak Lembar Aktivitas</span>
                      </span>
                      {!hasPremiumGuru && <Lock className="w-3.5 h-3.5 text-[#FF4817]" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate('/beranda')}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-extrabold text-[#FF4817] hover:bg-[#FF4817] hover:text-white transition-colors cursor-pointer text-left border-t border-slate-200 mt-1 pt-2"
                    >
                      <Home className="w-4 h-4" />
                      <span>Kembali ke Beranda</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Ilustrasi Halaman Cerita */}
            <StoryIllustration
              variant={pageData.gambar || story.cover}
              title=""
              alt={pageData.alt || story.judul}
              pageIndex={safeIdx}
              showCoverTitle={false}
              sizeVariant="lg"
              fit="contain-blur"
              loading={safeIdx === 0 ? 'eager' : 'lazy'}
              className="w-full h-full"
            />

            {/* Preload */}
            <div aria-hidden="true" className="hidden">
              {story.pages.map((p, idx) => {
                if (idx === safeIdx || !isStaticStoryImagePath(p.gambar)) return null;
                const isNextPage = idx === safeIdx + 1;
                return (
                  <img
                    key={`preload-page-${idx}`}
                    src={resolvePublicStoryUrl(p.gambar)}
                    alt=""
                    loading={isNextPage ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                );
              })}
            </div>

            {/* Indikator Titik Halaman di Bawah Ilustrasi */}
            <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center z-20 pointer-events-none">
              <div className="px-3 py-1.5 rounded-full bg-[#1574FF]/85 backdrop-blur-xs flex items-center gap-1.5 pointer-events-auto shadow-md">
                {story.pages.map((p, idx) => (
                  <button
                    key={p.id || `read-dot-${idx}`}
                    type="button"
                    onClick={() => setCurrentPage(idx)}
                    aria-label={`Ke halaman ${idx + 1}`}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === safeIdx
                        ? 'w-7 bg-[#FFF200]'
                        : 'w-2.5 bg-white/60 hover:bg-white'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* KOTAK TEKS CERITA & NAVIGASI HALAMAN */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-white text-[#1E293B] rounded-[28px] sm:rounded-[32px] p-4 sm:p-8 lg:p-10 shadow-xl border-4 border-[#1574FF] min-h-[270px] sm:min-h-[320px] lg:min-h-[480px]">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
                <span className="sub-chip px-3.5 py-1 rounded-full bg-[#1574FF] text-white font-extrabold shrink-0">
                  Halaman {safeIdx + 1} dari {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  {hasQuiz && (
                    <button
                      type="button"
                      onClick={() => navigate(`/kuis/${story.id}`)}
                      className="sub-chip px-3 py-1 rounded-full bg-[#FFF200] hover:bg-[#FEF08A] text-[#1E293B] border border-[#FF4817] font-heading font-extrabold inline-flex items-center gap-1 shadow-xs transition-all cursor-pointer shrink-0"
                    >
                      <span>🎯</span>
                      <span>Main Kuis</span>
                    </button>
                  )}
                  <span className="sub-help text-[#64748B] truncate hidden sm:inline">
                    Geser atau tekan ← →
                  </span>
                </div>
              </div>

              {/* Teks Cerita Ramah Anak (Tetap Andika) */}
              <p
                className={`font-story font-bold text-[#0F172A] leading-[1.68] tracking-normal ${
                  largeFont
                    ? 'text-xl sm:text-2xl lg:text-3xl'
                    : 'text-base sm:text-xl lg:text-2xl'
                }`}
              >
                {displayedPageText}
              </p>
            </div>

            {/* Baris Navigasi Bawah */}
            <div className="mt-6 sm:mt-8 pt-3.5 sm:pt-4 border-t-2 border-slate-200 flex items-center justify-between gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={goPrev}
                disabled={safeIdx === 0}
                className={`min-h-[44px] sm:min-h-[48px] px-3 sm:px-5 py-2 sm:py-2.5 rounded-full font-heading font-extrabold text-xs sm:text-base inline-flex items-center gap-1 transition-all ${
                  safeIdx === 0
                    ? 'opacity-40 cursor-not-allowed bg-slate-200 text-slate-500'
                    : 'bg-[#1574FF] hover:bg-[#0D5EDB] text-white shadow-md cursor-pointer'
                }`}
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span>Sebelumnya</span>
              </button>

              {/* Indikator Halaman "1/5" */}
              <span
                aria-live="polite"
                className="font-heading font-extrabold text-sm sm:text-lg px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-[#E0F2FE] text-[#1574FF] shrink-0"
              >
                {safeIdx + 1}/{totalPages}
              </span>

              <button
                type="button"
                onClick={goNext}
                className="min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-full font-heading font-extrabold text-xs sm:text-base inline-flex items-center gap-1 shadow-lg transition-all cursor-pointer bg-[#FF4817] hover:bg-[#E0390B] text-white"
              >
                {isLastPage ? (
                  <>
                    <span>Selesai</span>
                    <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  </>
                ) : (
                  <>
                    <span>Selanjutnya</span>
                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Bagian Paling Bawah Halaman Baca (Setelah Konten Utama Cerita): Catatan & Ulasan Orang Tua */}
        <ParentReviewsSection storyId={story.id} storyTitle={story.judul} />
      </div>

      {/* =====================================================================
          MODE PRESENTASI KELAS (PROYEKTOR LAYAR PENUH - KHUSUS GURU)
         ===================================================================== */}
      {classroomMode && hasPremiumGuru && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mode Presentasi Kelas Bukuna"
          className="fixed inset-0 z-50 bg-[#FFFDF5] flex flex-col justify-between p-4 sm:p-6 lg:p-8 select-none"
        >
          {/* Bar Kontrol Proyektor Atas */}
          <div className="bg-[#1574FF] rounded-[22px] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-3.5 py-1 rounded-full bg-[#FFF200] text-[#1E293B] font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shrink-0">
                <GraduationCap className="w-4 h-4 text-[#FF4817]" />
                <span>Mode Proyektor Kelas</span>
              </span>
              <h2 className="font-heading font-extrabold text-lg sm:text-2xl text-white truncate">
                {displayedTitle}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleAudioPlayPause}
                className="min-h-[42px] px-4 py-1.5 rounded-full bg-[#00D614] hover:bg-[#00B811] text-white font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                {isSpeaking && !isPaused ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
                <span>{isSpeaking && !isPaused ? 'Jeda' : 'Bacakan'}</span>
              </button>

              <div className="inline-flex items-center rounded-full bg-white/20 p-1">
                <button
                  type="button"
                  onClick={() => setProjectorFontLevel((v) => Math.max(0, v - 1))}
                  className="px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold text-white hover:bg-white/25 cursor-pointer"
                >
                  A-
                </button>
                <span className="px-2 text-xs font-bold text-[#FFF200]">Ukuran</span>
                <button
                  type="button"
                  onClick={() => setProjectorFontLevel((v) => Math.min(2, v + 1))}
                  className="px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold text-white hover:bg-white/25 cursor-pointer"
                >
                  A+
                </button>
              </div>

              <button
                type="button"
                onClick={handleExitClassroomMode}
                className="min-h-[42px] px-4 py-1.5 rounded-full bg-[#FF4817] hover:bg-[#E0390B] text-white border-2 border-[#FFF200] font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Minimize2 className="w-4 h-4" />
                <span>Keluar Proyektor</span>
              </button>
            </div>
          </div>

          {/* Konten Utama Proyektor: Gambar Besar + Teks Extra Besar */}
          <div className="flex-1 my-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-h-0">
            <div className="lg:col-span-6 relative rounded-[30px] overflow-hidden border-4 border-[#1574FF] bg-white min-h-[260px] shadow-xl">
              <StoryIllustration
                variant={pageData.gambar || story.cover}
                title=""
                alt={pageData.alt || displayedTitle}
                pageIndex={safeIdx}
                showCoverTitle={false}
                sizeVariant="lg"
                fit="contain-blur"
                loading="eager"
                className="w-full h-full"
              />
            </div>

            <div className="lg:col-span-6 bg-white text-[#0F172A] rounded-[30px] p-6 sm:p-8 lg:p-10 border-4 border-[#FF4817] flex flex-col justify-center overflow-y-auto shadow-xl">
              <span className="self-start mb-4 px-4 py-1 rounded-full bg-[#1574FF] text-white font-heading font-extrabold text-sm sm:text-base">
                Halaman {safeIdx + 1} dari {totalPages}
              </span>
              <p
                className={`font-story font-bold text-[#0F172A] ${
                  projectorFontClasses[projectorFontLevel] || projectorFontClasses[1]
                }`}
              >
                {displayedPageText}
              </p>
            </div>
          </div>

          {/* Navigasi Bawah Proyektor Besar */}
          <div className="pt-2 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={goPrev}
              disabled={safeIdx === 0}
              className={`min-h-[56px] px-7 py-3 rounded-full font-heading font-extrabold text-base sm:text-xl inline-flex items-center gap-2 transition-all ${
                safeIdx === 0
                  ? 'opacity-40 cursor-not-allowed bg-slate-200 text-slate-500'
                  : 'bg-[#1574FF] hover:bg-[#0D5EDB] text-white shadow-lg cursor-pointer'
              }`}
            >
              <ChevronLeft className="w-6 h-6" />
              <span>Halaman Sebelumnya</span>
            </button>

            <span className="font-heading font-extrabold text-xl sm:text-2xl px-6 py-2 rounded-full bg-[#FFF200] text-[#1E293B] border-2 border-[#1574FF] shadow-md">
              {safeIdx + 1} / {totalPages}
            </span>

            <button
              type="button"
              onClick={goNext}
              className="min-h-[56px] px-7 py-3 rounded-full bg-[#FF4817] hover:bg-[#E0390B] text-white border-2 border-[#FFF200] font-heading font-extrabold text-base sm:text-xl inline-flex items-center gap-2 shadow-xl cursor-pointer"
            >
              <span>{isLastPage ? 'Selesai Cerita' : 'Halaman Selanjutnya'}</span>
              {isLastPage ? (
                <CheckCircle className="w-6 h-6" />
              ) : (
                <ChevronRight className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
