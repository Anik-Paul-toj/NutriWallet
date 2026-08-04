"use client";

import React, { Component, type ReactNode } from "react";
import { AlertOctagon, RefreshCw } from "lucide-react";
import { Button } from "@/components/button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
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

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Uncaught error caught by ErrorBoundary:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
          <div className="glass-card max-w-md rounded-[28px] p-8 space-y-4 border border-rose-500/20 bg-rose-950/20">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400">
              <AlertOctagon className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-white/50">Component Error</div>
              <h3 className="mt-2 text-xl font-semibold text-white">Something went wrong in this section</h3>
              <p className="mt-2 text-sm text-white/65">
                {this.state.error?.message || "An unexpected rendering error occurred."}
              </p>
            </div>
            <Button onClick={this.handleReset} leadingIcon={<RefreshCw className="h-4 w-4" />}>
              Try reloading section
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
