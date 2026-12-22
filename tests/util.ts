import { run } from "../source/core/program.js";

import type { BillingInfo, ProgramResult } from "../source/core/logic/types.js";

import type {
	Kostenträger,
	Tarif,
} from "../source/core/logic/billing/types.js";

import * as t from "../source/core/prompts/types.js";

import { Messages } from "../source/core/io/messages.js";
import { IOProvider } from "../source/core/io/io-provider.js";
import { PromptContext } from "../source/core/context.js";
import { Einsatzart, Transportart } from "../source/core/logic/einsatzarten.js";
import { getNumberEnumOptions } from "../source/core/util/types.js";

import {
	TestInputProvider,
	TestOutputProvider,
	type PromptAnswersMap,
	type TestMeldung,
} from "../source/core/io/impl/test-io.js";

export interface TestOptionen {
	// Einstieg in den Entscheidungsbaum. Standard ist das gesamte Programm. Mit
	// einer Funktion aus `core/logic` lassen sich Zweige prüfen, die über das
	// Programm nicht erreichbar sind.
	start?: (ctx: PromptContext) => Promise<ProgramResult>;
	// Bereitet den Kontext vor dem Start vor (z. B. `ctx.setCached(...)`).
	vorbereitung?: (ctx: PromptContext) => void;
	// Erlaubt Antworten, die die Frage nicht zur Auswahl stellt.
	nichtAngeboteneAntwortenErlauben?: boolean;
}

export interface TestLauf {
	ctx: PromptContext;
	meldungen: TestMeldung[];
}

function erstelleLauf(answers: PromptAnswersMap, optionen: TestOptionen) {
	const input = new TestInputProvider(
		answers,
		optionen.nichtAngeboteneAntwortenErlauben !== true,
	);

	const output = new TestOutputProvider();
	const ctx = new PromptContext(new IOProvider(input, output));

	optionen.vorbereitung?.(ctx);

	return { input, output, ctx };
}

// Es müssen genau die Fragen gestellt worden sein, die in `answers` stehen
export function prüfeGestellteFragen(
	input: TestInputProvider,
	answers: PromptAnswersMap,
) {
	const askedQuestions = input.getAskedQuestions();

	expect(
		askedQuestions
			.filter((entry, index) => askedQuestions.indexOf(entry) === index)
			.sort(),
	).toEqual(Object.keys(answers).sort());
}

/**
 * Führt das Programm mit den gegebenen Antworten aus und prüft Ergebnis und
 * gestellte Fragen. Bei Fehlerergebnissen wird der Text nur verglichen, wenn
 * `expectedResult.error` nicht leer ist.
 */
export async function runTest(
	answers: PromptAnswersMap,
	expectedResult: ProgramResult,
	optionen: TestOptionen = {},
): Promise<TestLauf> {
	const { input, output, ctx } = erstelleLauf(answers, optionen);
	const result = await (optionen.start ?? run)(ctx);

	if ("error" in expectedResult && expectedResult.error === "") {
		expect(result).toEqual({ error: expect.any(String) as string });
	} else {
		expect(result).toEqual(expectedResult);
	}

	prüfeGestellteFragen(input, answers);

	return { ctx, meldungen: output.getMeldungen() };
}

/**
 * Für Pfade, die nicht mit einem Ergebnis enden, sondern mit einer Ausnahme
 * abbrechen.
 */
export async function runTestAbbruch(
	answers: PromptAnswersMap,
	fehlermeldung: string,
	optionen: TestOptionen = {},
): Promise<TestLauf> {
	const { input, output, ctx } = erstelleLauf(answers, optionen);

	await expect((optionen.start ?? run)(ctx)).rejects.toThrow(fehlermeldung);

	prüfeGestellteFragen(input, answers);

	return { ctx, meldungen: output.getMeldungen() };
}

/**
 * Führt eine einzelne Funktion der Logik (z. B. `findBillingType`) mit den
 * gegebenen Antworten aus und prüft die gestellten Fragen.
 */
export async function runFunktion<T>(
	answers: PromptAnswersMap,
	funktion: (ctx: PromptContext) => Promise<T>,
	optionen: Omit<TestOptionen, "start"> = {},
): Promise<{ ergebnis: T; lauf: TestLauf }> {
	const { input, output, ctx } = erstelleLauf(answers, optionen);
	const ergebnis = await funktion(ctx);

	prüfeGestellteFragen(input, answers);

	return { ergebnis, lauf: { ctx, meldungen: output.getMeldungen() } };
}

/**
 * Wie `runFunktion`, für Funktionen, die mit einer Ausnahme abbrechen.
 */
export async function runFunktionAbbruch(
	answers: PromptAnswersMap,
	funktion: (ctx: PromptContext) => Promise<unknown>,
	fehlermeldung: string,
	optionen: Omit<TestOptionen, "start"> = {},
): Promise<TestLauf> {
	const { input, output, ctx } = erstelleLauf(answers, optionen);

	await expect(funktion(ctx)).rejects.toThrow(fehlermeldung);

	prüfeGestellteFragen(input, answers);

	return { ctx, meldungen: output.getMeldungen() };
}

