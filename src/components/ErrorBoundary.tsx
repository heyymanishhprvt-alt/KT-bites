import React from 'react';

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
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application boundary caught error:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="glass-strong max-w-md w-full rounded-3xl p-6 text-center">
            <h2 className="text-xl font-bold mb-2">
              Something went wrong
            </h2>
            <p className="text-sm opacity-70 mb-4">
              Please reload the page. If it keeps happening, tell the cafe staff.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="btn btn-gloss px-5 py-2.5"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
