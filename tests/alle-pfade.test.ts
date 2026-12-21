/**
 * Geht jeden Pfad durch den Entscheidungsbaum, den die Oberfläche anbietet,
 * und prüft Eigenschaften, die für jedes Ergebnis gelten müssen. Die
 * erwarteten Ergebnisse einzelner Zweige prüfen die übrigen Testdateien.
 */
import { run } from "../source/core/program.js";

import * as t from "../source/core/prompts/types.js";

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

async function allePfade(): Promise<Pfad[]> {
	const pfade: Pfad[] = [];
	const offen: number[][] = [[]];

	for (let präfix = offen.pop(); präfix != null; präfix = offen.pop()) {
		const eingabe = new PfadEingabe(präfix, offen);
		const ctx = new PromptContext(
			new IOProvider(eingabe, new TestOutputProvider()),
		);

		let ergebnis: Pfad["ergebnis"];

		try {
			ergebnis = await run(ctx);
		} catch (fehler) {
			ergebnis = { abbruch: (fehler as Error).message };
		}

		pfade.push({ antworten: eingabe.antworten, ergebnis });
	}

	return pfade;
}

function antwort(pfad: Pfad, frage: FragenName) {
	return pfad.antworten.find(([name]) => name === frage)?.[1];
}

function beschreibe(pfad: Pfad) {
	return pfad.antworten
		.map(([frage, wert]) => `${frage}=${String(wert)}`)
		.join(", ");
}

// Ausnahmen, mit denen ein Pfad absichtlich abbricht
const ABSICHTLICHE_ABBRÜCHE = [
	"Abrechnung nicht möglich!",
	"Einsatz mit diesem Fahrzeug nicht abrechenbar!",
];

// Bekannter Fehler: Ein NAW oder ITW (außer beim ITW-Einsatz), das den
// Patienten ohne bodengebundenen Notarzt nach einer Übergabe an ein
// Luftrettungsmittel selbst transportiert, findet keinen Zweig.
function istBekannterAbbruch(pfad: Pfad) {
	return (
		"abbruch" in pfad.ergebnis &&
		pfad.ergebnis.abbruch === "Unreachable!" &&
		[t.Fahrzeug.NAW, t.Fahrzeug.ITW].includes(
			antwort(pfad, "welchesEingesetzteFahrzeug") as t.Fahrzeug,
		) &&
		antwort(pfad, "dispositionsStichwort") !== t.Stichwort.RD_ITW &&
		antwort(pfad, "bodengebundenerNotarzt") === false &&
		antwort(pfad, "transportBeiHeliBeteiligung") ===
			t.RthTransportTyp.Bodengebunden
	);
}

// Kostenträger, die zu einem Tarif passen
const KOSTENTRÄGER_JE_TARIF: Record<Tarif, Kostenträger[]> = {
	[Tarif.KTP_KTR_BG]: [Kostenträger.KTR, Kostenträger.BG],
	[Tarif.NF_KTR_BG]: [Kostenträger.KTR, Kostenträger.BG],
	[Tarif.NA_KTR_BG]: [Kostenträger.KTR, Kostenträger.BG],
	[Tarif.NF_VERLEGUNG_KVB_KTR_BG]: [Kostenträger.KTR, Kostenträger.BG],
	[Tarif.NF_ITW_KTR_BG]: [Kostenträger.KTR, Kostenträger.BG],
	[Tarif.KTP_SZ]: [Kostenträger.SZ],
	[Tarif.NF_SZ]: [Kostenträger.SZ],
	[Tarif.NA_SZ]: [Kostenträger.SZ],
	[Tarif.NF_VERLEGUNG_KVB_SZ]: [Kostenträger.SZ],
	[Tarif.NF_ITW_SZ]: [Kostenträger.SZ],
	[Tarif.KTP_KHS]: [Kostenträger.KHS],
	[Tarif.NF_KHS]: [Kostenträger.KHS],
	[Tarif.NA_KHS]: [Kostenträger.KHS],
	[Tarif.NF_VERLEGUNG_KVB_KHS]: [Kostenträger.KHS],
	[Tarif.NF_ITW_KHS]: [Kostenträger.KHS],
	// Neugeborenen-Holdienst: ohne BG
	[Tarif.NF_NEUGEBORENEN_AUGSBURG]: [
		Kostenträger.KTR,
		Kostenträger.SZ,
		Kostenträger.KHS,
	],
	[Tarif.NF_NEUGEBORENEN_LANDSHUT]: [
		Kostenträger.KTR,
		Kostenträger.SZ,
		Kostenträger.KHS,
	],
};

describe("Alle Pfade des Programms", () => {
	let pfade: Pfad[] = [];

	beforeAll(async () => {
		pfade = await allePfade();
	}, 300_000);

	const ergebnisse = () =>
		pfade.flatMap(({ ergebnis }) =>
			"transportType" in ergebnis ? [ergebnis] : [],
		);

	test("Es gibt Pfade", () => {
		expect(pfade.length).toBeGreaterThan(1000);
	});

	test("Kein Pfad bricht unerwartet ab", () => {
		const unerwartet = pfade
			.filter(
				(pfad) =>
					"abbruch" in pfad.ergebnis &&
					!ABSICHTLICHE_ABBRÜCHE.includes(pfad.ergebnis.abbruch) &&
					!istBekannterAbbruch(pfad),
			)
			.map(
				(pfad) =>
					`${(pfad.ergebnis as { abbruch: string }).abbruch}: ${beschreibe(pfad)}`,
			);

		expect(unerwartet).toEqual([]);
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

	test("Einsatzart, Tarif und Kostenträger sind gültig und passen zusammen", () => {
		const einsatzarten = getNumberEnumOptions(Einsatzart);

		for (const ergebnis of ergebnisse()) {
			if (ergebnis.transportType !== Transportart.Verrechenbar) {
				continue;
			}

			expect(einsatzarten).toContain(ergebnis.callType);
			expect(KOSTENTRÄGER_JE_TARIF[ergebnis.billing.tariff]).toContain(
				ergebnis.billing.target,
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

	test("Jeder Tarif außer den ITW-Tarifen ist erreichbar", () => {
		const tarife = new Set(
			ergebnisse().flatMap((e) =>
				e.transportType === Transportart.Verrechenbar ? [e.billing.tariff] : [],
			),
		);

		// Die ITW-Tarife werden derzeit nirgends vergeben (EA 99 nutzt die
		// Notfall-Tarife)
		const nichtVergeben = [
			Tarif.NF_ITW_KTR_BG,
			Tarif.NF_ITW_SZ,
			Tarif.NF_ITW_KHS,
		];

		expect([...tarife].sort()).toEqual(
			getNumberEnumOptions(Tarif)
				.filter((tarif) => !nichtVergeben.includes(tarif))
				.sort(),
		);
	});
});
