import React, { useState } from 'react';
import { X, Calculator, Plus, Trash2 } from 'lucide-react';

interface CourseItem {
  id: string;
  name: string;
  hours: number;
  grade: string;
}

interface GpaCalculatorModalProps {
  onClose: () => void;
}

const gradePoints: Record<string, number> = {
  'A': 4.0, 'A-': 3.75,
  'B+': 3.5, 'B': 3.0, 'B-': 2.75,
  'C+': 2.5, 'C': 2.0, 'C-': 1.75,
  'D+': 1.5, 'D': 1.0, 'F': 0.0
};

export const GpaCalculatorModal: React.FC<GpaCalculatorModalProps> = ({ onClose }) => {
  const [courses, setCourses] = useState<CourseItem[]>([
    { id: '1', name: 'رياضيات هندسية 1', hours: 3, grade: 'A' },
    { id: '2', name: 'فيزياء هندسية', hours: 3, grade: 'B+' },
    { id: '3', name: 'برمجة حاسوب', hours: 3, grade: 'A' }
  ]);
  const [prevGpa, setPrevGpa] = useState<number>(3.2);
  const [prevHours, setPrevHours] = useState<number>(60);

  const addCourse = () => {
    setCourses([...courses, { id: String(Date.now()), name: `مادة ${courses.length + 1}`, hours: 3, grade: 'A' }]);
  };

  const removeCourse = (id: string) => {
    setCourses(courses.filter(c => c.id !== id));
  };

  // Calculate Semester GPA
  let totalPoints = 0;
  let totalHours = 0;
  courses.forEach(c => {
    const pts = gradePoints[c.grade] || 0;
    totalPoints += pts * c.hours;
    totalHours += c.hours;
  });
  const semesterGpa = totalHours > 0 ? (totalPoints / totalHours).toFixed(2) : '0.00';

  // Calculate Cumulative GPA
  const cumulativeGpa = (prevHours + totalHours) > 0 
    ? ((prevGpa * prevHours + totalPoints) / (prevHours + totalHours)).toFixed(2) 
    : prevGpa.toFixed(2);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#FFFCF6] rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border-2 border-[#960112] relative max-h-[90vh] overflow-y-auto">
        
        <button
          onClick={onClose}
          className="absolute top-5 left-5 p-2 bg-[#FDF7ED] hover:bg-[#FFA800] text-[#5E000B] rounded-full transition shadow"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-[#5E000B] text-[#FFA800] rounded-2xl flex items-center justify-center shadow">
            <Calculator className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[#5E000B]">حاسبة المعدل الجامعي</h2>
            <p className="text-xs text-gray-600">لجميع الكليات والجامعات الحكومية الأردنية</p>
          </div>
        </div>

        {/* Previous Cumulative Inputs */}
        <div className="grid grid-cols-2 gap-4 mb-6 bg-white p-4 rounded-2xl border border-[#960112]/65">
          <div>
            <label className="block text-xs font-bold text-[#5E000B] mb-1">المعدل التراكمي السابق</label>
            <input
              type="number"
              step="0.01"
              max="4.0"
              value={prevGpa}
              onChange={(e) => setPrevGpa(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-[#FFFCF6] text-sm font-bold rounded-xl border border-[#960112]/65"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5E000B] mb-1">الساعات المكتسبة السابقة</label>
            <input
              type="number"
              value={prevHours}
              onChange={(e) => setPrevHours(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-[#FFFCF6] text-sm font-bold rounded-xl border border-[#960112]/65"
            />
          </div>
        </div>

        {/* Courses List */}
        <div className="space-y-3 mb-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#5E000B]">مواد الفصل الحالي:</span>
            <button
              onClick={addCourse}
              className="px-3 py-1.5 bg-[#5E000B] text-[#FFA800] rounded-xl text-xs font-bold flex items-center gap-1 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة مادة</span>
            </button>
          </div>

          {courses.map((course) => (
            <div key={course.id} className="flex items-center gap-2 bg-white p-3 rounded-xl border border-[#960112]/65">
              <input
                type="text"
                value={course.name}
                onChange={(e) => {
                  const val = e.target.value;
                  setCourses(courses.map(c => c.id === course.id ? { ...c, name: val } : c));
                }}
                className="flex-1 text-xs font-bold bg-[#FFFCF6] px-2.5 py-1.5 rounded-lg border border-[#960112]/55"
                placeholder="اسم المادة"
              />
              <select
                value={course.hours}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 3;
                  setCourses(courses.map(c => c.id === course.id ? { ...c, hours: val } : c));
                }}
                className="w-16 text-xs font-bold bg-[#FFFCF6] px-2 py-1.5 rounded-lg border border-[#960112]/55"
              >
                {[1, 2, 3, 4, 5].map(h => <option key={h} value={h}>{h} س</option>)}
              </select>
              <select
                value={course.grade}
                onChange={(e) => {
                  const val = e.target.value;
                  setCourses(courses.map(c => c.id === course.id ? { ...c, grade: val } : c));
                }}
                className="w-20 text-xs font-bold bg-[#FFFCF6] px-2 py-1.5 rounded-lg border border-[#960112]/55"
              >
                {Object.keys(gradePoints).map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <button
                onClick={() => removeCourse(course.id)}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Results Box */}
        <div className="bg-[#5E000B] text-white p-4 rounded-2xl flex items-center justify-between shadow-lg">
          <div className="text-center flex-1 border-l border-[#960112]">
            <div className="text-xs text-[#FFA800] font-bold">المعدل الفصلي</div>
            <div className="text-2xl font-black">{semesterGpa}</div>
          </div>
          <div className="text-center flex-1">
            <div className="text-xs text-[#FFA800] font-bold">المعدل التراكمي الجديد</div>
            <div className="text-2xl font-black">{cumulativeGpa}</div>
          </div>
        </div>

      </div>
    </div>
  );
};
