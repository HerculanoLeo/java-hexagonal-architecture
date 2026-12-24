import { createFormHook, revalidateLogic } from '@tanstack/react-form';

import { fieldContext, formContext } from './form-context';
import {
	CheckboxField,
	CheckboxGroupField,
	ColorField,
	DateField,
	PasswordField,
	SelectField,
	TextField,
} from './fields';
import { Form, FormActions, SubmitButton } from './form-components';
import { mapServerErrors } from './map-server-errors';

const { useAppForm: useBaseAppForm, withForm } = createFormHook({
	fieldContext,
	formContext,
	fieldComponents: {
		TextField,
		PasswordField,
		SelectField,
		CheckboxField,
		CheckboxGroupField,
		DateField,
		ColorField,
	},
	formComponents: { Form, SubmitButton, FormActions },
});

/**
 * `useAppForm` do app:
 * - validação Zod em `validators.onDynamic` (valida no submit e revalida a cada mudança depois dele);
 * - erro não tratado no `onSubmit` vai para `mapServerErrors` (SentinelFlow → campos/toast).
 *   Para `fieldMap`, capture o erro no `onSubmit` e chame `mapServerErrors` diretamente.
 */
export const useAppForm: typeof useBaseAppForm = (options) =>
	useBaseAppForm({
		validationLogic: revalidateLogic({
			mode: 'submit',
			modeAfterSubmission: 'change',
		}),
		...options,
		onSubmit: async (props) => {
			try {
				await options.onSubmit?.(props);
			} catch (error) {
				mapServerErrors(error, props.formApi);
			}
		},
	});

export { withForm };
