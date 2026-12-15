import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  BookmarkCheck,
  RotateCcw,
  Sparkles,
  Plus,
  Edit3,
  ShieldCheck,
  User,
  Clock,
  Award,
  CheckCircle2,
  Info,
  X,
  Trash2,
  FolderPlus,
  FolderHeart,
} from 'lucide-react';
import Header from '../components/Header';
import Navigation from '../components/Navigation';
import StoryCard from '../components/StoryCard';
import ColorfulTitle from '../components/ColorfulTitle';
import { useBukuna } from '../context/BukunaContext';
import { getAvailableCategories, AGE_GROUPS } from '../data/stories';

const POLICY_STORAGE_KEY = 'bukuna_reading_policy_agreed_v1';

const READING_POLICIES = [
  {
    code: 'a',
    title: 'Pendampingan Orang Tua & Guru',
    desc: 'Wajib ada pendampingan orang tua atau guru selama sesi membaca agar terjadi interaksi tanya-jawab hangat yang membantu anak memahami pesan moral cerita.',
    icon: User,
  },
  {
    code: 'b',
    title: 'Batasan Waktu Layar (Screen Time) Sehat',
    desc: 'Anjuran durasi layar untuk anak usia dini adalah maksimal 15–30 menit per sesi membaca dengan jarak pandang mata yang aman dan pencahayaan ruangan cukup.',
    icon: Clock,
  },
  {
    code: 'c',
    title: 'Kategori Kesesuaian Usia Pembaca',
    desc: 'Pilih buku cerita sesuai label kelompok usia (4–5 Tahun untuk kosakata dasar & gambar sederhana; 5–6 Tahun untuk alur imajinatif & sosial-emosional).',
    icon: Sparkles,
  },
  {
    code: 'd',
    title: 'Aturan Hak Cipta & Penggunaan Non-Komersial',
    desc: 'Seluruh koleksi cerita, ilustrasi, dan kuis di BUKUNA dilindungi hak cipta serta ditujukan khusus untuk edukasi keluarga/sekolah (non-komersial).',
    icon: Award,
  },
];

/**
 * Halaman 6: Koleksi / Daftar Cerita (sesuai File 1 Halaman 3 tengah)
 * - Menampilkan Banner & Panel Interaktif "Aturan & Panduan Membaca (Policy)" yang terlihat jelas
 *   dan dapat disetujui oleh orang tua/guru sebelum anak membaca.
 * - Menampilkan "Semua Cerita" dengan panel filter Kategori & Kategori Usia (4-5 Tahun, 5-6 Tahun)
 *   seperti pada wireframe File 1, ditambah tab untuk melihat Koleksi Tersimpan dan tombol "+ Buat Cerita".
 */
