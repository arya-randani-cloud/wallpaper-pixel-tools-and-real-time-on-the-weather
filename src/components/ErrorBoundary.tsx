import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error?.message || 'Terjadi kesalahan pada sinkronisasi cloud.';
    try {
      const parsed = JSON.parse(readable);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.includes('Quota exceeded')) {
          readable = 'Kuota harian Firestore telah tercapai dan akan reset besok.';
        } else if (parsed.error.includes('insufficient permissions')) {
          readable = 'Akses cloud ditolak. Pastikan Anda masuk dengan akun Google terverifikasi.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0D1124] text-[#EDF1FC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#151B36] border border-[#F28B82]/40 rounded-lg p-6 shadow-2xl">
            <h1 className="text-lg font-bold text-[#F28B82] mb-2">Koneksi Cloud Terganggu</h1>
            <p className="text-sm text-[#B7C2E0] leading-relaxed mb-4">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-md bg-[#F2C94C] text-[#11152A] font-semibold text-sm hover:brightness-105 cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
