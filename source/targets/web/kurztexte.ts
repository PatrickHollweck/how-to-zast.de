/**
 * Kurze Texte für den Verlauf und das Ergebnis. Die vollständigen Fragen und
 * Antworten stehen in `core/prompts/prompts.ts`.
 */
import type { Tarif } from "../../core/logic/billing/types.js";
import type {
	Einsatzart,
	Transportart,
} from "../../core/logic/einsatzarten.js";

export interface Kurztext {
	thema: string;
	/** Ein Satzteil je Antwort, in der Reihenfolge der Auswahl */
	antworten: string[];
	/**
	 * Stellen der häufigen Antworten. Alle anderen stehen kompakt unter
	 * „Seltener“; ohne Angabe sind alle Antworten gleichrangig.
	 */
	häufig?: number[];
}

/** Je Frage unter dem Namen ihrer Methode in `Prompts` */
export const KURZTEXTE: Partial<Record<string, Kurztext>> = {
	kvTyp: {
		thema: "Rahmen",
		antworten: [
			"Öffentlich-rechtliche Vorhaltung",
			"Temporäre Vorhalteerhöhung",
			"BayKSG",
			"Berg-, Wasser- oder Luftrettung",
			"Private Leistung",
		],
	},
	vorhalteErhöhungFinanzierungDurchKtr: {
		thema: "Finanzierung",
		antworten: [
			"durch Kostenträger oder Betreiber finanziert",
			"nicht durch Kostenträger finanziert",
		],
	},
	vorhaltung: {
		thema: "Vorhaltung",
		antworten: ["Regelvorhaltung", "Sonderbedarf"],
	},
	dispositionsStichwort: {
		thema: "Stichwort",
		antworten: [
			"alarmiert als #RD1",
			"alarmiert als #RD2 oder höher",
			"alarmiert als #RD#KTP",
			"alarmiert als #RD#VEF",
			"alarmiert als #RD#ITW",
			"MANV",
			"Gebietsabsicherung",
			"Dienstfahrt",
			"Werkstattfahrt",
		],
		häufig: [0, 1, 2],
	},
	welchesEingesetzteFahrzeug: {
		thema: "Fahrzeug",
		antworten: [
			"mit dem KTW",
			"mit dem RTW",
			"mit dem NEF",
			"mit dem VEF",
			"mit dem NAW",
			"mit dem ITW",
		],
		häufig: [0, 1, 2],
	},
	einsatzSzenario: {
		thema: "Aufgabe",
		antworten: ["als Transportmittel", "als Arzt-Zubringer"],
	},
	wurdePatientTransportiert: {
		thema: "Transport",
		antworten: [
			"Patient mit deinem Fahrzeug transportiert",
			"Patient nicht mit deinem Fahrzeug transportiert",
		],
	},
	transportUrsprungOderZielHuLaPla: {
		thema: "Landeplatz",
		antworten: ["am Hubschrauberlandeplatz", "kein Hubschrauberlandeplatz"],
	},
	warNotarztBeteiligt: {
		thema: "Notarzt",
		antworten: ["mit diensthabendem Notarzt", "ohne diensthabenden Notarzt"],
	},
	ablehnungsgrundNotarzt_NurRdAusreichend: {
		thema: "Nur RD ausreichend",
		antworten: ["Rettungsdienst allein hätte gereicht", "Notarzt war nötig"],
	},
	ablehnungsgrundNotarzt_Auswahl: {
		thema: "Ausschlussgrund",
		antworten: [
			"Notarzt vom Luftrettungsmittel",
			"Notarzt nur wegen anderer Patienten vor Ort",
			"Notarzt nicht aus Bayern",
			"Notarzt nicht in Dienst versetzt",
			"keine abrechenbare ärztliche Leistung",
			"Klinik-, KVB- oder Hausarzt",
			"Hintergrundnotarzt",
			"Notarzt abrechnungsfähig",
		],
	},
	wahrnehmungAlsNotfall: {
		thema: "Wahrnehmung",
		antworten: ["vor Ort ein Notfall", "vor Ort kein Notfall"],
	},
	wurdePatientAngetroffen: {
		thema: "Patient",
		antworten: ["Patient angetroffen", "kein Patient angetroffen"],
	},
	beiEintreffenSichereTodeszeichen: {
		thema: "Todeszeichen",
		antworten: [
			"sichere Todeszeichen bei Eintreffen",
			"keine sicheren Todeszeichen",
		],
	},
	anderesFahrzeugTransportiert: {
		thema: "Übergabe",
		antworten: [
			"Übergabe an Luftrettungsmittel",
			"Übergabe an Landrettungsmittel",
			"keine Übergabe",
		],
	},
	bodengebundenerNotarzt: {
		thema: "Bodengebundener Notarzt",
		antworten: ["auch bodengebundener Notarzt", "kein bodengebundener Notarzt"],
	},
	transportBeiHeliBeteiligung: {
		thema: "Transport",
		antworten: [
			"Patient nicht transportiert",
			"bodengebunden transportiert",
			"mit dem Helikopter transportiert",
		],
	},
	sonstigerNotfallKrankenhausTräger: {
		thema: "Krankenhaus zahlt",
		antworten: [
			"Krankenhaus trägt die Kosten",
			"Krankenhaus trägt die Kosten nicht",
		],
	},
	istKrankenkasseBekannt: {
		thema: "Krankenkasse",
		antworten: [
			"Krankenkasse oder Unfallversicherung bekannt",
			"Krankenkasse und Unfallversicherung unbekannt",
		],
	},
	verlegungInKrankenhausNiedrigerVersorungsstufe: {
		thema: "Verlegung",
		antworten: [
			"in gleiche oder niedrigere Versorgungsstufe oder zur Verbringung",
			"nicht in gleiche oder niedrigere Versorgungsstufe, keine Verbringung",
		],
	},
	istPrivateOderUnbekannteKrankenkasse: {
		thema: "Versicherung",
		antworten: [
			"privat versichert oder unbekannt",
			"gesetzlich versichert, Krankenkasse bekannt",
		],
	},
	istUrsacheBG: {
		thema: "BG-Fall",
		antworten: [
			"Schul-, Arbeits-, Wegeunfall oder Berufskrankheit",
			"kein BG-Fall",
		],
	},
	istBerufsgenossenschaftBekannt: {
		thema: "Berufsgenossenschaft",
		antworten: [
			"Berufsgenossenschaft bekannt",
			"Berufsgenossenschaft unbekannt",
		],
	},
	verlegungBegleitungKVB: {
		thema: "Verlegungsarzt",
		antworten: ["mit KVB-Verlegungsarzt", "ohne KVB-Verlegungsarzt"],
	},
	notfallSzenarioOhneNA: {
		thema: "Einsatz",
		antworten: [
			"Arbeits- oder Wegeunfall",
			"Schulunfall",
			"Verkehrsunfall",
			"Verlegung",
			"Verlegung mit VRTW",
			"Internistischer Notfall",
			"Sonstiger Unfall",
			"Sonstiger Notfall",
			"Neugeborenen-Holdienst",
		],
	},
	notfallSzenarioMitNA: {
		thema: "Einsatz",
		antworten: [
			"Arbeits- oder Wegeunfall",
			"Schulunfall",
			"Verkehrsunfall",
			"Verlegung",
			"Internistischer Notfall",
			"Sonstiger Unfall",
			"Sonstiger Notfall",
		],
	},
	herabstufungGrundKTP: {
		thema: "Einsatz",
		antworten: [
			"Verlegung",
			"Schul-, Wege-, Arbeitsunfall oder Berufskrankheit",
			"Sonstiger Unfall",
			"Sonstiger Einsatz",
			"Neugeborenen-Holdienst",
		],
	},
	holdienstBegleitungDurchKlinik: {
		thema: "Klinikteam",
		antworten: [
			"mit Behandlungsteam der Klinik",
			"ohne Behandlungsteam der Klinik",
		],
	},
	holdienstRegion: {
		thema: "Region",
		antworten: ["Augsburg", "Landshut", "Andere Region"],
	},
	krankentransportSzenario: {
		thema: "Krankentransport",
		antworten: [
			"zur stationären Aufnahme",
			"ambulante Behandlung im Krankenhaus",
			"ambulante Behandlung außerhalb",
			"ambulante OP, vor-/nach-/teilstationär",
			"Serienfahrt",
			"Dialyse",
			"Verlegung in KHS B",
			"Verbringung zu ambulanter Versorgung",
			"Verlegung in heimatnahes KHS",
			"Heimfahrt",
			"Kurzzeitpflege oder Wohnungswechsel",
			"Blutkonserven oder Gerät",
			"Transplantate",
			"Versorgungsleiden",
			"Braunau – Simbach",
			"Sonstiger Krankentransport",
		],
	},
	istErstdialyseWährendKrankenhausaufenthalt: {
		thema: "Erstdialyse",
		antworten: ["Erstdialyse im Krankenhaus", "keine Erstdialyse"],
	},
	liegtKrankentransportGenehmigungVor: {
		thema: "Genehmigung",
		antworten: ["Genehmigung liegt vor", "ohne Genehmigung"],
	},
	liegtGenehmigungsKulanzausnahmeVor: {
		thema: "Kulanz",
		antworten: [
			"Merkzeichen aG, Bl oder H",
			"Pflegegrad 4/5 oder 3 mit Einschränkung",
			"keine Zeit für Genehmigung",
			"keine Kulanz",
		],
	},
	istBeiDakVersichert: {
		thema: "DAK",
		antworten: ["bei der DAK", "nicht bei der DAK"],
	},
	ktpIstHinfahrtZuBehandlungseinrichtung: {
		thema: "Hinfahrt",
		antworten: ["Hinfahrt", "keine Hinfahrt"],
	},
};

