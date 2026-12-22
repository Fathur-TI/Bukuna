import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Heart,
  List,
  Clock,
  LogOut,
  LogIn,
  ChevronRight,
  BookOpen,
  CheckCircle2,
  Play,
  Plus,
  Edit3,
  Star,
  Sparkles,
  ShieldCheck,
  Crown,
} from 'lucide-react';
import Header from '../components/Header';
import Navigation from '../components/Navigation';
import CatAvatar from '../components/CatAvatar';
import StoryIllustration from '../components/StoryIllustration';
import { useBukuna } from '../context/BukunaContext';

function formatQuizDate(isoStr) {
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return 'Baru saja';
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Baru saja';
  }
}

/**
 * Halaman 8: Akun / Profil Pengguna (sesuai File 1 Hal 3 kanan & File 2 Hal 2 tengah)
 * - Avatar ilustrasi kucing lucu di lingkaran tengah atas
 * - Nama pengguna, email, dan badge peran (guru/editor/admin) di bawah avatar
 * - Panel kontainer membulat berisi menu:
 *   • Cerita Saya (/cerita-saya) + tombol "+ Buat Cerita"
 *   • Hasil Kuis (perkembangan bintang kuis anak)
 *   • Cerita Favorit
 *   • Koleksi
 *   • Riwayat Bacaan (menyimpan halaman terakhir yang dibaca)
 *   • Keluar Akun (atau Masuk / Daftar jika belum login)
 */
