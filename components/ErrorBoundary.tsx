
import React, { Component, ErrorInfo, ReactNode } from "react";
import { IconRotateCcw } from "./Icons";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    this.setState({ error, errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-red-50 p-4 font-sans">
          <div className="max-w-2xl w-full bg-white rounded-xl shadow-2xl overflow-hidden border border-red-100">
            <div className="bg-red-600 p-6 text-white">
              <h1 className="text-2xl font-bold flex items-center gap-3">
                ⚠️ Algo ha salido mal
              </h1>
              <p className="mt-2 opacity-90">La aplicación ha encontrado un error crítico y no puede continuar.</p>
            </div>
            
            <div className="p-6">
              <div className="bg-gray-900 text-gray-200 p-4 rounded-lg overflow-x-auto mb-6 font-mono text-xs border border-gray-700">
                <p className="text-red-400 font-bold mb-2">{this.state.error?.toString()}</p>
                <pre>{this.state.errorInfo?.componentStack}</pre>
              </div>

              <div className="flex gap-4 justify-end">
                <button
                  onClick={() => window.location.reload()}
                  className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition-colors shadow-lg"
                >
                  <IconRotateCcw className="w-5 h-5" />
                  Recargar Aplicación
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
