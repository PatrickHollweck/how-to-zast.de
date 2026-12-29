/**
 * Alle möglichen Werte einer Zeile im Ergebnis mit ihrer Bedeutung. Sie öffnen
 * sich über die Zeile, der eigene Wert ist hervorgehoben.
 */
import { Kostenträger } from "../../core/logic/billing/types.js";
import { icon } from "./halte.js";
import { EINSATZARTEN, TARIFE, TRANSPORTARTEN } from "./kurztexte.js";
import { TABELLEN, TRANSPORTARTEN_TABELLE } from "./tabellen.js";
import { FELDER, kostenträger } from "./vorausschau.js";

type Feld = (typeof FELDER)[number];

interface Gruppe {
	titel?: string;
	/** Nummer oder Kürzel und Name */
	werte: [wert: string, name: string][];
}

interface Werteliste {
	text: string;
	quelle: string;
	gruppen: Gruppe[];
}

/** Ausschnitt aus einer Tabelle der ZAST */
interface Ausschnitt {
	titel: string;
	spalten: string[];
	zeilen: { zellen: (string | string[])[]; eigene: boolean }[];
}

function gruppe(
	titel: string,
	namen: Record<string, string>,
	gehörtDazu: (name: string, nummer: number) => boolean,
): Gruppe {
	return {
		titel,
		werte: Object.entries(namen).filter(([nummer, name]) =>
			gehörtDazu(name, Number(nummer)),
		),
	};
}

const istNotarzt = (nummer: number) => nummer >= 60 && nummer <= 69;
const istNotfall = (nummer: number) =>
	(nummer >= 20 && nummer <= 29) || [92, 97, 99].includes(nummer);

export const WERTE: Record<Feld, Werteliste> = {
	Transportart: {
		text: "Die Transportart sagt, ob und wie sich ein Einsatz abrechnen lässt. Nur bei Transportart 1 folgen Einsatzart, Tarif und Kostenträger. Tippe auf einen Wert, um die Tabelle der ZAST dazu zu sehen.",
		quelle: "ZAST, Transportarten (Stand 06/2013)",
		gruppen: [
			{
				werte: Object.entries(TRANSPORTARTEN),
			},
		],
	},
	Einsatzart: {
		text: "Die Einsatzart beschreibt, was für ein Einsatz es war. Nummern für Telenotarzt, Berg- und Wasserrettung bestimmt diese Seite nicht. Tippe auf einen Wert, um die Tabelle der ZAST dazu zu sehen.",
		quelle:
			"ZAST, Krankentransporteinsätze (Stand 12/2017), Notfalleinsätze (05/2026) und Notarzteinsätze (07/2015), Namen gekürzt",
		gruppen: [
			gruppe(
				"Krankentransport",
				EINSATZARTEN,
				(_, nummer) => !istNotfall(nummer) && !istNotarzt(nummer),
			),
			gruppe("Notfall", EINSATZARTEN, (_, nummer) => istNotfall(nummer)),
			gruppe("Notarzt", EINSATZARTEN, (_, nummer) => istNotarzt(nummer)),
		],
	},
	Tarif: {
		text: "Die Tarifziffer ergibt sich aus der Art des Einsatzes und daraus, wer ihn zahlt. Tippe auf einen Wert, um die Tabelle der ZAST dazu zu sehen.",
		quelle:
			"ZAST, Krankentransporteinsätze (Stand 12/2017), Notfalleinsätze (05/2026) und Notarzteinsätze (07/2015), zusammengefasst",
		gruppen: [
			"Krankentransport",
			"Notfall",
			"Notarzt",
			"Verlegungsarzt",
			"ITW",
			"Neugeborenen-Holdienst",
		].map((titel) =>
			gruppe(titel, TARIFE, (name) =>
				new RegExp(`^${titel}(?![\\p{L}-])`, "u").test(name),
			),
		),
	},
	Kostenträger: {
		text: "Der Kostenträger bekommt die Rechnung.",
		quelle:
			"ZAST, Legende (Stand 28.05.2019), und Tabellen der Einsatzarten, zusammengefasst",
		gruppen: [
			{
				werte: Object.values(Kostenträger).map((wert) => {
					const { kürzel, name } = kostenträger(wert);

					return [kürzel, name];
				}),
			},
		],
	},
};

