/**
 * Error Boundary Component
 * Catches and displays React errors gracefully
 */

import React, { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryState {
  readonly hasError: boolean;
  readonly error?: Error;
  readonly errorInfo?: ErrorInfo;
}

interface ErrorBoundaryProps {
  readonly children: ReactNode;
  readonly fallback?: (error: Error, errorInfo: ErrorInfo) => ReactNode;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback && this.state.error && this.state.errorInfo) {
        return this.props.fallback(this.state.error, this.state.errorInfo);
      }

      // Default error UI
      return (
        <div style={errorBoundaryStyles.container}>
          <div style={errorBoundaryStyles.content}>
            <div style={errorBoundaryStyles.icon}>⚠️</div>
            <h1 style={errorBoundaryStyles.title}>Something went wrong</h1>
            <p style={errorBoundaryStyles.message}>
              The application encountered an unexpected error. Please try refreshing the page or contact support if the problem persists.
            </p>
            
            {this.state.error && (
              <details style={errorBoundaryStyles.details}>
                <summary style={errorBoundaryStyles.summary}>Technical Details</summary>
                <div style={errorBoundaryStyles.errorDetails}>
                  <h3>Error:</h3>
                  <pre style={errorBoundaryStyles.errorText}>
                    {this.state.error.toString()}
                  </pre>
                  
                  {this.state.errorInfo && (
                    <>
                      <h3>Component Stack:</h3>
                      <pre style={errorBoundaryStyles.errorText}>
                        {this.state.errorInfo.componentStack}
                      </pre>
                    </>
                  )}
                </div>
              </details>
            )}
            
            <div style={errorBoundaryStyles.actions}>
              <button
                onClick={this.handleReset}
                style={errorBoundaryStyles.button}
              >
                Try Again
              </button>
              <button
                onClick={this.handleReload}
                style={{
                  ...errorBoundaryStyles.button,
                  ...errorBoundaryStyles.primaryButton
                }}
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const errorBoundaryStyles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '2rem',
    backgroundColor: '#f8fafc',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
  },
  content: {
    maxWidth: '600px',
    textAlign: 'center' as const,
    backgroundColor: '#ffffff',
    padding: '3rem',
    borderRadius: '1rem',
    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    border: '1px solid #e2e8f0'
  },
  icon: {
    fontSize: '4rem',
    marginBottom: '1rem'
  },
  title: {
    fontSize: '2rem',
    fontWeight: 700,
    color: '#1e293b',
    margin: '0 0 1rem 0'
  },
  message: {
    fontSize: '1.125rem',
    color: '#64748b',
    lineHeight: 1.6,
    margin: '0 0 2rem 0'
  },
  details: {
    textAlign: 'left' as const,
    marginBottom: '2rem',
    padding: '1rem',
    backgroundColor: '#f8fafc',
    borderRadius: '0.5rem',
    border: '1px solid #e2e8f0'
  },
  summary: {
    cursor: 'pointer',
    fontWeight: 600,
    color: '#475569',
    marginBottom: '1rem'
  },
  errorDetails: {
    fontSize: '0.875rem',
    color: '#374151'
  },
  errorText: {
    backgroundColor: '#1e293b',
    color: '#f1f5f9',
    padding: '1rem',
    borderRadius: '0.375rem',
    overflow: 'auto',
    fontSize: '0.75rem',
    fontFamily: "'Fira Code', 'Monaco', 'Consolas', monospace",
    margin: '0.5rem 0'
  },
  actions: {
    display: 'flex',
    gap: '1rem',
    justifyContent: 'center'
  },
  button: {
    padding: '0.75rem 1.5rem',
    borderRadius: '0.5rem',
    border: '1px solid #d1d5db',
    backgroundColor: '#ffffff',
    color: '#374151',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: 500,
    transition: 'all 0.2s ease'
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    color: '#ffffff',
    border: '1px solid #2563eb'
  }
};