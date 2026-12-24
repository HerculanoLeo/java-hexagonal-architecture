import { isValid, parseISO } from 'date-fns';

type DateInput = Date | string | null | undefined;

function toDate(value: DateInput): Date | undefined {
	if (!value) return undefined;
	const date = value instanceof Date ? value : parseISO(value);
	return isValid(date) ? date : undefined;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function partsOf(date: Date, timeZone: string | undefined, withTime: boolean) {
	const key = `${timeZone ?? ''}|${withTime}`;
	let formatter = formatters.get(key);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat('pt-BR', {
			timeZone,
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			...(withTime
				? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
				: {}),
		});
		formatters.set(key, formatter);
	}
	const parts: Record<string, string> = {};
	for (const part of formatter.formatToParts(date))
		parts[part.type] = part.value;
	return parts;
}

/**
 * `dd/MM/yyyy`; vazio para valor ausente/inválido.
 * Informe `timeZone` em conteúdo renderizado no servidor (evita divergência na hidratação).
 */
export function formatDate(value: DateInput, timeZone?: string) {
	const date = toDate(value);
	if (!date) return '';
	const p = partsOf(date, timeZone, false);
	return `${p.day}/${p.month}/${p.year}`;
}

/** `dd/MM/yyyy HH:mm`; vazio para valor ausente/inválido. */
export function formatDateTime(value: DateInput, timeZone?: string) {
	const date = toDate(value);
	if (!date) return '';
	const p = partsOf(date, timeZone, true);
	return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

/** Iniciais (até 2) para avatar. */
export function getInitials(name: string | null | undefined) {
	const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return '?';
	const first = parts[0]?.[0] ?? '';
	const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
	return `${first}${last}`.toUpperCase();
}

/** Título do documento: "Página · App". */
export function formatDocumentTitle(
	page: string | undefined,
	appTitle: string,
) {
	const trimmed = page?.trim();
	return trimmed ? `${trimmed} · ${appTitle}` : appTitle;
}
