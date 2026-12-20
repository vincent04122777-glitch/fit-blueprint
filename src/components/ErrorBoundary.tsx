import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { clearAllFitBlueprintStorage } from '../utils/storage';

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
    clearAllFitBlueprintStorage();
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
          <div className="apple-surface-card w-full max-w-md rounded-2xl bg-[var(--bg-surface)] p-7 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--macro-fat-tint)] text-[var(--macro-fat)]">
              <AlertTriangle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              应用加载遇到异常
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              可能是本地缓存或导入的备份数据结构不完整所致（{this.state.message}）。
            </p>
            <button
              type="button"
              onClick={this.handleResetStorage}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[#031A09] transition-[background-color,transform] duration-150 ease-[var(--ease-apple)] hover:bg-[var(--accent-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>重置本地缓存并重新加载</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
