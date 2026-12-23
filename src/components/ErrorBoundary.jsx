import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }

  componentDidCatch(error, info) {
    console.error('Application Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen flex items-center justify-center p-6"
          style={{ background: '#08090A', color: '#F5F5F2' }}
        >
          <div
            className="max-w-md w-full rounded-2xl p-6 text-center space-y-4"
            style={{ background: '#151719', border: '1px solid #292A2B' }}
          >
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="text-sm" style={{ color: '#A5A7AA' }}>
              {this.state.errorMessage || 'An unexpected error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl font-semibold text-sm"
              style={{
                background: 'linear-gradient(135deg, #D4AF37, #B8860B)',
                color: '#08090A',
              }}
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

export default ErrorBoundary;
