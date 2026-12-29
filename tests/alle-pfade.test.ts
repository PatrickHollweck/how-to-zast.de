/**
 * Geht jeden Pfad durch den Entscheidungsbaum, den die Oberfläche anbietet,
 * und prüft Eigenschaften, die für jedes Ergebnis gelten müssen. Die
 * erwarteten Ergebnisse einzelner Zweige prüfen die übrigen Testdateien.
 */
import { run } from "../source/core/program.js";

import { PromptContext } from "../source/core/context.js";
import { IOProvider } from "../source/core/io/io-provider.js";
import { Kostenträger, Tarif } from "../source/core/logic/billing/types.js";
import { Einsatzart, Transportart } from "../source/core/logic/einsatzarten.js";
import { getNumberEnumOptions } from "../source/core/util/types.js";

import type { ProgramResult } from "../source/core/logic/types.js";
import type { SelectOptions } from "../source/core/io/input-provider.js";

import {
	TestInputProvider,
	TestOutputProvider,
} from "../source/core/io/impl/test-io.js";

import {
	erstelleTexteHtml,
	texteEinerFrage,
} from "../source/targets/web/build/texte.js";
import { TABELLEN } from "../source/targets/web/tabellen.js";

type FragenName = Parameters<TestInputProvider["setCurrentQuestion"]>[0];

interface Pfad {
	// Gestellte Fragen mit der gewählten Antwort, in Reihenfolge
	antworten: [FragenName, unknown][];
	ergebnis: ProgramResult | { abbruch: string };
}

/**
 * Wählt bei jeder Frage die Antwort an der Stelle `präfix[i]`, danach immer
 * die erste. Für jede nicht gewählte Antwort hinter dem Präfix merkt sie sich
 * einen neuen Präfix, der diese Antwort wählt.
 */
class PfadEingabe extends TestInputProvider {
	private frage: FragenName | null = null;
	private gewählt: number[] = [];

	public readonly antworten: [FragenName, unknown][] = [];

	constructor(
		private präfix: readonly number[],
		private offen: number[][],
		private texte: Set<string>,
	) {
		super({});
	}

	public override setCurrentQuestion(key: FragenName) {
		this.frage = key;
	}

	public override select<T>(options: SelectOptions<T>): Promise<T> {
		if (this.frage == null) {
			throw new Error("Die aktuelle Frage wurde nicht gesetzt!");
		}

		for (const text of texteEinerFrage(options)) {
			this.texte.add(text);
		}

		// Mehrere Auswahlpunkte mit demselben Wert führen zum selben Pfad
		const werte = options.choices
			.map((choice) => choice.value)
			.filter((wert, index, alle) => alle.indexOf(wert) === index);

		const stelle = this.gewählt.length;
		const wahl = this.präfix[stelle] ?? 0;

		if (stelle >= this.präfix.length) {
			for (let andere = 1; andere < werte.length; andere++) {
				this.offen.push([...this.gewählt, andere]);
			}
		}

		const antwort = werte[wahl] as T;

		this.gewählt.push(wahl);
		this.antworten.push([this.frage, antwort]);

		return Promise.resolve(antwort);
	}
}

async function allePfade(texte: Set<string>): Promise<Pfad[]> {
	const pfade: Pfad[] = [];
	const offen: number[][] = [[]];

	for (let präfix = offen.pop(); präfix != null; präfix = offen.pop()) {
		const eingabe = new PfadEingabe(präfix, offen, texte);
		const ausgabe = new TestOutputProvider();
		const ctx = new PromptContext(new IOProvider(eingabe, ausgabe));

		let ergebnis: Pfad["ergebnis"];

		try {
			ergebnis = await run(ctx);
		} catch (fehler) {
			ergebnis = { abbruch: (fehler as Error).message };
		}

		for (const { text } of ausgabe.getMeldungen()) {
			texte.add(text);
		}

		pfade.push({ antworten: eingabe.antworten, ergebnis });
	}

	return pfade;
}

function beschreibe(pfad: Pfad) {
	return pfad.antworten
		.map(([frage, wert]) => `${frage}=${String(wert)}`)
		.join(", ");
}

