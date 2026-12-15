import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, BookOpen, LogIn, UserPlus } from 'lucide-react';
import Header from '../components/Header';
import Navigation from '../components/Navigation';
import StoryCard from '../components/StoryCard';
import ColorfulTitle from '../components/ColorfulTitle';
import { useBukuna } from '../context/BukunaContext';

/**
 * Halaman 7: Favorit ("Cerita Favorit")
 * - Jika pengunjung dalam Mode Tamu (!user), tampilkan ajakan ramah untuk Masuk / Daftar.
 * - Jika sudah login, tampilkan grid kartu cerita favorit pengguna.
 */
export default function FavoritesPage() {
  const { user, stories, favorites, isFavorite } = useBukuna();

  const favoriteStories = user
    ? stories.filter((story) =>
        isFavorite
          ? isFavorite(story.id)
          : favorites.includes(story.id) ||
            Boolean(story.slug && favorites.includes(story.slug))
      )
    : [];

  return (
    <div className="bukuna-doodle-bg min-h-screen flex flex-col pb-24 lg:pb-12">
      <Header />

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 pb-8">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <ColorfulTitle
              as="h1"
              text="Cerita Favorit"
              className="font-heading font-extrabold text-2xl sm:text-3xl text-[#1574FF]"
            />
            <p className="sub-section text-[#475569] mt-0.5">
              {!user
                ? 'Masuk ke akun Bukuna untuk menyimpan daftar cerita kesukaan si kecil'
                : favoriteStories.length > 0
                ? `${favoriteStories.length} cerita pilihan yang paling kamu sukai`
                : 'Simpan cerita kesukaanmu agar mudah dibaca kembali'}
            </p>
          </div>
        </div>

        {!user ? (
          <div className="mt-6 bg-white border-2 border-[#DBEAFE] rounded-[32px] p-8 sm:p-11 text-center max-w-lg mx-auto shadow-lg">
            <div className="w-20 h-20 rounded-full bg-[#FDF2F8] border-2 border-[#FF40E9] flex items-center justify-center mx-auto mb-4">
              <Heart className="w-10 h-10 text-[#FF40E9] fill-[#FF40E9]" />
            </div>
            <h2 className="font-heading text-2xl font-extrabold text-[#1574FF]">
              Simpan Cerita Favoritmu!
            </h2>
            <p className="sub-section mt-2 text-[#475569]">
              Kamu sedang menjelajah dalam <strong>Mode Tamu</strong>. Yuk masuk atau buat akun gratis dalam hitungan detik agar cerita kesukaan anak tersimpan rapi!
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/masuk"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-bold text-sm sm:text-base shadow-lg transition-all"
              >
                <LogIn className="w-5 h-5" />
                <span>Masuk Akun</span>
              </Link>
              <Link
                to="/daftar"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-[#1574FF] hover:bg-[#0D5FD9] text-white font-heading font-bold text-sm sm:text-base shadow-lg transition-all"
              >
                <UserPlus className="w-5 h-5" />
                <span>Daftar Gratis</span>
              </Link>
            </div>
          </div>
        ) : favoriteStories.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {favoriteStories.map((story, idx) => (
              <StoryCard
                key={story.id}
                story={story}
                colorIndex={idx}
                showProgress={true}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 bg-white border-2 border-[#DBEAFE] rounded-[32px] p-8 sm:p-12 text-center max-w-lg mx-auto shadow-lg">
            <div className="w-20 h-20 rounded-full bg-[#FDF2F8] border-2 border-[#FF40E9] flex items-center justify-center mx-auto mb-4">
              <Heart className="w-10 h-10 text-[#FF40E9] fill-[#FF40E9]" />
            </div>
            <h2 className="font-heading text-2xl font-extrabold text-[#1574FF]">
              Belum Ada Cerita Favorit
            </h2>
            <p className="sub-section mt-2 text-[#475569]">
              Ketuk ikon hati pada kartu cerita atau di halaman detail cerita untuk menambahkan buku cerita kesukaanmu ke sini!
            </p>
            <Link
              to="/beranda"
              className="mt-6 inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-bold text-base shadow-lg transition-all"
            >
              <BookOpen className="w-5 h-5" />
              <span>Jelajahi Pilihan Cerita</span>
            </Link>
          </div>
        )}
      </main>

      <Navigation />
    </div>
  );
}
