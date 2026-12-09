import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let displayMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
        if (parsed && typeof parsed.error === 'string') {
          displayMessage = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
        }
      } catch {
        // Plain error message
      }

      return (
        <div className="flex h-dvh w-screen items-center justify-center bg-[#0F0F0E] px-6 text-[#F4F1EA]">
          <div className="w-full max-w-md rounded-xl border border-[#C89B54]/30 bg-[#151412] p-6">
            <p className="text-xs font-medium text-[#E0A94F]">Magadh Dining Room</p>
            <h1 className="mt-2 font-serif text-2xl font-medium text-[#F4F1EA]">
              Session Interrupted
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#A39E93]">{displayMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[44px] w-full rounded-md bg-[#C89B54] px-4 py-2 text-sm font-semibold text-[#0F0F0E] hover:bg-[#DFB26A] cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
