/** Prüft den Ablauf hinter der Weboberfläche, ohne sie zu zeichnen. */
import { gespeicherteVorausschau } from "virtual:vorausschau";

import { PromptContext } from "../source/core/context.js";
import { InputProvider } from "../source/core/io/input-provider.js";
import { TestOutputProvider } from "../source/core/io/impl/test-io.js";
import { IOProvider } from "../source/core/io/io-provider.js";
import { Einsatzart, Transportart } from "../source/core/logic/einsatzarten.js";
import { Prompts } from "../source/core/prompts/prompts.js";
import {
	beantworteteFragen,
	spiele,
	vorFrage,
} from "../source/targets/web/ablauf.js";
import { KURZTEXTE } from "../source/targets/web/kurztexte.js";
import {
	berechneVorausschau,
	wegSchlüssel,
} from "../source/targets/web/vorausschau.js";
import {
	FACHBEGRIFFE,
	mitBegriffen,
} from "../source/targets/web/fachbegriffe.js";
import { KvTräger } from "../source/core/prompts/types.js";
import { kvName, sucheKv } from "../source/targets/web/kv-nummern.js";
import { fehlermeldung } from "../source/targets/web/fehlermeldung.js";
import { WERTE, ausschnitte } from "../source/targets/web/werte.js";
import { zieheAntwort } from "../source/targets/web/zählung.js";

import type { SelectOptions } from "../source/core/io/input-provider.js";
import type { Antworten } from "../source/targets/web/ablauf.js";

const JA = 0;
const NEIN = 1;

// RD2 mit dem RTW, Notarzt nicht aus Bayern, Verkehrsunfall
const VERKEHRSUNFALL: Antworten = {
	kvTyp: 0,
	vorhaltung: 0,
	dispositionsStichwort: 1,
	welchesEingesetzteFahrzeug: 1,
	einsatzSzenario: 0,
	wurdePatientTransportiert: JA,
	transportUrsprungOderZielHuLaPla: NEIN,
	warNotarztBeteiligt: JA,
	ablehnungsgrundNotarzt_Auswahl: 2,
	notfallSzenarioOhneNA: 2,
	istPrivateOderUnbekannteKrankenkasse: NEIN,
};

const ohneHinweise = () => true;

describe("Ablauf", () => {
	test("Hält an der ersten offenen Frage", async () => {
		const stand = await spiele({ kvTyp: 0 }, ohneHinweise);

		expect(stand.ergebnis).toBeNull();
		expect(stand.schritte).toHaveLength(2);
		expect(stand.schritte.at(-1)).toMatchObject({
			name: "vorhaltung",
			wahl: null,
		});
	});

	test("Hält an einem Hinweis, bis er bestätigt ist", async () => {
		const offen = await spiele(VERKEHRSUNFALL, () => false);

		expect(offen.ergebnis).toBeNull();
		expect(offen.schritte.at(-1)).toMatchObject({
			art: "hinweis",
			bestätigt: false,
		});

		const fertig = await spiele(VERKEHRSUNFALL, ohneHinweise);

		expect(fertig.ergebnis).toMatchObject({
			transportType: Transportart.Verrechenbar,
			callType: Einsatzart.NF_Verkehrsunfall,
		});
	});

	test("Vor einer Frage bleibt nur, was davor beantwortet war", async () => {
		const stand = await spiele(VERKEHRSUNFALL, ohneHinweise);

		expect(vorFrage(stand, "wurdePatientTransportiert").antworten).toEqual({
			kvTyp: 0,
			vorhaltung: 0,
			dispositionsStichwort: 1,
			welchesEingesetzteFahrzeug: 1,
			einsatzSzenario: 0,
		});
		expect(vorFrage(stand, "kvTyp")).toEqual({ antworten: {}, bestätigt: [] });

		const hinweise = stand.schritte.filter(({ art }) => art === "hinweis");
		const letzte = vorFrage(stand, "istPrivateOderUnbekannteKrankenkasse");

		expect(hinweise.length).toBeGreaterThan(0);
		expect(letzte.bestätigt).toHaveLength(hinweise.length);
	});
});

describe("Vorausschau", () => {
	test("Am Anfang ist jede Transportart und Einsatzart möglich", () => {
		const anfang = gespeicherteVorausschau("");

		for (const [index, enumeration] of [Transportart, Einsatzart].entries()) {
			const nummern = Object.values(enumeration).filter(
				(wert) => typeof wert === "number",
			);

			expect(anfang?.felder[index]).toEqual([
				...nummern.sort((a, b) => a - b),
				null,
			]);
		}
	});

	test("Gespeicherte und berechnete Werte stimmen überein", async () => {
		const stand = await spiele(
			{
				kvTyp: 0,
				vorhaltung: 0,
				dispositionsStichwort: 0,
				welchesEingesetzteFahrzeug: 1,
				einsatzSzenario: 0,
				wurdePatientTransportiert: JA,
			},
			ohneHinweise,
		);
		const gespeichert = gespeicherteVorausschau(wegSchlüssel(stand));

		expect(gespeichert).toBeDefined();
		expect(await berechneVorausschau(stand)).toEqual(gespeichert);
	});

	test("Zählt die Fragen bis zum Ergebnis", async () => {
		const { istPrivateOderUnbekannteKrankenkasse: _, ...antworten } =
			VERKEHRSUNFALL;
		const stand = await spiele(antworten, ohneHinweise);
		const { felder, max } = await berechneVorausschau(stand);

		expect(beantworteteFragen(stand)).toHaveLength(10);
		expect(max).toBeGreaterThan(0);
		expect(felder[1]).toEqual([Einsatzart.NF_Verkehrsunfall]);
	});
});

