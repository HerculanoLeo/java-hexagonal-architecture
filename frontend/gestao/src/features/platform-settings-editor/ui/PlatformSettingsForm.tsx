import type {ReactNode} from 'react';
import {useRouter} from '@tanstack/react-router';
import {useQueryClient} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';

import type {PlatformSettings, PlatformSettingsInput,} from '@/entities/platform-settings';
import {
    LOGIN_MODE_LABEL,
    LoginMode,
    LOGO_SOURCE_LABEL,
    LogoSource,
    MENU_LAYOUT_LABEL,
    MenuLayout,
    platformSettingsKeys,
    platformSettingsSchema,
    resolveLogoSrc,
    updatePlatformSettings,
} from '@/entities/platform-settings';
import {ResolvedTheme, THEME_PREFERENCE_LABEL} from '@/shared/lib/theme';
import {appToast} from '@/shared/lib/toast';
import {Card, CardContent, CardDescription, CardHeader, CardTitle,} from '@/shared/ui/card';
import {useAppForm} from '@/shared/ui/form';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/shared/ui/tabs';

import {buttonColorFields, paletteFieldGroups} from '../model/labels';
import {ButtonsPreview, ThemePreview} from './Previews';

const MENU_LAYOUT_OPTIONS = Object.values(MenuLayout).map((value) => ({
	value,
	label: MENU_LAYOUT_LABEL[value],
}));

const LOGIN_MODE_OPTIONS = Object.values(LoginMode).map((value) => ({
	value,
	label: LOGIN_MODE_LABEL[value],
}));

const LOGO_SOURCE_OPTIONS = Object.values(LogoSource).map((value) => ({
	value,
	label: LOGO_SOURCE_LABEL[value],
}));

const THEME_MODES = Object.values(ResolvedTheme);

function Section({
	title,
	description,
	children,
}: {
	title: string;
	description?: string;
	children: ReactNode;
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-lg">{title}</CardTitle>
				{description && <CardDescription>{description}</CardDescription>}
			</CardHeader>
			<CardContent className="space-y-6">{children}</CardContent>
		</Card>
	);
}

function toFormValues(settings: PlatformSettings): PlatformSettingsInput {
	return {
		projectName: settings.projectName,
		appTitle: settings.appTitle,
		menuLayout: settings.menuLayout,
		loginMode: settings.loginMode,
		logoSource: settings.logoSource,
		logoUrl: settings.logoUrl,
		buttonColors: settings.buttonColors,
		themeColors: settings.themeColors,
	};
}

