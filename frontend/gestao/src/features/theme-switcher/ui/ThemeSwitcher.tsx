import { Monitor, Moon, Sun } from 'lucide-react';

import {
	THEME_PREFERENCE_LABEL,
	ThemePreference,
	parseThemePreference,
	setThemePreference,
	useThemePreference,
} from '@/shared/lib/theme';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

const icons: Record<ThemePreference, typeof Sun> = {
	[ThemePreference.LIGHT]: Sun,
	[ThemePreference.DARK]: Moon,
	[ThemePreference.SYSTEM]: Monitor,
};

const options = Object.values(ThemePreference).map((value) => ({
	value,
	label: THEME_PREFERENCE_LABEL[value],
	icon: icons[value],
}));

export function ThemeSwitcher({ className }: { className?: string }) {
	const theme = useThemePreference();

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Alterar tema"
					className={cn('hover:bg-black/10 hover:text-inherit', className)}
				>
					{/* Ícone por CSS: evita divergência de hidratação quando o tema é "system". */}
					<Sun className="dark:hidden" />
					<Moon className="hidden dark:block" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" sideOffset={10} className="min-w-40">
				<DropdownMenuLabel>Tema</DropdownMenuLabel>
				<DropdownMenuRadioGroup
					value={theme}
					onValueChange={(value) =>
						setThemePreference(parseThemePreference(value))
					}
				>
					{options.map(({ value, label, icon: Icon }) => (
						<DropdownMenuRadioItem key={value} value={value}>
							<Icon />
							{label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