export default function CollectionPage() {
  const navigate = useNavigate();
  const {
    user,
    stories,
    myStories,
    collections,
    userCollections = [],
    createCollection,
    deleteCollection,
    addStoryToCollection,
    removeStoryFromCollection,
    isInCollection,
    showToast,
    requireAuth,
  } = useBukuna();
  const [activeTab, setActiveTab] = useState('semua'); // 'semua' | 'koleksi'
  const [selectedCategory, setSelectedCategory] = useState('Semua Cerita');
  const [selectedAge, setSelectedAge] = useState('Semua');
  const [selectedCollectionId, setSelectedCollectionId] = useState('ALL');
  const [showCreateColForm, setShowCreateColForm] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [isCreatingCol, setIsCreatingCol] = useState(false);
  const [selectedStoryToAdd, setSelectedStoryToAdd] = useState('');

  // State Persetujuan & Tampilan Detail Aturan Membaca (Policy)
  const [policyAgreed, setPolicyAgreed] = useState(() => {
    try {
      return localStorage.getItem(POLICY_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [showPolicyDetail, setShowPolicyDetail] = useState(() => {
    try {
      return localStorage.getItem(POLICY_STORAGE_KEY) !== 'true';
    } catch {
      return true;
    }
  });

  const availableCategories = useMemo(
    () => getAvailableCategories(stories, true),
    [stories]
  );

  useEffect(() => {
    if (!availableCategories.includes(selectedCategory)) {
      setSelectedCategory('Semua Cerita');
    }
  }, [availableCategories, selectedCategory]);

  useEffect(() => {
    if (
      selectedCollectionId !== 'ALL' &&
      !userCollections.some((c) => c.id === selectedCollectionId)
    ) {
      setSelectedCollectionId(
        userCollections.length > 0 ? userCollections[0].id : 'ALL'
      );
    }
  }, [userCollections, selectedCollectionId]);

  const activeCollectionObj = useMemo(
    () => userCollections.find((c) => c.id === selectedCollectionId) || null,
    [userCollections, selectedCollectionId]
  );

  const sourceStories = useMemo(() => {
    if (activeTab === 'koleksi') {
      if (selectedCollectionId !== 'ALL' && activeCollectionObj) {
        return stories.filter((s) =>
          isInCollection
            ? isInCollection(s.id, activeCollectionObj.id)
            : (activeCollectionObj.storyIds || []).includes(s.id)
        );
      }
      return stories.filter((s) =>
        isInCollection ? isInCollection(s.id) : collections.includes(s.id)
      );
    }
    return stories;
  }, [
    stories,
    collections,
    activeTab,
    selectedCollectionId,
    activeCollectionObj,
    isInCollection,
  ]);

  const filteredStories = useMemo(() => {
    return sourceStories.filter((story) => {
      const matchCategory =
        selectedCategory === 'Semua Cerita' || story.kategori === selectedCategory;
      const matchAge =
        selectedAge === 'Semua' ||
        story.kelompokUsia === selectedAge ||
        (story.usia && story.usia.startsWith(selectedAge));
      return matchCategory && matchAge;
    });
  }, [sourceStories, selectedCategory, selectedAge]);

  const handleReset = () => {
    setSelectedCategory('Semua Cerita');
    setSelectedAge('Semua');
  };

  const handleCreateStory = () => {
    if (!user && requireAuth && !requireAuth('fitur Buat Cerita Sendiri')) {
      return;
    }
    try {
      sessionStorage.removeItem('bukuna_working_draft_id_v1');
    } catch {
      // Abaikan
    }
    navigate('/cerita/buat');
  };

  const handleAgreePolicy = () => {
    setPolicyAgreed(true);
    setShowPolicyDetail(false);
    try {
      localStorage.setItem(POLICY_STORAGE_KEY, 'true');
    } catch {
      // Abaikan
    }
    if (showToast) {
      showToast('Terima kasih telah menyetujui Aturan & Panduan Membaca BUKUNA!');
    }
  };

  const handleCreateNewCollection = async (e) => {
    e.preventDefault();
    const trimmedName = newColName.trim();
    if (!trimmedName) {
      if (showToast) showToast('Nama koleksi wajib diisi ya!');
      return;
    }
    setIsCreatingCol(true);
    try {
      const created = await createCollection({
        name: trimmedName,
        description: newColDesc.trim(),
      });
      setNewColName('');
      setNewColDesc('');
      setShowCreateColForm(false);
      if (created && created.id) {
        setSelectedCollectionId(created.id);
        setActiveTab('koleksi');
      }
    } catch (err) {
      if (showToast) {
        showToast((err && err.message) || 'Gagal membuat koleksi baru.');
      }
    } finally {
      setIsCreatingCol(false);
    }
  };

  const handleDeleteCollectionClick = async (col) => {
    if (!col || !col.id) return;
    await deleteCollection(col.id);
    if (selectedCollectionId === col.id) {
      setSelectedCollectionId('ALL');
    }
  };

  const handleAddStoryToSelectedCollection = async () => {
    if (!selectedStoryToAdd) return;
    const targetColId =
      selectedCollectionId !== 'ALL'
        ? selectedCollectionId
        : userCollections[0]?.id || null;
    await addStoryToCollection(targetColId, selectedStoryToAdd);
    setSelectedStoryToAdd('');
  };

  return (
    <div className="bukuna-doodle-bg min-h-screen flex flex-col pb-24 lg:pb-12">
      <Header />

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 pb-8">
        {/* Header Judul, Tombol Aturan Membaca (Policy), + Buat Cerita, & Tab Semua vs Koleksi */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-5">
          <div>
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#1574FF]">
              {activeTab === 'semua' ? 'Semua Cerita' : 'Koleksi Tersimpan Saya'}
            </h1>
            <p className="sub-section text-[#475569]">
              {activeTab === 'semua'
                ? 'Jelajahi seluruh cerita anak berdasarkan tema dan kelompok usia'
                : `Daftar cerita yang kamu simpan ke Koleksi (${collections.length} cerita)`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowPolicyDetail((prev) => !prev)}
              aria-expanded={showPolicyDetail}
              className={`min-h-[44px] px-4 py-2 rounded-full font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer border-2 ${
                policyAgreed
                  ? 'bg-[#DCFCE7] border-[#00D614] text-[#15803D] hover:bg-[#BBF7D0]'
                  : 'bg-[#FFF200] border-[#FF4817] text-[#1E293B] hover:bg-[#FEF08A]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Aturan &amp; Panduan Membaca (Policy)</span>
            </button>

            <button
              type="button"
              onClick={handleCreateStory}
              className="min-h-[44px] px-4 py-2 rounded-full bg-[#FF4817] hover:bg-[#E0390B] text-white font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Cerita</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!user && requireAuth && !requireAuth('Cerita Saya')) return;
                navigate('/cerita-saya');
              }}
              className="min-h-[44px] px-4 py-2 rounded-full bg-[#93C5FD] hover:bg-[#60A5FA] text-[#1E293B] font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Cerita Saya ({myStories.length})</span>
            </button>

            <div className="inline-flex rounded-full bg-white p-1 border-2 border-[#DBEAFE] shadow-sm gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('semua')}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'semua'
                    ? 'bg-[#FB923C] text-white shadow-sm'
                    : 'bg-[#E2E8F0] text-[#1E293B] hover:bg-slate-300'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Semua ({stories.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!user && requireAuth && !requireAuth('Koleksi Cerita')) {
                    return;
                  }
                  setActiveTab('koleksi');
                }}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'koleksi'
                    ? 'bg-[#FB923C] text-white shadow-sm'
                    : 'bg-[#E2E8F0] text-[#1E293B] hover:bg-slate-300'
                }`}
              >
                <BookmarkCheck className="w-4 h-4" />
                <span>Koleksi ({collections.length})</span>
              </button>
            </div>
          </div>
        </div>

        {/* BANNER & PANEL ATURAN / POLICY DI MENU KOLEKSI */}
        <section
          aria-labelledby="aturan-membaca-heading"
          className="mb-6 bg-white border-2 border-[#DBEAFE] rounded-[30px] p-4 sm:p-6 shadow-xl text-[#1E293B]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#1574FF] text-white flex items-center justify-center shrink-0 shadow-md">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="aturan-membaca-heading"
                    className="font-heading font-extrabold text-lg sm:text-xl text-[#1574FF]"
                  >
                    Aturan &amp; Panduan Membaca (Policy)
                  </h2>
                  <span
                    className={`sub-chip px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                      policyAgreed
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#FF4817] text-white'
                    }`}
                  >
                    {policyAgreed ? '✓ Sudah Disetujui Pendamping' : 'Wajib Dibaca Pendamping'}
                  </span>
                </div>
                <p className="sub-help text-[#475569] mt-0.5">
                  Panduan penggunaan koleksi cerita BUKUNA bagi orang tua dan guru sebelum mendampingi anak membaca.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              <button
                type="button"
                onClick={() => setShowPolicyDetail((prev) => !prev)}
                className="min-h-[40px] px-4 py-1.5 rounded-full bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#1574FF] font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                {showPolicyDetail ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>Tutup Rincian</span>
                  </>
                ) : (
                  <>
                    <Info className="w-4 h-4" />
                    <span>Baca 4 Aturan Lengkap</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 4 Poin Aturan Membaca (a, b, c, d) */}
          {showPolicyDetail && (
            <div className="mt-5 pt-4 border-t border-slate-200 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                {READING_POLICIES.map((item) => {
                  const PolicyIcon = item.icon;
                  return (
                    <div
                      key={item.code}
                      className="bg-[#F8FAFC] border-2 border-[#DBEAFE] rounded-2xl p-4 flex items-start gap-3.5 shadow-sm"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#1574FF] text-white font-heading font-extrabold flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                        <PolicyIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-heading font-extrabold text-sm sm:text-base text-[#1E293B]">
                          ({item.code.toUpperCase()}) {item.title}
                        </h3>
                        <p className="sub-help mt-1 text-[#475569]">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bar Konfirmasi / Persetujuan Orang Tua & Guru */}
              <div className="bg-[#DCFCE7] text-[#1E293B] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-2 border-[#00D614]">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0" />
                  <p className="sub-help font-bold text-[#1E293B]">
                    Sebagai orang tua/guru, saya telah membaca dan menyetujui aturan pendampingan, batas waktu layar, kesesuaian usia, serta hak cipta non-komersial di atas.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAgreePolicy}
                  className="min-h-[44px] px-5 py-2 rounded-full bg-[#FF4817] hover:bg-[#E0390B] text-white font-heading font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-md shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{policyAgreed ? 'Sudah Disetujui ✓' : 'Saya Mengerti & Setuju'}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Tata Letak: Sidebar Kategori + Kategori Usia di kiri, Grid Cerita di kanan */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Panel Filter Kategori & Usia (Kontainer Putih Membulat) */}
          <aside className="md:col-span-4 lg:col-span-3 bg-white border-2 border-[#DBEAFE] rounded-3xl p-4 sm:p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-heading font-extrabold text-lg text-[#1574FF]">Kategori Tema</h2>
              {(selectedCategory !== 'Semua Cerita' || selectedAge !== 'Semua') && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-extrabold text-[#FF4817] hover:underline flex items-center gap-1 cursor-pointer min-h-[36px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {availableCategories.map((category) => {
                const isSelected = selectedCategory === category;
                return (
                  <div key={category} className="rounded-2xl overflow-hidden transition-all">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`w-full min-h-[46px] px-4 py-2.5 text-left font-heading font-bold text-sm sm:text-base flex items-center justify-between transition-colors cursor-pointer rounded-2xl ${
                        isSelected
                          ? 'bg-[#00D614] text-white shadow-md'
                          : 'bg-[#DBEAFE] text-[#1E293B] hover:bg-[#BFDBFE]'
                      }`}
                    >
                      <span>{category}</span>
                      <span
                        className={`sub-chip px-2 py-0.5 rounded-full font-extrabold ${
                          isSelected ? 'bg-white/25 text-white' : 'bg-white text-[#1574FF]'
                        }`}
                      >
                        {category === 'Semua Cerita'
                          ? sourceStories.length
                          : sourceStories.filter((s) => s.kategori === category).length}
                      </span>
                    </button>

                    {/* Sub-panel Kategori Usia di dalam kategori aktif */}
                    {isSelected && (
                      <div className="mt-1.5 bg-[#F8FAFC] rounded-2xl p-3 border border-[#DBEAFE]">
                        <p className="sub-label uppercase tracking-wider text-[#1574FF] font-extrabold mb-2">
                          Kategori Usia
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {AGE_GROUPS.map((age) => {
                            const activeAge = selectedAge === age.id;
                            return (
                              <button
                                key={age.id}
                                type="button"
                                onClick={() => setSelectedAge(age.id)}
                                className={`sub-chip min-h-[38px] px-3 py-1 rounded-full font-extrabold transition-colors cursor-pointer ${
                                  activeAge
                                    ? 'bg-[#FF4817] text-white shadow-sm'
                                    : 'bg-[#DBEAFE] text-[#1E293B] hover:bg-[#BFDBFE]'
                                }`}
                              >
                                {age.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Grid Kartu Cerita & Panel Kelola Koleksi (public.collections & public.collection_items) */}
          <section className="md:col-span-8 lg:col-span-9 space-y-5">
            {activeTab === 'koleksi' && (
              <div className="bg-white border-2 border-[#DBEAFE] rounded-3xl p-4 sm:p-6 shadow-xl space-y-4 text-[#1E293B]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <FolderHeart className="w-5 h-5 text-[#FF4817]" />
                      <h2 className="font-heading font-extrabold text-lg sm:text-xl text-[#1574FF]">
                        Daftar Koleksi Ceritaku ({userCollections.length})
                      </h2>
                    </div>
                    <p className="sub-help text-[#475569] mt-0.5">
                      Buat kelompok koleksi bacaan baru atau kelola daftar cerita di dalam tiap koleksi.
                    </p>
                  </div>

                  {user ? (
                    <button
                      type="button"
                      onClick={() => setShowCreateColForm((prev) => !prev)}
                      className="min-h-[42px] px-4 py-2 rounded-full bg-[#FF4817] hover:bg-[#E0390B] text-white font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-md transition-all cursor-pointer self-start sm:self-center"
                    >
                      <FolderPlus className="w-4 h-4" />
                      <span>
                        {showCreateColForm ? 'Tutup Form' : '+ Buat Koleksi Baru'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate('/masuk')}
                      className="min-h-[42px] px-4 py-2 rounded-full bg-[#FFF200] text-[#1E293B] border-2 border-[#FF4817] font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-md cursor-pointer self-start sm:self-center"
                    >
                      <span>Masuk untuk Kelola Koleksi</span>
                    </button>
                  )}
                </div>

                {/* Form Buat Koleksi Baru (public.collections: name, description) */}
                {showCreateColForm && user && (
                  <form
                    onSubmit={handleCreateNewCollection}
                    className="bg-[#F8FAFC] border-2 border-[#DBEAFE] rounded-2xl p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="new-collection-name"
                          className="block text-xs font-extrabold text-[#1E293B] mb-1"
                        >
                          Nama Koleksi *
                        </label>
                        <input
                          id="new-collection-name"
                          type="text"
                          value={newColName}
                          onChange={(e) => setNewColName(e.target.value)}
                          placeholder="Contoh: Bacaan Sebelum Tidur"
                          maxLength={60}
                          required
                          className="w-full min-h-[42px] rounded-xl bg-white border-2 border-slate-200 px-3.5 py-2 text-sm font-bold text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:border-[#1574FF]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="new-collection-desc"
                          className="block text-xs font-extrabold text-[#1E293B] mb-1"
                        >
                          Deskripsi Singkat
                        </label>
                        <input
                          id="new-collection-desc"
                          type="text"
                          value={newColDesc}
                          onChange={(e) => setNewColDesc(e.target.value)}
                          placeholder="Contoh: Cerita favorit anak setiap malam"
                          maxLength={140}
                          className="w-full min-h-[42px] rounded-xl bg-white border-2 border-slate-200 px-3.5 py-2 text-sm font-bold text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:border-[#1574FF]"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCreateColForm(false)}
                        className="min-h-[38px] px-4 py-1.5 rounded-full bg-slate-200 text-[#1E293B] text-xs font-bold cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isCreatingCol}
                        className="min-h-[38px] px-5 py-1.5 rounded-full bg-[#00D614] hover:bg-[#00B811] text-white font-heading font-extrabold text-xs sm:text-sm shadow-md cursor-pointer"
                      >
                        {isCreatingCol ? 'Menyimpan...' : 'Simpan Koleksi'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Pil Pilihan Koleksi User */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCollectionId('ALL')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-heading font-extrabold transition-all cursor-pointer border-2 ${
                      selectedCollectionId === 'ALL'
                        ? 'bg-[#FFF200] border-[#FF4817] text-[#1E293B] shadow-sm'
                        : 'bg-[#DBEAFE] border-transparent text-[#1E293B] hover:bg-[#BFDBFE]'
                    }`}
                  >
                    Semua Koleksi ({collections.length})
                  </button>

                  {userCollections.map((col) => {
                    const activeCol = selectedCollectionId === col.id;
                    const count = Array.isArray(col.storyIds)
                      ? col.storyIds.length
                      : 0;
                    return (
                      <div
                        key={col.id}
                        className={`inline-flex items-center rounded-full border-2 transition-all ${
                          activeCol
                            ? 'bg-[#1574FF] border-[#FFF200] text-white shadow-sm'
                            : 'bg-[#DBEAFE] border-transparent text-[#1E293B]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedCollectionId(col.id)}
                          className="min-h-[38px] pl-3.5 pr-2.5 py-1.5 text-xs sm:text-sm font-heading font-extrabold cursor-pointer"
                        >
                          {col.name} ({count})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCollectionClick(col)}
                          title={`Hapus koleksi ${col.name}`}
                          aria-label={`Hapus koleksi ${col.name}`}
                          className={`mr-1.5 w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                            activeCol
                              ? 'hover:bg-white/20 text-white'
                              : 'hover:bg-red-100 text-red-600'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Detail Koleksi Terpilih & Tambah Cerita Cepat ke Koleksi */}
                {user && (
                  <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs sm:text-sm text-[#475569]">
                      {activeCollectionObj ? (
                        <div>
                          <span className="font-extrabold text-[#1574FF]">
                            {activeCollectionObj.name}
                          </span>
                          {activeCollectionObj.description && (
                            <span className="text-[#475569]">
                              {' '}
                              — {activeCollectionObj.description}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span>
                          Menampilkan seluruh cerita dari semua koleksi milikmu.
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Pilih cerita untuk ditambahkan ke koleksi"
                        value={selectedStoryToAdd}
                        onChange={(e) => setSelectedStoryToAdd(e.target.value)}
                        className="min-h-[38px] max-w-[230px] rounded-full bg-[#F8FAFC] border-2 border-[#DBEAFE] px-3 py-1.5 text-xs font-bold text-[#1E293B] focus:outline-none focus:border-[#1574FF]"
                      >
                        <option value="">+ Pilih cerita ke koleksi...</option>
                        {stories.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.judul}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={handleAddStoryToSelectedCollection}
                        disabled={!selectedStoryToAdd}
                        className={`min-h-[38px] px-4 py-1.5 rounded-full font-heading font-extrabold text-xs transition-all ${
                          selectedStoryToAdd
                            ? 'bg-[#FF4817] hover:bg-[#E0390B] text-white shadow-sm cursor-pointer'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        Tambah
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {filteredStories.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {filteredStories.map((story, idx) => (
                  <div key={story.id} className="relative group/colitem">
                    <StoryCard story={story} showProgress={true} colorIndex={idx} />
                    {activeTab === 'koleksi' && (
                      <button
                        type="button"
                        onClick={() =>
                          removeStoryFromCollection(
                            selectedCollectionId !== 'ALL'
                              ? selectedCollectionId
                              : null,
                            story.id
                          )
                        }
                        title="Hapus cerita ini dari koleksi"
                        className="mt-2 w-full min-h-[36px] px-3 py-1.5 rounded-full bg-white hover:bg-red-50 border-2 border-red-300 text-red-600 font-heading font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus dari Koleksi</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white border-2 border-[#DBEAFE] rounded-3xl p-8 text-center shadow-lg">
                <Sparkles className="w-12 h-12 text-[#FF4817] mx-auto mb-3" />
                <h3 className="font-heading text-xl font-bold text-[#1574FF]">
                  {activeTab === 'koleksi'
                    ? 'Koleksi Ini Masih Kosong'
                    : 'Belum ada cerita untuk pilihan ini'}
                </h3>
                <p className="sub-section mt-1.5 text-[#475569] max-w-md mx-auto">
                  {activeTab === 'koleksi'
                    ? 'Kamu bisa memilih cerita dari menu dropdown "+ Pilih cerita ke koleksi..." di atas atau menekan tombol "+ Koleksi" pada halaman Detail Cerita.'
                    : 'Coba pilih kategori tema atau rentang usia lain untuk melihat cerita seru lainnya.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    handleReset();
                    setActiveTab('semua');
                  }}
                  className="mt-5 min-h-[46px] px-6 py-2.5 rounded-full bg-[#FF4817] hover:bg-[#E0390B] text-white font-bold text-sm cursor-pointer shadow-md"
                >
                  Lihat Semua Cerita
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      <Navigation />
    </div>
  );
}
