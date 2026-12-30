import { Component, type ErrorInfo, type ReactNode } from 'react';
import { t } from '../i18n/index.ts';
import Button from './Button.tsx';
import Card from './Card.tsx';
import Icon from './Icon.tsx';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info.componentStack);
  }

  handleReturnHome = () => {
    this.setState({ hasError: false });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError === false) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen w-full flex-col justify-between bg-night-950 px-10 py-8 font-sans text-snow sm:px-14">
        <div />
        <Card className="flex w-full max-w-md flex-col gap-5 p-6">
          <div className="flex items-center gap-3">
            <Icon name="alert" className="size-6 text-fire-500" />
            <h1 className="font-display text-title font-semibold tracking-label text-snow uppercase">
              {t('page.crash.title')}
            </h1>
          </div>
          <p className="text-body text-snow/60">{t('page.crash.text')}</p>
          <div>
            <Button icon="arrowLeft" onClick={this.handleReturnHome}>
              {t('app.backToMenu')}
            </Button>
          </div>
        </Card>
        <footer className="pt-6">
          <p className="flex gap-2 text-caption text-snow/60">
            <a href="/privacy" className="hover:text-snow focus-visible:text-snow focus-visible:underline">
              {t('legal.privacy')}
            </a>
            <span aria-hidden>·</span>
            <a href="/terms" className="hover:text-snow focus-visible:text-snow focus-visible:underline">
              {t('legal.terms')}
            </a>
          </p>
        </footer>
      </div>
    );
  }
}
