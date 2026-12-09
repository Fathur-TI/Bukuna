import { isIndexedDbImageId, getCachedImageUrl } from '../services/storyStorage';
import {
  detectMainCharacterName,
  personalizeStoryText,
  getTeacherGuideForStory,
} from './planTier';

/**
 * Utilitas Cetak PDF Cerita HD & Lembar Aktivitas Khusus Guru (src/utils/printStoryKit.js)
 * - Membuka jendela cetak bersih A4 dengan font Fredoka & Andika serta aksen warna Bukuna.
 * - Mengganti nama tokoh utama jika personalisasi nama anak diisi.
 */

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolvePrintableImageUrl(rawImg) {
  if (!rawImg || typeof rawImg !== 'string') return '';
  if (rawImg.startsWith('http://') || rawImg.startsWith('https://') || rawImg.startsWith('data:image/') || rawImg.startsWith('blob:')) {
    return rawImg;
  }
  if (isIndexedDbImageId(rawImg)) {
    return getCachedImageUrl(rawImg) || '';
  }
  if (rawImg.startsWith('/')) {
    if (typeof window !== 'undefined' && window.location) {
      if (window.location.protocol === 'file:') {
        return `public${rawImg}`;
      }
      return `${window.location.origin}${rawImg}`;
    }
    return rawImg;
  }
  return '';
}

function openPrintDocument(title, bodyHtml) {
  if (typeof window === 'undefined') {
    return { ok: false, error: 'Lingkungan peramban tidak mendukung fitur cetak.' };
  }

  const printWin = window.open('', '_blank', 'width=980,height=820');
  if (!printWin) {
    return {
      ok: false,
      error: 'Jendela cetak diblokir oleh peramban (Popup Blocker). Izinkan pop-up untuk mencetak PDF.',
    };
  }

  const hiResLogoUrl = resolvePrintableImageUrl('/assets/logo-bukuna-baru.png');

  const html = [
    '<!doctype html>',
    '<html lang="id">',
    '<head>',
    '  <meta charset="utf-8" />',
    `  <title>${escapeHtml(title)}</title>`,
    '  <link rel="preconnect" href="https://fonts.googleapis.com" />',
    '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
    '  <link href="https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Fredoka:wght@500;600;700&display=swap" rel="stylesheet" />',
    '  <style>',
    '    @page { size: A4; margin: 14mm; }',
    '    * { box-sizing: border-box; }',
    '    body { margin: 0; font-family: "Fredoka", sans-serif; color: #062D2C; background: #FFFFFF; line-height: 1.55; }',
    '    .toolbar { position: sticky; top: 0; z-index: 20; background: #005E5C; color: #FFE9B0; padding: 12px 20px; display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 4px solid #E07030; }',
    '    .toolbar button { background: #E07030; color: #FFFFFF; border: 2px solid #FFE9B0; border-radius: 999px; padding: 8px 18px; font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 14px; cursor: pointer; }',
    '    .page-sheet { max-width: 780px; margin: 18px auto; padding: 24px; border: 3px solid #1FAFAA; border-radius: 24px; background: #FFFFFF; break-inside: avoid; page-break-inside: avoid; }',
    '    .cover-sheet { background: linear-gradient(160deg, #007A78 0%, #005E5C 100%); color: #FFFFFF; border-color: #E07030; text-align: center; padding: 32px 28px; }',
    '    .badge { display: inline-block; background: #E07030; color: #FFFFFF; padding: 4px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }',
    '    .badge-cream { background: #FFE9B0; color: #052625; }',
    '    .cover-img { width: 100%; max-width: 360px; max-height: 320px; object-fit: cover; border-radius: 20px; border: 4px solid #FFE9B0; margin: 18px auto; display: block; }',
    '    .story-page-img { width: 100%; max-height: 360px; object-fit: contain; background: #F0FAFA; border-radius: 18px; border: 2px solid #1FAFAA; display: block; margin-bottom: 16px; }',
    '    .story-text { font-family: "Andika", sans-serif; font-size: 20px; font-weight: 700; line-height: 1.75; color: #042423; background: #FFFDF5; border-left: 6px solid #E07030; padding: 14px 18px; border-radius: 12px; }',
    '    .moral-box { margin-top: 16px; background: rgba(255, 233, 176, 0.16); border: 2px solid #FFE9B0; border-radius: 16px; padding: 12px 16px; color: #FFE9B0; text-align: left; }',
    '    .ws-header { background: #007A78; color: #FFFFFF; border-radius: 18px; padding: 18px 22px; border-bottom: 4px solid #E07030; margin-bottom: 16px; }',
    '    .ws-meta { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 18px; font-size: 14px; font-weight: 600; }',
    '    .ws-field { border-bottom: 2px dashed #007A78; padding-bottom: 4px; }',
    '    .ws-section { border: 2px solid #1FAFAA; border-radius: 18px; padding: 16px 18px; margin-bottom: 16px; break-inside: avoid; }',
    '    .ws-line { height: 26px; border-bottom: 1.5px dashed #7AB8B6; margin-top: 6px; }',
    '    .draw-box { height: 220px; border: 3px dashed #E07030; border-radius: 18px; background: #FFFDF7; display: flex; align-items: flex-end; justify-content: center; padding: 12px; color: #64748B; font-size: 13px; }',
    '    .match-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 10px; }',
    '    .match-item { border: 2px solid #007A78; border-radius: 12px; padding: 10px 12px; background: #F4FBFB; font-family: "Andika", sans-serif; font-size: 14px; font-weight: 700; }',
    '    @media print { .no-print { display: none !important; } .page-sheet { margin: 0 0 14px 0; box-shadow: none; } body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }',
    '  </style>',
    '</head>',
    '<body>',
    '  <div class="toolbar no-print">',
    `    <span style="display:inline-flex; align-items:center; gap:10px;">${hiResLogoUrl ? `<img src="${escapeHtml(hiResLogoUrl)}" alt="Logo Bukuna" style="height:38px; width:auto; object-fit:contain;" />` : ''}<strong>Print HD</strong> — ${escapeHtml(title)}</span>`,
    '    <button type="button" onclick="window.print()">Cetak / Simpan PDF</button>',
    '  </div>',
    bodyHtml,
    '  <script>',
    '    window.addEventListener("load", function() { setTimeout(function() { try { window.focus(); window.print(); } catch (e) {} }, 450); });',
    '  </script>',
    '</body>',
    '</html>',
  ].join('\n');

  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
  return { ok: true };
}

