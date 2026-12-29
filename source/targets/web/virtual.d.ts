declare module "virtual:texte-html" {
	/** Fertiges HTML je Markdown-Text, siehe `build/texte.ts` */
	export const texteHtml: Partial<Record<string, string>>;
}
