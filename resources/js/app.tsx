import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { route as routeFn } from 'ziggy-js';
import { Toaster } from './components/ui/sonner';
import { SiteProvider } from './context/site-context';
import { initializeTheme } from './hooks/use-appearance';

declare global {
  const route: typeof routeFn;
}

const appName = import.meta.env.VITE_APP_NAME || 'MHCST';

createInertiaApp({
  title: (title) => `${title} - ${appName}`,
  resolve: (name) => resolvePageComponent(`./pages/${name}.tsx`, import.meta.glob('./pages/**/*.tsx')),
  setup({ el, App, props }) {
    const root = createRoot(el);

    const initialPage = props.initialPage;
    const locale = initialPage?.props?.locale ?? 'en';

    if (typeof window !== 'undefined' && !window.history.state) {
      window.history.replaceState({ page: initialPage }, '');
    }

    root.render(
      <SiteProvider initialLocale={locale}>
        <App {...props} />
        <Toaster />
      </SiteProvider>,
    );
  },
  progress: {
    color: '#4B5563',
  },
});

// This will set light / dark mode on load...
initializeTheme();
