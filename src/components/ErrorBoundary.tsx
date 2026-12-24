import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F7F4] dark:bg-[#0B1110] p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-xl p-8 text-center">
            <h2 className="text-xl font-semibold text-[#141A18] dark:text-[#F2F4F2] mb-2">
              Something went wrong
            </h2>
            <p className="text-sm text-[#5A6560] dark:text-[#98A6A0] mb-6">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D26] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