/** Was die Tabellen der ZAST zu einem Wert sagen, im Originaltext */
export function ausschnitte(
	feld: string,
	wert: string,
	ergebnis: string[],
): Ausschnitt[] {
	const [transportart, ...abrechnung] = ergebnis;

	if (feld === "Transportart") {
		const zeile = TRANSPORTARTEN_TABELLE[Number(wert)];

		return zeile == null
			? []
			: [
					{
						titel: "Transportarten",
						spalten: ["Transportart", "Bezeichnung", "Beschreibung"],
						zeilen: [
							{
								zellen: [wert, zeile.bezeichnung, zeile.beschreibung],
								eigene: wert === transportart,
							},
						],
					},
				];
	}

	const spalte =
		feld === "Einsatzart" ? "einsatzart" : feld === "Tarif" ? "tarif" : null;

	if (spalte == null) {
		return [];
	}

	return TABELLEN.map(({ titel, zeilen }) => ({
		titel,
		spalten: [
			"Einsatzart",
			"Tarifziffer",
			"Kostenträgergruppe",
			"Bezeichnung",
			"Beschreibung 1",
			"Beschreibung 2",
		],
		zeilen: zeilen
			.filter((zeile) => zeile[spalte].toString() === wert)
			.map((zeile) => {
				const nummern = [
					zeile.einsatzart.toString(),
					zeile.tarif.toString(),
					zeile.kostenträger,
				];

				return {
					zellen: [
						...nummern,
						zeile.bezeichnung,
						zeile.beschreibung1,
						zeile.beschreibung2,
					],
					eigene: nummern.join() === abrechnung.join(),
				};
			}),
	})).filter(({ zeilen }) => zeilen.length > 0);
}

/**
 * Am Handy stehen die Zellen untereinander. Die Rollen stehen ausdrücklich da,
 * weil Browser einer Tabelle ohne Tabellenlayout sonst ihre Bedeutung nehmen.
 */
function tabelleHtml({ titel, spalten, zeilen }: Ausschnitt) {
	return `<table class="zast" role="table">
		<caption>${titel}</caption>
		<thead role="rowgroup"><tr role="row">${spalten
			.map((spalte) => `<th role="columnheader" scope="col">${spalte}</th>`)
			.join("")}</tr></thead>
		<tbody role="rowgroup">${zeilen
			.map(
				({ zellen, eigene }) =>
					`<tr role="row"${eigene ? ` class="eigene"` : ""}>${zellen
						.map((zelle, index) =>
							zelleHtml(zelle, spalten[index] ?? "", eigene && index === 0),
						)
						.join("")}</tr>`,
			)
			.join("")}</tbody>
	</table>`;
}

function zelleHtml(zelle: string | string[], spalte: string, eigene: boolean) {
	const inhalt =
		typeof zelle === "string"
			? zelle
			: zelle.length === 0
				? ""
				: `<ul>${zelle.map((punkt) => `<li>${punkt}</li>`).join("")}</ul>`;
	const klasse =
		typeof zelle !== "string"
			? "punkte"
			: spalte === "Bezeichnung"
				? "bezeichnung"
				: "nummer";

	return `<td role="cell" class="${klasse}" data-spalte="${spalte}">${inhalt}${eigene ? `<span class="nur-vorlesen"> (dein Einsatz)</span>` : ""}</td>`;
}

/** Öffnet die Liste zu einer Zeile des Ergebnisses. */
export function öffneWerte(feld: string, ergebnis: string[]) {
	const dialog = document.getElementById("werte");
	const titel = document.getElementById("werte-titel");
	const inhalt = document.getElementById("werte-inhalt");
	const liste = WERTE[feld as Feld] as Werteliste | undefined;

	if (
		!(dialog instanceof HTMLDialogElement) ||
		titel == null ||
		inhalt == null ||
		liste == null
	) {
		throw new Error(`Die Werte für ${feld} lassen sich nicht anzeigen`);
	}

	const eigener = ergebnis[FELDER.indexOf(feld as Feld)];

	titel.textContent = feld;
	inhalt.innerHTML = `<p>${liste.text}</p>${liste.gruppen
		.map(
			({ titel, werte }) =>
				`${titel == null ? "" : `<h3>${titel}</h3>`}<ul class="werteliste">${werte
					.map(([wert, name]) =>
						wertHtml(
							wert,
							name,
							wert === eigener,
							ausschnitte(feld, wert, ergebnis),
						),
					)
					.join("")}</ul>`,
		)
		.join("")}<p class="quelle">Quelle: ${liste.quelle}</p>`;

	dialog.showModal();
	inhalt.scrollTop = 0;
	inhalt.querySelector(".eigener")?.scrollIntoView({ block: "center" });
}

/** Ein Wert der Liste. Kennt die ZAST Tabellen dazu, klappen sie darunter auf. */
function wertHtml(
	wert: string,
	name: string,
	eigener: boolean,
	tabellen: Ausschnitt[],
) {
	const zeile = `<b>${wert}</b><span>${name}${eigener ? ` <span class="dein-wert">dein Einsatz</span>` : ""}</span>`;

	return `<li${eigener ? ` class="eigener"` : ""}>${
		tabellen.length === 0
			? `<div class="wertzeile">${zeile}</div>`
			: `<details><summary class="wertzeile">${zeile}${icon("pfeil")}</summary>${tabellen.map(tabelleHtml).join("")}</details>`
	}</li>`;
}
