import { createContext, useContext } from 'react';
import type { PropsWithChildren } from 'react';

import { formatDate, formatDateTime } from '@/shared/lib/format';

export interface AppInfo {
	version: string;
	/** Fuso de exibição de datas (`APP_TIME_ZONE`), igual no SSR e no browser. */
	timeZone: string;
}

const AppInfoContext = createContext<AppInfo>({
	version: '0.0.0',
	timeZone: 'America/Sao_Paulo',
});

export function AppInfoProvider({
	value,
	children,
}: PropsWithChildren<{ value: AppInfo }>) {
	return <AppInfoContext value={value}>{children}</AppInfoContext>;
}

export function useAppInfo() {
	return useContext(AppInfoContext);
}

/** Formatadores de data no fuso do app. */
export function useDateFormat() {
	const { timeZone } = useAppInfo();
	return {
		date: (value: Date | string | null | undefined) =>
			formatDate(value, timeZone),
		dateTime: (value: Date | string | null | undefined) =>
			formatDateTime(value, timeZone),
	};
}
