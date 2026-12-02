import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Star, Sparkles, Volume2 } from 'lucide-react';
import Header from '../components/Header';
import Navigation from '../components/Navigation';
import StoryIllustration from '../components/StoryIllustration';
import ColorfulTitle from '../components/ColorfulTitle';
import Mascot from '../components/quiz/Mascot';
import useSpeech from '../hooks/useSpeech';
import { useBukuna } from '../context/BukunaContext';
import { STORY_QUIZZES, GENERAL_QUIZZES } from '../data/quizzes';

/**
 * Halaman Pusat Kuis Interaktif Anak (/kuis) (src/pages/QuizHubPage.jsx)
 * - Menampilkan daftar Kuis Cerita Bawaan (+ kuis cerita pengguna bila ada)
 * - Menampilkan daftar Kuis Umum Latihan Anak Usia Dini (Hewan, Warna, Bentuk, Angka 1-10)
 * - Menampilkan perolehan bintang terbaik (1-3 bintang) pada kuis yang pernah dimainkan
 */
export default function QuizHubPage() {
  const { speak } = useSpeech();
  const { stories, getBestQuizStars } = useBukuna();

  // Gabungkan kuis dari seluruh cerita di Supabase (dibuat oleh semua penulis) dengan kuis cerita bawaan
  const supabaseStoryQuizzes = (stories || [])
    .filter((s) => {
      const q = s && (s.quizzes || s.quiz);
      return q && Array.isArray(q.questions) && q.questions.length > 0;
    })
    .map((s) => {
      const q = s.quizzes || s.quiz;
      return {
        id: `kuis-${s.id}`,
        storyId: s.id,
        judul: q.judul || `Kuis ${s.judul}`,
        kategori: s.kategori || 'Cerita Bukuna',
        usia: s.usia || '4-5 Tahun',
        cover: s.cover || 'cat-magic-forest',
        icon: '📖',
        deskripsi: `Mainkan kuis seru dari cerita "${s.judul}"!`,
        isGeneral: false,
        questions: q.questions,
      };
    });

  const seenQuizStoryIds = new Set(supabaseStoryQuizzes.map((q) => q.storyId));
  const allStoryQuizzes = [
    ...supabaseStoryQuizzes,
    ...STORY_QUIZZES.filter((sq) => !seenQuizStoryIds.has(sq.storyId)),
  ];

  return (
    <div className="bukuna-doodle-bg min-h-screen flex flex-col pb-24 lg:pb-12">
      <Header />

      <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-3 pb-10">
        {/* Banner Sambutan Maskot Rodri */}
        <section className="bg-white border-2 border-[#DBEAFE] rounded-[32px] p-5 sm:p-7 mb-7 shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
          <Mascot
            mood="happy"
            size="md"
            message="Yuk bermain Kuis Gambar & Suara! Pilih permainan kesukaanmu di bawah ini ya!"
          />

          <button
            type="button"
            onClick={() =>
              speak(
                'Selamat datang di Kuis Interaktif Bukuna! Pilih kartu kuis bergambar untuk mulai bermain bersama Rodri.'
              )
            }
            className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#FFF200] hover:bg-[#FCE800] text-[#1E293B] border-2 border-[#FDE047] font-heading font-extrabold text-sm inline-flex items-center gap-2 shadow-md transition-all shrink-0 cursor-pointer"
          >
            <Volume2 className="w-5 h-5 text-[#1574FF]" />
            <span>Dengarkan Petunjuk</span>
          </button>
        </section>

        {/* Bagian 1: Kuis dari Cerita BUKUNA */}
        <section className="mb-9">
          <div className="flex items-center gap-2.5 mb-4">
            <Sparkles className="w-6 h-6 text-[#FF4817]" />
            <ColorfulTitle
              as="h1"
              text="Kuis Cerita Seru"
              className="font-heading font-extrabold text-2xl sm:text-3xl text-[#1574FF]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {allStoryQuizzes.map((quiz) => {
              const bestStars = getBestQuizStars ? getBestQuizStars(quiz.storyId) : 0;

              return (
                <div
                  key={quiz.id}
                  className="bg-white border-2 border-[#DBEAFE] rounded-[28px] overflow-hidden shadow-lg flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[4/3.3] w-full bg-[#E0F2FE] overflow-hidden">
                      <StoryIllustration
                        variant={quiz.cover}
                        title={quiz.judul}
                        alt={quiz.coverAlt || quiz.judul}
                        showCoverTitle={false}
                        sizeVariant="sm"
                        fit="cover"
                        loading="eager"
                        className="w-full h-full"
                      />

                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="sub-chip px-3 py-1 rounded-full bg-white/95 text-[#1574FF] border border-[#DBEAFE] shadow-sm">
                          {quiz.icon} {quiz.questions.length} Soal
                        </span>

                        {bestStars > 0 && (
                          <span
                            aria-label={`Rekor terbaik: ${bestStars} bintang`}
                            className="sub-chip px-3 py-1 rounded-full bg-[#FFF200] text-[#1E293B] border border-[#FDE047] shadow-md inline-flex items-center gap-1"
                          >
                            {Array.from({ length: bestStars }, (_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-[#FF4817] text-[#FF4817]" />
                            ))}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-4 sm:p-5">
                      <span className="sub-label text-[#1574FF] font-bold uppercase tracking-wider">
                        {quiz.kategori} • {quiz.usia}
                      </span>
                      <h2 className="mt-1 font-heading font-extrabold text-xl text-[#1E293B] leading-snug">
                        {quiz.judul}
                      </h2>
                      <p className="sub-section mt-1.5 text-[#475569] line-clamp-2">
                        {quiz.deskripsi}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 pt-0">
                    <Link
                      to={`/kuis/${quiz.storyId}`}
                      className="w-full min-h-[52px] py-3 px-6 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-base sm:text-lg shadow-lg flex items-center justify-center gap-2 transition-all"
                    >
                      <Play className="w-5 h-5 fill-white" />
                      <span>Main Kuis</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bagian 2: Kuis Umum Latihan Anak Usia Dini */}
        <section className="bg-[#E0F2FE] rounded-[34px] p-5 sm:p-7 shadow-lg border-2 border-[#93C5FD]">
          <div className="mb-5 text-center sm:text-left">
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#1574FF]">
              🎯 Latihan Pintar Anak Usia Dini
            </h2>
            <p className="sub-section text-[#334155] mt-0.5">
              Mengenal hewan, warna, bentuk, dan berhitung angka 1–10 dengan suara &amp; gambar besar
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {GENERAL_QUIZZES.map((gQuiz) => {
              const bestStars = getBestQuizStars ? getBestQuizStars(gQuiz.storyId) : 0;

              return (
                <div
                  key={gQuiz.id}
                  className="bg-white border-2 border-[#DBEAFE] rounded-[26px] p-4 sm:p-5 flex flex-col justify-between shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="w-14 h-14 rounded-2xl bg-[#FFF200] text-3xl flex items-center justify-center shadow-sm">
                        {gQuiz.icon}
                      </span>

                      {bestStars > 0 && (
                        <span className="sub-chip px-2.5 py-1 rounded-full bg-[#FFF200] text-[#1E293B] border border-[#FDE047] inline-flex items-center gap-0.5">
                          {Array.from({ length: bestStars }, (_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-[#FF4817] text-[#FF4817]" />
                          ))}
                        </span>
                      )}
                    </div>

                    <span className="sub-label text-[#FF4817] font-bold uppercase tracking-wider">
                      {gQuiz.kategori}
                    </span>
                    <h3 className="mt-1 font-heading font-extrabold text-lg text-[#1E293B] leading-snug">
                      {gQuiz.judul}
                    </h3>
                    <p className="sub-label mt-1.5 text-[#475569]">
                      {gQuiz.deskripsi}
                    </p>
                  </div>

                  <Link
                    to={`/kuis/${gQuiz.storyId}`}
                    className="mt-4 w-full min-h-[48px] py-2.5 px-4 rounded-full bg-[#00D614] hover:bg-[#00BA12] text-white font-heading font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 transition-all"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Main Sekarang</span>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Navigation />
    </div>
  );
}

