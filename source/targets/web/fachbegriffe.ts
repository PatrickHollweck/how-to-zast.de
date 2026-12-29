/**
 * Fachbegriffe, die in den Texten unterstrichen sind und sich erklären lassen.
 * Aufgenommen wird nur, was in den Unterlagen unter `docs/zast` eindeutig
 * definiert ist, auf Wunsch des Nutzers im Originaltext und mit Fundstelle.
 * Dort fehlen zum Beispiel MANV, ITW, NAV, Hintergrundnotarzt und
 * Versorgungsleiden. Eigene Korrekturen stehen in eckigen Klammern.
 */
interface Fachbegriff {
	titel: string;
	erklärung: string;
	/** Schreibweisen in den Texten, als regulärer Ausdruck */
	schreibweise: string;
	/** Steht unter der Erklärung */
	quelle: string;
}

export const FACHBEGRIFFE: Record<string, Fachbegriff> = {
	krankentransport: {
		titel: "Krankentransport",
		erklärung:
			"Fahrten, für die eine fachliche Betreuung oder die besonderen Einrichtungen des Krankentransportwagens zwingend erforderlich sind oder deren Erforderlichkeit aufgrund des Zustands des Patienten zu erwarten ist.",
		schreibweise: "Krankentransport",
		quelle: "ZAST, Legende (Stand 28.05.2019), Seite 1",
	},
	notfalleinsatz: {
		titel: "Notfalleinsatz",
		erklärung:
			"Notfallrettung umfasst die notfallmedizinische Versorgung von Notfallpatienten am Notfallort und den Notfalltransport. Notfallpatienten sind Verletzte oder Kranke, die sich in Lebensgefahr befinden oder bei denen schwere gesundheitliche Schäden zu befürchten sind, wenn sie nicht unverzüglich die erforderliche medizinische Versorgung erhalten.",
		schreibweise: "Notfalleinsatz|Notfallrettung",
		quelle: "ZAST, Legende (Stand 28.05.2019), Seite 1",
	},
	ktw: {
		titel: "KTW",
		erklärung:
			"Ein Krankentransportwagen (KTW) ist ein Transportfahrzeug für nicht-akute Transporte von verletzten oder erkrankten Personen unter geeigneten Transportbedingungen einschließlich einer Betreuung durch qualifiziertes Personal.",
		schreibweise: "KTW",
		quelle: "ZAST, Legende (Stand 28.05.2019), Seite 1",
	},
	rtw: {
		titel: "RTW",
		erklärung:
			"Ein Rettungswagen (RTW) ist ein Transportfahrzeug des Rettungsdienstes für die Notfallrettung. Rettungswagen sind für Notfallpatienten einzusetzen, die vor und während des Transports neben den Erste-Hilfe-Maßnahmen weitere zusätzlicher Maßnahmen bedürfen, die geeignet sind, die vitalen Funktionen aufrecht zu erhalten oder wieder herzustellen.",
		schreibweise: "RTW",
		quelle: "ZAST, Legende (Stand 28.05.2019), Seite 1",
	},
	naw: {
		titel: "NAW",
		erklärung:
			"Notarztwagen (NAW) sind für Notfallpatienten einzusetzen, bei denen vor oder während des Transports lebensrettende Sofortmaßnahmen durchzuführen oder zu erwarten sind, für die ein Notarzt erforderlich ist.",
		schreibweise: "NAW",
		quelle: "ZAST, Legende (Stand 28.05.2019), Seite 2",
	},
	nef: {
		titel: "NEF",
		erklärung: "Einsatz eines Notarzteinsatzfahrzeug (NEF)",
		schreibweise: "NEF",
		quelle: "ZAST, Transportarten (Stand 06/2013), Transportart 6",
	},
	vef: {
		titel: "VEF",
		erklärung: "Einsatz eines Verlegungsarzteinsatzfahrzeug (VEF)",
		schreibweise: "VEF",
		quelle: "ZAST, Transportarten (Stand 06/2013), Transportart 7",
	},
	rth: {
		titel: "RTH",
		erklärung:
			"Rettungshubschrauber (RTH) sind zu verordnen, wenn ein schneller Transport der Patientin oder des Patienten mit einem bodengebundenen Rettungsmittel nicht ausreichend ist. Darüber hinaus sind Rettungshubschrauber anzufordern, wenn eine schnellere Heranführung der Notärztin oder des Notarztes an den Notfallort zur Durchführung lebensrettender Maßnahmen oder zur Herstellung der Transportfähigkeit der Patientin oder des Patienten mit dem jeweils geeigneten Transportmittel notwendig ist.",
		schreibweise: "RTH",
		quelle:
			"§ 5 Krankentransport-Richtlinie, nach ZAST, Schulung Notfallsanitäter 2025/26, Folie 38",
	},
	khs: {
		titel: "KHS",
		erklärung: "Krankenhaus, Klinik, Bezirkskrankenhaus",
		schreibweise: "KHS",
		quelle: "ZAST, Legende (Stand 28.05.2019), Seite 2",
	},
	verlegung: {
		titel: "Verlegung",
		erklärung:
			"Patienten werden aus einem Krankenhaus vom stationären Aufenthalt in ein anderes Krankenhaus zum stationären Aufenthalt transportiert.",
		schreibweise: "Verlegung",
		quelle: "ZAST, Legende (Stand 28.05.2019), Seite 2",
	},
	verbringung: {
		titel: "Verbringung",
		erklärung:
			"Patienten werden während eines stationären Krankenhausaufenthalts zu einer ärztlichen Leistung an einen anderen Ort transportiert und anschließend zumeist am selben Tag wieder zurückgebracht.",
		schreibweise: "Verbringung",
		quelle: "ZAST, Legende (Stand 28.05.2019), Seite 2",
	},
	holdienst: {
		titel: "Neugeborenen-Holdienst",
		erklärung:
			"Abholung des Behandlungsteams und Transport zum anfordernden KHS. Transport des Behandlungsteam und des Neugeborenen in das Kinder-KHS. Inkubatortransporte ohne Begleitung durch ein Behandlungsteam siehe EA 11/21.",
		schreibweise: "Neugeborenen[ -]Holdienst",
		quelle: "ZAST, Notfalleinsätze (Stand 05/2026), Einsatzart 92",
	},
	arbeitsunfall: {
		titel: "Arbeits- oder Wegeunfall",
		erklärung:
			"Ein Arbeits- oder Wegeunfall sind Unfälle, die ein Arbeit[nehmer] während der Arbeitszeit oder auf den direkten Arbeitsweg erleidet. Auch Unfälle bei der Teilnahme am Betriebssport sowie -ausflügen sind ggf. versichert.",
		schreibweise: "Arbeitsunfall|Wegeunfall",
		quelle: "ZAST, Schulung Notfallsanitäter 2025/26, Folie 10",
	},
	berufskrankheit: {
		titel: "Berufskrankheit",
		erklärung:
			"Eine Berufskrankheit ist eine Krankheit, die sich der Versicherte durch eine berufliche Tätigkeit zugezogen hat. Bsp: Hauterkrankungen bei Friseuren oder Gärtnern, Erkrankung der Lunge durch asbestfaserhaltigen Staub im Baugewerbe.",
		schreibweise: "Berufskrankheit",
		quelle: "ZAST, Schulung Notfallsanitäter 2025/26, Folie 11",
	},
	dienstfahrt: {
		titel: "Dienstfahrt",
		erklärung:
			"Durchführung nur auf Anordnung durch KGF oder RDL. Leitstelle muss davon unterrichtet sein und muss innerhalb der Vorhaltezeit diese Fahrt genehmigen. Nötige Fahrten zur Personalumsetzung.",
		schreibweise: "Dienstfahrt",
		quelle: "ZAST, Transportarten (Stand 06/2013), Transportart 2",
	},
	werkstattfahrt: {
		titel: "Werkstattfahrt",
		erklärung:
			"Fahrten von und zu einer Werkstatt; ein direkter Zusammenhang mit Reparatur eines Rettungsdienstfahrzeugs muss vorliegen.",
		schreibweise: "Werkstattfahrt",
		quelle: "ZAST, Transportarten (Stand 06/2013), Transportart 3",
	},
	gebietsabsicherung: {
		titel: "Gebietsabsicherung",
		erklärung:
			"Sicherstellung der Einsatzfähigkeit in einem anderen Rettungsdienstbereich bzw. Einsatzgebiet einer anderen Rettungswache.",
		schreibweise: "Gebietsabsicherung",
		quelle: "ZAST, Transportarten (Stand 06/2013), Transportart 4",
	},
	nichtVerrechenbar: {
		titel: "Nicht verrechenbar",
		erklärung:
			"Eine Leistung wurde erbracht; aber deren Abrechnung ist vertraglich nicht möglich.",
		schreibweise: "Nicht verrechenbar",
		quelle: "ZAST, Transportarten (Stand 06/2013), Transportart 8",
	},
	leerfahrt: {
		titel: "Leerfahrt",
		erklärung: "Keine Leistungserbringung durch das Rettungsdienstpersonal.",
		schreibweise: "Leerfahrt",
		quelle: "ZAST, Transportarten (Stand 06/2013), Transportart 9",
	},
	kostenträger: {
		titel: "Kostenträger (KTR)",
		erklärung: "Kostenträger, i.d.R. Sozialversicherungsträger (Krankenkassen)",
		schreibweise: "Kostenträger",
		quelle: "ZAST, Legende (Stand 28.05.2019), Seite 2",
	},
	selbstzahler: {
		titel: "Selbstzahler (SZ)",
		erklärung: "Patient und Rechnungsempfänger sind identisch.",
		schreibweise: "Selbstzahler",
		quelle: "ZAST, Legende (Stand 28.05.2019), Seite 2",
	},
};

