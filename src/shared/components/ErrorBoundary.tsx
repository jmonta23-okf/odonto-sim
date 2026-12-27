/**
 * ErrorBoundary per capturar errors de React i mostrar una UI de fallback
 */
import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
          <div className="diegetic-panel p-8 max-w-lg text-center">
            <AlertTriangle className="w-16 h-16 text-critical-red mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">
              Error del Simulador
            </h1>
            <p className="text-slate-400 mb-4">
              S'ha produït un error inesperat en l'aplicació.
            </p>
            {this.state.error && (
              <pre className="bg-slate-900 p-4 rounded text-xs text-red-400 overflow-auto mb-6 text-left">
                {this.state.error.message}
              </pre>
            )}
            <button
              onClick={this.handleReset}
              className="diegetic-button flex items-center gap-2 mx-auto"
            >
              <RefreshCw className="w-5 h-5" />
              Reiniciar Simulador
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