export const TRANSPORTARTEN: Record<Transportart, string> = {
	0: "Sonstige",
	1: "Verrechenbar",
	2: "Dienstfahrt",
	3: "Werkstattfahrt",
	4: "Gebietsabsicherung",
	5: "NA-/VA-Zubringer",
	6: "NEF-Einsatz",
	7: "VEF-Einsatz",
	8: "Nicht verrechenbar",
	9: "Leerfahrt",
};

/** Wofür der Tarif steht und wer ihn zahlt, siehe `Tarif` */
export const TARIFE: Record<Tarif, string> = {
	10: "Krankentransport, Krankenkasse oder BG",
	20: "Krankentransport, Selbstzahler",
	80: "Krankentransport oder VRTW, Krankenhaus",
	11: "Notfall, Krankenkasse oder BG",
	21: "Notfall, Selbstzahler",
	91: "Notfall, Krankenhaus",
	71: "Neugeborenen-Holdienst Augsburg",
	73: "Neugeborenen-Holdienst Landshut",
	14: "Verlegungsarzt, Krankenkasse oder BG",
	24: "Verlegungsarzt, Selbstzahler",
	94: "Verlegungsarzt, Krankenhaus",
	13: "ITW, Krankenkasse oder BG",
	23: "ITW, Selbstzahler",
	93: "ITW, Krankenhaus",
	12: "Notarzt, Krankenkasse oder BG",
	22: "Notarzt, Selbstzahler",
	92: "Notarzt, Krankenhaus",
};

