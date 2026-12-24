import { ChevronDown, LayoutDashboard } from 'lucide-react';

import {
	buttonVariables,
	paletteVariables,
} from '@/entities/platform-settings';
import type { ButtonColors, ThemePalette } from '@/entities/platform-settings';
import { cn } from '@/shared/lib/cn';
import { ResolvedTheme, THEME_PREFERENCE_LABEL } from '@/shared/lib/theme';
import { Button } from '@/shared/ui/button';

export function ThemePreview({
	palette,
	mode,
	projectName,
	logoSrc,
}: {
	palette: ThemePalette;
	mode: ResolvedTheme;
	projectName: string;
	logoSrc: string;
}) {
	return (
		<div
			aria-label={`Pré-visualização do tema ${THEME_PREFERENCE_LABEL[mode].toLowerCase()}`}
			role="img"
			className={cn(
				'overflow-hidden rounded-lg border bg-background text-foreground',
				mode === ResolvedTheme.DARK && ResolvedTheme.DARK,
			)}
			style={paletteVariables(palette)}
		>
			<div className="shell-gradient flex items-center gap-3 px-4 py-3 text-shell-foreground">
				<img src={logoSrc} alt="" className="size-7 rounded object-contain" />
				<div className="leading-tight">
					<p className="text-sm font-semibold">{projectName || 'Projeto'}</p>
					<p className="text-xs text-shell-muted">Painel administrativo</p>
				</div>
			</div>
			<div className="grid gap-4 p-4 sm:grid-cols-[12rem_1fr]">
				<ul className="space-y-1 text-sm">
					<li className="flex items-center gap-2 px-2 py-1 font-medium text-(--menu-title-active-foreground)">
						<LayoutDashboard className="size-4" aria-hidden />
						Administração
						<ChevronDown className="ml-auto size-4" aria-hidden />
					</li>
					<li className="rounded-lg bg-(--menu-item-active-bg) px-2 py-1 text-(--menu-item-active-foreground)">
						Item ativo
					</li>
					<li className="rounded-lg bg-(--menu-item-hover-bg) px-2 py-1">
						Item (hover)
					</li>
					<li className="ml-3 rounded-lg bg-(--menu-submenu-active-bg) px-2 py-1 text-(--menu-submenu-active-foreground)">
						Submenu ativo
					</li>
					<li className="ml-3 rounded-lg bg-(--menu-submenu-hover-bg) px-2 py-1">
						Submenu (hover)
					</li>
				</ul>
				<div className="flex flex-wrap content-start gap-2">
					<Button type="button" tabIndex={-1}>
						Primário
					</Button>
					<Button type="button" variant="secondary" tabIndex={-1}>
						Secundário
					</Button>
				</div>
			</div>
		</div>
	);
}

export function ButtonsPreview({ colors }: { colors: ButtonColors }) {
	return (
		<div
			aria-label="Pré-visualização dos botões de ação"
			role="img"
			className="flex flex-wrap gap-2 rounded-lg border p-4"
			style={buttonVariables(colors)}
		>
			<Button type="button" variant="back" tabIndex={-1}>
				Voltar
			</Button>
			<Button type="button" variant="activate" tabIndex={-1}>
				Ativar
			</Button>
			<Button type="button" variant="delete" tabIndex={-1}>
				Excluir
			</Button>
			<Button type="button" variant="save" tabIndex={-1}>
				Salvar
			</Button>
		</div>
	);
}