export function meldungsTexte(lauf: TestLauf) {
	return lauf.meldungen.map((meldung) => meldung.text);
}

// Namen der Hinweise in `Messages`, die eine Ausgabe erzeugen
export type MeldungsName = {
	[K in keyof Messages]: Messages[K] extends () => Promise<void> ? K : never;
}[keyof Messages];

async function texteDerMeldung(name: MeldungsName) {
	const output = new TestOutputProvider();
	const messages = new Messages(
		new IOProvider(new TestInputProvider({}), output),
	);

	await messages[name]();

	return output.getMeldungen().map((meldung) => meldung.text);
}

// Prüft, ob der Hinweis `name` während des Laufs ausgegeben wurde
export async function erwarteMeldung(lauf: TestLauf, name: MeldungsName) {
	const texte = meldungsTexte(lauf);

	for (const text of await texteDerMeldung(name)) {
		expect(texte).toContain(text);
	}
}

export async function erwarteKeineMeldung(lauf: TestLauf, name: MeldungsName) {
	const texte = meldungsTexte(lauf);

	for (const text of await texteDerMeldung(name)) {
		expect(texte).not.toContain(text);
	}
}

// Feste Hinweis- und Fehlertexte zum Vergleich in Tests
export const meldungen = new Messages(
	new IOProvider(new TestInputProvider({}), new TestOutputProvider()),
);

export const REGELVORHALTUNG = {
	kvTyp: t.KvTyp.ÖffentlicheRechtlicheVorhaltung,
	vorhaltung: t.Vorhaltung.Regelvorhaltung,
} satisfies PromptAnswersMap;

// Antworten bis einschließlich der Frage nach der Hauptaufgabe der Fahrt
export function transportEinsatz(stichwort: t.Stichwort, fahrzeug: t.Fahrzeug) {
	return {
		...REGELVORHALTUNG,
		dispositionsStichwort: stichwort,
		welchesEingesetzteFahrzeug: fahrzeug,
		einsatzSzenario: t.EinsatzZweck.Transport,
	} satisfies PromptAnswersMap;
}

// Antworten eines Transporteinsatzes, bei dem der Patient mit dem eigenen
// Fahrzeug transportiert wurde und kein Hubschrauberlandeplatz beteiligt war
export function transport(stichwort: t.Stichwort, fahrzeug: t.Fahrzeug) {
	return {
		...transportEinsatz(stichwort, fahrzeug),
		wurdePatientTransportiert: true,
		transportUrsprungOderZielHuLaPla: false,
	} satisfies PromptAnswersMap;
}

// Antworten eines Transporteinsatzes ohne Transport, bei dem ein lebender
// Patient angetroffen wurde und kein Hubschrauberlandeplatz beteiligt war
export function keinTransport(stichwort: t.Stichwort, fahrzeug: t.Fahrzeug) {
	return {
		...transportEinsatz(stichwort, fahrzeug),
		wurdePatientTransportiert: false,
		wurdePatientAngetroffen: true,
		transportUrsprungOderZielHuLaPla: false,
		beiEintreffenSichereTodeszeichen: false,
	} satisfies PromptAnswersMap;
}

export function abrechnung(tariff: Tarif, target: Kostenträger): BillingInfo {
	return { tariff, target };
}

export function verrechenbar(
	callType: Einsatzart,
	tariff: Tarif,
	target: Kostenträger,
): ProgramResult {
	return {
		transportType: Transportart.Verrechenbar,
		callType,
		billing: { tariff, target },
	};
}

export { getNumberEnumOptions };
export type { PromptAnswersMap };

// Paare aus Name und Wert eines Enums, für lesbare Titel in `test.each`
export function benannt<T extends number>(
	enumObj: Record<string, string | number>,
	werte: readonly T[],
): [string, T][] {
	return werte.map((wert) => [String(enumObj[wert]), wert]);
}

// Dieselben Antworten ohne die Antwort auf `frage`
export function ohneAntwort(
	answers: PromptAnswersMap,
	frage: keyof PromptAnswersMap,
): PromptAnswersMap {
	return Object.fromEntries(
		Object.entries(answers).filter(([name]) => name !== frage),
	) as PromptAnswersMap;
}

// Häufige Antworten zur Bestimmung des Kostenträgers
export const GESETZLICH_VERSICHERT = {
	istPrivateOderUnbekannteKrankenkasse: false,
} satisfies PromptAnswersMap;

export const KEIN_BG_FALL = {
	istUrsacheBG: false,
	...GESETZLICH_VERSICHERT,
} satisfies PromptAnswersMap;

export const SELBSTZAHLER = {
	istUrsacheBG: false,
	istPrivateOderUnbekannteKrankenkasse: true,
} satisfies PromptAnswersMap;

export const BG_FALL = {
	istUrsacheBG: true,
	istBerufsgenossenschaftBekannt: true,
} satisfies PromptAnswersMap;
