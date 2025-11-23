import React, { Component, ReactNode } from "react";
import { DefaultErrorFallback } from "@/components/ErrorFallback";

type FallbackRender = (error: Error, reset: () => void) => ReactNode;

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode | FallbackRender;
  resetKeys?: unknown[];
  onError?: (error: Error, info: { componentStack: string }) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: undefined };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    if (this.props.onError) {
      this.props.onError(error, { componentStack: info.componentStack || "" });
    }
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError) {
      const { resetKeys } = this.props;
      const { resetKeys: prevResetKeys } = prevProps;
      if (resetKeys && prevResetKeys) {
        const changed =
          resetKeys.length !== prevResetKeys.length ||
          resetKeys.some((value, index) => value !== prevResetKeys[index]);
        if (changed) {
          this.reset();
        }
      }
    }
  }

  private reset = (): void => {
    this.setState({ hasError: false, error: undefined });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      const { fallback } = this.props;
      if (typeof fallback === "function") {
        return (fallback as FallbackRender)(this.state.error || new Error("Unknown error"), this.reset);
      }
      if (fallback) {
        return fallback;
      }
      return <DefaultErrorFallback error={this.state.error} onReset={this.reset} />;
    }
    return this.props.children;
  }
}