const { BG, KTR, SZ, KHS } = Kostenträger;

/** Erlaubte Tarife einer Einsatzart: "Tarif/Kostenträger" */
function erlaubt(...paare: [Tarif, Kostenträger[]][]) {
	return paare.flatMap(([tarif, kostenträger]) =>
		kostenträger.map((träger) => `${tarif.toString()}/${träger}`),
	);
}

// Krankentransport
const KTP = erlaubt([Tarif.KTP_KTR_BG, [BG, KTR]], [Tarif.KTP_SZ, [SZ]]);
const KTP_OHNE_BG = erlaubt([Tarif.KTP_KTR_BG, [KTR]], [Tarif.KTP_SZ, [SZ]]);
const KTP_KHS = erlaubt([Tarif.KTP_KHS, [KHS]]);
// Notfall
const NF = erlaubt([Tarif.NF_KTR_BG, [BG, KTR]], [Tarif.NF_SZ, [SZ]]);
const NF_OHNE_BG = erlaubt([Tarif.NF_KTR_BG, [KTR]], [Tarif.NF_SZ, [SZ]]);
const NF_NUR_BG = erlaubt([Tarif.NF_KTR_BG, [BG]], [Tarif.NF_SZ, [SZ]]);
const NF_KHS = erlaubt([Tarif.NF_KHS, [KHS]]);
// Notarzt
const NA = erlaubt([Tarif.NA_KTR_BG, [BG, KTR]], [Tarif.NA_SZ, [SZ]]);
const NA_OHNE_BG = erlaubt([Tarif.NA_KTR_BG, [KTR]], [Tarif.NA_SZ, [SZ]]);
const NA_NUR_BG = erlaubt([Tarif.NA_KTR_BG, [BG]], [Tarif.NA_SZ, [SZ]]);
const NA_KHS = erlaubt([Tarif.NA_KHS, [KHS]]);

// Welche Tarife und Kostenträger die ZAST je Einsatzart zulässt
const ERLAUBTE_ABRECHNUNG: Record<Einsatzart, string[]> = {
	[Einsatzart.KTP_zum_KH]: KTP,
	[Einsatzart.KTP_Verlegung]: [...KTP, ...KTP_KHS],
	[Einsatzart.KTP_Heimfahrt]: KTP,
	[Einsatzart.KTP_Ambulanzfahrt]: [
		...erlaubt([Tarif.KTP_SZ, [SZ]]),
		...KTP_KHS,
	],
	[Einsatzart.KTP_Ambulanzfahrt_genehmigt]: KTP,
	[Einsatzart.KTP_Dialyse]: [...KTP, ...KTP_KHS],
	[Einsatzart.KTP_Notfall]: KTP,
	[Einsatzart.KTP_Ambulanzfahrt_KV211]: erlaubt([Tarif.KTP_KTR_BG, [KHS]]),
	[Einsatzart.KTP_Sonstige]: [...KTP, ...KTP_KHS],
	[Einsatzart.KTP_Verlegung_HeimKHS]: erlaubt([Tarif.KTP_KTR_BG, [BG, KTR]]),
	[Einsatzart.KTP_MedTransport]: KTP_KHS,
	[Einsatzart.KTP_Transplantat]: KTP_KHS,
	[Einsatzart.KTP_BG_Unfall]: erlaubt(
		[Tarif.KTP_KTR_BG, [BG]],
		[Tarif.KTP_SZ, [SZ]],
	),
	[Einsatzart.KTP_Sonstiger_Unfall]: KTP_OHNE_BG,
	[Einsatzart.KTP_Versorgungsleiden]: KTP_OHNE_BG,
	[Einsatzart.KTP_Serienfahrt]: KTP,

	[Einsatzart.NF_Verkehrsunfall]: NF_OHNE_BG,
	[Einsatzart.NF_Verlegung]: [...NF, ...NF_KHS],
	[Einsatzart.NF_Arbeitsunfall]: NF_NUR_BG,
	[Einsatzart.NF_Schulunfall]: NF_NUR_BG,
	[Einsatzart.NF_Verlegung_VRTW]: [...NF, ...KTP_KHS],
	[Einsatzart.NF_Internistisch]: NF_OHNE_BG,
	[Einsatzart.NF_Sonstiger_Unfall]: NF_OHNE_BG,
	[Einsatzart.NF_kein_Transport_SonstNotfall]: NF,
	[Einsatzart.NF_kein_Transport_Unfall]: NF,
	[Einsatzart.NF_Sonstiger_Nofall]: [...NF_OHNE_BG, ...NF_KHS],
	[Einsatzart.NF_Neugeborenen_Holdienst]: [
		...NF_OHNE_BG,
		...NF_KHS,
		...erlaubt(
			[Tarif.NF_NEUGEBORENEN_AUGSBURG, [KTR, SZ, KHS]],
			[Tarif.NF_NEUGEBORENEN_LANDSHUT, [KTR, SZ, KHS]],
		),
	],
	[Einsatzart.NF_Verlegung_KVB]: erlaubt(
		[Tarif.NF_VERLEGUNG_KVB_KTR_BG, [BG, KTR]],
		[Tarif.NF_VERLEGUNG_KVB_SZ, [SZ]],
		[Tarif.NF_VERLEGUNG_KVB_KHS, [KHS]],
	),
	[Einsatzart.NF_ITW]: erlaubt(
		[Tarif.NF_ITW_KTR_BG, [BG, KTR]],
		[Tarif.NF_ITW_SZ, [SZ]],
		[Tarif.NF_ITW_KHS, [KHS]],
	),

	[Einsatzart.NA_Verkehrsunfall]: NA_OHNE_BG,
	[Einsatzart.NA_Verlegung]: [...NA, ...NA_KHS],
	[Einsatzart.NA_Arbeitsunfall]: NA_NUR_BG,
	[Einsatzart.NA_Schulunfall]: NA_NUR_BG,
	[Einsatzart.NA_Internistisch]: NA_OHNE_BG,
	[Einsatzart.NA_Sonstiger_Unfall]: NA_OHNE_BG,
	[Einsatzart.NA_kein_Transport_Internistisch]: NA,
	[Einsatzart.NA_kein_Transport_Unfall]: NA,
	[Einsatzart.NA_Sonstiger_Notfall]: [...NA_OHNE_BG, ...NA_KHS],
};

