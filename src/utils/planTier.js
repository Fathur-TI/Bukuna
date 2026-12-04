/**
 * Utilitas Sistem Paket Keanggotaan BUKUNA (`FREE`, `PREMIUM_GENERAL`, `PREMIUM_GURU`),
 * Personalisasi Nama Anak, dan Panduan Guru (src/utils/planTier.js).
 */

export const PLAN_TIERS = {
  FREE: 'FREE',
  PREMIUM_GENERAL: 'PREMIUM_GENERAL',
  PREMIUM_GURU: 'PREMIUM_GURU',
};

export const FREE_CUSTOM_STORY_LIMIT = 2;

export const PLAN_CATALOG = [
  {
    id: PLAN_TIERS.FREE,
    name: 'General (Gratis)',
    shortLabel: 'Gratis',
    badgeLabel: 'Paket Dasar',
    priceAmount: 0,
    priceLabel: 'Rp 0 / selamanya',
    tagline: 'Mulai petualangan membaca ceria bersama si kecil di rumah.',
    accentBg: 'bg-white',
    badgeClass: 'bg-[#DBEAFE] text-[#1574FF]',
    borderClass: 'border-[#BFDBFE]',
    features: [
      'Membaca seluruh koleksi cerita dasar Bukuna',
      'Custom cerita sendiri maksimal 2 cerita',
      'Akses kuis interaktif standar setelah cerita',
      'Simpan cerita ke Favorit & Koleksi pribadi',
    ],
    limitations: [
      'Tanpa Audio Storybook & Baca Otomatis',
      'Tanpa personalisasi nama anak di dalam cerita',
      'Tanpa fitur khusus Guru (Proyektor & Cetak PDF)',
    ],
  },
  {
    id: PLAN_TIERS.PREMIUM_GENERAL,
    name: 'Premium General',
    shortLabel: 'Premium',
    badgeLabel: 'Favorit Keluarga',
    priceAmount: 29000,
    priceLabel: 'Rp 29.000',
    tagline: 'Pengalaman membaca imajinatif dengan suara interaktif & nama anak!',
    accentBg: 'bg-white',
    badgeClass: 'bg-[#FF40E9] text-white',
    borderClass: 'border-[#FF40E9]',
    highlighted: true,
    features: [
      'Custom cerita buatan sendiri tak terbatas (Unlimited)',
      'Audio Storybook (suara Bahasa Indonesia) & Baca Otomatis',
      'Personalisasi nama anak menjadi tokoh utama cerita',
      'Akses kuis lengkap beserta cerita buatan pengguna',
    ],
  },
  {
    id: PLAN_TIERS.PREMIUM_GURU,
    name: 'Premium Khusus Guru',
    shortLabel: 'Premium Guru',
    badgeLabel: 'Terlengkap Untuk Kelas',
    priceAmount: 49000,
    priceLabel: 'Rp 49.000',
    tagline: 'Perangkat mengajar lengkap untuk TK/PAUD dan SD kelas awal.',
    accentBg: 'bg-white',
    badgeClass: 'bg-[#FFF200] text-[#1E293B]',
    borderClass: 'border-[#1574FF]',
    features: [
      'Semua fitur Premium General (Audio, Personalisasi, Unlimited)',
      'Mode Presentasi Kelas (layar penuh & font besar proyektor)',
      'Cetak PDF Cerita HD siap cetak di kelas & keluarga',
      'Cetak Lembar Aktivitas (diskusi, mencocokkan & mewarnai)',
      'Panel Panduan Guru (tujuan belajar, diskusi & lanjutan)',
    ],
  },
];

