// @ts-check

import {tanstackConfig} from '@tanstack/eslint-config';
import boundaries from 'eslint-plugin-boundaries';

/** Camadas FSD: cada uma só importa as de baixo (ver docs/frontend/gestao/README.md). */
const layers = [
	{
		type: 'routes',
		allow: ['app', 'pages', 'widgets', 'features', 'entities', 'shared'],
	},
	{
		type: 'app',
		allow: [
			'app',
			'pages',
			'widgets',
			'features',
			'entities',
			'shared',
			'generated',
		],
	},
	{ type: 'pages', allow: ['widgets', 'features', 'entities', 'shared'] },
	{ type: 'widgets', allow: ['features', 'entities', 'shared'] },
	{ type: 'features', allow: ['entities', 'shared'] },
	{ type: 'entities', allow: ['entities', 'shared', 'generated'] },
	{ type: 'shared', allow: ['shared', 'generated'] },
];

export default [
	...tanstackConfig,
	{
		files: ['**/*.{js,ts,tsx}'],
		plugins: { boundaries },
		settings: {
			'boundaries/elements': [
				{ type: 'routes', pattern: 'src/routes/**' },
				// src/router.tsx e src/start.ts (entrypoints do Start) ficam fora da classificação.
				{ type: 'app', pattern: 'src/app/**' },
				{ type: 'pages', pattern: 'src/pages/*', capture: ['slice'] },
				{ type: 'widgets', pattern: 'src/widgets/*', capture: ['slice'] },
				{ type: 'features', pattern: 'src/features/*', capture: ['slice'] },
				{ type: 'entities', pattern: 'src/entities/*', capture: ['slice'] },
				{ type: 'shared', pattern: 'src/shared/**' },
				{ type: 'generated', pattern: 'src/generated/**' },
			],
		},
		rules: {
			'import/no-cycle': 'error',
			'import/order': 'off',
			'sort-imports': 'off',
			'@typescript-eslint/array-type': 'off',
			'@typescript-eslint/require-await': 'off',
			'pnpm/json-enforce-catalog': 'off',
			// Servidor: `getLogger()` (`@/shared/lib/logger.server`). Cliente/isomórfico: sem log solto.
			'no-console': 'error',
			'no-restricted-syntax': [
				'error',
				{
					selector: 'TSEnumDeclaration',
					message:
						'Use objeto `as const` + type homônimo (ver frontend-architecture.mdc).',
				},
			],
			'boundaries/dependencies': [
				'error',
				{
					default: 'disallow',
					policies: layers.map(({ type, allow }) => ({
						from: { element: { types: type } },
						allow: { to: { element: { types: { anyOf: allow } } } },
					})),
				},
			],
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex: '^@/(pages|widgets|features|entities)/[^/]+/(?!server$).+',
							message:
								'Importe pela public API do slice (`@/camada/slice` ou `@/camada/slice/server`).',
						},
						{
							regex: '^@/generated/',
							message:
								'Use `@/shared/db/prisma.server` em vez do client gerado.',
						},
					],
				},
			],
		},
	},
	{
		files: ['src/shared/db/**', 'prisma/**'],
		rules: { 'no-restricted-imports': 'off' },
	},
	{
		// Scripts de CLI (seed) e testes E2E escrevem direto no terminal.
		files: ['prisma/**', 'e2e/**'],
		rules: { 'no-console': 'off' },
	},
	{
		ignores: [
			'eslint.config.js',
			'prettier.config.js',
			'.output/**',
			'.nitro/**',
			'.tanstack/**',
			'coverage/**',
			'playwright-report/**',
			'test-results/**',
			'src/generated/**',
			'src/routeTree.gen.ts',
		],
	},
];
