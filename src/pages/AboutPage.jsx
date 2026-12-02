import React from 'react';
import { Link } from 'react-router-dom';
import { Award, Smartphone, ShieldCheck, BookOpen } from 'lucide-react';
import Header from '../components/Header';
import Logo from '../components/Logo';
import Navigation from '../components/Navigation';
import HeroIllustration from '../components/HeroIllustration';
import ColorfulTitle from '../components/ColorfulTitle';

/**
 * Halaman 12: Tentang Kami (sesuai File 1 Halaman 5 tengah)
 * - Logo bukuna di atas
 * - Banner ilustrasi
 * - Judul "Tentang Bukuna"
 * - Deskripsi resmi sesuai spesifikasi
 * - 3 Kartu Nilai Utama:
 *   1. "Cerita Berkualitas" (Dipilih dengan hati untuk anak-anak)
 *   2. "Mudah Diakses" (Bisa dibaca kapan saja dan dimana saja)
 *   3. "Aman Untuk Anak" (Konten sesuai usia dan ramah anak)
 */
export default function AboutPage() {
  const valueCards = [
    {
      title: 'Cerita Berkualitas',
      desc: 'Dipilih dengan hati untuk anak-anak',
      icon: Award,
      bg: 'bg-[#DCFCE7] border-[#00D614]',
      iconBg: 'bg-[#00D614] text-white',
    },
    {
      title: 'Mudah Diakses',
      desc: 'Bisa dibaca kapan saja dan dimana saja',
      icon: Smartphone,
      bg: 'bg-[#DBEAFE] border-[#1574FF]',
      iconBg: 'bg-[#1574FF] text-white',
    },
    {
      title: 'Aman Untuk Anak',
      desc: 'Konten sesuai usia dan ramah anak',
      icon: ShieldCheck,
      bg: 'bg-[#FFEDD5] border-[#FF4817]',
      iconBg: 'bg-[#FF4817] text-white',
    },
  ];

  return (
    <div className="bukuna-doodle-bg min-h-screen flex flex-col pb-24 lg:pb-12">
      <Header />

      <main className="flex-1 w-full max-w-[960px] mx-auto px-4 sm:px-6 pt-5 pb-10">
        {/* Banner Utama Biru #1574FF Memudar Lembut sesuai Referensi */}
        <div className="w-full rounded-[34px] bg-[#1574FF] border-4 border-white p-5 sm:p-8 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden">
          <div className="max-w-md text-center sm:text-left flex flex-col items-center sm:items-start">
            <Logo size="md" className="mb-3" />
            <span className="sub-chip inline-block px-4 py-1 rounded-full bg-[#FF4817] text-white font-extrabold uppercase tracking-wider mb-3 shadow-sm">
              SAHABAT GURU TK, SD &amp; KELUARGA
            </span>
            <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-white leading-tight drop-shadow-xs">
              Tentang Bukuna
            </h1>
            <p className="sub-body mt-3 text-white/95">
              Bukuna adalah platform buku cerita anak digital yang hadir untuk menemani tumbuh kembang si kecil dengan cerita-cerita penuh makna, imajinasi, dan nilai positif.
            </p>
          </div>

          <div className="w-56 sm:w-64 shrink-0">
            <HeroIllustration />
          </div>
        </div>

        {/* 3 Kartu Keunggulan Sejajar (Cerita Berkualitas, Mudah Diakses, Aman Untuk Anak) */}
        <section aria-label="Keunggulan Bukuna" className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          {valueCards.map(({ title, desc, icon: Icon, bg, iconBg }) => (
            <div
              key={title}
              className={`${bg} rounded-[26px] p-5 sm:p-6 shadow-lg border-2 flex flex-col items-center text-center transition-transform hover:-translate-y-1`}
            >
              <div
                className={`w-20 h-20 rounded-[20px] ${iconBg} flex items-center justify-center mb-3.5 shadow-md`}
              >
                <Icon className="w-10 h-10 stroke-[2.3]" />
              </div>

              <h2 className="font-heading font-extrabold text-lg sm:text-xl text-[#1E293B] leading-snug">
                {title}
              </h2>
              <p className="sub-label mt-1.5 text-[#334155]">
                {desc}
              </p>
            </div>
          ))}
        </section>

        {/* Banner Ajakan "Siap Membacakan Cerita Hari Ini?" dengan Tombol Kuning #FFF200 */}
        <section className="mt-8 bg-[#1574FF] border-4 border-white rounded-[30px] p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="font-heading font-extrabold text-2xl text-white">
              Siap Membacakan Cerita Hari Ini?
            </h2>
            <p className="sub-section text-white/90 mt-1">
              Pilih cerita berdasarkan kategori tema pembelajaran dan usia anak dengan mudah.
            </p>
          </div>
          <Link
            to="/beranda"
            className="min-h-[50px] px-7 py-3 rounded-full bg-[#FFF200] hover:bg-[#FEF08A] text-[#1E293B] font-heading font-extrabold text-sm sm:text-base inline-flex items-center gap-2 shrink-0 shadow-lg border-2 border-white transition-transform hover:scale-[1.02]"
          >
            <BookOpen className="w-5 h-5" />
            <span>Mulai Jelajahi Cerita</span>
          </Link>
        </section>
      </main>

      <Navigation />
    </div>
  );
}

