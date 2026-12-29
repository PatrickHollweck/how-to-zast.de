import { defineConfig } from "vitest/config";

import { textePlugin } from "./source/targets/web/build/texte.js";

const projekt = import.meta.dirname;

export default defineConfig({
	root: `${projekt}/source/targets/web`,
	plugins: [textePlugin()],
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
	test: {
		root: projekt,
		dir: `${projekt}/tests`,
		globals: true,
	},
});
