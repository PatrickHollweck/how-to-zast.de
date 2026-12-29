/**
 * Tabellen der ZAST im Originaltext, auch mit deren Tippfehlern. Vom Nutzer am
 * 29.12.2026 freigegeben. Quelle: `docs/zast/einsatzarten/`, erzeugt aus den PDFs.
 */

/** Eine Zeile der Tabellen zu den Einsatzarten */
export interface Tabellenzeile {
	einsatzart: number;
	tarif: number;
	kostenträger: string;
	bezeichnung: string;
	beschreibung1: string[];
	beschreibung2: string[];
}

interface Tabelle {
	titel: string;
	stand: string;
	zeilen: Tabellenzeile[];
}

function tabelle(
	titel: string,
	stand: string,
	zeilen: [number, number, string, string, string[], string[]][],
): Tabelle {
	return {
		titel,
		stand,
		zeilen: zeilen.map(
			([
				einsatzart,
				tarif,
				kostenträger,
				bezeichnung,
				beschreibung1,
				beschreibung2,
			]) => ({
				einsatzart,
				tarif,
				kostenträger,
				bezeichnung,
				beschreibung1,
				beschreibung2,
			}),
		),
	};
}

/** Transportart → Bezeichnung und Beschreibung, Stand 06/2013 */
export const TRANSPORTARTEN_TABELLE: Record<
	number,
	{ bezeichnung: string; beschreibung: string[] }
> = {
	0: {
		bezeichnung: "Sonstige Einsätze",
		beschreibung: [
			"Einsätze ausserhalb des Hauptaufgabengebietes lt. BayRDG (z.B. LRD, ORGL, SEG-en, etc.)",
		],
	},
	1: {
		bezeichnung: "Verrechnungsfähiger Einsatz",
		beschreibung: [
			"gesetzliche und / oder vertragliche Bestimmungen ergeben eine Abrechenbarkeit dieses Einsatzes",
		],
	},
	2: {
		bezeichnung: "Dienstfahrt",
		beschreibung: [
			"Durchführung nur auf Anordnung durch KGF oder RDL",
			"Leitstelle muss davon unterrichtet sein und muss innerhalb der Vorhaltezeit diese Fahrt genehmigen",
			"nötige Fahrten zur Personalumsetzung",
		],
	},
	3: {
		bezeichnung: "Werkstattfahrt",
		beschreibung: [
			"Fahrten von und zu einer Werkstatt",
			"ein direkter Zusammenhang mit Reparatur eines Rettungsdienstfahrzeugs muss vorliegen",
			"Bei Werkstattaufenthalten für mehr als 1 Tag ist für die Hin- und Rückfahrt jeweils eine eigene Auftragsnummer zu verwenden",
		],
	},
	4: {
		bezeichnung: "Gebietsabsicherung",
		beschreibung: [
			"Sicherstellung der Einsatzfähigkeit in einem anderen Rettungsdienstbereich bzw. Einsatzgebiet einer anderen Rettungswache",
		],
	},
	5: {
		bezeichnung: "NA- / VA-Zubringer",
		beschreibung: [
			"Einsatzfahrzeug (NEF oder VEF) ist defekt, besetzt oder anderweitig belegt",
			"Transport des Arztes mit einem anderen Beförderungsmittel (KTW, RTW, etc.) zum Einsatzort",
		],
	},
	6: {
		bezeichnung: "NEF-Einsätze",
		beschreibung: ["Einsatz eines Notarzteinsatzfahrzeug (NEF)"],
	},
	7: {
		bezeichnung: "VEF-Einsätze",
		beschreibung: ["Einsatz eines Verlegungsarzteinsatzfahrzeug (VEF)"],
	},
	8: {
		bezeichnung: "nicht verrechenbarer Einsatz",
		beschreibung: [
			"Eine Leistung wurde erbracht; aber deren Abrechnung ist vertraglich nicht möglich",
		],
	},
	9: {
		bezeichnung: "Leer-/Fehlfahrt",
		beschreibung: [
			"Keine Leistungserbringung durch das Rettungsdienstpersonal",
		],
	},
};