const SCHLÜSSEL = Object.keys(FACHBEGRIFFE);

/** Nur ganze Wörter, also weder „#RD#VEF“ noch „N-KTW“ oder „KTW-Fahrt“ */
const MUSTER = new RegExp(
	`(?<![\\p{L}\\p{N}#-])(?:${SCHLÜSSEL.map((name) => `(${FACHBEGRIFFE[name]?.schreibweise ?? ""})`).join("|")})(?![\\p{L}\\p{N}#-])`,
	"gu",
);

/**
 * Macht Fachbegriffe im Text zu Knöpfen, jeden nur beim ersten Mal.
 * `gezeigt` merkt sich das über alle Texte einer Haltestelle hinweg.
 */
export function mitBegriffen(html: string, gezeigt: Set<string>): string {
	let link = false;

	return html
		.split(/(<[^>]+>)/)
		.map((teil) => {
			if (teil.startsWith("<")) {
				link = teil.startsWith("<a") || (link && !teil.startsWith("</a"));

				return teil;
			}

			return link
				? teil
				: teil.replace(MUSTER, (wort: string, ...gruppen: unknown[]) => {
						const name = SCHLÜSSEL.find((_, stelle) => gruppen[stelle] != null);

						if (name == null || gezeigt.has(name)) {
							return wort;
						}

						gezeigt.add(name);

						return `<button type="button" class="begriff" data-begriff="${name}" aria-haspopup="dialog">${wort}</button>`;
					});
		})
		.join("");
}

