/** Tag des Builds, gesetzt in `vite.config.ts` */
declare const __BAUDATUM__: string;

declare module "virtual:texte-html" {
	/** Fertiges HTML je Markdown-Text, siehe `build/texte.ts` */
	export const texteHtml: Partial<Record<string, string>>;
}

declare module "virtual:vorausschau" {
	/** Fehlt für Stellen mit wenigen Wegen, siehe `build/vorausschau.ts` */
	export function gespeicherteVorausschau(
		schlüssel: string,
	): import("./vorausschau.js").Vorausschau | undefined;
}
