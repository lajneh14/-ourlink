import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'حدث خطأ غير متوقع في التطبيق',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFCF6] flex items-center justify-center p-4">
          <div className="bg-white border-2 border-[#5E000B] rounded-2xl p-6 max-w-md w-full text-center shadow-lg">
            <h2 className="text-lg font-black text-[#5E000B] mb-2">
              تعذر تحميل بعض البيانات
            </h2>
            <p className="text-xs text-gray-600 mb-4">
              يرجى إعادة تحميل الصفحة للمحاولة من جديد.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#5E000B] text-[#FFA800] font-bold text-xs rounded-xl"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
