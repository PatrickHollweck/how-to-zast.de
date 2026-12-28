import { run } from "../../core/program.js";
import { IOProvider } from "../../core/io/io-provider.js";
import { PromptContext } from "../../core/context.js";

import {
	HtmlInputProivder,
	HtmlOutputProvider,
} from "../../core/io/impl/html-io.js";

declare global {
	interface Window {
		// Fehlt, wenn das Umami-Skript nicht geladen wurde (z. B. durch einen Werbeblocker).
		umami?: {
			captureException(error: unknown): void;
		};
	}
}

async function main() {
	const ctx = new PromptContext(
		new IOProvider(new HtmlInputProivder(), new HtmlOutputProvider()),
	);

	try {
		await run(ctx);
	} catch (error: unknown) {
		console.error(error);
		window.umami?.captureException(error);

		await ctx.io.out.error(
			`Es ist ein Software-Fehler aufgetreten! Bitte melden!<hr/>${String(error)}`,
		);
	}
}

void main();
