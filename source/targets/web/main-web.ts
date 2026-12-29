import { Strecke } from "./strecke.js";

declare global {
	interface Window {
		// Fehlt, wenn das Umami-Skript nicht geladen wurde (z. B. durch einen Werbeblocker).
		umami?: {
			captureException(error: unknown): void;
			track(ereignis: string, daten: Record<string, string>): unknown;
		};
	}
}

const strecke = new Strecke((error) => {
	console.error(error);
	window.umami?.captureException(error);
});

const info = element("info", HTMLDialogElement);

for (const knopf of document.querySelectorAll("[data-info]")) {
	knopf.addEventListener("click", () => {
		info.showModal();
	});
}

for (const dialog of document.querySelectorAll("dialog")) {
	dialog.addEventListener("click", (event) => {
		// Ein Klick neben den Dialog trifft das Element selbst, nicht seinen Inhalt
		if (event.target === dialog) {
			dialog.close();
		}
	});
}

void strecke.starte();

function element<T extends HTMLElement>(id: string, typ: new () => T): T {
	const gefunden = document.getElementById(id);

	if (!(gefunden instanceof typ)) {
		throw new Error(`Element #${id} fehlt`);
	}

	return gefunden;
}
