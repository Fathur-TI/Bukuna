import React from 'react';
import { X } from 'lucide-react';
import PricingPlansView from './PricingPlansView';
import { useBukuna } from '../context/BukunaContext';

/**
 * Modal Global Paket Langganan ("Bukuna Premium") — src/components/PricingModal.jsx
 */
export default function PricingModal() {
  const { pricingModalOpen, pricingModalReason, closePricingModal } = useBukuna();

  if (!pricingModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Paket Keanggotaan Bukuna Premium"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={closePricingModal}
    >
      <div
        className="w-full max-w-[1120px] bg-[#FFFDF5] border-4 border-[#1574FF] rounded-[34px] p-5 sm:p-8 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closePricingModal}
          aria-label="Tutup modal paket"
          className="sticky top-0 float-right w-10 h-10 rounded-full bg-[#1574FF] hover:bg-[#FF4817] text-white border-2 border-white flex items-center justify-center transition-colors cursor-pointer z-20 shadow-md"
        >
          <X className="w-5 h-5" />
        </button>

        <PricingPlansView
          reason={pricingModalReason}
          inModal={true}
          onCloseModal={closePricingModal}
        />
      </div>
    </div>
  );
}
