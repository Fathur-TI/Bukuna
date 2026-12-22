import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ShieldCheck,
  BookOpen,
  User,
  Star,
  Plus,
  Edit3,
  Trash2,
  Eye,
  Home,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Save,
  Clock,
  Award,
  Crown,
  XCircle,
  Mail,
} from 'lucide-react';
import Logo from '../components/Logo';
import ColorfulTitle from '../components/ColorfulTitle';
import StoryIllustration from '../components/StoryIllustration';
import TextInput from '../components/TextInput';
import { useBukuna } from '../context/BukunaContext';
import {
  slugifyStoryTitle,
  upsertCatalogStory,
  deleteCatalogStory,
  fetchAllCommentsForAdmin,
  adminDeleteComment,
  fetchAllProfilesForAdmin,
  updateUserPlanTier,
  fetchPendingTransactionsForAdmin,
  approveUpgradeTransaction,
  rejectUpgradeTransaction,
  verifyAdminSessionFromSupabase,
} from '../services/adminService';
import { formatRupiahNominal } from '../services/paymentService';
import { PLAN_TIERS, getPlanMetadata } from '../utils/planTier';

const ADMIN_CATEGORIES = [
  'Petualangan',
  'Persahabatan',
  'Keluarga',
  'Alam/Lingkungan',
  'Fantasi',
];

const ADMIN_AGES = ['4-5 Tahun', '5-6 Tahun'];

const PRESET_COVER_OPTIONS = [
  { value: '/stories/kucing-hutan/cover.webp', label: 'Sampul: Kucing di Hutan Ajaib (.webp)' },
  { value: '/stories/langit-balon/cover.webp', label: 'Sampul: Langit & Balon Warna-Warni (.webp)' },
  { value: 'cat-magic-forest', label: 'Ilustrasi SVG: Hutan Kucing' },
  { value: 'sky-balloons', label: 'Ilustrasi SVG: Balon Udara Ceria' },
  { value: 'rabbit-garden', label: 'Ilustrasi SVG: Kebun Kelinci' },
  { value: 'family-home', label: 'Ilustrasi SVG: Rumah Hangat' },
  { value: 'river-clean', label: 'Ilustrasi SVG: Sungai Jernih' },
  { value: 'cloud-ship', label: 'Ilustrasi SVG: Perahu Awan' },
];

function formatDateId(isoStr) {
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

function formatDateTimeId(isoStr) {
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return 'Baru saja';
    return d.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Baru saja';
  }
}

function createEmptyStoryForm() {
  return {
    id: '',
    title: '',
    slug: '',
    category: 'Petualangan',
    age_category: '4-5 Tahun',
    cover_url: '/stories/kucing-hutan/cover.webp',
    synopsis: '',
    moral_value: '',
    is_premium: false,
    teacher_guide: '',
    pages: [
      {
        halaman: 1,
        gambar: '/stories/kucing-hutan/halaman-1.webp',
        teks: '',
      },
    ],
  };
}

/**
 * Halaman Dashboard Admin BUKUNA (/admin) — src/pages/AdminDashboardPage.jsx
 * - Protected Route: hanya dapat diakses oleh user yang login dan memiliki role === 'ADMIN'
 *   pada tabel `profiles` Supabase. Jika belum login atau bukan ADMIN, otomatis redirect ke `/`.
 * - Menggunakan 100% palet warna teal gelap (#007A78, #005E5C), teal terang (#1FAFAA),
 *   aksen oranye (#E07030), dan krem lembut (#FFE9B0) yang sama persis dengan web utama BUKUNA.
 * - 4 Tab Utama:
 *   1. Ringkasan (Overview)
 *   2. Kelola Koleksi Cerita (CRUD tabel `stories` Supabase + sinkron ke web utama)
 *   3. Moderasi Ulasan & Komentar (tabel `story_comments` join `profiles` + tombol Hapus Komentar)
 *   4. Daftar Pengguna (tabel `profiles`)
 */
