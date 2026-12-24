import { useSuspenseQuery } from '@tanstack/react-query';

import { platformSettingsQueryOptions } from '@/entities/platform-settings';
import { PlatformSettingsForm } from '@/features/platform-settings-editor';
import { ContentLayout } from '@/widgets/content-layout';
import { useDateFormat } from '@/shared/config/app-info';

export function ConfiguracoesPage() {
	const { data: settings } = useSuspenseQuery(platformSettingsQueryOptions());
	const format = useDateFormat();
	return (
		<ContentLayout
			breadcrumbs={[
				{ label: 'Início', to: '/' },
				{ label: 'Administração' },
				{ label: 'Configurações' },
			]}
			title="Configurações"
			description={
				settings.updatedAt
					? `Identidade visual e navegação da plataforma. Última alteração: ${format.dateTime(settings.updatedAt)}.`
					: 'Identidade visual e navegação da plataforma.'
			}
		>
			<PlatformSettingsForm settings={settings} />
		</ContentLayout>
	);
}
