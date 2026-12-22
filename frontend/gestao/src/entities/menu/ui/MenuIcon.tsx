import {
	Activity,
	Building2,
	Circle,
	History,
	KeyRound,
	Settings,
	Shield,
	ShieldCheck,
	UserRound,
	Users,
} from 'lucide-react';
import type { LucideIcon, LucideProps } from 'lucide-react';

const icons: Record<string, LucideIcon> = {
	Activity,
	Building2,
	History,
	KeyRound,
	Settings,
	Shield,
	ShieldCheck,
	UserRound,
	Users,
};

export function resolveMenuIcon(name: string | undefined): LucideIcon {
	return (name && icons[name]) || Circle;
}

export function MenuIcon({ name, ...props }: LucideProps & { name?: string }) {
	const Icon = resolveMenuIcon(name);
	return <Icon aria-hidden {...props} />;
}
