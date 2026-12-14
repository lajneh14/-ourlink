import React, { useState } from 'react';
import { X, Award, CheckCircle } from 'lucide-react';

interface LoansCalculatorModalProps {
  onClose: () => void;
}

export const LoansCalculatorModal: React.FC<LoansCalculatorModalProps> = ({ onClose }) => {
  const [income, setIncome] = useState<number>(500); // Monthly income in dinars
  const [siblingsInUni, setSiblingsInUni] = useState<number>(1); // Siblings in university
  const [gpa, setGpa] = useState<number>(3.0); // GPA out of 4.0 or percentage
  const [distance, setDistance] = useState<number>(50); // Distance in km

  // Simplified point calculation simulation
  // Income points (lower income = more points)
  const incomePoints = Math.max(0, 100 - (income / 20));
  // Siblings points (more siblings = more points)
  const siblingsPoints = siblingsInUni * 20;
  // GPA points
  const gpaPoints = gpa * 25;
  // Distance points
  const distancePoints = Math.min(40, distance / 3);

  const totalPoints = Math.round(incomePoints + siblingsPoints + gpaPoints + distancePoints);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#FFF9EF] rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border-4 border-[#FFA800] relative max-h-[90vh] overflow-y-auto">
        
        <button
          onClick={onClose}
          className="absolute top-5 left-5 p-2 bg-[#FBF2E3] hover:bg-[#FFA800] text-[#5E000B] rounded-full transition shadow"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-[#5E000B] text-[#FFA800] rounded-2xl flex items-center justify-center shadow">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[#5E000B]">حاسبة نقاط المنح والقروض</h2>
            <p className="text-xs text-gray-600">تقدير تقريبي للنقاط التنافسية لوزارة التعليم العالي</p>
          </div>
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-xs font-bold text-[#5E000B] mb-1">دخل الأسرة الشهري (دينار):</label>
            <input
              type="number"
              value={income}
              onChange={(e) => setIncome(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2.5 bg-white text-sm font-bold rounded-xl border border-gray-300"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5E000B] mb-1">عدد الإخوة الدارسين في الجامعات:</label>
            <input
              type="number"
              value={siblingsInUni}
              onChange={(e) => setSiblingsInUni(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2.5 bg-white text-sm font-bold rounded-xl border border-gray-300"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5E000B] mb-1">المعدل التراكمي (من 4.0):</label>
            <input
              type="number"
              step="0.01"
              max="4.0"
              value={gpa}
              onChange={(e) => setGpa(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2.5 bg-white text-sm font-bold rounded-xl border border-gray-300"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5E000B] mb-1">البعد عن الجامعة (كم):</label>
            <input
              type="number"
              value={distance}
              onChange={(e) => setDistance(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2.5 bg-white text-sm font-bold rounded-xl border border-gray-300"
            />
          </div>
        </div>

        <div className="bg-[#5E000B] text-white p-5 rounded-2xl text-center shadow-lg">
          <div className="text-xs text-[#FFA800] font-bold mb-1">مجموع النقاط التقديري</div>
          <div className="text-4xl font-black">{totalPoints} نقطة</div>
          <div className="text-[11px] text-[#FFF9EF]/80 mt-2">هذا تقدير تقريبي للمساعدة في حساب فرصة المنافسة للمنح والقروض.</div>
        </div>

      </div>
    </div>
  );
};
