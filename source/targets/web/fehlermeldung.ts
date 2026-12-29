/**
 * Vorausgefüllte E-Mail für Fehlermeldungen. Sie nennt den Weg durch die
 * Abfrage und das Ergebnis, damit sich der Fall nachstellen lässt. Abgeschickt
 * wird sie erst im Mailprogramm, dort ist alles sichtbar und änderbar.
 */
import { beantworteteFragen } from "./ablauf.js";
import { kurztext, START, STARTFRAGE } from "./halte.js";
import { kvName } from "./kv-nummern.js";
import { ergebnisWerte, FELDER } from "./vorausschau.js";

import type { Antworten, Stand } from "./ablauf.js";

const EMPFÄNGER = "info@patrickhollweck.de";

const FRAGEN = [
	"Was ist das Problem?",
	"Was hättest du stattdessen erwartet?",
	"Woher weißt du das? (z. B. Schulung, Auskunft der ZAST)",
];

interface Lage {
	antworten: Antworten;
	/** `null` vor der ersten Antwort und nach einem Software-Fehler */
	stand: Stand | null;
	fehler?: string;
}

export function fehlermeldung(lage: Lage, umgebung: string[]) {
	const { stand, fehler } = lage;
	const abschnitte = [
		...FRAGEN.map((frage) => `${frage}\n\n`),
		"Bitte keine Patientendaten angeben.",
		"--- Automatisch ausgefüllt, bitte stehen lassen ---",
		`Ergebnis:\n${ergebnis(lage).join("\n")}`,
		`Gewählte Antworten:\n${antworten(lage).join("\n") || "noch keine"}`,
		`Technisches:\n${umgebung.join("\n")}`,
	];

	return {
		betreff: `Fehler bei How-to-ZAST${betreffZusatz(stand, fehler)}`,
		text: abschnitte.join("\n\n"),
	};
}

export function fehlerLink(lage: Lage) {
	const { betreff, text } = fehlermeldung(lage, [
		`Seite: ${location.origin}${location.pathname}`,
		`Version vom: ${__BAUDATUM__}`,
		`Browser: ${navigator.userAgent}`,
		`Fenster: ${innerWidth.toString()} × ${innerHeight.toString()}`,
	]);

	// Mailprogramme erwarten Zeilenumbrüche als CRLF
	const inhalt = encodeURIComponent(text.replaceAll("\n", "\r\n"));

	return `mailto:${EMPFÄNGER}?subject=${encodeURIComponent(betreff)}&body=${inhalt}`;
}

function betreffZusatz(stand: Stand | null, fehler?: string) {
	if (fehler != null) {
		return ": Software-Fehler";
	}

	if (stand == null) {
		return "";
	}

	if (stand.ergebnis == null) {
		const offen = offeneFrage(stand);

		return offen == null ? ": Hinweis" : `: Frage „${offen}“`;
	}

	const werte = ergebnisWerte(stand).flatMap((wert, index) =>
		wert == null ? [] : [`${FELDER[index] ?? ""} ${wert.toString()}`],
	);

	return `: ${werte.join(", ") || "Abfrage endet ohne Ergebnis"}`;
}

function ergebnis({ stand, fehler }: Lage) {
	if (fehler != null) {
		return [`Software-Fehler: ${fehler}`];
	}

	if (stand?.ergebnis == null) {
		const offen = stand && offeneFrage(stand);

		return [offen == null ? "noch offen" : `noch offen, Frage „${offen}“`];
	}

	if ("error" in stand.ergebnis) {
		return [`Abfrage endet mit: ${stand.ergebnis.error}`];
	}

	return [
		...ergebnisWerte(stand).map(
			(wert, index) =>
				`${FELDER[index] ?? ""}: ${wert?.toString() ?? "keine Angabe"}`,
		),
		`KV-Nummer: ${kvName(stand.kvTräger)}`,
	];
}

function offeneFrage({ schritte }: Stand) {
	const letzter = schritte.at(-1);

	return letzter?.art === "frage" ? kurztext(letzter, 0).thema : null;
}

function antworten({ antworten, stand }: Lage) {
	const start = antworten[START];
	const fragen = [
		...(start == null ? [] : [{ ...STARTFRAGE, wahl: start }]),
		...(stand == null ? [] : beantworteteFragen(stand)),
	];

	if (stand == null) {
		// Nach einem Software-Fehler ist nur bekannt, was gewählt wurde
		return Object.entries(antworten).map(
			([name, wahl]) => `${name}: Antwort ${((wahl ?? 0) + 1).toString()}`,
		);
	}

	return fragen.map((frage) => {
		const { thema, antwort } = kurztext(frage, frage.wahl);

		return `- ${thema}: ${antwort}`;
	});
}
