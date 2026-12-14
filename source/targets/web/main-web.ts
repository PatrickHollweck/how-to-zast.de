import * as Sentry from "@sentry/browser";

import { run } from "../../core/program.js";
import { IOProvider } from "../../core/io/io-provider.js";
import { PromptContext } from "../../core/context.js";

import {
	HtmlInputProivder,
	HtmlOutputProvider,
} from "../../core/io/impl/html-io.js";

// Parcel ersetzt NODE_ENV beim Build: "production" bei `parcel build`, sonst "development".
if (process.env["NODE_ENV"] === "production") {
	Sentry.init({
		dsn: "https://400a868432ca4dfabed04c859a6455a0@reporting.patrickhollweck.de/2",
		tracesSampleRate: 1,
		// Ersatz für `autoSessionTracking: false` (Option seit SDK v9 entfernt).
		integrations: (defaults) =>
			defaults.filter((integration) => integration.name !== "BrowserSession"),
	});
}

async function main() {
	const ctx = new PromptContext(
		new IOProvider(new HtmlInputProivder(), new HtmlOutputProvider()),
	);

	try {	
		await run(ctx);
	} catch (error: unknown) {
		console.error(error);
		Sentry.captureException(error);

		await ctx.io.out.error(
			`Es ist ein Software-Fehler aufgetreten! Bitte melden!<hr/>${String(error)}`,
		);
	}
}

void main();
