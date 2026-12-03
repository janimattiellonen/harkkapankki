import * as stylex from '@stylexjs/stylex';
import type { LinksFunction, LoaderFunctionArgs } from 'react-router';
import {
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useLoaderData,
  useRouteError,
} from 'react-router';
import { useChangeLanguage } from 'remix-i18next/react';
import { i18next } from './i18n.server';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import AppLayout from './components/Layout';
// Side-effect imports, not `?url` links: the StyleX plugin appends its CSS to the first
// stylesheet asset, which breaks `?url` hashes in production builds. The reset must stay first.
import './styles/reset.css';
import './styles/markdown-content.css';
import { color } from './styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from './styles/constants.stylex';

export const links: LinksFunction = () => [
  { rel: 'stylesheet', href: 'https://uiwjs.github.io/react-md-editor/markdown-editor.css' },
  { rel: 'stylesheet', href: 'https://uiwjs.github.io/react-markdown-preview/markdown.css' },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const locale = await i18next.getLocale(request);

  // Load translations from file
  const translationPath = resolve(`./public/locales/${locale}.json`);
  const translationContent = await readFile(translationPath, 'utf-8');
  const translationData = JSON.parse(translationContent);

  // Structure for i18next resources format
  const translations = {
    [locale]: {
      translation: translationData,
    },
  };

  return { locale, translations };
}

export function Layout({ children }: { children: React.ReactNode }) {
  // Try to get loader data, but provide fallback for error pages
  let locale = 'fi';
  let translations = {};
  try {
    const loaderData = useLoaderData<typeof loader>();
    locale = loaderData?.locale ?? 'fi';
    translations = loaderData?.translations ?? {};
  } catch {
    // useLoaderData might not be available in error boundaries
    locale = 'fi';
  }

  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <Meta />
        <Links />
        <link rel="stylesheet" href="/virtual:stylex.css" suppressHydrationWarning />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.__i18nData = ${JSON.stringify({ locale, translations })};`,
          }}
        />
      </head>
      <body data-color-mode="light">
        {children}
        <ScrollRestoration />
        <Scripts />
        {process.env.NODE_ENV === 'development' && (
          <script type="module" src="/@id/virtual:stylex:runtime" />
        )}
      </body>
    </html>
  );
}

export default function App() {
  const { locale } = useLoaderData<typeof loader>();
  useChangeLanguage(locale);

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <AppLayout>
        <div {...stylex.props(errorStyles.container)}>
          <p {...stylex.props(errorStyles.statusInfo)}>404</p>
          <h1 {...stylex.props(errorStyles.heading)}>Sivua ei löytynyt</h1>
          <p {...stylex.props(errorStyles.message)}>
            Etsimääsi sivua ei löytynyt. Linkki saattaa olla vanhentunut tai resurssi on poistettu.
          </p>
          <div {...stylex.props(errorStyles.actions)}>
            <Link to="/" {...stylex.props(errorStyles.primaryLink)}>
              Etusivulle
            </Link>
            <Link to="/seasons" {...stylex.props(errorStyles.secondaryLink)}>
              Kaudet
            </Link>
          </div>
        </div>
      </AppLayout>
    );
  }

  const message =
    isRouteErrorResponse(error) && typeof error.data === 'string'
      ? error.data
      : error instanceof Error
        ? error.message
        : 'Tapahtui odottamaton virhe.';

  const status = isRouteErrorResponse(error) ? error.status : 500;

  return (
    <AppLayout>
      <div {...stylex.props(errorStyles.container)}>
        <p {...stylex.props(errorStyles.statusError)}>{status}</p>
        <h1 {...stylex.props(errorStyles.heading)}>Jokin meni pieleen</h1>
        <p {...stylex.props(errorStyles.message)}>{message}</p>
        <div {...stylex.props(errorStyles.actionsCenter)}>
          <Link to="/" {...stylex.props(errorStyles.primaryLink)}>
            Etusivulle
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}

const errorStyles = stylex.create({
  container: {
    marginInline: 'auto',
    maxWidth: '42rem',
    padding: spacing.lg,
    textAlign: 'center',
  },
  statusInfo: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.semibold,
    color: color.textAccent,
  },
  statusError: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.semibold,
    color: color.textDanger,
  },
  heading: {
    marginTop: spacing.sm,
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    fontWeight: fontWeight.bold,
    color: color.textPrimary,
  },
  message: {
    marginTop: spacing.sm,
    color: color.textMuted,
  },
  actions: {
    marginTop: spacing.lg,
    display: 'flex',
    justifyContent: 'center',
    gap: '12px',
  },
  actionsCenter: {
    marginTop: spacing.lg,
    display: 'flex',
    justifyContent: 'center',
  },
  primaryLink: {
    display: 'inline-flex',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    backgroundColor: {
      default: color.buttonPrimaryBg,
      ':hover': color.buttonPrimaryBgHover,
    },
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.semibold,
    color: color.buttonPrimaryColor,
    textDecoration: 'none',
  },
  secondaryLink: {
    display: 'inline-flex',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderDefault,
    paddingInline: spacing.md,
    paddingBlock: spacing.sm,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: color.textPrimary,
    backgroundColor: {
      default: 'transparent',
      ':hover': color.bgSecondary,
    },
    textDecoration: 'none',
  },
});
