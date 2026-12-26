import { Calculator, ExternalLink } from 'lucide-react';

const GRANTS_CALCULATOR_URL = 'https://calculator-lajneh2.vercel.app/';

export function GrantsCalculatorSection() {
  return (
    <section className="rounded-2xl bg-gradient-to-l from-[#3F0007] via-[#5D000B] to-[#6A000C] border border-[#FFA800]/75 shadow-md overflow-hidden no-print">
      <a
        href={GRANTS_CALCULATOR_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex flex-col text-white hover:bg-black/10 transition-colors"
      >
        {/* Horizontal full-width content area */}
        <div className="flex items-center gap-3.5 p-4 sm:px-6 sm:py-5">
          <div className="h-11 w-11 sm:h-12 sm:w-12 shrink-0 rounded-xl bg-[#FFA800] text-[#23080B] flex items-center justify-center shadow-sm">
            <Calculator className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-sm sm:text-lg font-extrabold text-white leading-snug">
              حاسبة نقاط القروض والمنح الداخلية
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#FFF6E5]/95 leading-relaxed">
              احسب نقاطك التقريبية للتنافس على المنح والقروض الداخلية لطلبة الجامعات الأردنية بسهولة وبشكل فوري
            </p>
          </div>
        </div>

        {/* Bottom CTA footer strip inside the card */}
        <div className="border-t border-[#FFA800]/30 bg-black/20 px-4 py-2.5 sm:px-6 sm:py-3 flex items-center justify-center">
          <span className="w-full sm:w-auto min-w-[200px] min-h-[38px] px-6 py-2 rounded-lg bg-[#FFA800] group-hover:bg-[#ffba33] text-[#23080B] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-xs transition-colors">
            <span>افتح الحاسبة</span>
            <ExternalLink className="h-4 w-4 shrink-0" />
          </span>
        </div>
      </a>
    </section>
  );
}