/** Zeigt die Erklärung direkt am angeklickten Wort. */
export function erkläre(knopf: HTMLElement) {
	const begriff = FACHBEGRIFFE[knopf.dataset["begriff"] ?? ""];
	const fenster = document.getElementById("begriff");
	const titel = document.getElementById("begriff-titel");
	const text = document.getElementById("begriff-text");
	const quelle = document.getElementById("begriff-quelle");

	if (
		begriff == null ||
		!(fenster instanceof HTMLDialogElement) ||
		titel == null ||
		text == null ||
		quelle == null
	) {
		return;
	}

	titel.textContent = begriff.titel;
	text.textContent = begriff.erklärung;
	quelle.textContent = `Quelle: ${begriff.quelle}`;
	fenster.showModal();
	// Vorleseprogramme beginnen so beim Begriff statt beim Knopf zum Schließen
	titel.focus();

	const wort = knopf.getBoundingClientRect();
	const rand = 12;
	const links = Math.min(
		Math.max(rand, wort.left - 16),
		document.body.clientWidth - fenster.offsetWidth - rand,
	);
	const passtDarunter =
		wort.bottom + 8 + fenster.offsetHeight + rand < innerHeight;
	const oben = passtDarunter
		? wort.bottom + 8
		: Math.max(rand, wort.top - 8 - fenster.offsetHeight);

	fenster.style.left = `${links.toString()}px`;
	fenster.style.top = `${oben.toString()}px`;
	fenster.classList.toggle("darüber", !passtDarunter);
}
