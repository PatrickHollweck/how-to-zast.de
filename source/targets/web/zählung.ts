/**
 * Zählt, wie oft welche Antwort vorkommt, damit häufige Antworten vorn stehen
 * können (`häufig` in kurztexte.ts). Umami ordnet Ereignisse einer Sitzung zu.
 * Damit sich daraus kein Einsatz zusammensetzen lässt, meldet jeder fertige
 * Durchlauf nur eine einzige, zufällig gezogene Antwort.
 */
import { beantworteteFragen } from "./ablauf.js";
import { kurztext } from "./halte.js";

import type { Stand } from "./ablauf.js";

/** Bei zwei Antworten wie Ja und Nein gibt es nichts zu sortieren. */
const MINDESTENS_ANTWORTEN = 3;

/** Nur hier wird gezählt, damit Entwicklung und Vorschau nichts verfälschen. */
const DOMAIN = "how-to-zast.de";

/** Zieht eine Antwort. Vorbelegte Fragen hat niemand selbst beantwortet. */
export function zieheAntwort(
	stand: Stand,
	vorbelegt: string[],
	zufall = Math.random(),
): Record<string, string> | null {
	const fragen = beantworteteFragen(stand).filter(
		({ name, optionen }) =>
			optionen.choices.length >= MINDESTENS_ANTWORTEN &&
			!vorbelegt.includes(name),
	);
	const frage = fragen[Math.floor(zufall * fragen.length)];

	return frage == null
		? null
		: { [frage.name]: kurztext(frage, frage.wahl).antwort };
}

export function zähleAntwort(stand: Stand, vorbelegt: string[]) {
	const antwort = zieheAntwort(stand, vorbelegt);

	if (
		antwort != null &&
		(location.hostname === DOMAIN || location.hostname === `www.${DOMAIN}`)
	) {
		window.umami?.track("antwort", antwort);
	}
}
