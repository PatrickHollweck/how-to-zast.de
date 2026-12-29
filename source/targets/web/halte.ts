/** Baut das HTML der einzelnen Haltestellen auf der Strecke. */
import { texteHtml } from "virtual:texte-html";

import { absatzHtml } from "../../core/io/impl/html-text.js";
import { MessageType } from "../../core/io/output-provider.js";
import { beantworteteFragen } from "./ablauf.js";
import {
	EINSATZARTEN,
	KURZTEXTE,
	TARIFE,
	TRANSPORTARTEN,
} from "./kurztexte.js";
import { mitBegriffen } from "./fachbegriffe.js";
import { kvName } from "./kv-nummern.js";
import { ergebnisWerte, FELDER, kostenträger } from "./vorausschau.js";

import type { Frage, Hinweis, Stand } from "./ablauf.js";
import type { Vorausschau } from "./vorausschau.js";

const ICONS = {
	info: "M10 9v5M10 6v.01M10 2.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15",
	warnung: "M10 7.5v4M10 14v.01M10 2.8 18 17H2z",
	stift: "m4 16 .8-3.4L13.5 4 16 6.5l-8.6 8.7z",
	neu: "M4 10a6 6 0 1 0 2-4.5M6 2v3.7h3.7",
	brief: "M2.5 5h15v10.5h-15zM3 5.5l7 5.5 7-5.5",
	pfeil: "m5 7.5 5 5 5-5",
};