// Fachlich noch offen: Ohne Genehmigung kann eine Ambulanzfahrt derzeit auch mit
// der Krankenkasse abgerechnet werden. Die Tabelle der ZAST sieht für EA 13 nur
// Selbstzahler und Krankenhaus vor.
const OFFENE_ABRECHNUNG: Partial<Record<Einsatzart, string[]>> = {
	[Einsatzart.KTP_Ambulanzfahrt]: erlaubt([Tarif.KTP_KTR_BG, [KTR]]),
};

describe("Alle Pfade des Programms", () => {
	let pfade: Pfad[] = [];
	const texte = new Set<string>();

	beforeAll(async () => {
		pfade = await allePfade(texte);
	}, 300_000);

	const ergebnisse = () =>
		pfade.flatMap(({ ergebnis }) =>
			"transportType" in ergebnis ? [ergebnis] : [],
		);

	test("Es gibt Pfade", () => {
		expect(pfade.length).toBeGreaterThan(1000);
	});

	test("Kein Pfad bricht mit einer Ausnahme ab", () => {
		const abbrüche = pfade.flatMap((pfad) =>
			"abbruch" in pfad.ergebnis
				? [`${pfad.ergebnis.abbruch}: ${beschreibe(pfad)}`]
				: [],
		);

		expect(abbrüche).toEqual([]);
	});

	test("Jeder Text mit Formatierung wird beim Build umgewandelt", async () => {
		const tabelle = await erstelleTexteHtml();
		const fehlend = [...texte].filter(
			(text) => /[*<]|^\s*(#+ |>|-|\d+\.)/m.test(text) && !(text in tabelle),
		);

		expect(texte.size).toBeGreaterThan(100);
		expect(fehlend).toEqual([]);
	});

	test("Keine Frage wird in einem Pfad zweimal gestellt", () => {
		const doppelt = pfade
			.filter((pfad) => {
				const fragen = pfad.antworten.map(([frage]) => frage);

				return new Set(fragen).size !== fragen.length;
			})
			.map(beschreibe);

		expect(doppelt).toEqual([]);
	});

	test("Am Hubschrauberlandeplatz ist ohne Transport nichts abrechenbar (EA 9)", () => {
		const ohneTransport = pfade.filter(({ antworten }) => {
			const antwort = new Map<string, unknown>(antworten);

			return (
				antwort.get("transportUrsprungOderZielHuLaPla") === true &&
				antwort.get("wurdePatientTransportiert") !== true
			);
		});

		expect(ohneTransport.length).toBeGreaterThan(0);

		for (const { ergebnis } of ohneTransport) {
			expect(ergebnis).toEqual({ transportType: Transportart.Leerfahrt });
		}
	});

	test("Fehlerergebnisse haben einen Text", () => {
		for (const { ergebnis } of pfade) {
			if ("error" in ergebnis) {
				expect(ergebnis.error).not.toBe("");
			}
		}
	});

	test("Nur abrechenbare Ergebnisse haben Einsatzart und Abrechnung", () => {
		const transportarten = getNumberEnumOptions(Transportart);

		for (const ergebnis of ergebnisse()) {
			expect(transportarten).toContain(ergebnis.transportType);

			if (ergebnis.transportType !== Transportart.Verrechenbar) {
				expect(Object.keys(ergebnis)).toEqual(["transportType"]);
			}
		}
	});

	const abrechnungen = () =>
		new Map(
			getNumberEnumOptions(Einsatzart).map((einsatzart) => [
				einsatzart,
				new Set(
					ergebnisse().flatMap((e) =>
						e.transportType === Transportart.Verrechenbar &&
						e.callType === einsatzart
							? [`${e.billing.tariff.toString()}/${e.billing.target}`]
							: [],
					),
				),
			]),
		);

	test("Jede Einsatzart hat genau die Tarife und Kostenträger der ZAST-Tabellen", () => {
		const tatsächlich = Object.fromEntries(
			[...abrechnungen()].map(([einsatzart, paare]) => [
				Einsatzart[einsatzart],
				[...paare].sort(),
			]),
		);
		const erwartet = Object.fromEntries(
			getNumberEnumOptions(Einsatzart).map((einsatzart) => [
				Einsatzart[einsatzart],
				[
					...ERLAUBTE_ABRECHNUNG[einsatzart],
					...(OFFENE_ABRECHNUNG[einsatzart] ?? []),
				].sort(),
			]),
		);

		expect(tatsächlich).toEqual(erwartet);
	});

	test("Die angezeigten Tabellen enthalten genau die erlaubten Abrechnungen", () => {
		for (const einsatzart of getNumberEnumOptions(Einsatzart)) {
			const zeilen = TABELLEN.flatMap((tabelle) => tabelle.zeilen)
				.filter((zeile) => zeile.einsatzart === (einsatzart as number))
				.map(
					({ tarif, kostenträger }) => `${tarif.toString()}/${kostenträger}`,
				);

			expect(zeilen.sort(), Einsatzart[einsatzart]).toEqual(
				ERLAUBTE_ABRECHNUNG[einsatzart]
					.map((paar) => paar.replace(/ # .*/, ""))
					.sort(),
			);
		}
	});

	test("Jede Transportart und jede Einsatzart ist erreichbar", () => {
		const transportarten = new Set(ergebnisse().map((e) => e.transportType));
		const einsatzarten = new Set(
			ergebnisse().flatMap((e) =>
				e.transportType === Transportart.Verrechenbar ? [e.callType] : [],
			),
		);

		expect([...transportarten].sort()).toEqual(
			getNumberEnumOptions(Transportart).sort(),
		);
		expect([...einsatzarten].sort()).toEqual(
			getNumberEnumOptions(Einsatzart).sort(),
		);
	});

	test("Jeder Tarif ist erreichbar", () => {
		const tarife = new Set(
			ergebnisse().flatMap((e) =>
				e.transportType === Transportart.Verrechenbar ? [e.billing.tariff] : [],
			),
		);

		expect([...tarife].sort()).toEqual(getNumberEnumOptions(Tarif).sort());
	});
});