export default function AdminDashboardPage() {
  const {
    user,
    isAdmin,
    authLoading,
    stories,
    catalogStories,
    refreshCatalogStories,
    refreshUserProfile,
    showToast,
  } = useBukuna();

  const [activeTab, setActiveTab] = useState('ringkasan'); // 'ringkasan' | 'pembayaran' | 'cerita' | 'moderasi' | 'pengguna'
  const [adminCheckStatus, setAdminCheckStatus] = useState('checking'); // 'checking' | 'verified' | 'denied'
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [commentsList, setCommentsList] = useState([]);
  const [profilesList, setProfilesList] = useState([]);
  const [pendingTransactions, setPendingTransactions] = useState([]);
  const [processingTxId, setProcessingTxId] = useState(null);
  const [updatingPlanUserId, setUpdatingPlanUserId] = useState(null);
  const hasFetchedOnceRef = useRef(false);
  const catalogStoriesRef = useRef(catalogStories);
  const storiesRef = useRef(stories);

  useEffect(() => {
    catalogStoriesRef.current = catalogStories;
    storiesRef.current = stories;
  }, [catalogStories, stories]);

  // State Modal Tambah / Edit Cerita
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [isEditingStory, setIsEditingStory] = useState(false);
  const [storyForm, setStoryForm] = useState(() => createEmptyStoryForm());
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [storyFormError, setStoryFormError] = useState('');
  const [savingStory, setSavingStory] = useState(false);

  // State Konfirmasi Hapus Cerita & Hapus Komentar
  const [confirmDeleteStory, setConfirmDeleteStory] = useState(null);
  const [deletingStoryId, setDeletingStoryId] = useState(null);
  const [confirmDeleteComment, setConfirmDeleteComment] = useState(null);
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  const loadAllAdminData = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent && !hasFetchedOnceRef.current) {
        setInitialLoading(true);
      } else {
        setRefreshing(true);
      }

      try {
        const [catRes, profRes, txRes] = await Promise.all([
          refreshCatalogStories(),
          fetchAllProfilesForAdmin(),
          fetchPendingTransactionsForAdmin(),
        ]);

        const activeStories =
          (catRes && Array.isArray(catRes.stories) && catRes.stories) ||
          catalogStoriesRef.current ||
          storiesRef.current;

        const cmtRes = await fetchAllCommentsForAdmin(activeStories);

        if (profRes && Array.isArray(profRes.profiles)) {
          setProfilesList(profRes.profiles);
        }
        if (txRes && Array.isArray(txRes.transactions)) {
          setPendingTransactions(txRes.transactions);
        }
        if (cmtRes && Array.isArray(cmtRes.comments)) {
          setCommentsList(cmtRes.comments);
        }
        hasFetchedOnceRef.current = true;
      } finally {
        setInitialLoading(false);
        setRefreshing(false);
      }
    },
    [refreshCatalogStories]
  );

  // Verifikasi langsung sesi login & kolom `role` pada tabel `public.profiles` setiap kali /admin dibuka.
  // Jangan pernah memanggil data dashboard / transaksi sebelum role === 'admin' terkonfirmasi!
  useEffect(() => {
    let active = true;

    async function checkAndLoadAdmin() {
      if (authLoading) return;

      if (!user || !user.id || !isAdmin) {
        if (active) {
          setCommentsList([]);
          setProfilesList([]);
          setPendingTransactions([]);
          setAdminCheckStatus('denied');
        }
        return;
      }

      const verifyRes = await verifyAdminSessionFromSupabase();
      if (!active) return;

      if (!verifyRes || !verifyRes.isAdmin) {
        setCommentsList([]);
        setProfilesList([]);
        setPendingTransactions([]);
        setAdminCheckStatus('denied');
        return;
      }

      setAdminCheckStatus('verified');
      if (!hasFetchedOnceRef.current) {
        loadAllAdminData({ silent: false });
      }
    }

    checkAndLoadAdmin();

    return () => {
      active = false;
    };
  }, [authLoading, user, isAdmin, loadAllAdminData]);

  // Hitung statistik untuk Tab 1: Ringkasan (Overview)
  const overviewStats = useMemo(() => {
    const totalStories = Array.isArray(catalogStories) ? catalogStories.length : 0;
    const totalUsers = Array.isArray(profilesList) ? profilesList.length : 0;
    const totalCommentsAndReplies = Array.isArray(commentsList)
      ? commentsList.length
      : 0;

    const topLevelWithRating = (commentsList || []).filter(
      (c) => !c.parent_id && Number(c.rating) >= 1
    );
    const avgRating =
      topLevelWithRating.length > 0
        ? (
            topLevelWithRating.reduce(
              (acc, item) => acc + (Number(item.rating) || 5),
              0
            ) / topLevelWithRating.length
          ).toFixed(1)
        : '5.0';

    return {
      totalStories,
      totalUsers,
      totalCommentsAndReplies,
      avgRating,
      topLevelReviewsCount: topLevelWithRating.length,
    };
  }, [catalogStories, profilesList, commentsList]);

  // 1. KEAMANAN AKSES (PROTECTED ROUTE):
  // Jika belum login atau role di tabel `public.profiles` bukan 'admin', segera redirect ke '/beranda'
  // tanpa pernah merender data dashboard admin maupun daftar transaksi.
  if (!authLoading && (!user || !isAdmin || adminCheckStatus === 'denied')) {
    return <Navigate to="/beranda" replace />;
  }

  if (authLoading || adminCheckStatus !== 'verified') {
    return (
      <div className="bukuna-doodle-bg min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white border-2 border-[#DBEAFE] rounded-[32px] p-8 shadow-2xl max-w-md w-full animate-pulse">
          <Sparkles className="w-12 h-12 text-[#1574FF] mx-auto mb-3" />
          <h1 className="font-heading font-extrabold text-2xl text-[#1574FF]">
            Memeriksa Akses Admin...
          </h1>
          <p className="sub-section text-[#475569] mt-1">
            Mohon tunggu sebentar, sedang memverifikasi sesi dan peran akun Anda.
          </p>
        </div>
      </div>
    );
  }

  // Handler Buka Modal Tambah Cerita Baru
  const handleOpenAddStory = () => {
    setIsEditingStory(false);
    setSlugManuallyEdited(false);
    setStoryFormError('');
    setStoryForm(createEmptyStoryForm());
    setStoryModalOpen(true);
  };

  // Handler Buka Modal Edit Cerita
  const handleOpenEditStory = (story) => {
    setIsEditingStory(true);
    setSlugManuallyEdited(true);
    setStoryFormError('');
    const existingPages =
      Array.isArray(story.pages) && story.pages.length > 0
        ? story.pages.map((p, idx) => ({
            halaman: idx + 1,
            gambar: p.gambar || story.cover || '/stories/kucing-hutan/cover.webp',
            teks: p.teks || '',
          }))
        : [
            {
              halaman: 1,
              gambar: story.cover || '/stories/kucing-hutan/cover.webp',
              teks: story.sinopsis || '',
            },
          ];

    const existingGuideText =
      typeof story.teacher_guide === 'string'
        ? story.teacher_guide
        : story.teacher_guide && typeof story.teacher_guide === 'object'
        ? JSON.stringify(story.teacher_guide, null, 2)
        : '';

    setStoryForm({
      id: story.id,
      created_by: story.created_by || null,
      author_name: story.author_name || story.penulis || 'Guru & Orang Tua Bukuna',
      quizzes: story.quizzes || story.quiz || null,
      title: story.judul || story.title || '',
      slug: story.slug || story.id || '',
      category: story.kategori || story.category || 'Petualangan',
      age_category: story.usia || story.age_category || '4-5 Tahun',
      cover_url: story.cover || story.cover_url || '/stories/kucing-hutan/cover.webp',
      synopsis: story.sinopsis || story.synopsis || '',
      moral_value: story.moral_lesson || story.pesanMoral || story.moral_value || '',
      is_premium: Boolean(story.is_premium),
      teacher_guide: existingGuideText,
      pages: existingPages,
    });
    setStoryModalOpen(true);
  };

  const handleTitleChange = (e) => {
    const nextTitle = e.target.value;
    setStoryForm((prev) => ({
      ...prev,
      title: nextTitle,
      slug: slugManuallyEdited ? prev.slug : slugifyStoryTitle(nextTitle),
    }));
  };

  const handleSlugChange = (e) => {
    setSlugManuallyEdited(true);
    setStoryForm((prev) => ({
      ...prev,
      slug: slugifyStoryTitle(e.target.value),
    }));
  };

  const handlePageFieldChange = (pageIdx, field, val) => {
    setStoryForm((prev) => ({
      ...prev,
      pages: prev.pages.map((p, idx) =>
        idx === pageIdx ? { ...p, [field]: val } : p
      ),
    }));
  };

  const handleAddFormPage = () => {
    setStoryForm((prev) => {
      if (prev.pages.length >= 20) return prev;
      return {
        ...prev,
        pages: [
          ...prev.pages,
          {
            halaman: prev.pages.length + 1,
            gambar: prev.cover_url || '/stories/kucing-hutan/cover.webp',
            teks: '',
          },
        ],
      };
    });
  };

  const handleRemoveFormPage = (pageIdx) => {
    setStoryForm((prev) => {
      if (prev.pages.length <= 1) return prev;
      const nextPages = prev.pages
        .filter((_, idx) => idx !== pageIdx)
        .map((p, i) => ({ ...p, halaman: i + 1 }));
      return {
        ...prev,
        pages: nextPages,
      };
    });
  };

  const handleSaveStorySubmit = async (e) => {
    e.preventDefault();
    setStoryFormError('');

    const cleanTitle = (storyForm.title || '').trim();
    if (!cleanTitle) {
      setStoryFormError('Judul cerita wajib diisi.');
      return;
    }

    const cleanSlug = (storyForm.slug || slugifyStoryTitle(cleanTitle)).trim();
    if (!cleanSlug) {
      setStoryFormError('Slug cerita tidak boleh kosong.');
      return;
    }

    const hasPageText = storyForm.pages.some((p) => p.teks && p.teks.trim());
    if (!hasPageText) {
      setStoryFormError('Mohon isi teks cerita minimal pada Halaman 1.');
      return;
    }

    setSavingStory(true);
    try {
      let parsedGuide = null;
      const rawGuide = String(storyForm.teacher_guide || '').trim();
      if (rawGuide) {
        if (rawGuide.startsWith('{')) {
          try {
            parsedGuide = JSON.parse(rawGuide);
          } catch {
            parsedGuide = rawGuide;
          }
        } else {
          parsedGuide = rawGuide;
        }
      }

      const payload = {
        ...storyForm,
        id: isEditingStory && storyForm.id ? storyForm.id : cleanSlug,
        slug: cleanSlug,
        title: cleanTitle,
        moral_lesson: storyForm.moral_value || '',
        is_premium: Boolean(storyForm.is_premium),
        teacher_guide: parsedGuide,
      };

      const res = await upsertCatalogStory(payload, isEditingStory);
      if (!res || !res.ok) {
        setStoryFormError(
          (res && res.error) || 'Gagal menyimpan cerita ke database.'
        );
        return;
      }

      await refreshCatalogStories();
      setStoryModalOpen(false);
      showToast(
        isEditingStory
          ? `Cerita "${cleanTitle}" berhasil diperbarui!`
          : `Cerita baru "${cleanTitle}" berhasil ditambahkan ke koleksi!`
      );
    } finally {
      setSavingStory(false);
    }
  };

  const handleConfirmDeleteStory = async () => {
    if (!confirmDeleteStory) return;
    const target = confirmDeleteStory;
    setDeletingStoryId(target.id);
    try {
      const res = await deleteCatalogStory(target.id);
      if (!res || !res.ok) {
        showToast((res && res.error) || 'Gagal menghapus cerita.');
        return;
      }
      setConfirmDeleteStory(null);
      await refreshCatalogStories();
      showToast(`Cerita "${target.judul || target.title}" telah dihapus.`);
    } finally {
      setDeletingStoryId(null);
    }
  };

  const handleConfirmDeleteComment = async () => {
    if (!confirmDeleteComment) return;
    const target = confirmDeleteComment;
    setDeletingCommentId(target.id);
    try {
      const res = await adminDeleteComment(target.id);
      if (!res || !res.ok) {
        showToast((res && res.error) || 'Gagal menghapus komentar.');
        return;
      }
      setCommentsList((prev) =>
        prev.filter((c) => c.id !== target.id && c.parent_id !== target.id)
      );
      setConfirmDeleteComment(null);
      showToast('Komentar berhasil dihapus oleh Admin.');
    } finally {
      setDeletingCommentId(null);
    }
  };

  const handleChangeUserPlanTier = async (prof, nextTier) => {
    if (!prof || !prof.id || !nextTier || prof.plan_tier === nextTier) return;
    const prevTier = prof.plan_tier || PLAN_TIERS.FREE;

    setUpdatingPlanUserId(prof.id);

    try {
      const res = await updateUserPlanTier(prof.id, nextTier);
      if (!res || !res.ok || !res.profile) {
        setProfilesList((prev) =>
          prev.map((item) =>
            item.id === prof.id ? { ...item, plan_tier: prevTier } : item
          )
        );
        showToast(
          (res && res.error) ||
            'Gagal memperbarui paket pengguna: perubahan ditolak oleh database.',
          'error'
        );
        return;
      }

      const confirmedTier = res.profile.plan_tier || nextTier;
      setProfilesList((prev) =>
        prev.map((item) =>
          item.id === prof.id ? { ...item, plan_tier: confirmedTier } : item
        )
      );

      if (user && String(prof.id) === String(user.id) && refreshUserProfile) {
        await refreshUserProfile().catch(() => {});
      }

      const meta = getPlanMetadata(confirmedTier);
      showToast(
        `Paket "${prof.full_name}" berhasil diubah ke ${meta.name}!`
      );
    } catch (err) {
      setProfilesList((prev) =>
        prev.map((item) =>
          item.id === prof.id ? { ...item, plan_tier: prevTier } : item
        )
      );
      showToast(
        (err && err.message) ||
          'Terjadi kesalahan saat menyimpan perubahan paket ke database.',
        'error'
      );
    } finally {
      setUpdatingPlanUserId(null);
    }
  };

  const handleApproveTransaction = async (tx) => {
    if (!tx || processingTxId) return;
    const txKey = tx.id || tx.order_id;
    setProcessingTxId(txKey);

    try {
      const res = await approveUpgradeTransaction(tx);
      if (!res || !res.ok) {
        showToast(
          (res && res.error) || 'Gagal mengaktifkan paket pengguna.',
          'error'
        );
        return;
      }

      const activatedTier = res.plan_tier || tx.plan;
      setPendingTransactions((prev) =>
        prev.filter((item) => (item.id || item.order_id) !== txKey)
      );
      setProfilesList((prev) =>
        prev.map((prof) =>
          String(prof.id) === String(tx.user_id)
            ? { ...prof, plan_tier: activatedTier }
            : prof
        )
      );

      if (user && String(tx.user_id) === String(user.id) && refreshUserProfile) {
        await refreshUserProfile().catch(() => {});
      }

      const planMeta = getPlanMetadata(activatedTier);
      showToast(
        `Paket "${planMeta.name}" untuk ${tx.user_email || tx.sender_name} berhasil diaktifkan!`
      );
    } finally {
      setProcessingTxId(null);
    }
  };

  const handleRejectTransaction = async (tx) => {
    if (!tx || processingTxId) return;
    const txKey = tx.id || tx.order_id;
    setProcessingTxId(txKey);

    try {
      const res = await rejectUpgradeTransaction(tx);
      if (!res || !res.ok) {
        showToast(
          (res && res.error) || 'Gagal menolak permintaan upgrade.',
          'error'
        );
        return;
      }

      setPendingTransactions((prev) =>
        prev.filter((item) => (item.id || item.order_id) !== txKey)
      );
      showToast(
        `Permintaan upgrade dari ${tx.user_email || tx.sender_name} telah ditolak.`
      );
    } finally {
      setProcessingTxId(null);
    }
  };

  const renderPendingTransactionRow = (tx) => {
    const txKey = tx.id || tx.order_id;
    const isProcessingThis = processingTxId === txKey;
    const planMeta = getPlanMetadata(tx.plan);
    const matchedProfile = profilesList.find(
      (p) => String(p.id) === String(tx.user_id)
    );

    return (
      <article
        key={txKey}
        className="bg-white border-2 border-[#DBEAFE] rounded-[24px] p-4 sm:p-5 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="space-y-2 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#FFF200] border border-[#FF4817] text-[#1E293B] text-xs font-extrabold uppercase">
              MENUNGGU VERIFIKASI
            </span>
            <span
              className={`px-3 py-0.5 rounded-full text-xs font-extrabold ${planMeta.badgeClass}`}
            >
              {planMeta.name} ({tx.plan})
            </span>
            <span className="px-3 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] font-heading font-extrabold text-xs sm:text-sm">
              {formatRupiahNominal(tx.amount)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs sm:text-sm text-[#1E293B]">
            <p className="font-bold truncate flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#1574FF] shrink-0" />
              <span>
                Email:{' '}
                <strong className="text-[#1574FF]">
                  {tx.user_email || '-'}
                </strong>
                {matchedProfile ? ` (${matchedProfile.full_name})` : ''}
              </span>
            </p>
            <p className="font-bold truncate flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#FF4817] shrink-0" />
              <span>
                Pengirim / Catatan:{' '}
                <strong className="text-[#1E293B]">{tx.sender_name || '-'}</strong>
              </span>
            </p>
          </div>

          <p className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Waktu pengajuan: {formatDateTimeId(tx.created_at)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={Boolean(processingTxId)}
            onClick={() => handleApproveTransaction(tx)}
            className="min-h-[42px] px-4 py-2 rounded-full bg-[#00D614] hover:bg-[#00B811] disabled:opacity-60 text-white font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
          >
            {isProcessingThis ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>Aktifkan Paket</span>
          </button>

          <button
            type="button"
            disabled={Boolean(processingTxId)}
            onClick={() => handleRejectTransaction(tx)}
            className="min-h-[42px] px-4 py-2 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] disabled:opacity-60 border border-[#FCA5A5] text-[#B91C1C] font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <XCircle className="w-4 h-4" />
            <span>Tolak</span>
          </button>
        </div>
      </article>
    );
  };

  const tabs = [
    {
      id: 'ringkasan',
      label: 'Ringkasan',
      badge: null,
      icon: Sparkles,
    },
    {
      id: 'pembayaran',
      label: 'Permintaan Upgrade',
      badge: pendingTransactions.length,
      icon: Crown,
    },
    {
      id: 'cerita',
      label: 'Kelola Koleksi Cerita',
      badge: overviewStats.totalStories,
      icon: BookOpen,
    },
    {
      id: 'moderasi',
      label: 'Moderasi Ulasan & Komentar',
      badge: overviewStats.totalCommentsAndReplies,
      icon: ShieldCheck,
    },
    {
      id: 'pengguna',
      label: 'Daftar Pengguna',
      badge: overviewStats.totalUsers,
      icon: User,
    },
  ];

  return (
    <div className="bukuna-doodle-bg min-h-screen overflow-y-scroll flex flex-col pb-16">
      {/* HEADER DASHBOARD ADMIN (Senada dengan Web Utama + Tombol Kembali ke Web Utama) */}
      <header className="sticky top-0 z-30 w-full bg-[#1574FF] border-b-2 border-white/25 shadow-md">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-6 h-16 sm:h-18 lg:h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/beranda"
              className="inline-flex items-center shrink-0 py-1 rounded-xl focus:outline-none"
              aria-label="Ke Beranda Bukuna"
            >
              <Logo size="navbar" />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF200] border-2 border-white text-[#1E293B] font-heading font-extrabold text-xs uppercase tracking-wider shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF4817]" />
              <span>Dashboard Admin</span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => loadAllAdminData({ silent: true })}
              disabled={refreshing}
              title="Muat ulang data Supabase"
              className="min-h-[42px] px-3.5 py-1.5 rounded-full bg-white hover:bg-[#E0F2FE] text-[#1574FF] border-2 border-[#DBEAFE] font-heading font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">
                {refreshing ? 'Menyegarkan...' : 'Segarkan Data'}
              </span>
            </button>

            <Link
              to="/beranda"
              className="min-h-[42px] px-4 py-2 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white border-2 border-[#FFF200] font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-md transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Kembali ke Web Utama</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 pt-5 pb-10 min-h-[760px]">
        {/* BANNER SAMBUTAN ADMIN */}
        <section className="bg-[#1574FF] border-4 border-white rounded-[32px] p-5 sm:p-7 shadow-xl mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-white">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FF4817] text-white text-xs font-extrabold uppercase tracking-wider mb-2 shadow-sm border border-white/40">
              <ShieldCheck className="w-4 h-4" />
              <span>Panel Pengelola Resmi BUKUNA</span>
            </div>
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl lg:text-4xl text-white">
              Dashboard Admin Bukuna
            </h1>
            <p className="sub-section text-white/95 mt-1">
              Selamat bertugas, <strong className="text-[#FFF200]">{user.nama || user.full_name}</strong>! Kelola koleksi cerita anak, moderasi diskusi orang tua, dan pantau pengguna terdaftar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleOpenAddStory}
              className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#FFF200] hover:bg-[#FCE800] text-[#1E293B] border-2 border-white font-heading font-extrabold text-sm inline-flex items-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <Plus className="w-5 h-5 text-[#FF4817]" />
              <span>+ Tambah Cerita Baru</span>
            </button>
          </div>
        </section>

        {/* NAVIGASI 4 TAB HORIZONTAL BERGAYA PIL */}
        <nav
          aria-label="Navigasi Tab Dashboard Admin"
          className="mb-6 bg-white border-2 border-[#DBEAFE] rounded-[28px] p-2 shadow-lg flex flex-wrap items-center gap-2"
        >
          {tabs.map((tab) => {
            const TabIcon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[160px] min-h-[48px] px-4 py-2.5 rounded-full font-heading font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer border-2 ${
                  active
                    ? 'bg-[#1574FF] border-[#1574FF] text-white shadow-md'
                    : 'bg-[#E0F2FE] border-transparent text-[#1E293B] hover:bg-[#BFDBFE]'
                }`}
              >
                <TabIcon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {tab.badge !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                      active
                        ? 'bg-[#FFF200] text-[#1E293B]'
                        : 'bg-white text-[#1574FF]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* ===================================================================
            TAB 1: RINGKASAN (OVERVIEW)
           =================================================================== */}
        {activeTab === 'ringkasan' && (
          <section aria-label="Ringkasan Statistik Bukuna" className="space-y-6">
            {/* Antrean Cepat Permintaan Upgrade QRIS Berstatus PENDING */}
            {pendingTransactions.length > 0 && (
              <div className="bg-[#FEFCE8] border-2 border-[#FF4817] rounded-[30px] p-5 sm:p-6 shadow-lg space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-heading font-extrabold text-lg sm:text-xl text-[#1E293B] flex items-center gap-2">
                      <Crown className="w-5 h-5 text-[#FF4817]" />
                      <span>
                        Permintaan Upgrade Paket Menunggu Verifikasi ({pendingTransactions.length})
                      </span>
                    </h2>
                    <p className="sub-help text-[#475569] mt-0.5">
                      Periksa nama pengirim pembayaran QRIS di bawah ini, lalu klik <strong>Aktifkan Paket</strong> atau <strong>Tolak</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('pembayaran')}
                    className="sub-chip px-3.5 py-1.5 rounded-full bg-[#1574FF] text-white font-extrabold self-start sm:self-auto cursor-pointer"
                  >
                    Buka Tab Permintaan Upgrade →
                  </button>
                </div>

                <div className="space-y-3">
                  {pendingTransactions.map((tx) => renderPendingTransactionRow(tx))}
                </div>
              </div>
            )}

            {/* 4 Kartu Statistik Utama */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {/* Kartu 1: Total Koleksi Cerita */}
              <div className="bg-white border-2 border-[#DBEAFE] rounded-[28px] p-5 shadow-lg flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="sub-chip px-3 py-1 rounded-full bg-[#FF4817] text-white">
                    Koleksi Cerita
                  </span>
                  <div className="w-11 h-11 rounded-2xl bg-[#FFEDD5] text-[#FF4817] flex items-center justify-center shadow-sm">
                    <BookOpen className="w-6 h-6" />
                  </div>
                </div>
                <div>
                  <div className="font-heading font-extrabold text-4xl text-[#1574FF]">
                    {overviewStats.totalStories}
                  </div>
                  <p className="sub-label text-[#475569] mt-1">
                    Buku cerita aktif di katalog utama
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('cerita')}
                  className="mt-4 text-xs font-extrabold text-[#1574FF] hover:underline text-left cursor-pointer"
                >
                  Kelola Koleksi Cerita →
                </button>
              </div>

              {/* Kartu 2: Total Pengguna Terdaftar */}
              <div className="bg-white border-2 border-[#DBEAFE] rounded-[28px] p-5 shadow-lg flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="sub-chip px-3 py-1 rounded-full bg-[#1574FF] text-white">
                    Pengguna
                  </span>
                  <div className="w-11 h-11 rounded-2xl bg-[#DBEAFE] text-[#1574FF] flex items-center justify-center shadow-sm">
                    <User className="w-6 h-6" />
                  </div>
                </div>
                <div>
                  <div className="font-heading font-extrabold text-4xl text-[#1574FF]">
                    {overviewStats.totalUsers}
                  </div>
                  <p className="sub-label text-[#475569] mt-1">
                    Akun Guru, Orang Tua &amp; Admin
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('pengguna')}
                  className="mt-4 text-xs font-extrabold text-[#1574FF] hover:underline text-left cursor-pointer"
                >
                  Lihat Daftar Pengguna →
                </button>
              </div>

              {/* Kartu 3: Total Ulasan & Balasan Masuk */}
              <div className="bg-white border-2 border-[#DBEAFE] rounded-[28px] p-5 shadow-lg flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="sub-chip px-3 py-1 rounded-full bg-[#00D614] text-white">
                    Diskusi &amp; Ulasan
                  </span>
                  <div className="w-11 h-11 rounded-2xl bg-[#DCFCE7] text-[#059669] flex items-center justify-center shadow-sm">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                </div>
                <div>
                  <div className="font-heading font-extrabold text-4xl text-[#1574FF]">
                    {overviewStats.totalCommentsAndReplies}
                  </div>
                  <p className="sub-label text-[#475569] mt-1">
                    Ulasan &amp; balasan orang tua masuk
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('moderasi')}
                  className="mt-4 text-xs font-extrabold text-[#1574FF] hover:underline text-left cursor-pointer"
                >
                  Moderasi Komentar →
                </button>
              </div>

              {/* Kartu 4: Rata-rata Rating Bintang Keseluruhan */}
              <div className="bg-white border-2 border-[#FCE7F3] rounded-[28px] p-5 shadow-lg flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="sub-chip px-3 py-1 rounded-full bg-[#FF40E9] text-white">
                    Rating Bintang
                  </span>
                  <div className="w-11 h-11 rounded-2xl bg-[#FFF200] text-[#1E293B] flex items-center justify-center shadow-sm">
                    <Star className="w-6 h-6 fill-[#FF4817] text-[#FF4817]" />
                  </div>
                </div>
                <div>
                  <div className="font-heading font-extrabold text-4xl text-[#1574FF] flex items-baseline gap-1.5">
                    <span>{overviewStats.avgRating}</span>
                    <span className="text-base text-[#64748B]">/ 5.0</span>
                  </div>
                  <p className="sub-label text-[#475569] mt-1">
                    Dari {overviewStats.topLevelReviewsCount} ulasan utama cerita
                  </p>
                </div>
                <span className="mt-4 text-xs font-extrabold text-[#059669]">
                  ★ Kepuasan Pendamping Anak
                </span>
              </div>
            </div>

            {/* Ringkasan Cepat Koleksi & Komentar Terbaru */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Daftar Singkat Koleksi Cerita */}
              <div className="lg:col-span-6 bg-white border-2 border-[#DBEAFE] rounded-[30px] p-5 sm:p-6 shadow-lg">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="font-heading font-extrabold text-xl text-[#1574FF]">
                    📚 Koleksi Cerita Aktif
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('cerita')}
                    className="sub-chip px-3 py-1 rounded-full bg-[#E0F2FE] hover:bg-[#BFDBFE] text-[#1574FF] font-extrabold cursor-pointer"
                  >
                    Kelola Semua
                  </button>
                </div>

                <div className="space-y-3">
                  {(catalogStories || []).slice(0, 4).map((story) => (
                    <div
                      key={story.id}
                      className="bg-[#F8FAFC] border border-[#DBEAFE] rounded-2xl p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[#DBEAFE] bg-[#E0F2FE]">
                          <StoryIllustration
                            variant={story.cover}
                            title={story.judul}
                            showCoverTitle={false}
                            sizeVariant="sm"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-heading font-extrabold text-sm sm:text-base text-[#1E293B] truncate">
                            {story.judul}
                          </h3>
                          <p className="sub-help text-[#475569]">
                            {story.kategori} • {story.usia} • {story.pages?.length || 1} Hal.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenEditStory(story)}
                        className="min-h-[36px] px-3 py-1 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-bold text-xs inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Daftar Singkat Ulasan Terbaru */}
              <div className="lg:col-span-6 bg-white border-2 border-[#DBEAFE] rounded-[30px] p-5 sm:p-6 shadow-lg">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="font-heading font-extrabold text-xl text-[#1574FF]">
                    💬 Ulasan &amp; Balasan Terbaru
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('moderasi')}
                    className="sub-chip px-3 py-1 rounded-full bg-[#E0F2FE] hover:bg-[#BFDBFE] text-[#1574FF] font-extrabold cursor-pointer"
                  >
                    Moderasi Semua
                  </button>
                </div>

                {commentsList.length > 0 ? (
                  <div className="space-y-3">
                    {commentsList.slice(0, 4).map((cmt) => (
                      <div
                        key={cmt.id}
                        className="bg-[#F8FAFC] border border-[#DBEAFE] rounded-2xl p-3.5 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-heading font-extrabold text-sm text-[#1E293B]">
                            {cmt.author_name}
                          </span>
                          <span className="text-xs font-bold text-[#1574FF] truncate max-w-[50%]">
                            {cmt.story_title}
                          </span>
                        </div>
                        <p className="sub-help text-[#475569] line-clamp-2">
                          {cmt.comment}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-[#64748B]">
                    Belum ada ulasan atau komentar yang masuk.
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ===================================================================
            TAB 2: KELOLA KOLEKSI CERITA
           =================================================================== */}
        {activeTab === 'cerita' && (
          <section aria-label="Kelola Koleksi Cerita" className="space-y-5">
            <div className="bg-[#E0F2FE] text-[#1E293B] rounded-[28px] p-5 sm:p-6 border-2 border-[#93C5FD] shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF]">
                  Katalog Koleksi Cerita BUKUNA ({catalogStories.length} Cerita)
                </h2>
                <p className="sub-section text-[#334155] mt-0.5">
                  Setiap cerita yang ditambah atau diubah di sini langsung tersinkron ke Beranda, Koleksi, dan Halaman Membaca.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddStory}
                className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white border-2 border-[#FFF200] font-heading font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-lg shrink-0 cursor-pointer"
              >
                <Plus className="w-5 h-5" />
                <span>+ Tambah Cerita Baru</span>
              </button>
            </div>

            {initialLoading && catalogStories.length === 0 ? (
              <div className="py-12 text-center bg-white rounded-[30px] border-2 border-[#DBEAFE] shadow-md">
                <Sparkles className="w-10 h-10 text-[#1574FF] mx-auto mb-2" />
                <p className="font-heading font-bold text-lg text-[#1E293B]">
                  Memuat katalog cerita dari Supabase...
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {catalogStories.map((story) => {
                  const pageCount = Array.isArray(story.pages)
                    ? story.pages.length
                    : 1;

                  return (
                    <article
                      key={story.id}
                      className="bg-white border-2 border-[#DBEAFE] rounded-[28px] overflow-hidden shadow-lg flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative aspect-[4/3.4] w-full bg-[#E0F2FE] overflow-hidden">
                          <StoryIllustration
                            variant={story.cover}
                            title={story.judul}
                            alt={story.coverAlt || story.judul}
                            showCoverTitle={false}
                            sizeVariant="sm"
                            className="w-full h-full"
                          />
                          <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="sub-chip px-3 py-1 rounded-full bg-white/95 text-[#1574FF] border border-[#DBEAFE] shadow-sm">
                                {story.kategori}
                              </span>
                              {Boolean(story.is_premium) && (
                                <span className="sub-chip px-2.5 py-1 rounded-full bg-[#FF40E9] text-white border-2 border-[#FFF200] inline-flex items-center gap-1 shadow-md">
                                  <Crown className="w-3 h-3 text-[#FFF200]" />
                                  <span>PREMIUM</span>
                                </span>
                              )}
                            </div>
                            <span className="sub-chip px-3 py-1 rounded-full bg-[#FF4817] text-white shadow-md">
                              {story.usia}
                            </span>
                          </div>
                        </div>

                        <div className="p-4 sm:p-5">
                          <span className="text-xs font-bold text-[#1574FF] block truncate">
                            Slug: /{story.slug || story.id} • {pageCount} Halaman
                          </span>
                          <h3 className="mt-1 font-heading font-extrabold text-xl text-[#1E293B] line-clamp-1">
                            {story.judul}
                          </h3>
                          <p className="sub-help mt-1.5 text-[#475569] line-clamp-2">
                            {story.sinopsis}
                          </p>
                          {(story.pesanMoral || story.moral_value) && (
                            <p className="mt-2 text-xs font-bold text-[#1E293B] bg-[#FEFCE8] border border-[#FDE047] px-3 py-1.5 rounded-xl line-clamp-2">
                              ✨ Pesan Moral: {story.pesanMoral || story.moral_value}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="p-4 sm:p-5 pt-0 flex items-center justify-between gap-2">
                        <Link
                          to={`/cerita/${story.id}`}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#1574FF] hover:bg-[#0D5FD9] text-white font-heading font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat</span>
                        </Link>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditStory(story)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Cerita</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteStory(story)}
                            aria-label={`Hapus cerita ${story.judul}`}
                            className="min-h-[40px] px-3 py-1.5 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] border border-[#FCA5A5] text-[#B91C1C] font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ===================================================================
            TAB 3: MODERASI ULASAN & KOMENTAR
           =================================================================== */}
        {activeTab === 'moderasi' && (
          <section aria-label="Moderasi Ulasan dan Komentar" className="space-y-5">
            <div className="bg-white border-2 border-[#DBEAFE] rounded-[28px] p-5 sm:p-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF]">
                  Moderasi Ulasan &amp; Balasan Komentar ({commentsList.length})
                </h2>
                <p className="sub-section text-[#475569] mt-0.5">
                  Pantau seluruh komentar pada tabel <code className="text-[#FF4817] font-bold">story_comments</code> dan hapus komentar yang tidak sesuai dengan aturan kesantunan ramah anak.
                </p>
              </div>
            </div>

            {initialLoading && commentsList.length === 0 ? (
              <div className="py-12 text-center bg-white rounded-[30px] border-2 border-[#DBEAFE] shadow-md">
                <Sparkles className="w-10 h-10 text-[#1574FF] mx-auto mb-2" />
                <p className="font-heading font-bold text-lg text-[#1E293B]">
                  Memuat daftar komentar dari Supabase...
                </p>
              </div>
            ) : commentsList.length > 0 ? (
              <div className="space-y-3.5">
                {commentsList.map((cmt) => {
                  const isReply = Boolean(cmt.parent_id);
                  const starCount = Math.max(1, Math.min(5, Number(cmt.rating) || 5));

                  return (
                    <article
                      key={cmt.id}
                      className="bg-white border-2 border-[#DBEAFE] rounded-[26px] p-4 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-3 py-0.5 rounded-full text-xs font-extrabold ${
                              isReply
                                ? 'bg-[#1574FF] text-white'
                                : 'bg-[#FF4817] text-white'
                            }`}
                          >
                            {isReply ? '↩ Balasan Komentar' : '★ Ulasan Utama'}
                          </span>

                          <span className="font-heading font-extrabold text-base text-[#1E293B]">
                            {cmt.author_name}
                          </span>

                          <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#1574FF] text-xs font-extrabold uppercase">
                            {cmt.author_role || 'GURU'}
                          </span>

                          {!isReply && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF200] text-[#1E293B] text-xs font-extrabold">
                              <Star className="w-3.5 h-3.5 fill-[#FF4817] text-[#FF4817]" />
                              <span>{starCount}/5</span>
                            </span>
                          )}

                          <span className="text-xs font-semibold text-[#64748B]">
                            • {formatDateId(cmt.created_at)}
                          </span>
                        </div>

                        <p className="sub-body text-[#334155]">
                          {cmt.comment}
                        </p>

                        <div className="text-xs font-bold text-[#475569] flex flex-wrap items-center gap-2">
                          <span>Cerita:</span>
                          <Link
                            to={`/cerita/${cmt.story_id}`}
                            className="px-2.5 py-0.5 rounded-full bg-[#E0F2FE] hover:bg-[#BFDBFE] text-[#1574FF] underline"
                          >
                            {cmt.story_title || cmt.story_id}
                          </Link>
                        </div>
                      </div>

                      <div className="shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteComment(cmt)}
                          className="min-h-[42px] px-4 py-2 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] border-2 border-[#FCA5A5] text-[#B91C1C] font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Hapus Komentar</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border-2 border-[#DBEAFE] rounded-[30px] p-10 text-center shadow-md">
                <ShieldCheck className="w-12 h-12 text-[#1574FF] mx-auto mb-2" />
                <h3 className="font-heading font-extrabold text-xl text-[#1E293B]">
                  Belum Ada Komentar Masuk
                </h3>
                <p className="sub-section text-[#475569] mt-1">
                  Seluruh ulasan dan balasan yang ditulis orang tua atau guru akan tampil di sini.
                </p>
              </div>
            )}
          </section>
        )}

        {/* ===================================================================
            TAB 4: DAFTAR PENGGUNA
           =================================================================== */}
        {activeTab === 'pengguna' && (
          <section aria-label="Daftar Pengguna Terdaftar" className="space-y-5">
            <div className="bg-white border-2 border-[#DBEAFE] rounded-[28px] p-5 sm:p-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF]">
                  Daftar Pengguna Terdaftar ({profilesList.length} Akun)
                </h2>
                <p className="sub-section text-[#475569] mt-0.5">
                  Data profil pendamping (Guru, Orang Tua, dan Admin) dari tabel <code className="text-[#FF4817] font-bold">profiles</code> Supabase.
                </p>
              </div>
            </div>

            {initialLoading && profilesList.length === 0 ? (
              <div className="py-12 text-center bg-white rounded-[30px] border-2 border-[#DBEAFE] shadow-md">
                <Sparkles className="w-10 h-10 text-[#1574FF] mx-auto mb-2" />
                <p className="font-heading font-bold text-lg text-[#1E293B]">
                  Memuat daftar pengguna dari Supabase...
                </p>
              </div>
            ) : profilesList.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {profilesList.map((prof) => {
                  const isProfAdmin = String(prof.role).toUpperCase() === 'ADMIN';
                  const currentTier = prof.plan_tier || PLAN_TIERS.FREE;
                  const tierMeta = getPlanMetadata(currentTier);
                  const isUpdatingThis = updatingPlanUserId === prof.id;

                  return (
                    <div
                      key={prof.id}
                      className="bg-white border-2 border-[#DBEAFE] rounded-[26px] p-5 shadow-md flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div
                            className={`w-12 h-12 rounded-2xl font-heading font-extrabold text-lg flex items-center justify-center shrink-0 shadow-sm ${
                              isProfAdmin
                                ? 'bg-[#FF4817] text-white border-2 border-[#FFF200]'
                                : 'bg-[#FFF200] text-[#1E293B] border border-[#FDE047]'
                            }`}
                          >
                            {(prof.full_name || 'U').charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-heading font-extrabold text-base sm:text-lg text-[#1E293B] truncate">
                              {prof.full_name}
                            </h3>
                            <p className="sub-help text-[#64748B] flex items-center gap-1 mt-0.5">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>Bergabung: {formatDateId(prof.created_at)}</span>
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full font-heading font-extrabold text-xs uppercase tracking-wider shrink-0 shadow-sm ${
                            isProfAdmin
                              ? 'bg-[#FF4817] text-white'
                              : 'bg-[#E0F2FE] text-[#1574FF]'
                          }`}
                        >
                          {prof.role}
                        </span>
                      </div>

                      {/* Pilihan Paket Keanggotaan (`plan_tier`) */}
                      <div className="pt-3 border-t border-slate-100 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#475569] uppercase tracking-wider inline-flex items-center gap-1">
                            <Crown className="w-3.5 h-3.5 text-[#FF40E9]" />
                            <span>Paket Aktif</span>
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${tierMeta.badgeClass}`}
                          >
                            {tierMeta.name}
                          </span>
                        </div>

                        <div>
                          <label
                            htmlFor={`admin-plan-select-${prof.id}`}
                            className="sr-only"
                          >
                            Ubah plan_tier untuk {prof.full_name}
                          </label>
                          <select
                            id={`admin-plan-select-${prof.id}`}
                            value={currentTier}
                            disabled={isUpdatingThis}
                            onChange={(e) =>
                              handleChangeUserPlanTier(prof, e.target.value)
                            }
                            className="w-full min-h-[40px] rounded-xl bg-[#F8FAFC] border-2 border-[#DBEAFE] px-3 py-1.5 text-xs sm:text-sm font-bold text-[#1E293B] focus:outline-none focus:border-[#1574FF] cursor-pointer"
                          >
                            <option value={PLAN_TIERS.FREE}>
                              FREE — General (Gratis)
                            </option>
                            <option value={PLAN_TIERS.PREMIUM_GENERAL}>
                              PREMIUM_GENERAL — Premium General
                            </option>
                            <option value={PLAN_TIERS.PREMIUM_GURU}>
                              PREMIUM_GURU — Premium Khusus Guru
                            </option>
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border-2 border-[#DBEAFE] rounded-[30px] p-10 text-center shadow-md">
                <User className="w-12 h-12 text-[#1574FF] mx-auto mb-2" />
                <h3 className="font-heading font-extrabold text-xl text-[#1E293B]">
                  Belum Ada Pengguna Terdaftar
                </h3>
              </div>
            )}
          </section>
        )}

        {/* ===================================================================
            TAB 5: VERIFIKASI PERMINTAAN UPGRADE QRIS (PENDING TRANSACTIONS)
           =================================================================== */}
        {activeTab === 'pembayaran' && (
          <section
            aria-label="Permintaan Upgrade Bukuna Premium"
            className="space-y-5"
          >
            <div className="bg-white border-2 border-[#DBEAFE] rounded-[28px] p-5 sm:p-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF]">
                  Permintaan Upgrade Bukuna Premium ({pendingTransactions.length} Menunggu)
                </h2>
                <p className="sub-section text-[#475569] mt-0.5">
                  Daftar konfirmasi pembayaran Simulasi QRIS berstatus{' '}
                  <code className="text-[#FF4817] font-bold">PENDING</code> dari tabel{' '}
                  <code className="text-[#FF4817] font-bold">public.transactions</code>.
                </p>
              </div>
            </div>

            {initialLoading && pendingTransactions.length === 0 ? (
              <div className="py-12 text-center bg-white rounded-[30px] border-2 border-[#DBEAFE] shadow-md">
                <Sparkles className="w-10 h-10 text-[#1574FF] mx-auto mb-2" />
                <p className="font-heading font-bold text-lg text-[#1E293B]">
                  Memuat daftar permintaan upgrade dari Supabase...
                </p>
              </div>
            ) : pendingTransactions.length > 0 ? (
              <div className="space-y-3.5">
                {pendingTransactions.map((tx) => renderPendingTransactionRow(tx))}
              </div>
            ) : (
              <div className="bg-white border-2 border-[#DBEAFE] rounded-[30px] p-10 text-center shadow-md">
                <CheckCircle2 className="w-12 h-12 text-[#00D614] mx-auto mb-2" />
                <h3 className="font-heading font-extrabold text-xl text-[#1E293B]">
                  Tidak Ada Permintaan Upgrade yang Menunggu
                </h3>
                <p className="sub-section text-[#475569] mt-1">
                  Seluruh pengajuan pembayaran QRIS Bukuna Premium yang berstatus PENDING akan muncul di sini.
                </p>
              </div>
            )}
          </section>
        )}
      </main>

      {/* =====================================================================
          MODAL TAMBAH / EDIT CERITA (TAB 2)
         ===================================================================== */}
      {storyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-story-title"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-3xl bg-white border-4 border-[#1574FF] rounded-[32px] p-5 sm:p-7 shadow-2xl my-8 max-h-[90vh] overflow-y-auto text-[#1E293B]">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <span className="sub-chip px-3 py-0.5 rounded-full bg-[#FF4817] text-white">
                  {isEditingStory ? 'Mode Edit Cerita' : 'Koleksi Cerita Baru'}
                </span>
                <h2
                  id="modal-story-title"
                  className="font-heading font-extrabold text-2xl text-[#1574FF] mt-1"
                >
                  {isEditingStory ? 'Edit Cerita Koleksi' : 'Tambah Cerita Baru'}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setStoryModalOpen(false)}
                aria-label="Tutup form cerita"
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-[#1E293B] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {storyFormError && (
              <div
                role="alert"
                className="mt-4 rounded-2xl bg-[#FEE2E2] border-2 border-[#FCA5A5] px-4 py-3 text-xs sm:text-sm font-bold text-[#B91C1C] flex items-center gap-2"
              >
                <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0" />
                <span>{storyFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveStorySubmit} noValidate className="mt-5 space-y-4">
              {/* Baris 1: Judul Cerita & Slug Otomatis */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput
                  id="admin-story-title"
                  name="title"
                  label="Judul Cerita *"
                  value={storyForm.title}
                  onChange={handleTitleChange}
                  placeholder="Contoh: Kancil dan Sahabat Hutan"
                />

                <TextInput
                  id="admin-story-slug"
                  name="slug"
                  label="Slug URL Otomatis *"
                  value={storyForm.slug}
                  onChange={handleSlugChange}
                  placeholder="kancil-dan-sahabat-hutan"
                />
              </div>

              {/* Baris 2: Kategori Tema & Kategori Usia */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="admin-story-category"
                    className="sub-form-label block text-[#1E293B] mb-1.5 pl-1"
                  >
                    Kategori Tema
                  </label>
                  <select
                    id="admin-story-category"
                    name="category"
                    value={storyForm.category}
                    onChange={(e) =>
                      setStoryForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-full bg-[#F8FAFC] text-[#1E293B] font-bold text-sm sm:text-base border-2 border-slate-200 focus:border-[#1574FF] focus:outline-none"
                  >
                    {ADMIN_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-story-age"
                    className="sub-form-label block text-[#1E293B] mb-1.5 pl-1"
                  >
                    Kategori Usia Pembaca
                  </label>
                  <select
                    id="admin-story-age"
                    name="age_category"
                    value={storyForm.age_category}
                    onChange={(e) =>
                      setStoryForm((prev) => ({ ...prev, age_category: e.target.value }))
                    }
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-full bg-[#F8FAFC] text-[#1E293B] font-bold text-sm sm:text-base border-2 border-slate-200 focus:border-[#1574FF] focus:outline-none"
                  >
                    {ADMIN_AGES.map((age) => (
                      <option key={age} value={age}>
                        {age}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Baris 3: URL Gambar Sampul + Pintasan Preset */}
              <div className="bg-[#F8FAFC] border-2 border-[#DBEAFE] rounded-[24px] p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-3">
                    <div className="w-24 h-24 mx-auto rounded-2xl overflow-hidden border-2 border-[#1574FF] bg-[#E0F2FE]">
                      <StoryIllustration
                        variant={storyForm.cover_url}
                        title={storyForm.title}
                        showCoverTitle={false}
                        sizeVariant="sm"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-9 space-y-2.5">
                    <TextInput
                      id="admin-story-cover"
                      name="cover_url"
                      label="URL Gambar Sampul / Tema Ilustrasi"
                      value={storyForm.cover_url}
                      onChange={(e) =>
                        setStoryForm((prev) => ({ ...prev, cover_url: e.target.value }))
                      }
                      placeholder="/stories/kucing-hutan/cover.webp atau https://..."
                    />

                    <div>
                      <span className="text-xs font-bold text-[#1574FF] block mb-1 pl-1">
                        Atau pilih cepat gambar sampul bawaan:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {PRESET_COVER_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              setStoryForm((prev) => ({ ...prev, cover_url: opt.value }))
                            }
                            className={`px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                              storyForm.cover_url === opt.value
                                ? 'bg-[#FF4817] text-white'
                                : 'bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#1E293B]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Baris 4: Sinopsis & Pesan Moral */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="admin-story-synopsis"
                    className="sub-form-label block text-[#1E293B] mb-1.5 pl-1"
                  >
                    Sinopsis Cerita
                  </label>
                  <textarea
                    id="admin-story-synopsis"
                    name="synopsis"
                    rows={3}
                    value={storyForm.synopsis}
                    onChange={(e) =>
                      setStoryForm((prev) => ({ ...prev, synopsis: e.target.value }))
                    }
                    placeholder="Ringkasan singkat isi cerita..."
                    className="w-full rounded-[22px] bg-[#F8FAFC] text-[#1E293B] font-bold text-sm p-3.5 border-2 border-slate-200 focus:border-[#1574FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-story-moral"
                    className="sub-form-label block text-[#1E293B] mb-1.5 pl-1"
                  >
                    Pesan Moral Cerita
                  </label>
                  <textarea
                    id="admin-story-moral"
                    name="moral_value"
                    rows={3}
                    value={storyForm.moral_value}
                    onChange={(e) =>
                      setStoryForm((prev) => ({ ...prev, moral_value: e.target.value }))
                    }
                    placeholder="Nilai kebaikan atau pesan moral yang dipetik anak..."
                    className="w-full rounded-[22px] bg-[#F8FAFC] text-[#1E293B] font-bold text-sm p-3.5 border-2 border-slate-200 focus:border-[#1574FF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Baris 4B: Status Cerita Premium & Panduan Guru (Opsional) */}
              <div className="bg-[#FDF4FF] border-2 border-[#F5D0FE] rounded-[24px] p-4 space-y-3">
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(storyForm.is_premium)}
                    onChange={(e) =>
                      setStoryForm((prev) => ({
                        ...prev,
                        is_premium: e.target.checked,
                      }))
                    }
                    className="w-5 h-5 accent-[#FF40E9] rounded"
                  />
                  <span className="font-heading font-bold text-sm text-[#1E293B]">
                    Tandai sebagai Cerita Premium (is_premium)
                  </span>
                </label>

                <div>
                  <label
                    htmlFor="admin-story-teacher-guide"
                    className="sub-help block text-[#475569] mb-1 pl-1 font-bold"
                  >
                    Panduan Guru / Teacher Guide (opsional — teks atau JSON tujuanBelajar, pertanyaanDiskusi, kegiatanLanjutan)
                  </label>
                  <textarea
                    id="admin-story-teacher-guide"
                    name="teacher_guide"
                    rows={2}
                    value={storyForm.teacher_guide}
                    onChange={(e) =>
                      setStoryForm((prev) => ({
                        ...prev,
                        teacher_guide: e.target.value,
                      }))
                    }
                    placeholder="Kosongkan untuk memakai panduan otomatis dari tema & pesan moral..."
                    className="w-full rounded-[18px] bg-white text-[#1E293B] font-bold text-xs sm:text-sm p-3 border-2 border-slate-200 focus:border-[#1574FF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Baris 5: Isi Cerita per Halaman / Paragraf */}
              <div className="bg-[#E0F2FE]/60 border-2 border-[#DBEAFE] rounded-[26px] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-extrabold text-lg text-[#1574FF]">
                      Isi Cerita per Halaman ({storyForm.pages.length} Halaman)
                    </h3>
                    <p className="sub-help text-[#475569]">
                      Atur gambar ilustrasi dan paragraf cerita untuk setiap halaman buku.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddFormPage}
                    className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#1574FF] hover:bg-[#0D5FD9] text-white font-heading font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Tambah Halaman</span>
                  </button>
                </div>

                <div className="space-y-3.5 max-h-[320px] overflow-y-auto pr-1">
                  {storyForm.pages.map((p, idx) => (
                    <div
                      key={`form-page-${idx}`}
                      className="bg-white border-2 border-[#DBEAFE] rounded-2xl p-3.5 space-y-2.5 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-3 py-0.5 rounded-full bg-[#FFF200] text-[#1E293B] font-heading font-extrabold text-xs">
                          Halaman {idx + 1}
                        </span>
                        {storyForm.pages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveFormPage(idx)}
                            className="px-2.5 py-0.5 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] text-[#B91C1C] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus Hal.</span>
                          </button>
                        )}
                      </div>

                      <TextInput
                        id={`admin-page-img-${idx}`}
                        name={`pageImg_${idx}`}
                        label={`URL Gambar Halaman ${idx + 1}`}
                        value={p.gambar}
                        onChange={(e) =>
                          handlePageFieldChange(idx, 'gambar', e.target.value)
                        }
                        placeholder={storyForm.cover_url || '/stories/kucing-hutan/halaman-1.webp'}
                      />

                      <div>
                        <label
                          htmlFor={`admin-page-text-${idx}`}
                          className="sub-help block text-[#1E293B] font-bold mb-1 pl-1"
                        >
                          Paragraf / Teks Cerita Halaman {idx + 1} *
                        </label>
                        <textarea
                          id={`admin-page-text-${idx}`}
                          name={`pageText_${idx}`}
                          rows={2}
                          value={p.teks}
                          onChange={(e) =>
                            handlePageFieldChange(idx, 'teks', e.target.value)
                          }
                          placeholder={`Tulis isi cerita untuk halaman ${idx + 1}...`}
                          className="font-story w-full rounded-2xl bg-[#FEFCE8] text-[#1E293B] font-bold text-sm sm:text-base p-3 border-2 border-[#FDE047] focus:border-[#1574FF] focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tombol Batal & Simpan Cerita */}
              <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setStoryModalOpen(false)}
                  className="min-h-[46px] px-5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-[#1E293B] font-heading font-bold text-sm cursor-pointer"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={savingStory}
                  className="min-h-[48px] px-7 py-2.5 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white border-2 border-[#FFF200] font-heading font-extrabold text-sm sm:text-base inline-flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {savingStory
                      ? 'Menyimpan...'
                      : isEditingStory
                      ? 'Simpan Perubahan Cerita'
                      : 'Terbitkan ke Koleksi'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL KONFIRMASI HAPUS CERITA
         ===================================================================== */}
      {confirmDeleteStory && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border-4 border-[#FF4817] rounded-[30px] p-6 text-center shadow-2xl text-[#1E293B]">
            <Trash2 className="w-12 h-12 text-[#FF4817] mx-auto mb-2" />
            <h3 className="font-heading font-extrabold text-2xl text-[#1E293B]">
              Hapus Cerita Ini?
            </h3>
            <p className="sub-section text-[#475569] mt-2">
              Apakah Anda yakin ingin menghapus cerita{' '}
              <strong className="text-[#FF4817]">
                &ldquo;{confirmDeleteStory.judul || confirmDeleteStory.title}&rdquo;
              </strong>{' '}
              dari katalog koleksi?
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteStory(null)}
                className="min-h-[44px] px-5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-[#1E293B] font-bold text-sm cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={Boolean(deletingStoryId)}
                onClick={handleConfirmDeleteStory}
                className="min-h-[44px] px-6 py-2 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-sm cursor-pointer shadow-md"
              >
                {deletingStoryId ? 'Menghapus...' : 'Ya, Hapus Cerita'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL KONFIRMASI HAPUS KOMENTAR (MODERASI)
         ===================================================================== */}
      {confirmDeleteComment && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border-4 border-[#FF4817] rounded-[30px] p-6 text-center shadow-2xl text-[#1E293B]">
            <ShieldCheck className="w-12 h-12 text-[#FF4817] mx-auto mb-2" />
            <h3 className="font-heading font-extrabold text-2xl text-[#1E293B]">
              Hapus Komentar Ini?
            </h3>
            <p className="sub-section text-[#475569] mt-2">
              Komentar dari <strong className="text-[#1574FF]">{confirmDeleteComment.author_name}</strong> akan dihapus permanen karena melanggar kebijakan kesantunan BUKUNA.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteComment(null)}
                className="min-h-[44px] px-5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-[#1E293B] font-bold text-sm cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={Boolean(deletingCommentId)}
                onClick={handleConfirmDeleteComment}
                className="min-h-[44px] px-6 py-2 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-sm cursor-pointer shadow-md"
              >
                {deletingCommentId ? 'Menghapus...' : 'Ya, Hapus Komentar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
