import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { name: string; children: ReactNode };

/**
 * Isolates a page section: if it throws while rendering (e.g. a WebGL/GPU failure in an
 * effect), only that section disappears — the rest of the landing page keeps working.
 */
export class SectionBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error(`[${this.props.name}] section crashed`, error, info.componentStack);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
