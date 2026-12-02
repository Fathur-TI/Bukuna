import React from 'react';
import { Sparkles, ArrowRight, Volume2 } from 'lucide-react';
import Mascot from './Mascot';

/**
 * Komponen Umpan Balik Kuis Ramah Anak (src/components/quiz/QuizFeedback.jsx)
 * - Benar: bintang/konfeti kecil, pesan "Hebat!", maskot tersenyum, tombol besar lanjut ke soal berikutnya
 * - Belum tepat: goyangan lembut, pesan "Ayo coba lagi!", TANPA warna merah menyeramkan & TANPA kata "salah"
 */
export default function QuizFeedback({
  feedbackState,
  feedbackMessage,
  showHint,
  hintText,
  isLastQuestion,
  onNextQuestion,
  onSpeakFeedback,
}) {
  if (feedbackState === 'idle') return null;

  const isCorrect = feedbackState === 'correct';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mt-5 rounded-[28px] p-4 sm:p-5 border-4 shadow-xl transition-all ${
        isCorrect
          ? 'bg-[#DCFCE7] border-[#00D614] text-[#1E293B]'
          : 'bg-[#FEFCE8] border-[#FFF200] text-[#1E293B] bukuna-gentle-shake'
      }`}
    >
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 text-center sm:text-left flex-col sm:flex-row">
          <Mascot mood={isCorrect ? 'happy' : 'encouraging'} size="sm" />

          <div>
            <div className="inline-flex items-center gap-1.5 font-heading font-extrabold text-xl sm:text-2xl text-[#1574FF]">
              <span>{isCorrect ? '🌟 Hebat!' : '💡 Ayo Coba Lagi!'}</span>
            </div>
            <p className="sub-section mt-1 text-[#1E293B]">
              {feedbackMessage}
            </p>
            {!isCorrect && showHint && hintText && (
              <p className="sub-help mt-1.5 text-[#1E293B] bg-[#FFF200]/75 border border-[#FDE047] px-3 py-1.5 rounded-xl inline-block">
                ✨ Petunjuk Rodri: Pilihan yang bersinar kuning adalah jawabannya!
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-center">
          {onSpeakFeedback && (
            <button
              type="button"
              onClick={() => onSpeakFeedback(feedbackMessage)}
              aria-label="Dengarkan pesan Rodri"
              className="w-12 h-12 rounded-full bg-[#1574FF] hover:bg-[#0D5FD9] text-white flex items-center justify-center shadow-md shrink-0 cursor-pointer"
            >
              <Volume2 className="w-6 h-6" />
            </button>
          )}

          {isCorrect && (
            <button
              type="button"
              onClick={onNextQuestion}
              className="w-full sm:w-auto min-h-[56px] px-7 py-3 rounded-full bg-[#FF4817] hover:bg-[#E0390E] text-white font-heading font-extrabold text-lg sm:text-xl shadow-lg inline-flex items-center justify-center gap-2 border-2 border-[#FFF200] transition-all cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
              <span>{isLastQuestion ? 'Lihat Bintangmu!' : 'Lanjut Soal Berikutnya'}</span>
              <ArrowRight className="w-6 h-6" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

