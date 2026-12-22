import { defineConfig } from 'vitest/config';
import viteReact from '@vitejs/plugin-react';

export default defineConfig({
	plugins: [viteReact()],
	resolve: { tsconfigPaths: true },
	test: {
		environment: 'jsdom',
		globals: true,
		setupFiles: ['src/test/setup.ts'],
		include: ['src/**/*.{test,spec}.{ts,tsx}'],
		clearMocks: true,
		restoreMocks: true,
		coverage: {
			provider: 'v8',
			reporter: ['text', 'text-summary', 'html', 'lcov'],
			reportsDirectory: './coverage',
			include: [
				'src/shared/**',
				'src/entities/*/model/**',
				'src/entities/*/lib/**',
				'src/features/*/model/**',
				'src/widgets/*/model/**',
			],
			exclude: [
				'src/**/*.{test,spec}.{ts,tsx}',
				'src/**/index.ts',
				'src/shared/ui/**',
				'src/shared/db/**',
				'src/test/**',
			],
		},
	},
});
