import React from 'react';
import Header from '../components/Header';
import Navigation from '../components/Navigation';
import PricingPlansView from '../components/PricingPlansView';

/**
 * Halaman Perbandingan Paket Langganan BUKUNA (/paket) — src/pages/PricingPage.jsx
 */
export default function PricingPage() {
  return (
    <div className="bukuna-doodle-bg min-h-screen flex flex-col pb-24 lg:pb-12">
      <Header />

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 pt-5 pb-10">
        <div className="bg-white border-2 border-[#DBEAFE] rounded-[34px] p-5 sm:p-8 shadow-xl">
          <PricingPlansView inModal={false} />
        </div>
      </main>

      <Navigation />
    </div>
  );
}