/**
 * Mencetak versi PDF Cerita HD (halaman sampul + tiap halaman cerita lengkap & jernih)
 */
export function printStoryHdPdf(story, childName = '') {
  if (!story) {
    return { ok: false, error: 'Data cerita tidak ditemukan.' };
  }

  const targetChar = detectMainCharacterName(story);
  const cleanTitle = personalizeStoryText(
    story.judul || story.title || 'Cerita Bukuna',
    targetChar,
    childName
  );
  const cleanSynopsis = personalizeStoryText(
    story.sinopsis || story.synopsis || '',
    targetChar,
    childName
  );
  const moral = story.moral_lesson || story.moral_value || story.pesanMoral || '';
  const coverUrl = resolvePrintableImageUrl(story.cover || story.cover_url);
  const pages = Array.isArray(story.pages) ? story.pages : [];

  const hiResLogoUrl = resolvePrintableImageUrl('/assets/logo-bukuna-baru.png');
  const coverHtml = [
    '<section class="page-sheet cover-sheet">',
    hiResLogoUrl
      ? `  <div style="margin-bottom:12px;"><img src="${escapeHtml(hiResLogoUrl)}" alt="Logo Bukuna" style="height:64px; width:auto; object-fit:contain;" /></div>`
      : '',
    `  <span class="badge">${escapeHtml(story.kategori || 'Cerita Anak')} • ${escapeHtml(story.usia || '4-5 Tahun')}</span>`,
    `  <h1 style="font-size:32px; color:#FFE9B0; margin:14px 0 8px 0;">${escapeHtml(cleanTitle)}</h1>`,
    childName && childName.trim()
      ? `  <p style="margin:0 0 8px 0;"><span class="badge badge-cream">Edisi Spesial untuk: ${escapeHtml(childName.trim())}</span></p>`
      : '',
    coverUrl
      ? `  <img class="cover-img" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(cleanTitle)}" />`
      : '',
    cleanSynopsis
      ? `  <p style="font-family:Andika,sans-serif; font-size:16px; color:#FFFFFF; max-width:600px; margin:10px auto 0 auto;">${escapeHtml(cleanSynopsis)}</p>`
      : '',
    moral
      ? `  <div class="moral-box"><strong style="display:block; margin-bottom:4px;">Pesan Moral Cerita:</strong><span>${escapeHtml(moral)}</span></div>`
      : '',
    `  <p style="margin-top:16px; font-size:12px; color:#FFE9B0;">Diterbitkan untuk Pembelajaran Ramah Anak — BUKUNA</p>`,
    '</section>',
  ].join('\n');

  const pagesHtml = pages
    .map((p, idx) => {
      const pageImg = resolvePrintableImageUrl((p && p.gambar) || story.cover);
      const pageText = personalizeStoryText(
        (p && (p.teks || p.text)) || '',
        targetChar,
        childName
      );
      return [
        '<section class="page-sheet">',
        '  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">',
        `    <span class="badge" style="background:#007A78;">Halaman ${idx + 1} dari ${pages.length}</span>`,
        `    <span style="font-size:13px; font-weight:700; color:#005E5C;">${escapeHtml(cleanTitle)}</span>`,
        '  </div>',
        pageImg
          ? `  <img class="story-page-img" src="${escapeHtml(pageImg)}" alt="Halaman ${idx + 1}" />`
          : '',
        `  <div class="story-text">${escapeHtml(pageText)}</div>`,
        '</section>',
      ].join('\n');
    })
    .join('\n');

  return openPrintDocument(`Cerita HD - ${cleanTitle}`, `${coverHtml}\n${pagesHtml}`);
}

