import { defineConfig } from "vitest/config";

const projekt = import.meta.dirname;

export default defineConfig({
	root: `${projekt}/source/targets/web`,
	build: {
		outDir: `${projekt}/dist`,
		emptyOutDir: true,
		sourcemap: true,
	},
	server: {
		port: 1234,
		strictPort: true,
		// Rechnernamen im Tailnet; localhost und IP-Adressen erlaubt Vite immer.
		allowedHosts: ["server", "laptop", "desktop"],
	},
	css: {
		preprocessorOptions: {
			scss: {
				// Bootstrap 5 nutzt noch die alten Sass-Funktionen.
				silenceDeprecations: ["import", "color-functions", "global-builtin"],
				quietDeps: true,
			},
		},
	},
	test: {
		root: projekt,
		dir: `${projekt}/tests`,
		globals: true,
	},
});
