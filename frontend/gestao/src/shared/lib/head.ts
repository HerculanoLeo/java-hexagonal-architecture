import { formatDocumentTitle } from './format';

export const DEFAULT_APP_TITLE = 'Starter';

interface MatchLike {
	loaderData?: unknown;
}

/** `appTitle` do branding carregado no loader raiz (primeiro match). */
export function appTitleFromMatches(matches: ReadonlyArray<MatchLike>) {
	const data = matches[0]?.loaderData as
		{ branding?: { appTitle?: unknown } } | undefined;
	const title = data?.branding?.appTitle;
	return typeof title === 'string' && title ? title : DEFAULT_APP_TITLE;
}

/** `head` de rota: título "Página · App". */
export function pageHead(title: string) {
	return ({ matches }: { matches: ReadonlyArray<MatchLike> }) => ({
		meta: [{ title: formatDocumentTitle(title, appTitleFromMatches(matches)) }],
	});
}