export function normalizePlanTier(rawTier) {
  const upper = String(rawTier || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');

  if (
    upper === 'PREMIUM_GURU' ||
    upper === 'GURU_PREMIUM' ||
    upper === 'PREMIUM_KHUSUS_GURU'
  ) {
    return PLAN_TIERS.PREMIUM_GURU;
  }
  if (upper === 'PREMIUM_GENERAL' || upper === 'PREMIUM') {
    return PLAN_TIERS.PREMIUM_GENERAL;
  }
  return PLAN_TIERS.FREE;
}

export function getPlanMetadata(planTier) {
  const normalized = normalizePlanTier(planTier);
  return (
    PLAN_CATALOG.find((p) => p.id === normalized) || PLAN_CATALOG[0]
  );
}

export function getEffectivePlanInfo(user) {
  if (!user) {
    return {
      planTier: PLAN_TIERS.FREE,
      isAdmin: false,
      hasPremiumGeneral: false,
      hasPremiumGuru: false,
      customStoryLimit: FREE_CUSTOM_STORY_LIMIT,
      planLabel: 'General (Gratis)',
      planShortLabel: 'Gratis',
    };
  }

  const isAdmin =
    user.isAdmin === true ||
    String(user.role || '').toUpperCase() === 'ADMIN' ||
    String(user.peran || '').toUpperCase() === 'ADMIN';

  const rawTier = normalizePlanTier(user.plan_tier || user.planTier);
  const meta = getPlanMetadata(rawTier);

  const hasPremiumGuru = isAdmin || rawTier === PLAN_TIERS.PREMIUM_GURU;
  const hasPremiumGeneral =
    isAdmin ||
    rawTier === PLAN_TIERS.PREMIUM_GURU ||
    rawTier === PLAN_TIERS.PREMIUM_GENERAL;

  return {
    planTier: rawTier,
    isAdmin,
    hasPremiumGeneral,
    hasPremiumGuru,
    customStoryLimit: hasPremiumGeneral ? null : FREE_CUSTOM_STORY_LIMIT,
    planLabel: isAdmin ? 'Admin (Akses Penuh)' : meta.name,
    planShortLabel: isAdmin ? 'Admin' : meta.shortLabel,
  };
}

/**
 * Mendeteksi nama tokoh utama cerita agar mudah diganti dengan nama anak.
 */
export function detectMainCharacterName(story) {
  if (!story || typeof story !== 'object') return 'Rodri';

  if (story.main_character && String(story.main_character).trim()) {
    return String(story.main_character).trim();
  }

  const idOrSlug = String(story.slug || story.id || '').toLowerCase();
  if (idOrSlug.includes('kucing') || idOrSlug.includes('rodri')) {
    return 'Rodri';
  }
  if (idOrSlug.includes('langit') || idOrSlug.includes('balon')) {
    return 'Langit';
  }

  const combined = `${story.sinopsis || story.synopsis || ''} ${
    (Array.isArray(story.pages) && story.pages[0] && (story.pages[0].teks || story.pages[0].text)) || ''
  }`;

  const matchNamed = combined.match(
    /(?:bernama|namanya)\s+([A-Z][a-zA-Z\u00C0-\u00FF]+)/
  );
  if (matchNamed && matchNamed[1]) {
    return matchNamed[1];
  }

  return '';
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Mengganti kemunculan nama tokoh utama (atau placeholder [NAMA]) menjadi nama anak.
 */
export function personalizeStoryText(text, targetCharacter, childName) {
  const source = typeof text === 'string' ? text : '';
  const cleanChild = typeof childName === 'string' ? childName.trim() : '';
  if (!source || !cleanChild) return source;

  let result = source.replace(/\[NAMA\]|\{\{nama\}\}/gi, cleanChild);

  const cleanTarget =
    typeof targetCharacter === 'string' ? targetCharacter.trim() : '';
  if (cleanTarget && cleanTarget.toLowerCase() !== cleanChild.toLowerCase()) {
    const pattern = new RegExp(`\\b${escapeRegExp(cleanTarget)}\\b`, 'gi');
    result = result.replace(pattern, cleanChild);
  }

  return result;
}

function splitToList(val) {
  if (Array.isArray(val)) {
    return val.map((item) => String(item || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split(/\r?\n|•|;/)
      .map((line) => line.replace(/^[-*\d.)\s]+/, '').trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Mengambil atau menghasilkan Panduan Guru terstruktur untuk cerita tertentu.
 */
export function getTeacherGuideForStory(story) {
  const title = (story && (story.judul || story.title)) || 'Cerita Anak Bukuna';
  const kategori = (story && (story.kategori || story.category)) || 'Karakter';
  const usia = (story && (story.usia || story.age_group || story.age_category)) || '4-5 Tahun';
  const moral =
    (story && (story.moral_lesson || story.moral_value || story.pesanMoral)) || '';
  const mainChar = detectMainCharacterName(story) || 'tokoh utama';

  const slug = String((story && (story.slug || story.id)) || '').toLowerCase();

  let defaultGuide;
  if (slug.includes('kucing') && slug.includes('hutan')) {
    defaultGuide = {
      tujuanBelajar: [
        'Anak mampu mengenali nilai keberanian saat menghadapi hal baru di lingkungan sekitar.',
        'Anak memahami pentingnya sikap suka menolong teman yang sedang kesulitan.',
        'Anak belajar mengungkapkan rasa syukur dan kasih sayang terhadap keluarga di rumah.',
      ],
      pertanyaanDiskusi: [
        'Apa yang ditemukan Rodri di balik pohon ek tua di hutan?',
        'Bagaimana sikap Rodri ketika bertemu Pipi si tupai terbang yang tersesat?',
        'Mengapa Rodri tetap merasa bahwa rumah adalah tempat yang paling hangat?',
      ],
      kegiatanLanjutan: [
        'Bermain peran sederhana: anak memperagakan cara menyapa dan menolong teman yang kebingungan.',
        'Menggambar "Pintu Ajaib Impian" dan menceritakan isi taman di baliknya di depan kelas.',
        'Menceritakan satu kebaikan yang pernah dilakukan anak untuk teman atau keluarga hari ini.',
      ],
    };
  } else if (slug.includes('langit') && slug.includes('balon')) {
    defaultGuide = {
      tujuanBelajar: [
        'Anak mengenal ragam warna serta mengaitkannya dengan emosi positif dan keceriaan.',
        'Anak berlatih berbagi semangat dan empati kepada teman-teman sebaya.',
        'Anak mengembangkan kreativitas berbahasa melalui pesan harapan sederhana.',
      ],
      pertanyaanDiskusi: [
        'Warna balon apa saja yang muncul dalam cerita Langit?',
        'Pesan baik apa yang dituliskan Langit dan teman-temannya pada kartu balon?',
        'Jika kamu punya balon ajaib, harapan baik apa yang ingin kamu kirimkan untuk temanmu?',
      ],
      kegiatanLanjutan: [
        'Membuat "Kartu Harapan Pelangi" dari kertas lipat warna-warni untuk ditempel di papan kelas.',
        'Permainan mengelompokkan benda di kelas berdasarkan warna balon dalam cerita.',
        'Membagikan kartu ucapan penyemangat kepada teman sebangku.',
      ],
    };
  } else {
    defaultGuide = {
      tujuanBelajar: [
        `Anak memahami alur awal, tengah, dan akhir dari cerita "${title}" (usia ${usia}).`,
        `Anak mengenal nilai karakter positif pada tema ${kategori}${
          moral ? `: ${moral}` : ''
        }.`,
        'Anak berani menceritakan kembali kejadian favorit dengan kosakata sendiri.',
      ],
      pertanyaanDiskusi: [
        `Siapa tokoh yang kamu sukai dalam cerita "${title}" dan mengapa?`,
        `Apa tantangan yang dihadapi ${mainChar} di tengah cerita?`,
        moral
          ? `Bagaimana kita bisa menerapkan pesan "${moral}" di sekolah maupun di rumah?`
          : 'Pelajaran baik apa yang bisa kita praktikkan bersama teman setelah membaca cerita ini?',
      ],
      kegiatanLanjutan: [
        'Menggambar adegan paling berkesan dari cerita lalu menceritakan alasannya kepada guru atau orang tua.',
        'Menyusun kembali urutan 3 peristiwa penting dalam cerita secara lisan bersama kelompok kecil.',
        'Latihan praktik perilaku baik sesuai pesan moral cerita selama satu minggu.',
      ],
    };
  }

  const rawGuide = story && story.teacher_guide;
  if (!rawGuide) {
    return defaultGuide;
  }

  let parsed = rawGuide;
  if (typeof rawGuide === 'string') {
    const trimmed = rawGuide.trim();
    if (!trimmed) return defaultGuide;
    if (trimmed.startsWith('{')) {
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        const lines = splitToList(trimmed);
        return {
          tujuanBelajar: lines.length > 0 ? lines : defaultGuide.tujuanBelajar,
          pertanyaanDiskusi: defaultGuide.pertanyaanDiskusi,
          kegiatanLanjutan: defaultGuide.kegiatanLanjutan,
        };
      }
    } else {
      const lines = splitToList(trimmed);
      return {
        tujuanBelajar: lines.length > 0 ? lines : defaultGuide.tujuanBelajar,
        pertanyaanDiskusi: defaultGuide.pertanyaanDiskusi,
        kegiatanLanjutan: defaultGuide.kegiatanLanjutan,
      };
    }
  }

  if (parsed && typeof parsed === 'object') {
    const tujuan = splitToList(
      parsed.tujuanBelajar || parsed.learning_objectives || parsed.objectives
    );
    const diskusi = splitToList(
      parsed.pertanyaanDiskusi || parsed.discussion_questions || parsed.questions
    );
    const lanjutan = splitToList(
      parsed.kegiatanLanjutan || parsed.follow_up_activities || parsed.activities
    );
    return {
      tujuanBelajar: tujuan.length > 0 ? tujuan : defaultGuide.tujuanBelajar,
      pertanyaanDiskusi:
        diskusi.length > 0 ? diskusi : defaultGuide.pertanyaanDiskusi,
      kegiatanLanjutan:
        lanjutan.length > 0 ? lanjutan : defaultGuide.kegiatanLanjutan,
    };
  }

  return defaultGuide;
}