export function PlatformSettingsForm({
	settings,
}: {
	settings: PlatformSettings;
}) {
	const router = useRouter();
	const queryClient = useQueryClient();
	const save = useServerFn(updatePlatformSettings);

	const form = useAppForm({
		defaultValues: toFormValues(settings),
		validators: { onDynamic: platformSettingsSchema },
		onSubmit: async ({ value, formApi }) => {
			const saved = await save({ data: value });
			appToast.sucesso('Configurações salvas');
			queryClient.setQueryData(platformSettingsKeys.all, saved);
			formApi.reset(toFormValues(saved));
			await router.invalidate();
		},
	});

	return (
		<form.AppForm>
			<form.Form className="space-y-6">
				<Section title="Identidade">
					<div className="grid gap-6 md:grid-cols-2">
						<form.AppField name="projectName">
							{(field) => (
								<field.TextField
									label="Nome do projeto"
									required
									description="Exibido no cabeçalho e no rodapé."
								/>
							)}
						</form.AppField>
						<form.AppField name="appTitle">
							{(field) => (
								<field.TextField
									label="Título da aplicação"
									required
									description="Usado no título da aba do navegador."
								/>
							)}
						</form.AppField>
					</div>
				</Section>

				<Section title="Navegação">
					<form.AppField name="menuLayout">
						{(field) => (
							<field.SelectField
								label="Layout do menu"
								options={MENU_LAYOUT_OPTIONS}
								className="max-w-md"
							/>
						)}
					</form.AppField>
				</Section>

				<Section title="Autenticação">
					<form.AppField name="loginMode">
						{(field) => (
							<field.SelectField
								label="Tela de login"
								options={LOGIN_MODE_OPTIONS}
								description="Define se usuários não autenticados veem a tela de login da plataforma ou são redirecionados direto para o Keycloak."
								className="max-w-md"
							/>
						)}
					</form.AppField>
				</Section>

				<Section title="Logo">
					<div className="grid gap-6 md:grid-cols-[1fr_auto]">
						<div className="space-y-6">
							<form.AppField name="logoSource">
								{(field) => (
									<field.SelectField
										label="Origem da logo"
										options={LOGO_SOURCE_OPTIONS}
										className="max-w-md"
									/>
								)}
							</form.AppField>
							<form.Subscribe selector={(state) => state.values.logoSource}>
								{(logoSource) =>
									logoSource === LogoSource.EXTERNAL && (
										<form.AppField name="logoUrl">
											{(field) => (
												<field.TextField
													label="URL da logo"
													required
													type="text"
													inputMode="url"
													placeholder="https://..."
												/>
											)}
										</form.AppField>
									)
								}
							</form.Subscribe>
						</div>
						<form.Subscribe selector={(state) => resolveLogoSrc(state.values)}>
							{(logoSrc) => (
								<figure className="flex flex-col items-center gap-2">
									<div className="flex size-24 items-center justify-center rounded-lg border bg-muted/40 p-2">
										<img
											src={logoSrc}
											alt="Pré-visualização da logo"
											className="max-h-full max-w-full object-contain"
										/>
									</div>
									<figcaption className="text-xs text-muted-foreground">
										Pré-visualização
									</figcaption>
								</figure>
							)}
						</form.Subscribe>
					</div>
				</Section>

				<Section
					title="Cores do tema"
					description="Paleta do cabeçalho, do menu e dos botões primário/secundário."
				>
					<Tabs defaultValue={ResolvedTheme.LIGHT}>
						<TabsList>
							{THEME_MODES.map((mode) => (
								<TabsTrigger key={mode} value={mode}>
									{THEME_PREFERENCE_LABEL[mode]}
								</TabsTrigger>
							))}
						</TabsList>
						{THEME_MODES.map((mode) => (
							<TabsContent
								key={mode}
								value={mode}
								forceMount
								className="space-y-6 data-[state=inactive]:hidden"
							>
								{paletteFieldGroups.map((group) => (
									<fieldset key={group.title} className="space-y-4">
										<legend className="text-sm font-semibold">
											{group.title}
										</legend>
										<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
											{group.fields.map(({ key, label }) => (
												<form.AppField
													key={key}
													name={`themeColors.${mode}.${key}`}
												>
													{(field) => <field.ColorField label={label} />}
												</form.AppField>
											))}
										</div>
									</fieldset>
								))}
								<form.Subscribe
									selector={(state) => ({
										palette: state.values.themeColors[mode],
										projectName: state.values.projectName,
										logoSrc: resolveLogoSrc(state.values),
									})}
								>
									{({ palette, projectName, logoSrc }) => (
										<ThemePreview
											palette={palette}
											mode={mode}
											projectName={projectName}
											logoSrc={logoSrc}
										/>
									)}
								</form.Subscribe>
							</TabsContent>
						))}
					</Tabs>
				</Section>

				<Section
					title="Botões de ação"
					description="Cores dos botões Salvar, Ativar, Voltar e Excluir."
				>
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{buttonColorFields.map(({ key, label }) => (
							<form.AppField key={key} name={`buttonColors.${key}`}>
								{(field) => <field.ColorField label={label} />}
							</form.AppField>
						))}
					</div>
					<form.Subscribe selector={(state) => state.values.buttonColors}>
						{(colors) => <ButtonsPreview colors={colors} />}
					</form.Subscribe>
				</Section>

				<form.FormActions className="border-t-0 pt-0">
					<form.SubmitButton>Salvar</form.SubmitButton>
				</form.FormActions>
			</form.Form>
		</form.AppForm>
	);
}