/**
 * Mencetak Lembar Aktivitas Siswa Khusus Guru (Pertanyaan Diskusi, Urutan/Mencocokkan, & Kotak Mewarnai)
 */
export function printActivityWorksheet(story, guideOverride = null, childName = '') {
  if (!story) {
    return { ok: false, error: 'Data cerita tidak ditemukan.' };
  }

  const targetChar = detectMainCharacterName(story);
  const cleanTitle = personalizeStoryText(
    story.judul || story.title || 'Cerita Bukuna',
    targetChar,
    childName
  );
  const guide = guideOverride || getTeacherGuideForStory(story);
  const pages = Array.isArray(story.pages) ? story.pages : [];
  const sampleEvents = pages.slice(0, 3).map((p, i) => {
    const txt = personalizeStoryText((p && (p.teks || p.text)) || '', targetChar, childName);
    const shortTxt = txt.length > 95 ? `${txt.slice(0, 95)}...` : txt;
    return { num: i + 1, text: shortTxt || `Adegan cerita halaman ${i + 1}` };
  });

  const diskusiHtml = (guide.pertanyaanDiskusi || [])
    .slice(0, 4)
    .map(
      (q, idx) => [
        `<div style="margin-bottom:12px;">`,
        `  <p style="margin:0; font-family:Andika,sans-serif; font-weight:700; font-size:15px;">${idx + 1}. ${escapeHtml(q)}</p>`,
        '  <div class="ws-line"></div>',
        '  <div class="ws-line"></div>',
        '</div>',
      ].join('\n')
    )
    .join('\n');

  const eventsHtml = sampleEvents
    .map(
      (ev, idx) => [
        '<div class="match-item">',
        `  <span style="color:#E07030;">[ &nbsp; ]</span> ${escapeHtml(ev.text)}`,
        '</div>',
        `<div class="match-item" style="text-align:center;">Urutan Ke- ____ (Pasangkan nomor 1–${sampleEvents.length} atau gambar garis!)</div>`,
      ].join('\n')
    )
    .join('\n');

  const hiResLogoUrl = resolvePrintableImageUrl('/assets/logo-bukuna-baru.png');
  const bodyHtml = [
    '<section class="page-sheet">',
    '  <div class="ws-header" style="display:flex; align-items:center; justify-content:space-between; gap:16px;">',
    '    <div>',
    '      <span class="badge badge-cream">Lembar Aktivitas Siswa — Paket Guru Bukuna</span>',
    `      <h1 style="margin:8px 0 2px 0; font-size:26px; color:#FFE9B0;">Aktivitas Cerita: ${escapeHtml(cleanTitle)}</h1>`,
    `      <p style="margin:0; font-size:13px; color:#FFFFFF;">Kategori: ${escapeHtml(story.kategori || 'Cerita Anak')} • Usia: ${escapeHtml(story.usia || '4-5 Tahun')}</p>`,
    '    </div>',
    hiResLogoUrl
      ? `    <img src="${escapeHtml(hiResLogoUrl)}" alt="Logo Bukuna" style="height:54px; width:auto; object-fit:contain; flex-shrink:0;" />`
      : '',
    '  </div>',
    '  <div class="ws-meta">',
    `    <div class="ws-field">Nama Anak: ${childName && childName.trim() ? escapeHtml(childName.trim()) : ''}</div>`,
    '    <div class="ws-field">Kelompok / Kelas:</div>',
    '    <div class="ws-field">Tanggal:</div>',
    '  </div>',
    '  <div class="ws-section">',
    '    <h2 style="margin:0 0 10px 0; font-size:18px; color:#005E5C;">A. Ayo Berdiskusi Bersama Guru & Orang Tua</h2>',
    diskusiHtml,
    '  </div>',
    sampleEvents.length > 0
      ? [
          '  <div class="ws-section">',
          '    <h2 style="margin:0 0 6px 0; font-size:18px; color:#005E5C;">B. Aktivitas Mengurutkan & Mencocokkan Kejadian Cerita</h2>',
          '    <p style="margin:0 0 8px 0; font-size:13px; color:#334155;">Beri nomor urut kejadian (1, 2, 3) atau tarik garis ke kotak pasangan yang tepat!</p>',
          `    <div class="match-grid">${eventsHtml}</div>`,
          '  </div>',
        ].join('\n')
      : '',
    '  <div class="ws-section">',
    '    <h2 style="margin:0 0 8px 0; font-size:18px; color:#005E5C;">C. Kreasi Mewarnai & Menggambar Adegan Favorit</h2>',
    `    <p style="margin:0 0 10px 0; font-size:13px; color:#334155;">Gambarlah tokoh atau adegan kesukaanmu dari cerita "${escapeHtml(cleanTitle)}" di dalam kotak ini, lalu warnai dengan indah!</p>`,
    '    <div class="draw-box">Area Menggambar &amp; Mewarnai Anak</div>',
    '  </div>',
    '</section>',
  ].join('\n');

  return openPrintDocument(`Lembar Aktivitas - ${cleanTitle}`, bodyHtml);
}
