import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '页面渲染出现未知异常',
    };
  }

  handleResetStorage = () => {
    try {
      localStorage.removeItem('fitblueprint_profile_v1');
      localStorage.removeItem('fitblueprint_logs_v1');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">应用加载遇到异常</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              可能是本地缓存或导入的备份数据结构不完整所致（{this.state.message}）。
            </p>
            <button
              type="button"
              onClick={this.handleResetStorage}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              重置本地缓存并重新加载
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