export default function ProfilePage() {
  const navigate = useNavigate();
  const {
    user,
    isAdmin,
    isDemoMode,
    refreshUserProfile,
    planTier,
    planLabel,
    stories,
    myStories,
    favorites,
    collections,
    readingHistory,
    quizResults = [],
    logout,
    updateProfile,
    showToast,
    requireAuth,
  } = useBukuna();

  const [activeSection, setActiveSection] = useState('riwayat'); // 'riwayat' | 'kuis'
  const [editingProfile, setEditingProfile] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Pastikan profil user (`plan_tier`) selalu ditarik ulang dari tabel `profiles` Supabase saat membuka halaman Profil
  useEffect(() => {
    if (!isDemoMode && user?.id && refreshUserProfile) {
      refreshUserProfile().catch(() => {});
    }
  }, [isDemoMode, user?.id, refreshUserProfile]);

  const historyItems = Object.values(readingHistory)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .map((item) => {
      const story =
        stories.find((s) => s.id === item.storyId) ||
        myStories.find((s) => s.id === item.storyId);
      return story ? { ...item, story } : null;
    })
    .filter(Boolean);

  const handleLogout = async () => {
    if (user) {
      await logout();
      navigate('/beranda');
    } else {
      navigate('/masuk');
    }
  };

  const handleCreateNewStory = () => {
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

  const handleOpenEditProfile = () => {
    if (!user) return;
    setEditFullName(user.full_name || user.nama || user.name || '');
    setEditAvatarUrl(user.avatar_url || '');
    setEditingProfile((prev) => !prev);
  };

  const handleSaveProfileSubmit = async (e) => {
    e.preventDefault();
    if (!user || !updateProfile || savingProfile) return;

    const cleanName = editFullName.trim();
    if (cleanName.length < 2) {
      if (showToast) showToast('Nama Lengkap minimal 2 karakter.', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      // Hanya mengirim kolom non-sensitif (full_name & avatar_url), tanpa role atau plan_tier
      const res = await updateProfile({
        full_name: cleanName,
        avatar_url: editAvatarUrl.trim(),
      });
      if (!res || !res.ok) {
        if (showToast) {
          showToast(
            (res && res.error) || 'Gagal memperbarui profil.',
            'error'
          );
        }
        return;
      }
      setEditingProfile(false);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="bukuna-doodle-bg min-h-screen flex flex-col pb-24 lg:pb-12">
      <Header />

      <main className="flex-1 w-full max-w-[960px] mx-auto px-4 sm:px-6 pt-2 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* KARTU PROFIL & MENU UTAMA */}
          <section className="md:col-span-5 bg-white border-2 border-[#DBEAFE] rounded-[32px] p-6 text-center shadow-lg flex flex-col items-center">
            {/* Avatar Pengguna (Gambar Kustom jika avatar_url diisi, atau Kucing Oranye Bawaan) */}
            {user && user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={`Avatar ${user.nama || 'Pengguna'}`}
                className="mt-1 w-24 h-24 rounded-full object-cover border-4 border-[#1574FF] shadow-md bg-[#E0F2FE]"
              />
            ) : (
              <CatAvatar size="lg" className="mt-1" />
            )}

            <h1 className="mt-4 font-heading font-extrabold text-2xl text-[#1574FF]">
              {user ? user.nama || user.name : 'Mode Tamu Bukuna'}
            </h1>
            <p className="sub-label text-[#475569] mt-0.5">
              {user ? user.email : 'Menjelajahi cerita & kuis tanpa akun'}
            </p>

            {!user && (
              <Link
                to="/masuk"
                className="mt-3 w-full min-h-[46px] px-5 py-2.5 rounded-full bg-[#FFF200] hover:bg-[#FEF08A] text-[#1E293B] border-2 border-[#1574FF] font-heading font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
              >
                <LogIn className="w-4 h-4 text-[#1574FF]" />
                <span>Masuk / Daftar Akun</span>
              </Link>
            )}

            {user && (user.role || user.peran) && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                <span className="px-3 py-0.5 rounded-full bg-[#E0F2FE] border border-[#93C5FD] text-xs font-extrabold uppercase tracking-wider text-[#1574FF]">
                  Peran: {isAdmin ? 'ADMIN' : user.role || user.peran}
                </span>
                <span className="px-3 py-0.5 rounded-full bg-[#FFF200] border border-[#FDE047] text-xs font-extrabold text-[#1E293B] inline-flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-[#FF4817]" />
                  <span>{planLabel}</span>
                </span>
              </div>
            )}

            {user && (
              <div className="w-full mt-2.5">
                <button
                  type="button"
                  onClick={handleOpenEditProfile}
                  className="text-xs font-extrabold text-[#1574FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{editingProfile ? 'Batal Ubah Profil' : 'Ubah Nama & Avatar Profil'}</span>
                </button>

                {editingProfile && (
                  <form
                    onSubmit={handleSaveProfileSubmit}
                    className="mt-2.5 p-3.5 rounded-2xl bg-[#F8FAFC] border-2 border-[#DBEAFE] text-left space-y-2.5"
                  >
                    <div>
                      <label
                        htmlFor="profile-edit-fullname"
                        className="block text-xs font-extrabold text-[#1E293B] mb-1"
                      >
                        Nama Lengkap
                      </label>
                      <input
                        id="profile-edit-fullname"
                        type="text"
                        required
                        maxLength={80}
                        value={editFullName}
                        onChange={(e) => setEditFullName(e.target.value)}
                        placeholder="Nama Lengkap Anda"
                        className="w-full rounded-xl bg-white border border-[#CBD5E1] focus:border-[#1574FF] focus:outline-none px-3 py-2 text-xs sm:text-sm font-bold text-[#1E293B]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="profile-edit-avatar"
                        className="block text-xs font-extrabold text-[#1E293B] mb-1"
                      >
                        URL Foto Avatar (opsional)
                      </label>
                      <input
                        id="profile-edit-avatar"
                        type="url"
                        maxLength={500}
                        value={editAvatarUrl}
                        onChange={(e) => setEditAvatarUrl(e.target.value)}
                        placeholder="https://... (kosongkan untuk avatar kucing)"
                        className="w-full rounded-xl bg-white border border-[#CBD5E1] focus:border-[#1574FF] focus:outline-none px-3 py-2 text-xs sm:text-sm font-bold text-[#1E293B]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="w-full min-h-[40px] px-4 py-2 rounded-full bg-[#1574FF] hover:bg-[#0D5FD9] disabled:opacity-60 text-white font-heading font-extrabold text-xs cursor-pointer"
                    >
                      {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
                    </button>
                  </form>
                )}
              </div>
            )}

            <Link
              to="/paket"
              onClick={(e) => {
                if (!user && requireAuth) {
                  e.preventDefault();
                  requireAuth('paket Bukuna Premium');
                }
              }}
              className="mt-3 w-full min-h-[44px] px-4 py-2 rounded-full bg-[#FF40E9] hover:bg-[#E028CC] text-white border-2 border-[#FFF200] font-heading font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all"
            >
              <Crown className="w-4 h-4 text-[#FFF200]" />
              <span>
                {planTier === 'FREE' && !isAdmin
                  ? 'Upgrade ke Bukuna Premium'
                  : 'Lihat Paket Keanggotaan'}
              </span>
            </Link>

            {/* Tombol Cepat Dashboard Admin (Khusus ADMIN Terverifikasi) */}
            {Boolean(user && isAdmin) && (
              <Link
                to="/admin"
                className="mt-3 w-full min-h-[48px] px-5 py-2.5 rounded-full bg-[#1574FF] hover:bg-[#0D5FD9] text-white border-2 border-[#FFF200] font-heading font-extrabold text-sm sm:text-base shadow-lg flex items-center justify-center gap-2 transition-all"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>Buka Dashboard Admin</span>
              </Link>
            )}

            {/* Tombol Cepat "+ Buat Cerita" */}
            <button
              type="button"
              onClick={handleCreateNewStory}
              className="mt-3 w-full min-h-[48px] px-5 py-2.5 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-sm sm:text-base shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span>Buat Cerita Sendiri</span>
            </button>

            {/* Panel Kontainer Teal Terang (#1FAFAA) Berisi Menu dengan Garis Pemisah Tipis */}
            <div className="w-full mt-5 bg-[#F8FAFC] rounded-[26px] overflow-hidden shadow-inner border-2 border-[#DBEAFE] divide-y-2 divide-[#DBEAFE] text-[#1E293B]">
              {/* Menu 0: Cerita Saya (Fitur Tahap 1) */}
              <button
                type="button"
                onClick={() => {
                  if (!user && requireAuth && !requireAuth('Cerita Saya')) return;
                  navigate('/cerita-saya');
                }}
                className="w-full min-h-[54px] px-5 py-3.5 flex items-center justify-between font-heading font-extrabold text-base hover:bg-[#E0F2FE] transition-colors cursor-pointer bg-[#FEFCE8]"
              >
                <span className="flex items-center gap-3.5">
                  <Edit3 className="w-5 h-5 stroke-[2.4] text-[#FF4817]" />
                  <span>Cerita Saya</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-bold">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#1574FF] text-white text-xs font-extrabold">
                    {myStories.length}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#475569]" />
                </span>
              </button>

              {/* Menu 1: Hasil Kuis (Fitur Tahap 2) */}
              <button
                type="button"
                onClick={() => setActiveSection('kuis')}
                className={`w-full min-h-[54px] px-5 py-3.5 flex items-center justify-between font-heading font-extrabold text-base hover:bg-[#E0F2FE] transition-colors cursor-pointer ${
                  activeSection === 'kuis' ? 'bg-[#E0F2FE]' : 'bg-white'
                }`}
              >
                <span className="flex items-center gap-3.5">
                  <Star className="w-5 h-5 stroke-[2.4] fill-[#FFF200] text-[#FF4817]" />
                  <span>Hasil Kuis</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-bold">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FF4817] text-white text-xs font-extrabold">
                    {quizResults.length}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#475569]" />
                </span>
              </button>

              {/* Menu 2: Cerita Favorit */}
              <button
                type="button"
                onClick={() => {
                  if (!user && requireAuth && !requireAuth('Cerita Favorit')) return;
                  navigate('/favorit');
                }}
                className="w-full min-h-[54px] px-5 py-3.5 flex items-center justify-between font-heading font-extrabold text-base bg-white hover:bg-[#E0F2FE] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3.5">
                  <Heart className="w-5 h-5 stroke-[2.4] text-[#FF40E9]" />
                  <span>Cerita Favorit</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-bold">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FCE7F3] text-[#BE185D] text-xs font-extrabold">
                    {favorites.length}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#475569]" />
                </span>
              </button>

              {/* Menu 3: Koleksi */}
              <button
                type="button"
                onClick={() => navigate('/koleksi')}
                className="w-full min-h-[54px] px-5 py-3.5 flex items-center justify-between font-heading font-extrabold text-base bg-white hover:bg-[#E0F2FE] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3.5">
                  <List className="w-5 h-5 stroke-[2.4] text-[#00D614]" />
                  <span>Koleksi</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-bold">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#047857] text-xs font-extrabold">
                    {collections.length}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#475569]" />
                </span>
              </button>

              {/* Menu 4: Riwayat Bacaan */}
              <button
                type="button"
                onClick={() => setActiveSection('riwayat')}
                className={`w-full min-h-[54px] px-5 py-3.5 flex items-center justify-between font-heading font-extrabold text-base hover:bg-[#E0F2FE] transition-colors cursor-pointer ${
                  activeSection === 'riwayat' ? 'bg-[#E0F2FE]' : 'bg-white'
                }`}
              >
                <span className="flex items-center gap-3.5">
                  <Clock className="w-5 h-5 stroke-[2.4] text-[#1574FF]" />
                  <span>Riwayat Bacaan</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-bold">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#1574FF] text-xs font-extrabold">
                    {historyItems.length}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#475569]" />
                </span>
              </button>

              {/* Menu 5: Keluar Akun (atau Masuk / Daftar jika belum login) */}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full min-h-[54px] px-5 py-3.5 flex items-center justify-between font-heading font-extrabold text-base bg-white text-[#B91C1C] hover:bg-[#FF4817] hover:text-white transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3.5">
                  {user ? (
                    <LogOut className="w-5 h-5 stroke-[2.4]" />
                  ) : (
                    <LogIn className="w-5 h-5 stroke-[2.4]" />
                  )}
                  <span>{user ? 'Keluar Akun' : 'Masuk / Daftar Akun'}</span>
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>

          {/* PANEL KANAN: DETAIL HASIL KUIS ATAU RIWAYAT BACAAN */}
          <section className="md:col-span-7 bg-white border-2 border-[#DBEAFE] rounded-[32px] p-5 sm:p-6 shadow-lg">
            {/* Tab Switcher Cepat di Atas Panel Kanan */}
            <div className="flex flex-wrap items-center gap-2 mb-5">
              <button
                type="button"
                onClick={() => setActiveSection('riwayat')}
                className={`min-h-[42px] px-4 py-2 rounded-full font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeSection === 'riwayat'
                    ? 'bg-[#1574FF] text-white shadow-md'
                    : 'bg-[#DBEAFE] text-[#1E293B] hover:bg-[#BFDBFE]'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Riwayat Bacaan ({historyItems.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('kuis')}
                className={`min-h-[42px] px-4 py-2 rounded-full font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeSection === 'kuis'
                    ? 'bg-[#1574FF] text-white shadow-md'
                    : 'bg-[#DBEAFE] text-[#1E293B] hover:bg-[#BFDBFE]'
                }`}
              >
                <Star className="w-4 h-4 fill-current" />
                <span>Hasil Kuis ({quizResults.length})</span>
              </button>
            </div>

            {activeSection === 'kuis' ? (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF]">
                      Hasil Kuis Interaktif Anak
                    </h2>
                    <p className="sub-section text-[#475569]">
                      Pantau perolehan bintang dan perkembangan belajar anak
                    </p>
                  </div>

                  <Link
                    to="/kuis"
                    className="min-h-[42px] px-4 py-2 rounded-full bg-[#00D614] hover:bg-[#00BA12] text-white font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-md"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Main Kuis</span>
                  </Link>
                </div>

                {quizResults.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {quizResults.map((res) => {
                      const starsCount = Math.max(1, Math.min(3, res.bintang || 3));
                      return (
                        <div
                          key={res.id}
                          className="bg-[#F8FAFC] border-2 border-[#DBEAFE] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm"
                        >
                          <div className="min-w-0 flex-1">
                            <h3 className="font-heading font-extrabold text-base sm:text-lg text-[#1E293B] truncate">
                              {res.judul}
                            </h3>
                            <p className="sub-label text-[#475569] mt-0.5">
                              Tanggal: {formatQuizDate(res.tanggal)} • {starsCount} dari 3 Bintang
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <div
                              role="img"
                              aria-label={`${starsCount} bintang`}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF200] border border-[#FDE047]"
                            >
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className={`w-4 h-4 sm:w-5 sm:h-5 ${
                                    n <= starsCount
                                      ? 'fill-[#FF4817] text-[#FF4817]'
                                      : 'text-[#1E293B]/25'
                                  }`}
                                />
                              ))}
                            </div>

                            <Link
                              to={`/kuis/${res.storyId}`}
                              className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1 shadow-sm"
                            >
                              <Play className="w-3.5 h-3.5 fill-white" />
                              <span>Ulangi</span>
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-10 text-center">
                    <Star className="w-12 h-12 text-[#FF4817] fill-[#FFF200] mx-auto mb-2" />
                    <p className="font-heading font-bold text-lg text-[#1E293B]">
                      Belum Ada Hasil Kuis
                    </p>
                    <p className="sub-section text-[#475569] mt-1 mb-4">
                      Ayo ajak anak bermain kuis bergambar & bersuara bersama kucing kecil Rodri!
                    </p>
                    <Link
                      to="/kuis"
                      className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-sm inline-flex items-center gap-2 shadow-lg"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>Mulai Main Kuis</span>
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF]">
                      Riwayat Bacaan Anak
                    </h2>
                    <p className="sub-section text-[#475569]">
                      Lanjutkan membaca dari halaman terakhir yang dibuka
                    </p>
                  </div>
                  <Clock className="w-7 h-7 text-[#1574FF]" />
                </div>

                {historyItems.length > 0 ? (
                  <div className="flex flex-col gap-3.5">
                    {historyItems.map(({ story, lastPage, totalPages, completed }) => {
                      const percent = Math.round((lastPage / totalPages) * 100);
                      return (
                        <div
                          key={story.id}
                          className="bg-[#F8FAFC] border-2 border-[#DBEAFE] rounded-2xl p-3.5 flex items-center gap-3.5 shadow-sm"
                        >
                          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 border border-[#DBEAFE]">
                            <StoryIllustration
                              variant={story.cover}
                              title={story.judul}
                              alt={story.coverAlt || story.judul}
                              showCoverTitle={false}
                              sizeVariant="sm"
                              fit="cover"
                              loading="lazy"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-heading font-extrabold text-base sm:text-lg text-[#1E293B] truncate">
                                {story.judul}
                              </h3>
                              {completed && (
                                <CheckCircle2
                                  className="w-4 h-4 text-[#00D614] shrink-0"
                                  title="Selesai dibaca"
                                />
                              )}
                            </div>
                            <p className="sub-label text-[#475569] mt-0.5">
                              {completed
                                ? `Selesai dibaca (${totalPages} halaman)`
                                : `Halaman terakhir: ${lastPage} dari ${totalPages}`}
                            </p>

                            {/* Progress Bar */}
                            <div className="mt-2 w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#FF4817] rounded-full transition-all"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </div>

                          <Link
                            to={`/baca/${story.id}`}
                            className="min-h-[42px] px-3.5 py-2 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 shadow-sm"
                          >
                            <Play className="w-3.5 h-3.5 fill-white" />
                            <span>{completed ? 'Baca Lagi' : 'Lanjut'}</span>
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-10 text-center">
                    <BookOpen className="w-12 h-12 text-[#1574FF] mx-auto mb-2" />
                    <p className="font-heading font-bold text-lg text-[#1E293B]">
                      Belum Ada Riwayat Bacaan
                    </p>
                    <p className="sub-section text-[#475569] mt-1">
                      Pilih cerita di Beranda untuk mulai membaca bersama anak!
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <Navigation />
    </div>
  );
}
