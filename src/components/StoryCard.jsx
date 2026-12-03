import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Crown } from 'lucide-react';
import StoryIllustration from './StoryIllustration';
import { useBukuna } from '../context/BukunaContext';

const CARD_THEMES = [
  'bg-[#FF4817] shadow-[0_8px_20px_rgba(255,72,23,0.28)]',
  'bg-[#FF40E9] shadow-[0_8px_20px_rgba(255,64,233,0.28)]',
  'bg-[#1574FF] shadow-[0_8px_20px_rgba(21,116,255,0.28)]',
  'bg-[#00D614] shadow-[0_8px_20px_rgba(0,214,20,0.28)]',
];

function computeDeterministicColorIndex(idStr) {
  const str = String(idStr || '');
  let sum = 0;
  for (let i = 0; i < str.length; i++) {
    sum += str.charCodeAt(i);
  }
  return sum % CARD_THEMES.length;
}

/**
 * Kartu Cerita Warna-Warni Cerah Bukuna:
 * - Bergantian: Oranye (#FF4817), Pink (#FF40E9), Biru (#1574FF), Hijau (#00D614)
 * - Sudut membulat besar (rounded-[26px]), sampul ilustrasi di atas, judul & kategori teks putih di bawah
 * - Badge "+ Kuis", badge "Buatanku", dan badge mahkota PREMIUM (jika is_premium === true)
 */
export default function StoryCard({ story, showProgress = false, colorIndex = null }) {
  const { user, isFavorite, toggleFavorite, getStoryProgress, hasQuizForStory } = useBukuna();
  const fav = isFavorite(story.id);
  const progress = getStoryProgress(story.id);
  const isUserStory = Boolean(
    user &&
      user.id &&
      story &&
      story.created_by &&
      String(story.created_by) === String(user.id)
  );
  const hasQuiz = hasQuizForStory ? hasQuizForStory(story.id) : false;
  const isPremiumStory = Boolean(story && story.is_premium);

  const resolvedIdx =
    typeof colorIndex === 'number'
      ? Math.abs(colorIndex) % CARD_THEMES.length
      : computeDeterministicColorIndex(story.id);
  const cardColorClass = CARD_THEMES[resolvedIdx];

  const handleFavoriteClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(story.id);
  };

  return (
    <Link
      to={`/cerita/${story.id}`}
      className={`bukuna-card-hover group block w-full max-w-[290px] ${cardColorClass} rounded-[26px] p-2.5 sm:p-3 border-2 border-white/80 focus:outline-none`}
    >
      {/* Sampul Cerita */}
      <div className="relative aspect-[4/4.3] w-full rounded-[18px] overflow-hidden bg-white shadow-inner">
        <StoryIllustration
          variant={story.cover}
          title={story.judul}
          alt={story.coverAlt || story.judul}
          showCoverTitle={true}
          sizeVariant="sm"
          fit="cover"
          loading="eager"
          objectPosition={story.objectPosition || 'center center'}
        />

        {/* Badge Atas: Mahkota PREMIUM, Buatanku, & + Kuis */}
        <div className="absolute top-2 left-2 right-2 z-20 flex flex-wrap items-center justify-between gap-1 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1">
            {isPremiumStory && (
              <span className="sub-chip px-2.5 py-0.5 rounded-full bg-[#FF40E9] border-2 border-[#FFF200] text-white font-extrabold inline-flex items-center gap-1 shadow-md">
                <Crown className="w-3 h-3 text-[#FFF200]" />
                <span>PREMIUM</span>
              </span>
            )}
            {isUserStory && (
              <span className="sub-chip px-2.5 py-0.5 rounded-full bg-[#1E293B]/90 border border-white/80 text-white shadow-md">
                Buatanku
              </span>
            )}
          </div>

          {hasQuiz && (
            <span className="sub-chip px-2.5 py-0.5 rounded-full bg-[#FFF200] text-[#1E293B] border border-white font-extrabold shadow-md">
              🎯 Kuis
            </span>
          )}
        </div>

        {/* Badge progres baca jika diminta */}
        {showProgress && progress && (
          <div className="sub-chip absolute bottom-2 left-2 right-2 px-2.5 py-1 rounded-full bg-[#1E293B]/80 backdrop-blur-xs text-[#FFF200] flex items-center justify-between">
            <span>
              {progress.completed
                ? '✓ Selesai Dibaca'
                : `Halaman ${progress.lastPage}/${progress.totalPages}`}
            </span>
          </div>
        )}
      </div>

      {/* Info Bawah Kartu Cerah (Teks Putih Bersih) */}
      <div className="pt-2.5 px-1 flex items-start justify-between gap-1.5">
        <div className="min-w-0 flex-1">
          <h3 className="font-heading font-extrabold text-white text-sm sm:text-base leading-snug line-clamp-1 drop-shadow-xs group-hover:text-[#FFF200] transition-colors">
            {story.judul}
          </h3>
          <p className="sub-label text-white/95 font-bold mt-0.5 truncate drop-shadow-xs">
            {story.kategori} • {story.usia}
          </p>
        </div>

        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-label={fav ? `Hapus ${story.judul} dari Favorit` : `Tambah ${story.judul} ke Favorit`}
          className="min-w-[36px] min-h-[36px] -mr-1 -mt-0.5 rounded-full flex items-center justify-center text-white hover:bg-black/15 active:scale-90 transition-transform cursor-pointer"
        >
          <Heart
            className={`w-5 h-5 transition-transform ${
              fav ? 'fill-[#FFF200] text-[#FFF200] scale-110' : 'text-white'
            }`}
          />
        </button>
      </div>
    </Link>
  );
}
