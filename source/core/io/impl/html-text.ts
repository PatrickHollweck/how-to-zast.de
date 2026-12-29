/** Ein Absatz ohne Formatierung, Sonderzeichen sind maskiert. */
export function absatzHtml(text: string): string {
	const maskiert = text
		.trim()
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");

	return `<p>${maskiert}</p>`;
}