export function icon(name: keyof typeof ICONS) {
	return `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
}

function textZuHtml(text: string) {
	return texteHtml[text] ?? absatzHtml(text);
}

/** Wie `textZuHtml`, bei einem einzelnen Absatz ohne das umschließende `<p>` */
function zeileHtml(text: string) {
	const html = textZuHtml(text);
	const inhalt = html.replace(/^<p>/, "").replace(/<\/p>$/, "");

	return inhalt.includes("<p>") ? html : inhalt;
}

/** Name der Einstiegsfrage. Sie gehört zur Oberfläche, nicht zur Logik. */
export const START = "start";

/** Nur Antworten bis zu dieser Länge stehen als Kacheln nebeneinander. */
const KURZE_ANTWORT = 18;
const KURZE_ERKLÄRUNG = 32;

export const STARTFRAGE: Frage = {
	art: "frage",
	name: START,
	optionen: {
		title: "Ich brauche die ZAST-Nummer für…",
		choices: [
			{
				name: "…einen Einsatz im Regelrettungsdienst",
				value: true,
				description: "Krankentransport, Notfall oder Notarzteinsatz",
			},
			{
				name: "…einen Sonderfall",
				value: false,
				description:
					"Beispielsweise SEG, Vorhalteerhöhung, Bergrettung oder Ähnliches",
			},
		],
	},
	wahl: null,
};

const START_KURZ = {
	thema: STARTFRAGE.optionen.title,
	antworten: STARTFRAGE.optionen.choices.map(({ name }) => name),
};

export function kurztext({ name, optionen }: Frage, wahl: number) {
	const kurz = name === START ? START_KURZ : KURZTEXTE[name];

	return {
		thema: kurz?.thema ?? "Antwort",
		antwort: kurz?.antworten[wahl] ?? optionen.choices[wahl]?.name ?? "",
	};
}

/** Ist die Einstiegsfrage beantwortet, steht sie als Titel über der Strecke. */
export const STRECKENTITEL = `<h2 class="titel">${STARTFRAGE.optionen.title}</h2>`;

export function stationHtml(frage: Frage & { wahl: number }) {
	const { thema, antwort } = kurztext(frage, frage.wahl);

	return `<button type="button" class="station" data-ändern="${frage.name}">
		${frage.name === START ? "" : `<span class="thema">${thema}<span class="nur-vorlesen">:</span></span>`}
		<b class="antworttext">${antwort}</b>
		<span class="nur-vorlesen">Ändern</span>${icon("stift")}
	</button>`;
}

type Auswahl = Frage["optionen"]["choices"][number] & { stelle: number };

export function frageHtml(frage: Frage, setztZurück = false) {
	const gezeigt = new Set<string>();
	const { title, description, choices } = frage.optionen;
	const häufig = KURZTEXTE[frage.name]?.häufig;
	const auswahl = choices.map((choice, stelle) => ({ ...choice, stelle }));
	const [vorn, selten] =
		häufig == null
			? [auswahl, []]
			: [
					auswahl.filter(({ stelle }) => häufig.includes(stelle)),
					auswahl.filter(({ stelle }) => !häufig.includes(stelle)),
				];

	return `<section class="frage" role="group" aria-labelledby="titel-${frage.name}">
		<h2 id="titel-${frage.name}" class="titel" tabindex="-1">${mitBegriffen(zeileHtml(title), gezeigt)}</h2>
		${setztZurück ? `<p class="zurücksetzen">Bei einer anderen Antwort beginnen alle Fragen danach neu.</p>` : ""}
		${description?.trim() ? `<div class="beschreibung anriss">${anrissHtml(mitBegriffen(textZuHtml(description), gezeigt), `beschreibung-${frage.name}`, "Ganze Erklärung")}</div>` : ""}
		${auswahlHtml(frage, vorn, gezeigt)}
		${selten.length === 0 ? "" : `<h3 class="seltener" id="seltener-${frage.name}">Seltener</h3>${auswahlHtml(frage, selten, gezeigt, `seltener-${frage.name}`)}`}
		${frage.wahl == null ? "" : `<button type="button" class="textknopf" data-abbrechen>Antwort so lassen</button>`}
	</section>`;
}

/** Kurze Antworten stehen nebeneinander, alle anderen untereinander. */
function auswahlHtml(
	frage: Frage,
	auswahl: Auswahl[],
	gezeigt: Set<string>,
	seltenerId?: string,
) {
	const kacheln = auswahl.every(
		({ name, description }) =>
			name.replaceAll("*", "").length <= KURZE_ANTWORT &&
			(description?.length ?? 0) <= KURZE_ERKLÄRUNG,
	);
	const klassen = [
		"auswahl",
		kacheln ? "auswahl-kacheln" : "",
		seltenerId == null ? "" : "auswahl-seltener",
	].filter(Boolean);

	const vorspann = gemeinsamerVorspann(auswahl.map(({ name }) => name));

	return `<ul class="${klassen.join(" ")}"${seltenerId == null ? "" : ` aria-labelledby="${seltenerId}"`}>
		${auswahl.map((antwort) => antwortHtml(frage, antwort, vorspann, gezeigt)).join("")}
	</ul>`;
}

/**
 * Beginnen mehrere Stichwörter gleich („#RD#Sonstige#“), tritt dieser Teil
 * zurück, damit der Unterschied auffällt.
 */
function gemeinsamerVorspann(namen: string[]) {
	const teile = namen.map(
		(name) => /^(?:#\w+)+#(?=\W*\w+\W*$)/.exec(name)?.[0] ?? "",
	);

	return (name: string) => {
		const teil = teile[namen.indexOf(name)] ?? "";

		return teile.filter((anderer) => anderer === teil).length > 1 ? teil : "";
	};
}

/**
 * Besteht die Antwort nur aus dem Fachbegriff, bleibt sie ohne Erklärung: Dort
 * will man die Antwort wählen.
 */
function nameHtml(name: string, vorspann: string, gezeigt: Set<string>) {
	const html = zeileHtml(name);
	const nurBegriff = mitBegriffen(html, new Set())
		.replaceAll(/<button.*?<\/button>|<[^>]+>/g, "")
		.trim();

	return vorspann === ""
		? umbrechbar(nurBegriff === "" ? html : mitBegriffen(html, gezeigt))
		: `<span class="vorspann">${umbrechbar(vorspann)}</span><wbr><b>${name.slice(vorspann.length).replaceAll("*", "")}</b>`;
}

/**
 * Ein Text, von dem zunächst nur der Anfang zu sehen ist. Den Knopf blendet
 * `prüfeAnrisse` ein, wenn wirklich etwas fehlt.
 */
function anrissHtml(html: string, id: string, mehr: string) {
	return `<div class="anriss-text" id="${id}">${umbrechbar(html)}</div>
		<button type="button" class="anriss-knopf" data-anriss aria-expanded="false" aria-controls="${id}" hidden><span class="wenn-zu">${mehr}</span><span class="wenn-offen">weniger</span>${icon("pfeil")}</button>`;
}

function antwortHtml(
	frage: Frage,
	{ name, description, stelle }: Auswahl,
	vorspann: (name: string) => string,
	gezeigt: Set<string>,
) {
	const id = `erklärung-${frage.name}-${stelle.toString()}`;
	const gewählt = frage.wahl === stelle;
	const erklärung = description?.trim();

	return `<li class="${gewählt ? "gewählt" : ""}">
		<div class="karte anriss">
			<button type="button" class="antwort" data-antwort="${stelle.toString()}" aria-labelledby="${id}-name"${erklärung ? ` aria-describedby="${id}"` : ""}></button>
			<div class="antwortname" id="${id}-name">
				<span class="antworttext">${nameHtml(name, vorspann(name), gezeigt)}</span>
				${gewählt ? `<span class="bisher">bisher gewählt</span>` : ""}
			</div>
			${erklärung ? anrissHtml(mitBegriffen(textZuHtml(erklärung), gezeigt), id, `mehr<span class="nur-vorlesen"> zu dieser Antwort</span>`) : ""}
		</div>
	</li>`;
}

/** Lange Stichwörter brechen nach einem # um, Kürzel wie „N-KTW“ nie. */
function umbrechbar(html: string) {
	return html
		.replaceAll(/(?<=\w)#(?=\w)/g, "#<wbr>")
		.replaceAll(/\b[A-Z]-[A-Z]+,?/g, `<span class="untrennbar">$&</span>`);
}

function istWarnung(typ: MessageType) {
	return typ !== MessageType.Info && typ !== MessageType.Success;
}

export function offenerHinweisHtml({ typ, text }: Hinweis) {
	const warnung = istWarnung(typ);

	return `<section class="hinweis${warnung ? " hinweis-warnung" : ""}" role="group" aria-labelledby="hinweis-titel hinweis-text">
		<h2 id="hinweis-titel" class="titel" tabindex="-1">${icon(warnung ? "warnung" : "info")}${warnung ? "Achtung" : "Hinweis"}</h2>
		<div id="hinweis-text">${mitBegriffen(textZuHtml(text), new Set())}</div>
		<button type="button" class="knopf" data-bestätigen>Bestätigen</button>
	</section>`;
}

/** Bestätigte Hinweise bleiben mit ihrem Text auf der Strecke stehen. */
export function bestätigterHinweisHtml({ typ, text }: Hinweis) {
	const warnung = istWarnung(typ);

	return `<div class="notiz${warnung ? " notiz-warnung" : ""}">${icon(warnung ? "warnung" : "info")}
		<div><span class="nur-vorlesen">${warnung ? "Achtung" : "Hinweis"}, bestätigt: </span>${textZuHtml(text)}</div>
	</div>`;
}

/** Wie viele Fragen noch kommen, die offene mitgezählt */
export function restHtml({ min, max }: Vorausschau, hinweisOffen: boolean) {
	if (max === 0) {
		return `<p>Danach steht das Ergebnis fest</p>`;
	}

	if (max === 1 && !hinweisOffen) {
		return `<p>Letzte Frage</p>`;
	}

	const anzahl =
		min === max ? max.toString() : `${min.toString()} bis ${max.toString()}`;

	return `<p>Noch ${anzahl} ${max === 1 ? "Frage" : "Fragen"} bis zum Ergebnis</p>`;
}

/** Vor der ersten Antwort sagt eine Anzahl noch nichts. */
export const REST_AM_ANFANG =
	"<p>Danach noch ein paar Fragen bis zum Ergebnis</p>";

const MEHRZAHL: Record<(typeof FELDER)[number], string> = {
	Transportart: "Transportarten",
	Einsatzart: "Einsatzarten",
	Tarif: "Tarife",
	Kostenträger: "Kostenträger",
};

/** Welche Werte im Ergebnis noch möglich sind, als eine leise Zeile */
export function vorschauHtml({ felder }: Vorausschau) {
	const teile = FELDER.map((name, index) => {
		const werte = (felder[index] ?? []).filter((wert) => wert != null);

		if (werte.length === 0) {
			return `${name} entfällt`;
		}

		return werte.length > 3
			? `${werte.length.toString()} ${MEHRZAHL[name]}`
			: `${name} ${werte.join(", ").replace(/, (?=[^,]*$)/, " oder ")}`;
	});

	return `<p class="vorschau">Noch möglich: ${teile.map((teil) => `<span>${teil}</span>`).join(" · ")}</p>`;
}

const ENDE = `<div class="enden">
		<button type="button" class="knopf" data-neu>${icon("neu")}Neuer Einsatz</button>
		<a class="textknopf" href="mailto:info@patrickhollweck.de" data-melden>${icon("brief")}Fehler melden</a>
	</div>
	<p class="herkunft">Ein Open-Source-Projekt von <a href="https://patrickhollweck.de">Patrick Hollweck</a>, <a href="https://github.com/PatrickHollweck/how-to-zast.de">Quellcode auf GitHub</a>.</p>`;

export function ergebnisHtml(stand: Stand) {
	const { ergebnis, kvTräger, schritte } = stand;

	if (ergebnis == null) {
		return "";
	}

	const hinweise = schritte.filter((schritt) => schritt.art === "hinweis");
	const hinweiseHtml =
		hinweise.length === 0
			? ""
			: `<h3>Daran denken</h3><ul class="merkliste">${hinweise
					.map(
						({ typ, text }) =>
							`<li class="${istWarnung(typ) ? "merk-warnung" : ""}">${icon(istWarnung(typ) ? "warnung" : "info")}<div>${textZuHtml(text)}</div></li>`,
					)
					.join("")}</ul>`;

	if ("error" in ergebnis) {
		return `<section class="ergebnis">
			<h2 class="titel" tabindex="-1">Hier endet die Abfrage</h2>
			<div class="tafel tafel-fehler">${textZuHtml(ergebnis.error)}</div>
			${hinweiseHtml}${ENDE}
		</section>`;
	}

	const abrechnung = "billing" in ergebnis ? ergebnis : null;
	const träger = abrechnung && kostenträger(abrechnung.billing.target);

	const eigene = ergebnisWerte(stand)
		.map((wert) => wert ?? "")
		.join(",");

	// Jede Zeile öffnet die Liste aller möglichen Werte
	const feld = (
		name: (typeof FELDER)[number],
		wert: string | undefined,
		text = "",
	) =>
		feldHtml(
			`<button type="button" class="tafel-knopf" data-werte="${name}" data-ergebnis="${eigene}" aria-haspopup="dialog">${name}<span class="nur-vorlesen">, alle Werte anzeigen</span>${icon("info")}</button>`,
			wert,
			text,
		);

	return `<section class="ergebnis">
		<h2 class="titel" tabindex="-1">Einsatzabrechnung</h2>
		<dl class="tafel">
			${feld("Transportart", ergebnis.transportType.toString(), TRANSPORTARTEN[ergebnis.transportType])}
			${feld("Einsatzart", abrechnung?.callType.toString(), abrechnung ? EINSATZARTEN[abrechnung.callType] : "")}
			${feld("Tarif", abrechnung?.billing.tariff.toString(), abrechnung ? TARIFE[abrechnung.billing.tariff] : "")}
			${feld("Kostenträger", träger?.kürzel, träger?.name)}
			${feldHtml("KV-Nummer", kvHtml(kvName(kvTräger)), "und Wachnummer")}
		</dl>
		${hinweiseHtml}
		<p class="satz">${satz(stand)}</p>
		${ENDE}
	</section>`;
}

function feldHtml(name: string, wert: string | undefined, text = "") {
	return `<div${wert == null ? ` class="leer"` : ""}><dt>${name}</dt><dd class="wert">${wert ?? "keine Angabe"}</dd>${text ? `<dd class="bedeutung">${text}</dd>` : ""}</div>`;
}

function kvHtml(name: string) {
	return `<button type="button" class="tafel-knopf" data-kv="${name}" aria-haspopup="dialog">${name}<span class="nur-vorlesen">, mehr dazu</span>${icon("pfeil")}</button>`;
}

/** Die Antworten als ein Satz, zum schnellen Gegenlesen */
function satz(stand: Stand) {
	return `<b>Dein Einsatz:</b> ${beantworteteFragen(stand)
		.map((frage) => kurztext(frage, frage.wahl).antwort)
		.join(", ")}.`;
}

export function softwareFehlerHtml(error: unknown) {
	return `<section class="ergebnis">
		<h2 class="titel" tabindex="-1">Software-Fehler</h2>
		<div class="tafel tafel-fehler">${absatzHtml(`Es ist ein Software-Fehler aufgetreten! Bitte melden! ${String(error)}`)}</div>
		${ENDE}
	</section>`;
}