test("Fachbegriffe sind nur als ganze Wörter und nur einmal markiert", () => {
	const markiert = (html: string) =>
		[...mitBegriffen(html, new Set()).matchAll(/data-begriff="(\w+)"/gu)].map(
			([, name]) => name,
		);

	expect(markiert("Ein RTW, noch ein RTW und ein KTW")).toEqual(["rtw", "ktw"]);
	expect(markiert("#RD#VEF, N-KTW, V-RTW, KTW-Fahrt, Verlegungsarzt")).toEqual(
		[],
	);
	expect(markiert('<a href="x">Verlegung</a> und Verbringung')).toEqual([
		"verbringung",
	]);

	for (const { quelle } of Object.values(FACHBEGRIFFE)) {
		expect(quelle).toMatch(/ZAST, .*\d/);
	}
});

test("Die KV-Suche findet Kreisverbände und einzelne Wachen", () => {
	const haupt = kvName(KvTräger.HauptKv);
	const sonder = kvName(KvTräger.SonderfahrdienstKv);

	expect(sucheKv(haupt, "BRK Altötting")).toMatchObject([
		{ nummer: "101", überWache: false },
	]);
	expect(sucheKv(sonder, "BRK Altötting")).toMatchObject([{ nummer: "4001" }]);
	expect(sucheKv(haupt, "burghausen")).toEqual([
		{
			name: "BRK Altötting",
			nummer: "101",
			wachen: [["3", "RW Burghausen"]],
			überWache: true,
		},
	]);
	// Reine Sonderfahrdienste haben keine Haupt-KV
	expect(sucheKv(haupt, "Audi AG")).toEqual([]);
	expect(sucheKv(sonder, "Audi AG")).toHaveLength(1);
});

test("Die Fehlermeldung nennt Ergebnis und Antworten", async () => {
	const antworten = { start: 0, ...VERKEHRSUNFALL };
	const fertig = await spiele(antworten, ohneHinweise);
	const { betreff, text } = fehlermeldung({ antworten, stand: fertig }, []);

	expect(betreff).toBe(
		"Fehler bei How-to-ZAST: Transportart 1, Einsatzart 20, Tarif 11, Kostenträger KTR",
	);
	expect(text).toContain("Was ist das Problem?");
	expect(text).toContain("Einsatzart: 20\n");
	expect(text).toContain("- Fahrzeug: mit dem RTW\n");

	const offen = await spiele({ kvTyp: 0 }, ohneHinweise);

	expect(
		fehlermeldung({ antworten: { kvTyp: 0 }, stand: offen }, []).betreff,
	).toBe("Fehler bei How-to-ZAST: Frage „Vorhaltung“");
	expect(
		fehlermeldung({ antworten, stand: null, fehler: "Error: x" }, []).text,
	).toContain("welchesEingesetzteFahrzeug: Antwort 2");
});

test("Zu jeder Transportart, Einsatzart und jedem Tarif gibt es eine Tabelle", () => {
	for (const feld of ["Transportart", "Einsatzart", "Tarif"] as const) {
		for (const [wert] of WERTE[feld].gruppen.flatMap(({ werte }) => werte)) {
			expect(ausschnitte(feld, wert, []), `${feld} ${wert}`).not.toEqual([]);
		}
	}

	const eigene = ausschnitte("Tarif", "11", ["1", "20", "11", "KTR"])
		.flatMap(({ zeilen }) => zeilen)
		.filter((zeile) => zeile.eigene);

	expect(eigene).toHaveLength(1);
	expect(eigene[0]?.zellen.slice(0, 3)).toEqual(["20", "11", "KTR"]);
});

test("Die Zählung meldet nur eine selbst gewählte Antwort", async () => {
	const stand = await spiele(VERKEHRSUNFALL, ohneHinweise);
	const gezogen = Array.from({ length: 100 }, (_, index) =>
		zieheAntwort(stand, ["kvTyp", "vorhaltung"], index / 100),
	);

	for (const antwort of gezogen) {
		expect(Object.keys(antwort ?? {})).toHaveLength(1);
	}

	// Ohne vorbelegte Fragen und ohne Fragen mit nur zwei Antworten
	expect(
		new Set(gezogen.flatMap((antwort) => Object.keys(antwort ?? {}))),
	).toEqual(
		new Set([
			"dispositionsStichwort",
			"welchesEingesetzteFahrzeug",
			"ablehnungsgrundNotarzt_Auswahl",
			"notfallSzenarioOhneNA",
		]),
	);
});

test("Jede Antwort hat einen Kurztext", async () => {
	let antworten = 0;

	class Zähler extends InputProvider {
		public override select<T>({ choices }: SelectOptions<T>): Promise<T> {
			antworten = choices.length;

			return Promise.reject(new Error("Nur gezählt"));
		}
	}

	const prompts = new Prompts(
		new PromptContext(new IOProvider(new Zähler(), new TestOutputProvider())),
	);

	const ohneKurztext = [
		"constructor",
		// Zusammengesetzt aus zwei anderen Fragen
		"ablehnungsgrundNotarzt",
		// Wird nirgends gestellt
		"ktpIstAmbulanteBehandlung",
	];

	for (const name of Object.getOwnPropertyNames(Prompts.prototype)) {
		if (ohneKurztext.includes(name)) {
			continue;
		}

		const frage = Reflect.get(prompts, name) as () => Promise<unknown>;

		await expect(frage.call(prompts)).rejects.toThrow("Nur gezählt");
		expect(KURZTEXTE[name]?.antworten, name).toHaveLength(antworten);
	}
});
