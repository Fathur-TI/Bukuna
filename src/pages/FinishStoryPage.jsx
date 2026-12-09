import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Heart, List, Share2, BookOpen, RotateCcw, Download } from 'lucide-react';
import Logo from '../components/Logo';
import StoryIllustration from '../components/StoryIllustration';
import ConfettiEffect from '../components/ConfettiEffect';
import { useBukuna } from '../context/BukunaContext';

/**
 * Halaman 11: Selesai Membaca (sesuai File 1 Halaman 5 kiri)
 * - Logo bukuna di kiri atas
 * - Teks besar "HORE!"
 * - Subteks "Kamu sudah menyelesaikan cerita [judul]"
 * - Gambar / sampul cerita di tengah
 * - Tombol "Kembali Ke Daftar Cerita"
 * - Tombol "Bagikan Cerita" (Web Share API + fallback salin link / ekspor .json untuk cerita pengguna)
 * - Dua tombol bawah: "Favorit" dan "Koleksi"
 * - Animasi konfeti ringan
 */
export default function FinishStoryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    user,
    getAnyStoryById,
    isFavorite,
    toggleFavorite,
    isInCollection,
    toggleCollection,
    hasQuizForStory,
    exportUserStory,
    showToast,
  } = useBukuna();

  const story = getAnyStoryById(id);
  const fav = isFavorite(story.id);
  const inCol = isInCollection(story.id);
  const isUserStory = Boolean(
    user &&
      user.id &&
      story &&
      story.created_by &&
      String(story.created_by) === String(user.id)
  );
  const hasQuiz = hasQuizForStory ? hasQuizForStory(story.id) : false;

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/cerita/${story.id}`;
    const shareData = {
      title: `Bukuna: ${story.judul}`,
      text: `Aku baru saja menyelesaikan cerita "${story.judul}" di BUKUNA! Yuk baca bersama!`,
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        showToast('Cerita berhasil dibagikan!');
        return;
      } catch {
        // Jika pengguna membatalkan dialog share atau gagal, lanjutkan fallback
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareData.text} ${shareUrl}`);
      showToast('Tautan cerita berhasil disalin ke papan klip!');
    } catch {
      showToast(`Tautan cerita: ${shareUrl}`);
    }
  };

  const handleExportJson = async () => {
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
      showToast('Gagal mengekspor file cerita.');
    }
  };

  return (
    <div className="bukuna-doodle-bg min-h-screen flex flex-col items-center justify-between px-4 sm:px-6 py-6 relative overflow-hidden">
      <ConfettiEffect />

      {/* Header Logo Kiri Atas */}
      <header className="w-full max-w-md flex items-center justify-between z-10">
        <button
          type="button"
          onClick={() => navigate('/beranda')}
          className="cursor-pointer focus:outline-none shrink-0"
          aria-label="Ke Beranda Bukuna"
        >
          <Logo size="navbar" />
        </button>

        <button
          type="button"
          onClick={() => navigate(`/baca/${story.id}`)}
          className="min-h-[44px] px-4 py-1.5 rounded-full bg-white hover:bg-[#E0F2FE] text-xs font-bold text-[#1574FF] border-2 border-[#DBEAFE] shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Baca Ulang</span>
        </button>
      </header>

      {/* Konten Utama Selesai Membaca */}
      <main className="w-full max-w-md bg-white border-2 border-[#DBEAFE] rounded-[34px] p-6 sm:p-8 my-4 text-center shadow-2xl z-10 flex flex-col items-center">
        <h1 className="font-heading font-extrabold text-4xl sm:text-5xl text-[#00D614] tracking-wider drop-shadow-sm">
          HORE!
        </h1>

        <p className="sub-section mt-2 text-[#475569]">
          Kamu sudah menyelesaikan cerita
          <br />
          <span className="text-[#1574FF] text-base sm:text-lg font-extrabold">
            {story.judul}
          </span>
        </p>

        {/* Gambar / Sampul Cerita di Tengah */}
        <div className="mt-5 w-52 h-52 sm:w-60 sm:h-60 rounded-[26px] overflow-hidden shadow-xl border-4 border-[#FF4817]">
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
        </div>

        {/* Tombol Besar Bergambar "Main Kuis", "Kembali Ke Daftar Cerita" & "Bagikan Cerita" */}
        <div className="w-full mt-6 flex flex-col gap-3">
          {hasQuiz && (
            <button
              type="button"
              onClick={() => navigate(`/kuis/${story.id}`)}
              className="w-full min-h-[60px] py-3.5 px-6 rounded-full bg-[#FFF200] hover:bg-[#FCE800] text-[#1E293B] border-4 border-[#00D614] font-heading font-extrabold text-lg sm:text-xl shadow-xl transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              <span className="text-2xl leading-none">🐱🎯</span>
              <span>Main Kuis</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('/beranda')}
            className="w-full min-h-[50px] py-3 px-6 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-base sm:text-lg shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <BookOpen className="w-5 h-5" />
            <span>Kembali Ke Daftar Cerita</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="w-full min-h-[50px] py-3 px-6 rounded-full bg-[#1574FF] hover:bg-[#0D5FD9] text-white font-heading font-extrabold text-base sm:text-lg shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Share2 className="w-5 h-5" />
            <span>Bagikan Cerita</span>
          </button>

          {isUserStory && (
            <button
              type="button"
              onClick={handleExportJson}
              className="w-full min-h-[46px] py-2.5 px-5 rounded-full bg-[#E0F2FE] hover:bg-[#BFDBFE] text-[#1574FF] font-heading font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Cadangan Cerita (.json)</span>
            </button>
          )}
        </div>

        {/* Dua Tombol Bawah: "Favorit" & "Koleksi" */}
        <div className="w-full mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => toggleFavorite(story.id)}
            className={`min-h-[48px] py-2.5 px-4 rounded-full font-heading font-bold text-sm sm:text-base flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
              fav
                ? 'bg-[#FF40E9] border-[#FFF200] text-white shadow-md'
                : 'bg-[#F8FAFC] border-[#DBEAFE] text-[#1E293B] hover:bg-[#FCE7F3]'
            }`}
          >
            <Heart className={`w-5 h-5 ${fav ? 'fill-[#FFF200] text-[#FFF200]' : 'text-[#FF40E9]'}`} />
            <span>{fav ? 'Favorit ✓' : 'Favorit'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleCollection(story.id)}
            className={`min-h-[48px] py-2.5 px-4 rounded-full font-heading font-bold text-sm sm:text-base flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
              inCol
                ? 'bg-[#00D614] border-[#FFF200] text-white shadow-md'
                : 'bg-[#F8FAFC] border-[#DBEAFE] text-[#1E293B] hover:bg-[#DCFCE7]'
            }`}
          >
            <List className={`w-5 h-5 ${inCol ? 'text-white' : 'text-[#1574FF]'}`} />
            <span>{inCol ? 'Koleksi ✓' : 'Koleksi'}</span>
          </button>
        </div>
      </main>

      <div className="h-2" />
    </div>
  );
}
