import { Component, type ErrorInfo, type ReactNode } from 'react';

import { logger } from '@/lib/logger';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Root Error Boundary — last net before a complete crash.
 * Catches React errors that propagate beyond the modules and the router.
 * Renders a minimal fallback with no dependency on the stores or the router.
 */
export class RootErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    if (error instanceof TypeError && error.message.includes('dynamically imported module')) {
      globalThis.location.reload();
      return;
    }
    logger.error('[RootErrorBoundary] App crash', { error, errorInfo });
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100vh',
            gap: '1rem',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          {/* Static bilingual copy (EN / FR): this last-resort crash path runs
              outside the i18n provider (lint-exempt, AgDR-LOCAL-0015 fr+en scope). */}
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600, textAlign: 'center' }}>
            An unexpected error occurred
            <br />
            <span style={{ fontWeight: 400, fontSize: '1.1rem', color: '#888' }}>
              Une erreur inattendue est survenue
            </span>
          </h1>
          <p style={{ color: '#888', textAlign: 'center' }}>
            Please reload the page. / Veuillez recharger la page.
          </p>
          <button
            onClick={() => globalThis.location.reload()}
            style={{
              padding: '0.5rem 1.5rem',
              borderRadius: '0.5rem',
              border: '1px solid #ccc',
              cursor: 'pointer',
              background: 'transparent',
            }}
          >
            Reload / Recharger
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
