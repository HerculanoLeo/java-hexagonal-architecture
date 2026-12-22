const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

export const DEFAULT_TIME_ZONE = 'America/Sao_Paulo';

/** Offset (ms) do fuso `timeZone` no instante `date`. */
function timeZoneOffsetMs(date: Date, timeZone: string) {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	}).formatToParts(date);
	const get = (type: string) =>
		Number(parts.find((part) => part.type === type)?.value ?? 0);
	const asUtc = Date.UTC(
		get('year'),
		get('month') - 1,
		get('day'),
		get('hour'),
		get('minute'),
		get('second'),
	);
	return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

function zonedIso(
	day: string,
	time: [number, number, number, number],
	timeZone: string,
) {
	const match = ISO_DAY.exec(day);
	if (!match) return undefined;
	const [, y, m, d] = match;
	const wallClockUtc = Date.UTC(Number(y), Number(m) - 1, Number(d), ...time);
	const offset = timeZoneOffsetMs(new Date(wallClockUtc), timeZone);
	return new Date(wallClockUtc - offset).toISOString();
}

/** `yyyy-MM-dd` → início do dia no fuso informado, em ISO (UTC). */
export function startOfDayIso(day: string, timeZone = DEFAULT_TIME_ZONE) {
	return zonedIso(day, [0, 0, 0, 0], timeZone);
}

/** `yyyy-MM-dd` → fim do dia (23:59:59.999) no fuso informado, em ISO (UTC). */
export function endOfDayIso(day: string, timeZone = DEFAULT_TIME_ZONE) {
	return zonedIso(day, [23, 59, 59, 999], timeZone);
}