export const TABELLEN = [
	tabelle("Krankentransporteinsätze", "12/2017", [
		[
			10,
			10,
			"BG",
			"KTP zum Krankenhaus",
			["Fahrt zur stationären Aufnahme", "Ausgangsort ist kein Krankenhaus"],
			[
				"Schul- bzw. Arbeitsunfall oder Berufskrankheit ursächlich",
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			10,
			10,
			"KTR",
			"KTP zum Krankenhaus",
			["Fahrt zur stationären Aufnahme", "Ausgangsort ist kein Krankenhaus"],
			[
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			10,
			20,
			"SZ",
			"KTP zum Krankenhaus",
			["Fahrt zur stationären Aufnahme", "Ausgangsort ist kein Krankenhaus"],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			11,
			10,
			"BG",
			"KTP Verlegung",
			["Verlegung aus stationärem Aufenthalt von KHS A nach KHS B"],
			[
				"Schul- bzw. Arbeitsunfall oder Berufskrankheit ursächlich",
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			11,
			10,
			"KTR",
			"KTP Verlegung",
			["Verlegung aus stationärem Aufenthalt von KHS A nach KHS B"],
			[
				"Inkubatorverlegung ohne Begleitung eines Behandlungsteams",
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			11,
			20,
			"SZ",
			"KTP Verlegung",
			["Verlegung aus stationärem Aufenthalt von KHS A nach KHS B"],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Inkubatorverlegung ohne Begleitung eines Behandlungsteams",
			],
		],
		[
			11,
			80,
			"KHS",
			"KTP Verlegung",
			["Verlegung aus stationärem Aufenthalt von KHS A nach KHS B"],
			[
				"Verlegung in gleiche oder niedrigere Versorgungsstufe,",
				"keine zwingende medizinische Begründung,",
				"Kostenträger ist das abgebende Krankenhaus",
			],
		],
		[
			12,
			10,
			"BG",
			"KTP Heimfahrt",
			["Entlassung aus stationärem KHS-Aufenthalt"],
			[
				"Schul- bzw. Arbeitsunfall oder Berufskrankheit ursächlich",
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			12,
			10,
			"KTR",
			"KTP Heimfahrt",
			["Entlassung aus stationärem KHS-Aufenthalt"],
			[
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
				"Fahrten zur Kurzzeitpflege/Wohnungswechsel gehören nicht zum Leistungskatalog der gesetzlichen Krankenkasse",
			],
		],
		[
			12,
			20,
			"SZ",
			"KTP Heimfahrt",
			["Entlassung aus stationärem KHS-Aufenthalt"],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Fahrten zur Kurzzeitpflege/Wohnungswechsel",
			],
		],
		[
			13,
			20,
			"SZ",
			"KTP Ambulanzfahrt nicht genehmigt",
			[
				"Fahrt zu einer ambulanten Behandlung",
				"Rückfahrt von einer ambulanten Behandlung",
			],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			13,
			80,
			"KHS",
			"KTP Ambulanzfahrt",
			[
				"Verbringungsfahrt während stationärem Aufenthalt zu einer ambulanten Versorgung",
				"Fahrt muss im Zusammenhang mit dem Grund des Krankenhausaufenthaltes stehen",
			],
			[],
		],
		[
			15,
			10,
			"BG",
			"KTP Ambulanzfahrt genehmigt",
			[
				"Fahrt zur/von ambulanten Operation, vor-/nach-/teilstationären Behandlung",
				"Genehmigung muss für jede Fahrt vorliegen, kann aber auch für Zeiträume erteilt werden",
			],
			[
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			15,
			10,
			"KTR",
			"KTP Ambulanzfahrt genehmigt",
			[
				"Fahrt zur/von ambulanten Operation, vor-/nach-/teilstationären Behandlung",
				"Genehmigung muss für jede Fahrt vorliegen, kann aber auch für Zeiträume erteilt werden",
			],
			[
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			15,
			20,
			"SZ",
			"KTP Ambulanzfahrt genehmigt",
			[
				"Fahrt zur/von ambulanten Operation, vor-/nach-/teilstationären Behandlung",
			],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			16,
			10,
			"BG",
			"Dialysefahrt",
			[
				"Genehmigung muss für jede Fahrt vorliegen, kann aber auch für Zeiträume erteilt werden",
			],
			[
				"Schul- bzw. Arbeitsunfall oder Berufskrankheit ursächlich",
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			16,
			10,
			"KTR",
			"Dialysefahrt",
			[
				"Genehmigung muss für jede Fahrt vorliegen, kann aber auch für Zeiträume erteilt werden",
			],
			[
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			16,
			20,
			"SZ",
			"Dialysefahrt",
			[],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			16,
			80,
			"KHS",
			"Dialysefahrt",
			[
				"Fahrt muss im Zusammenhang mit dem Grund des Krankenhausaufenthaltes stehen",
			],
			[],
		],
		[
			17,
			10,
			"BG",
			"KTP Notfall",
			[
				"Disposition KTW",
				"Wahrnehmung am Einsatzort - Notfall, jedoch RTW steht nicht zur Verfügung",
				"Abrechnung als KTP, Höherstufung nicht erlaubt",
			],
			[
				"Schul- bzw. Arbeitsunfall oder Berufskrankheit ursächlich",
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			17,
			10,
			"KTR",
			"KTP Notfall",
			[
				"Disposition KTW",
				"Wahrnehmung am Einsatzort - Notfall, jedoch RTW steht nicht zur Verfügung",
				"Abrechnung als KTP, Höherstufung nicht erlaubt",
			],
			[
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			17,
			20,
			"SZ",
			"KTP Notfall",
			[
				"Dispositon KTW",
				"Wahrnehmung am Einsatzort - Notfall, jedoch RTW steht nicht zur Verfügung",
				"Abrechnung als KTP, Höherstufung nicht erlaubt",
			],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			18,
			10,
			"KHS",
			"gültig nur für KV 211 KTP Ambulanzfahrt zwischen KHS Braunau u. KHS Simbach",
			["Kostenträger ist immer KHS Braunau"],
			[],
		],
		[
			19,
			10,
			"BG",
			"KTP Sonstiger Einsatz",
			["Einsätze von/zum Hubschrauberlandeplatz", "Fahrten für Chroniker"],
			["Schul- bzw. Arbeitsunfall oder Berufskrankheit ursächlich"],
		],
		[
			19,
			10,
			"KTR",
			"KTP Sonstiger Einsatz",
			["Einsätze von/zum Hubschrauberlandeplatz", "Fahrten für Chroniker"],
			[
				"Fahrten zur Kurzzeitpflege/Wohnungswechsel gehören nicht zum Leistungskatalog der gesetzlichen Krankenkasse",
			],
		],
		[
			19,
			20,
			"SZ",
			"KTP Sonstiger Einsatz",
			["Einsätze von/zum Hubschrauberlandeplatz", "Fahrten für Chroniker"],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[19, 80, "KHS", "KTP Sonstiger Einsatz", ["KTP Sonstiger Einsatz"], []],
		[
			90,
			10,
			"BG",
			"Genehmigte Rückverlegung ins Heimatkrankenhaus",
			[
				"durch Träger Unfallversicherung genehmigte Rückverlegung in das heimatnahe KHS",
			],
			[
				"Schul-, Arbeits- oder Wegeunfall bzw. Berufskrankheit ursächlich,",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
			],
		],
		[
			90,
			10,
			"KTR",
			"Genehmigte Rückverlegung ins Heimatkrankenhaus",
			[
				"durch Träger Unfallversicherung genehmigte Rückverlegung in das heimatnahe KHS",
			],
			[],
		],
		[
			91,
			80,
			"KHS",
			"Blutk.-TP/TP med. Geräte für den Notfall-Einsatz",
			[
				"Transport von Blutkonserven oder medizinischen Geräten kann nur als KTP erfasst werden",
				"Kosten sind vom KHS zu bezahlen",
			],
			["Auftraggeber (KHS) und Patientendaten erfassen"],
		],
		[
			93,
			80,
			"KHS",
			"Transplantat-Transport",
			["Abrechnung nur an Transplantationszentrale oder KHS"],
			["Transplantat-Nr. und Patientendaten erfassen"],
		],
		[
			94,
			10,
			"BG",
			"Arbeitsunfall-Arbeitsunfallfolgen-Berufskrankheit",
			[
				"Disponiert als Notfalleinsatz",
				"jedoch Wahrnehmung am Einsatzort als Krankentransport",
				"Abrechnung als KTP, Rückstufung verpflichtend",
			],
			[
				"Schul-, Arbeits- und Wegeunfall oder Berufskrankheit ursächlich",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
			],
		],
		[
			94,
			20,
			"SZ",
			"Arbeitsunfall-Arbeitsunfallfolgen-Berufskrankheit",
			[
				"Disponiert als Notfalleinsatz",
				"jedoch Wahrnehmung am Einsatzort als Krankentransport",
				"Abrechnung als KTP, Rückstufung verpflichtend",
			],
			[
				"Schul-, Arbeits- und Wegeunfall oder Berufskrankheit ursächlich",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
			],
		],
		[
			95,
			10,
			"KTR",
			"Sonstiger Unfall, sonstige Unfallfolgen",
			[
				"Haus- und Sportunfälle, welche nicht Schul-, Arbeits- oder Wegeunfälle sind",
				"Disponiert als Notfalleinsatz, jedoch Wahrnehmung am Einsatzort als Krankentransport",
				"Abrechnung als KTP, Rückstufung verpflichtend",
			],
			[],
		],
		[
			95,
			20,
			"SZ",
			"Sonstiger Unfall, sonstige Unfallfolgen",
			[
				"Haus- und Sportunfälle, welche nicht Schul-, Arbeits- oder Wegeunfälle sind",
				"Disponiert als Notfalleinsatz, jedoch Wahrnehmung am Einsatzort als Krankentransport",
				"Abrechnung als KTP, Rückstufung verpflichtend",
			],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			96,
			10,
			"KTR",
			"Versorgungsleiden",
			["Muss auf Verordnung durch Arzt dokumentiert sein."],
			[],
		],
		[
			96,
			20,
			"SZ",
			"Versorgungsleiden",
			["Muss auf Verordnung durch Arzt dokumentiert sein."],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			98,
			10,
			"BG",
			"Fahrten zur Strahlen- und Chemotherapie und sonstige genehmigte Serienfahrten",
			[
				"Genehmigung muss für jede Fahrt vorliegen, kann aber auch für Zeiträume erteilt werden",
			],
			[
				"Schul- bzw. Arbeitsunfall oder Berufskrankheit ursächlich",
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			98,
			10,
			"KTR",
			"Fahrten zur Strahlen- und Chemotherapie und sonstige genehmigte Serienfahrten",
			[
				"Genehmigung muss für jede Fahrt vorliegen, kann aber auch für Zeiträume erteilt werden",
			],
			[
				'Verordnung dokumentiert Krankentransport als "zwingend medizinisch begründet"',
			],
		],
		[
			98,
			20,
			"SZ",
			"Fahrten zur Strahlen- und Chemotherapie und sonstige Serienfahrten",
			[],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
	]),
	tabelle("Notfalleinsätze", "05/2026", [
		[
			20,
			11,
			"KTR",
			"Notfalleinsatz Verkehrsunfall",
			["Notfalleinsatz Verkehrsunfall"],
			["Auch anzuwenden wenn RTH-Arzt den Transport begleitet"],
		],
		[
			20,
			21,
			"SZ",
			"Notfalleinsatz Verkehrsunfall",
			["Notfalleinsatz Verkehrsunfall"],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			21,
			11,
			"KTR",
			"Notfalleinsatz Verlegung",
			[
				"Notfalleinsatz Verlegung von KHS A nach KHS B (auch wenn KHS-Arzt den Transport begleitet)",
			],
			[
				"Inkubatorverlegung ohne Begleitung eines Behandlungsteams",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			21,
			91,
			"KHS",
			"Notfalleinsatz Verbringung",
			[
				"Notfalleinsatz Verlegung von KHS A nach KHS B (auch wenn KHS-Arzt den Transport begleitet)",
			],
			["Auch anzuwenden wenn RTH-Arzt den Transport begleitet"],
		],
		[
			21,
			21,
			"SZ",
			"Notfalleinsatz Verlegung",
			[
				"Notfalleinsatz Verlegung von KHS A nach KHS B (auch wenn KHS-Arzt den Transport begleitet)",
			],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			21,
			11,
			"BG",
			"Notfalleinsatz Verlegung",
			[
				"Notfalleinsatz Verlegung von KHS A nach KHS B (auch wenn KHS-Arzt den Transport begleitet)",
			],
			[
				"Schul-, Arbeits- und Wegeunfall oder Berufskrankheit ursächlich",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			22,
			11,
			"BG",
			"Notfalleinsatz Arbeitsunfall / Wegeunfall",
			[
				"Nofalleinsatz am Arbeitsplatz/Schule oder auf dem Weg von/zur Arbeitsplatz/Schule",
			],
			[
				"Name des Arbeitgeber und Anschrift notieren",
				"Internistische Notfälle fallen nicht unter diese EA",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			22,
			21,
			"SZ",
			"Notfalleinsatz Arbeitsunfall / Wegeunfall",
			[
				"Nofalleinsatz am Arbeitsplatz/Schule oder auf dem Weg von/zur Arbeitsplatz/Schule",
			],
			[
				"Privatpatient oder wenn Krankenkasse/Unfallversicherung unbekannt",
				"Name des Arbeitgeber und Anschrift notieren",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			23,
			11,
			"BG",
			"Notfalleinsatz Schulunfall",
			["Notfalleinsatz innerhalb des Schulgeländes"],
			[
				"Name der Schule und Anschrift notieren",
				"Internistische Notfälle fallen nicht unter diese EA",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			23,
			21,
			"SZ",
			"Notfalleinsatz Schulunfall",
			["Notfalleinsatz innerhalb des Schulgeländes"],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Internistische Notfälle innerhalb des Schulgeländes sind keine Schulunfälle",
				"Name der Schule und Anschrift notieren",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			24,
			11,
			"KTR",
			"Verlegungsfahrt VRTW",
			["Notfalleinsatz, dringende und planbare Verlegung ohne ITW-Bedarf"],
			[],
		],
		[
			24,
			21,
			"SZ",
			"Verlegungsfahrt VRTW",
			["Notfalleinsatz, dringende und planbare Verlegung ohne ITW-Bedarf"],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			24,
			11,
			"BG",
			"Verlegungsfahrt VRTW",
			["Notfalleinsatz, dringende und planbare Verlegung ohne ITW-Bedarf"],
			["Schul-, Arbeits- oder Wegeunfall bzw. Berufskrankheit ursächlich"],
		],
		[
			24,
			80,
			"KHS",
			"Verlegungsfahrt VRTW",
			["Notfalleinsatz, dringende und planbare Verlegung ohne ITW-Bedarf"],
			[],
		],
		[
			25,
			11,
			"KTR",
			"Notfalleinsatz internist. Notfall",
			["Notfalleinsatz internist. Notfall"],
			["Auch anzuwenden wenn RTH-Arzt den Transport begleitet"],
		],
		[
			25,
			21,
			"SZ",
			"Notfalleinsatz internist. Notfall",
			["Notfalleinsatz internist. Notfall"],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			26,
			11,
			"KTR",
			"Notfalleinsatz Sonstiger Unfall",
			[
				"Haus- und Sportunfälle, welche nicht Schul-/Arbeits- oder Wegeunfälle sind",
			],
			["Auch anzuwenden wenn RTH-Arzt den Transport begleitet"],
		],
		[
			26,
			21,
			"SZ",
			"Notfalleinsatz Sonstiger Unfall",
			[
				"Haus- und Sportunfälle, welche nicht Schul-/Arbeits- oder Wegeunfälle sind",
			],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			27,
			11,
			"BG",
			"Notfalleinsatz ohne Transport interni. oder sonst. Notfall",
			["abrechenbar im Zusammenhang mit RTH-Einsatz"],
			[
				"Schul-, Arbeits- oder Wegeunfall bzw. Berufskrankheit ursächlich,",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
				"Fahrt zur bloßen Todesfeststellung ist nicht abrechenbar",
			],
		],
		[
			27,
			11,
			"KTR",
			"Notfalleinsatz ohne Transport interni. oder sonst. Notfall",
			["abrechenbar im Zusammenhang mit RTH-Einsatz"],
			["Fahrt zur bloßen Todesfeststellung ist nicht abrechenbar"],
		],
		[
			27,
			21,
			"SZ",
			"Notfalleinsatz ohne Transport interni. oder sonst. Notfall",
			["abrechenbar im Zusammenhang mit RTH-Einsatz"],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Fahrt zur bloßen Todesfeststellung ist nicht abrechenbar",
			],
		],
		[
			28,
			11,
			"BG",
			"Notfalleinsatz ohne Transport/Unfall",
			[
				"abrechenbar im Zusammenhang mit RTH-Einsatz",
				"auch als Notfalleinsatz ohne Transport/Unfall bei Notarzteinsatz mit ausserbayerischem Notarzt",
			],
			[
				"Schul-, Arbeits- oder Wegeunfall bzw. Berufskrankheit ursächlich,",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
				"Fahrt zur bloßen Todesfeststellung ist nicht abrechenbar",
			],
		],
		[
			28,
			11,
			"KTR",
			"Notfalleinsatz ohne Transport/Unfall",
			["abrechenbar im Zusammenhang mit RTH-Einsatz"],
			["Fahrt zur bloßen Todesfeststellung ist nicht abrechenbar"],
		],
		[
			28,
			21,
			"SZ",
			"Notfalleinsatz ohne Transport/Unfall",
			["abrechenbar im Zusammenhang mit RTH-Einsatz"],
			[
				"Schul-, Arbeits- oder Wegeunfall bzw. Berufskrankheit ursächlich,",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
				"Fahrt zur bloßen Todesfeststellung ist nicht abrechenbar",
			],
		],
		[
			29,
			11,
			"KTR",
			"Notfalleinsatz Sonstiger Notfall",
			["Notfalleinsatz, welcher mit keiner anderen Einsatzart definiert ist"],
			["Auch anzuwenden wenn RTH-Arzt den Transport begleitet"],
		],
		[
			29,
			21,
			"SZ",
			"Notfalleinsatz Sonstiger Notfall",
			["Notfalleinsatz, welcher mit keiner anderen Einsatzart definiert ist"],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Auch anzuwenden wenn RTH-Arzt den Transport begleitet",
			],
		],
		[
			29,
			91,
			"KHS",
			"Notfalleinsatz Sonstiger Notfall",
			["Notfalleinsatz, welcher mit keiner anderen Einsatzart definiert ist"],
			["Auch anzuwenden wenn RTH-Arzt den Transport begleitet"],
		],
		[
			92,
			11,
			"KTR",
			"Neugeborenen Holdienst allgemein",
			[
				"Abholung des Behandlungsteams und Transport zum anfordernden KHS",
				"Transport des Behandlungsteam und des Neugeborenen in das Kinder-KHS",
			],
			[
				"Inkubatortransporte ohne Begleitung durch ein Behandlungsteam siehe EA 11/21",
			],
		],
		[
			92,
			21,
			"SZ",
			"Neugeborenen Holdienst allgemein",
			[
				"Abholung des Behandlungsteams und Transport zum anfordernden KHS",
				"Transport des Behandlungsteam und des Neugeborenen in das Kinder-KHS",
			],
			[
				"Inkubatortransporte ohne Begleitung durch ein Behandlungsteam siehe EA 11/21",
			],
		],
		[
			92,
			91,
			"KHS",
			"Neugeborenen Holdienst allgemein",
			[
				"Abholung des Behandlungsteams und Transport zum anfordernden KHS",
				"Transport des Behandlungsteam und des Neugeborenen in das Kinder-KHS",
			],
			[
				"Inkubatortransporte ohne Begleitung durch ein Behandlungsteam siehe EA 11/21",
			],
		],
		[
			92,
			71,
			"KHS",
			"Neugeborenen Holdienst Augsburg",
			[
				"Abholung des Behandlungsteams und Transport zum anfordernden KHS",
				"Transport des Behandlungsteam und des Neugeborenen in das Kinder-KHS",
			],
			[
				"Inkubatortransporte ohne Begleitung durch ein Behandlungsteam siehe EA 11/21",
			],
		],
		[
			92,
			71,
			"KTR",
			"Neugeborenen Holdienst Augsburg",
			[
				"Abholung des Behandlungsteams und Transport zum anfordernden KHS",
				"Transport des Behandlungsteam und des Neugeborenen in das Kinder-KHS",
			],
			[
				"Inkubatortransporte ohne Begleitung durch ein Behandlungsteam siehe EA 11/21",
			],
		],
		[
			92,
			71,
			"SZ",
			"Neugeborenen Holdienst Augsburg",
			[
				"Abholung des Behandlungsteams und Transport zum anfordernden KHS",
				"Transport des Behandlungsteam und des Neugeborenen in das Kinder-KHS",
			],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Inkubatortransporte ohne Begleitung durch ein Behandlungsteam siehe EA 11/21",
			],
		],
		[
			92,
			73,
			"KHS",
			"Neugeborenen Holdienst Landshut",
			[
				"Abholung des Behandlungsteams und Transport zum anfordernden KHS",
				"Transport des Behandlungsteam und des Neugeborenen in das Kinder-KHS",
			],
			[
				"Inkubatortransporte ohne Begleitung durch ein Behandlungsteam siehe EA 11/21",
			],
		],
		[
			92,
			73,
			"KTR",
			"Neugeborenen Holdienst Landshut",
			[
				"Abholung des Behandlungsteams und Transport zum anfordernden KHS",
				"Transport des Behandlungsteam und des Neugeborenen in das Kinder-KHS",
			],
			[
				"Inkubatortransporte ohne Begleitung durch ein Behandlungsteam siehe EA 11/21",
			],
		],
		[
			92,
			73,
			"SZ",
			"Neugeborenen Holdienst Landshut",
			[
				"Abholung des Behandlungsteams und Transport zum anfordernden KHS",
				"Transport des Behandlungsteam und des Neugeborenen in das Kinder-KHS",
			],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"Inkubatortransporte ohne Begleitung durch ein Behandlungsteam siehe EA 11/21",
			],
		],
		[
			97,
			14,
			"BG",
			"Verlegungsarzt",
			[
				"Verlegung von KHS A nach KHS B",
				"begleitender Arzt muss Verlegungsarzt sein",
				"Achtung: Kann auch EA 11 sein, wenn ein KHS Arzt begleitet und Fahrt als KTP erfolgt. Kann auch EA 21 sein, wenn ein KHS Arzt begleitet und Fahrt notfallmäßig erfolgt. Kann auch EA 61 sein, wenn diensthabender oder von der Leitstelle in Dienst gesetzte NA begleitet.",
			],
			[
				"Schul-, Arbeits- und Wegeunfall oder Berufskrankheit ursächlich",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
			],
		],
		[
			97,
			14,
			"KTR",
			"Verlegungsarzt",
			[
				"Verlegung von KHS A nach KHS B",
				"begleitender Arzt muss Verlegungsarzt sein",
				"Achtung: Kann auch EA 11 sein, wenn ein KHS Arzt begleitet und Fahrt als KTP erfolgt. Kann auch EA 21 sein, wenn ein KHS Arzt begleitet und Fahrt notfallmäßig erfolgt. Kann auch EA 61 sein, wenn diensthabender oder von der Leitstelle in Dienst gesetzte NA begleitet.",
			],
			[],
		],
		[
			97,
			24,
			"SZ",
			"Verlegungsarzt",
			[
				"Verlegung von KHS A nach KHS B",
				"begleitender Arzt muss Verlegungsarzt sein",
				"Achtung: Kann auch EA 11 sein, wenn ein KHS Arzt begleitet und Fahrt als KTP erfolgt. Kann auch EA 21 sein, wenn ein KHS Arzt begleitet und Fahrt notfallmäßig erfolgt. Kann auch EA 61 sein, wenn diensthabender oder von der Leitstelle in Dienst gesetzte NA begleitet.",
			],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			97,
			94,
			"KHS",
			"Verlegungsarzt",
			[
				"Verlegung von KHS A nach KHS B",
				"begleitender Arzt muss Verlegungsarzt sein",
				"Achtung: Kann auch EA 11 sein, wenn ein KHS Arzt begleitet und Fahrt als KTP erfolgt. Kann auch EA 21 sein, wenn ein KHS Arzt begleitet und Fahrt notfallmäßig erfolgt. Kann auch EA 61 sein, wenn diensthabender oder von der Leitstelle in Dienst gesetzte NA begleitet.",
			],
			[
				"Verlegung in gleiche oder niedrigere Versorgungsstufe",
				"keine zwingende medizinische Begründung",
				"Kostenträger ist das abgebende Krankenhaus",
			],
		],
		[
			99,
			13,
			"BG",
			"ITW Einsatz",
			["ITW-Einsatz"],
			[
				"Schul-, Arbeits- und Wegeunfall oder Berufskrankheit ursächlich",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
			],
		],
		[99, 13, "KTR", "ITW Einsatz", ["ITW-Einsatz"], []],
		[
			99,
			23,
			"SZ",
			"ITW Einsatz",
			["ITW-Einsatz"],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			99,
			93,
			"KHS",
			"ITW Einsatz",
			[
				"Verbringungsfahrt während stationärem Aufenthalt zu einer ambulanten Versorgung",
				"Fahrt muss im Zusammenhang mit dem Grund des Krankenhausaufenthaltes stehen",
			],
			[],
		],
	]),
	tabelle("Notarzteinsätze", "07/2015", [
		[
			60,
			12,
			"KTR",
			"Notarzteinsatz Verkehrsunfall",
			[
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[],
		],
		[
			60,
			22,
			"SZ",
			"Notarzteinsatz Verkehrsunfall",
			[
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			61,
			12,
			"BG",
			"Notarzteinsatz Verlegung",
			[
				"Verlegung von KHS A nach KHS B",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[
				"Schul-, Arbeits- und Wegeunfall oder Berufskrankheit ursächlich",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
			],
		],
		[
			61,
			12,
			"KTR",
			"Notarzteinsatz Verlegung",
			[
				"Verlegung von KHS A nach KHS B",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[],
		],
		[
			61,
			92,
			"KHS",
			"Notarzteinsatz Verbringung",
			[
				"Verlegung von KHS A nach KHS B",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[],
		],
		[
			61,
			22,
			"SZ",
			"Notarzteinsatz Verlegung",
			[
				"Verlegung von KHS A nach KHS B",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[
				"Privatpatient oder wenn Krankenkasse/Unfallversicherung unbekannt",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
			],
		],
		[
			62,
			12,
			"BG",
			"Notarzteinsatz-Arbeitsunfall/Wegeunfall",
			[
				"Notarzteinsatz am Arbeitsplatz/Schule oder auf dem Weg von/zum Arbeitsplatz/Schule",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[
				"Name des Arbeitgeber/Schule und Anschrift notieren",
				"internistische Notfälle fallen nicht unter diese EA",
			],
		],
		[
			62,
			22,
			"SZ",
			"Notarzteinsatz Arbeitsunfall/Wegeunfall",
			[
				"Notarzteinsatz am Arbeitsplatz oder auf dem Weg von/zum Arbeitsplatz",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[
				"Privatpatient oder wenn Krankenkasse/Unfallversicherung unbekannt",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
			],
		],
		[
			63,
			12,
			"BG",
			"Notarzteinsatz Schulunfall",
			[
				"Notarzteinsatz innerhalb des Schulgeländes",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[
				"internistische Notfälle fallen nicht unter diese EA",
				"Name der Schule und Anschrift notieren",
			],
		],
		[
			63,
			22,
			"SZ",
			"Notarzteinsatz Schulunfall",
			[
				"Notarzteinsatz innerhalb des Schulgeländes",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"internistische Notfälle fallen nicht unter diese EA",
				"Name der Schule und Anschrift notieren",
			],
		],
		[
			65,
			12,
			"KTR",
			"Notarzteinsatz intern. Notfall",
			[
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[],
		],
		[
			65,
			22,
			"SZ",
			"Notarzteinsatz intern. Notfall",
			[
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			66,
			12,
			"KTR",
			"Notarzteinsatz Sonstiger Unfall",
			[
				"Haus- und Sportunfälle, welche nicht Schul-, Arbeits- oder Wegeunfälle sind",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[],
		],
		[
			66,
			22,
			"SZ",
			"Notarzteinsatz Sonstiger Unfall",
			[
				"Haus- und Sportunfälle, welche nicht Schul-, Arbeits- oder Wegeunfälle sind",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			67,
			12,
			"BG",
			"Notarzteinsatz ohne Transport, interni.oder sonst.Notfall",
			[
				"abrechenbar bei erfolgloser Reanimation",
				"Zusätzlich am gleichen Einsatz versorgte Patienten können nur abgerechnet werden, wenn im Regelfall hier eine erneute Notarztalarmierung über die ILS erfolgt wäre",
				"Leistungserbringung durch den diensthabenden oder von der ILS in Dienst gesetzten Notarzt",
				"Notarzt hat ärztliche Massnahmen (Basisuntersuchung, Anamneseerhebung, Diagnostik, Versorgung - einzeln oder in Kombination) durchgeführt und/oder angewiesen",
				"Bei einem Massenanfall von Verletzten (MANV) können diese Vorgaben nicht angewandt werden. Abrechnungen sind im Einzelfall in Absprache mit der ZAST GmbH zu klären",
				'als Transportweg ist von "Notarztversorgung" nach "Patienten- oder Behandlungsadresse" anzugeben',
			],
			[
				"Schul-, Arbeits- oder Wegeunfall bzw. Berufskrankheit ursächlich,",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
				"nicht abrechenbar wenn beim Eintreffen des Rettungsdienstes sichere Todeszeichen vorliegen",
			],
		],
		[
			67,
			12,
			"KTR",
			"Notarzteinsatz ohne Transport, interni.oder sonst.Notfall",
			[
				"abrechenbar bei erfolgloser Reanimation",
				"Zusätzlich am gleichen Einsatz versorgte Patienten können nur abgerechnet werden, wenn im Regelfall hier eine erneute Notarztalarmierung über die ILS erfolgt wäre",
				"Leistungserbringung durch den diensthabenden oder von der ILS in Dienst gesetzten Notarzt",
				"Notarzt hat ärztliche Massnahmen (Basisuntersuchung, Anamneseerhebung, Diagnostik, Versorgung - einzeln oder in Kombination) durchgeführt und/oder angewiesen",
				"Bei einem Massenanfall von Verletzten (MANV) können diese Vorgaben nicht angewandt werden. Abrechnungen sind im Einzelfall in Absprache mit der ZAST GmbH zu klären",
				'als Transportweg ist von "Notarztversorgung" nach "Patienten- oder Behandlungsadresse" anzugeben',
			],
			[
				"nicht abrechenbar wenn beim Eintreffen des Rettungsdienstes sichere Todeszeichen vorliegen",
			],
		],
		[
			67,
			22,
			"SZ",
			"Notarzteinsatz ohne Transport, interni.oder sonst.Notfall",
			[
				"abrechenbar bei erfolgloser Reanimation",
				"Zusätzlich am gleichen Einsatz versorgte Patienten können nur abgerechnet werden, wenn im Regelfall hier eine erneute Notarztalarmierung über die ILS erfolgt wäre",
				"Leistungserbringung durch den diensthabenden oder von der ILS in Dienst gesetzten Notarzt",
				"Notarzt hat ärztliche Massnahmen (Basisuntersuchung, Anamneseerhebung, Diagnostik, Versorgung - einzeln oder in Kombination) durchgeführt und/oder angewiesen",
				"Bei einem Massenanfall von Verletzten (MANV) können diese Vorgaben nicht angewandt werden. Abrechnungen sind im Einzelfall in Absprache mit der ZAST GmbH zu klären",
				'als Transportweg ist von "Notarztversorgung" nach "Patienten- oder Behandlungsadresse" anzugeben',
			],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"nicht abrechenbar wenn beim Eintreffen des Rettungsdienstes sichere Todeszeichen vorliegen",
			],
		],
		[
			68,
			12,
			"BG",
			"Notarzteinsatz ohne Transport/Unfall",
			[
				"abrechenbar bei erfolgloser Reanimation",
				"Zusätzlich am gleichen Einsatz versorgte Patienten können nur abgerechnet werden, wenn im Regelfall hier eine erneute Notarztalarmierung über die ILS erfolgt wäre",
				"Leistungserbringung durch den diensthabenden oder von der ILS in Dienst gesetzten Notarzt",
				"Notarzt hat ärzliche Massnahmen (Basisuntersuchung, Anamneseerhebung, Diagnostik, Versorgung - einzeln oder in Kombination) durchgeführt und/oder angewiesen",
				"Bei einem Massenanfall von Verletzten (MANV) können diese Vorgaben nicht angewandt werden. Abrechnungen sind im Einzelfall in Absprache mit der ZAST GmbH zu klären",
				'als Transportweg ist von "Notarztversorgung" nach "Patienten- oder Behandlungsadresse" anzugeben',
			],
			[
				"Schul-, Arbeits- oder Wegeunfall bzw. Berufskrankheit ursächlich,",
				"Name des Arbeitgeber/Schule und Anschrift notieren",
				"nicht abrechenbar wenn beim Eintreffen des Rettungsdienstes sichere Todeszeichen vorliegen",
			],
		],
		[
			68,
			12,
			"KTR",
			"Notarzteinsatz ohne Transport/Unfall",
			[
				"abrechenbar bei erfolgloser Reanimation",
				"Zusätzlich am gleichen Einsatz versorgte Patienten können nur abgerechnet werden, wenn im Regelfall hier eine erneute Notarztalarmierung über die ILS erfolgt wäre",
				"Leistungserbringung durch den diensthabenden oder von der ILS in Dienst gesetzten Notarzt",
				"Notarzt hat ärztliche Massnahmen (Basisuntersuchung, Anamneseerhebung, Diagniostik, Versorgung - einzeln oder in Kombination) durchgeführt und/oder angewiesen",
				"Bei einem Massenanfall von Verletzten (MANV) können diese Vorgaben nicht angewandt werden. Abrechnungen sind im Einzelfall in Absprache mit der ZAST GmbH zu klären",
				'als Transportweg ist von "Notarztversorgung" nach "Patienten- oder Behandlungsadresse" anzugeben',
			],
			[
				"nicht abrechenbar wenn beim Eintreffen des Rettungsdienstes sichere Todeszeichen vorliegen",
			],
		],
		[
			68,
			22,
			"SZ",
			"Notarzteinsatz ohne Transport/Unfall",
			[
				"abrechenbar bei erfolgloser Reanimation",
				"Zusätzlich am gleichen Einsatz versorgte Patienten können nur abgerechnet werden, wenn im Regelfall hier eine erneute Notarztalarmierung über die ILS erfolgt wäre",
				"Leistungserbringung durch den diensthabenden oder von der ILS in Dienst gesetzten Notarzt",
				"Notarzt hat ärztliche Massnahmen (Basisuntersuchung, Anamneseerhebung, Diagnostik, Versorgung - einzeln oder in Kombination) durchgeführt und/oder angewiesen",
				"Bei einem Massenanfall von Verletzten (MANV) können diese Vorgaben nicht angewandt werden. Abrechnungen sind im Einzelfall in Absprache mit der ZAST GmbH zu klären",
				'als Transportweg ist von "Notarztversorgung" nach "Patienten- oder Behandlungsadresse" anzugeben',
			],
			[
				"Privatpatient oder wenn Krankenkasse unbekannt",
				"nicht abrechenbar wenn beim Eintreffen des Rettungsdienstes sichere Todeszeichen vorliegen",
			],
		],
		[
			69,
			12,
			"KTR",
			"Notarzteinsatz Sonstiger Notfall",
			[
				"Notarzteinsatz, welcher mit keiner anderen Einsatzart definiert ist",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[],
		],
		[
			69,
			22,
			"SZ",
			"Notarzteinsatz Sonstiger Notfall",
			[
				"Notarzteinsatz, welcher mit keiner anderen Einsatzart definiert ist",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			["Privatpatient oder wenn Krankenkasse unbekannt"],
		],
		[
			69,
			92,
			"KHS",
			"Notarzteinsatz Sonstiger Notfall",
			[
				"alle Notarzteinsätze, welche vom KHS bezahlt werden müssen",
				"Leistungserbringung durch den diensthabenden oder von der Leitstelle in Dienst gesetzten Notarzt",
			],
			[
				"Verlegung in gleiche oder niedrigere Versorgungsstufe",
				"keine zwingende medizinische Begründung",
				"Kostenträger ist das abgebende Krankenhaus",
			],
		],
	]),
];
