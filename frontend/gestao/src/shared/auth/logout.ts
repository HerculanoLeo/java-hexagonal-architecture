export const LOGOUT_ACTION = '/api/auth/logout';

/** Encerra a sessão via POST de documento (o BFF redireciona para o logout do IdP). */
export function submitLogout() {
	const form = document.createElement('form');
	form.method = 'POST';
	form.action = LOGOUT_ACTION;
	form.style.display = 'none';
	document.body.append(form);
	form.submit();
}