export const EINSATZARTEN: Record<Einsatzart, string> = {
	10: "Fahrt ins Krankenhaus",
	11: "Verlegung",
	12: "Heimfahrt",
	13: "Ambulanzfahrt",
	15: "Ambulanzfahrt, genehmigt",
	16: "Dialyse",
	17: "KTP-Notfall",
	18: "Ambulanzfahrt KV211",
	19: "Sonstiger Krankentransport",
	90: "Verlegung in heimatnahes KHS",
	91: "Blutkonserven, med. Gerät",
	93: "Transplantat",
	94: "BG-Unfall",
	95: "Sonstiger Unfall",
	96: "Versorgungsleiden",
	98: "Serienfahrt",
	20: "Verkehrsunfall",
	21: "Verlegung",
	22: "Arbeitsunfall",
	23: "Schulunfall",
	24: "Verlegung VRTW",
	25: "Internistisch",
	26: "Sonstiger Unfall",
	27: "Kein Transport, Notfall",
	28: "Kein Transport, Unfall",
	29: "Sonstiger Notfall",
	92: "Neugeborenen-Holdienst",
	97: "Verlegung KVB",
	99: "ITW-Einsatz",
	60: "NA Verkehrsunfall",
	61: "NA Verlegung",
	62: "NA Arbeitsunfall",
	63: "NA Schulunfall",
	65: "NA Internistisch",
	66: "NA Sonstiger Unfall",
	67: "NA ohne Transport, internistisch",
	68: "NA ohne Transport, Unfall",
	69: "NA Sonstiger Notfall",
};
