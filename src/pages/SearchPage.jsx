import React, { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Search, XCircle, Play, Sparkles } from 'lucide-react';
import StoryIllustration from '../components/StoryIllustration';
import Navigation from '../components/Navigation';
import TextInput from '../components/TextInput';
import { useBukuna } from '../context/BukunaContext';
import { useDebounce } from '../hooks/useDebounce';
import { getAvailableCategories } from '../data/stories';

/**
 * Halaman 13: Pencarian (sesuai File 1 Hal 5 kanan & File 2 Hal 3 kanan)
 * - Bar input pencarian menggunakan komponen reusable <TextInput /> yang berada di luar bagian hasil,
 *   sehingga saat hasil pencarian difilter secara real-time, elemen input tidak pernah di-remount
 *   dan fokus ketikan tetap terjaga penuh.
 */
export default function SearchPage() {
  const navigate = useNavigate();
  const { stories } = useBukuna();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 200);

  const availableCategories = useMemo(
    () => getAvailableCategories(stories, false),
    [stories]
  );

  const searchResults = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return stories;
    return stories.filter(
      (story) =>
        story.judul.toLowerCase().includes(q) ||
        story.kategori.toLowerCase().includes(q) ||
        story.usia.toLowerCase().includes(q) ||
        story.sinopsis.toLowerCase().includes(q)
    );
  }, [stories, debouncedQuery]);

  return (
    <div className="bukuna-doodle-bg min-h-screen flex flex-col pb-24 lg:pb-12">
      {/* Bar Pencarian Atas: Berada di luar daftar hasil pencarian */}
      <header className="sticky top-0 z-30 bg-[#1574FF] border-b-2 border-white/20 shadow-md">
        <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-4 flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Kembali"
            className="w-11 h-11 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>

          {/* Kotak Input Putih Membulat menggunakan komponen reusable TextInput */}
          <div className="flex-1 min-w-0">
            <TextInput
              id="search-story-input"
              name="searchQuery"
              type="search"
              inputMode="search"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul cerita, kategori"
              rightElement={<Search className="w-5 h-5 text-[#1574FF] pointer-events-none" />}
            />
          </div>

          {/* Tombol Hapus / Reset Input */}
          <button
            type="button"
            onClick={() => (query ? setQuery('') : navigate('/beranda'))}
            aria-label={query ? 'Bersihkan kata kunci pencarian' : 'Tutup pencarian'}
            className="w-11 h-11 rounded-full flex items-center justify-center text-white hover:bg-white/20 shrink-0 transition-colors cursor-pointer"
          >
            <XCircle className="w-7 h-7 stroke-[2.2]" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[820px] mx-auto px-4 sm:px-6 pt-4 pb-8">
        {/* Pintasan Filter Cepat Kategori */}
        <div className="mb-5 flex flex-wrap gap-2">
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setQuery(query === cat ? '' : cat)}
              className={`sub-chip min-h-[38px] px-3.5 py-1.5 rounded-full transition-colors cursor-pointer shadow-sm ${
                query.toLowerCase() === cat.toLowerCase()
                  ? 'bg-[#00D614] text-white'
                  : 'bg-[#DBEAFE] text-[#1E293B] hover:bg-[#BFDBFE]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF] mb-4">
          Hasil Pencarian{' '}
          <span className="sub-label text-[#475569]">
            ({searchResults.length} cerita)
          </span>
        </h1>

        {/* Bagian Hasil Pencarian */}
        <div className="w-full">
          {searchResults.length > 0 ? (
            <div className="flex flex-col gap-3">
              {searchResults.map((story) => (
                <Link
                  key={story.id}
                  to={`/cerita/${story.id}`}
                  className="group flex items-center justify-between gap-4 p-3 sm:p-4 rounded-[22px] bg-white hover:bg-[#E0F2FE] border-2 border-[#DBEAFE] hover:border-[#1574FF] shadow-md transition-all"
                >
                  <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                    {/* Thumbnail persegi membulat */}
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-[#FF4817] p-1 shrink-0 shadow-sm">
                      <div className="w-full h-full rounded-xl overflow-hidden bg-white">
                        <StoryIllustration
                          variant={story.cover}
                          showCoverTitle={false}
                        />
                      </div>
                    </div>

                    {/* Judul & Kategori | Usia */}
                    <div className="min-w-0 text-left">
                      <h2 className="font-heading font-extrabold text-base sm:text-lg text-[#1E293B] group-hover:text-[#1574FF] truncate">
                        {story.judul}
                      </h2>
                      <p className="sub-label mt-0.5 text-[#1574FF] font-bold">
                        {story.kategori} &nbsp;|&nbsp; {story.usia}
                      </p>
                      <p className="sub-help mt-1 text-[#475569] line-clamp-1 hidden sm:block">
                        {story.sinopsis}
                      </p>
                    </div>
                  </div>

                  {/* Ikon Panah Kanan */}
                  <div className="w-10 h-10 rounded-full bg-[#FF4817] text-white group-hover:bg-[#1574FF] flex items-center justify-center shrink-0 shadow-sm transition-colors">
                    <Play className="w-5 h-5 fill-white" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            /* Empty State "Cerita tidak ditemukan" */
            <div className="mt-8 bg-white border-2 border-[#DBEAFE] rounded-[30px] p-8 sm:p-10 text-center shadow-lg">
              <Sparkles className="w-12 h-12 text-[#FF4817] mx-auto mb-3" />
              <h2 className="font-heading font-extrabold text-2xl text-[#1574FF]">
                Cerita tidak ditemukan
              </h2>
              <p className="sub-section mt-1.5 text-[#475569] max-w-md mx-auto">
                Maaf, kami tidak menemukan cerita dengan kata kunci{' '}
                <strong className="text-[#FF4817]">"{query}"</strong>. Coba gunakan kata kunci lain seperti "Kucing", "Petualangan", atau "Fantasi".
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-5 min-h-[46px] px-6 py-2.5 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-bold text-sm shadow-md cursor-pointer"
              >
                Tampilkan Semua Cerita
              </button>
            </div>
          )}
        </div>
      </main>

      <Navigation />
    </div>
  );
}
