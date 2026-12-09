import React from 'react';

const SIZE_CLASSES = {
  // Header mobile (h-10 s/d h-12) & Navbar atas desktop (h-14 = 56px) + Dashboard Admin
  sm: 'h-10 sm:h-12 lg:h-14',
  navbar: 'h-10 sm:h-12 lg:h-14',
  // Tentang Kami & Selesai Membaca
  md: 'h-16 sm:h-20 lg:h-24 max-w-[60vw]',
  // Halaman Masuk & Daftar (h-24 sampai h-32)
  auth: 'h-24 sm:h-28 lg:h-32 max-w-[60vw]',
  // Halaman Pilih Masuk / Daftar (h-32 sampai h-48, maks 60% lebar layar HP)
  choice: 'h-32 sm:h-36 lg:h-40 max-w-[60vw]',
  lg: 'h-32 sm:h-36 lg:h-40 max-w-[60vw]',
  // Splash Screen (h-32 sampai h-48, maks 60% lebar layar HP)
  hero: 'h-36 sm:h-44 lg:h-48 max-w-[60vw]',
};

/**
 * Komponen reusable <Logo /> resmi BUKUNA (versi stiker baru berasio ~1,64:1).
 * Menggunakan tinggi responsif (h-*) dengan w-auto & object-contain tanpa filter/bayangan tambahan
 * serta srcset 1x (WebP 800px) & 2x (PNG resolusi penuh) agar selalu tajam dan proporsional.
 */
export default function Logo({ size = 'md', className = '' }) {
  const heightClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const isFileProtocol =
    typeof window !== 'undefined' &&
    window.location &&
    window.location.protocol === 'file:';

  const assetBase = isFileProtocol ? 'public/assets' : '/assets';
  const webpSrc = `${assetBase}/logo-bukuna-baru.webp`;
  const hiResPngSrc = `${assetBase}/logo-bukuna-baru.png`;

  return (
    <img
      src={webpSrc}
      srcSet={`${webpSrc} 1x, ${hiResPngSrc} 2x`}
      width={800}
      height={489}
      alt="Logo Bukuna"
      decoding="async"
      draggable={false}
      className={`${heightClass} w-auto object-contain shrink-0 select-none ${className}`.trim()}
    />
  );
}
