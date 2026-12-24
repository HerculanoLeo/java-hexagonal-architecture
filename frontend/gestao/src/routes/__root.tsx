import {
	HeadContent,
	Outlet,
	Scripts,
	createRootRouteWithContext,
} from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { TanStackDevtools } from '@tanstack/react-devtools';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { ReactQueryDevtoolsPanel } from '@tanstack/react-query-devtools';

import { getRootData } from '@/app/root-data.functions';
import appCss from '@/app/styles.css?url';
import { BrandingProvider, brandingToCss } from '@/entities/platform-settings';
import { ErrorPage, NotFoundPage } from '@/pages/common';
import { AppInfoProvider } from '@/shared/config/app-info';
import { DEFAULT_APP_TITLE } from '@/shared/lib/head';
import {
	DEFAULT_THEME,
	ssrThemeClass,
	themeInitScript,
} from '@/shared/lib/theme';
import { Toaster } from '@/shared/ui/sonner';

export interface RouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
	loader: () => getRootData(),
	staleTime: Number.POSITIVE_INFINITY,
	head: ({ loaderData }) => ({
		meta: [
			{ charSet: 'utf-8' },
			{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
			{ title: loaderData?.branding.appTitle ?? DEFAULT_APP_TITLE },
		],
		links: [
			{ rel: 'stylesheet', href: appCss },
			{ rel: 'icon', href: '/favicon.ico' },
			{ rel: 'manifest', href: '/manifest.json' },
			{ rel: 'preconnect', href: 'https://fonts.googleapis.com' },
			{
				rel: 'stylesheet',
				href: 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap',
			},
		],
	}),
	shellComponent: RootDocument,
	component: RootComponent,
	errorComponent: ErrorPage,
	notFoundComponent: NotFoundPage,
});

function RootComponent() {
	const { branding, version, timeZone } = Route.useLoaderData();
	return (
		<AppInfoProvider value={{ version, timeZone }}>
			<BrandingProvider branding={branding}>
				<Outlet />
			</BrandingProvider>
		</AppInfoProvider>
	);
}

function RootDocument({ children }: PropsWithChildren) {
	// O shell também renderiza quando o loader raiz falha (errorComponent).
	const data = Route.useLoaderData() as
		ReturnType<typeof Route.useLoaderData> | undefined;
	const theme = data?.theme ?? DEFAULT_THEME;

	return (
		<html
			lang="pt-BR"
			className={ssrThemeClass(theme)}
			data-theme={theme}
			suppressHydrationWarning
		>
			<head>
				<script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
				{data && (
					<style
						id="branding"
						dangerouslySetInnerHTML={{ __html: brandingToCss(data.branding) }}
					/>
				)}
				<HeadContent />
			</head>
			<body>
				{children}
				<Toaster position="top-right" />
				<TanStackDevtools
					config={{ position: 'bottom-left' }}
					plugins={[
						{
							name: 'TanStack Router',
							render: <TanStackRouterDevtoolsPanel />,
						},
						{ name: 'TanStack Query', render: <ReactQueryDevtoolsPanel /> },
					]}
				/>
				<Scripts />
			</body>
		</html>
	);
}
