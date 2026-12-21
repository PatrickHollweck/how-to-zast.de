import * as t from "../source/core/prompts/types.js";

import { Kostenträger, Tarif } from "../source/core/logic/billing/types.js";
import { Einsatzart } from "../source/core/logic/einsatzarten.js";

import {
	BG_FALL,
	benannt,
	erwarteMeldung,
	KEIN_BG_FALL,
	runTest,
	SELBSTZAHLER,
	transport,
	verrechenbar,
	type PromptAnswersMap,
} from "./util.js";

// Disponierter Notfall, der nicht als Notfall wahrgenommen wurde
function herabstufung(stichwort: t.Stichwort, fahrzeug: t.Fahrzeug) {
	return {
		...transport(stichwort, fahrzeug),
		warNotarztBeteiligt: false,
		wahrnehmungAlsNotfall: false,
	} satisfies PromptAnswersMap;
}

const rtw = herabstufung(t.Stichwort.RD_1, t.Fahrzeug.RTW);

describe.each(
	benannt(t.Fahrzeug, [t.Fahrzeug.KTW, t.Fahrzeug.RTW]).flatMap(
		([name, fahrzeug]) =>
			benannt(t.Stichwort, [t.Stichwort.RD_1, t.Stichwort.RD_2]).map(
				([stichwortName, stichwort]) =>
					[`${name}, ${stichwortName}`, fahrzeug, stichwort] as const,
			),
	),
)("%s ohne Notfall wird herabgestuft", (_name, fahrzeug, stichwort) => {
	test("Sonstiger Einsatz = EA 10", async () => {
		const antworten: PromptAnswersMap = {
			...herabstufung(stichwort, fahrzeug),
			herabstufungGrundKTP: t.NotfallTyp_Downgrade.SonstigerEinsatz,
			istPrivateOderUnbekannteKrankenkasse: false,
		};

		// Ein RD 2 ohne Notarzt wird vorher als RD 1 behandelt
		const lauf = await runTest(
			antworten,
			verrechenbar(Einsatzart.KTP_zum_KH, Tarif.KTP_KTR_BG, Kostenträger.KTR),
		);

		await erwarteMeldung(lauf, "disponierterNotfallNichtSoWahrgenommen");

		if (stichwort === t.Stichwort.RD_2) {
			await erwarteMeldung(lauf, "disponierterNotarzteinsatzOhneNotarzt");
		}
	});
});

describe("Arbeits-, Wege- oder Schulunfall = EA 94, Ursache BG steht fest", () => {
	const unfall = {
		...rtw,
		herabstufungGrundKTP: t.NotfallTyp_Downgrade.ArbeitsOderWegeOderSchulUnfall,
	} satisfies PromptAnswersMap;

	test("BG bekannt", async () => {
		await runTest(
			{ ...unfall, istBerufsgenossenschaftBekannt: true },
			verrechenbar(Einsatzart.KTP_BG_Unfall, Tarif.KTP_KTR_BG, Kostenträger.BG),
		);
	});

	test("BG unbekannt, Krankenkasse", async () => {
		await runTest(
			{
				...unfall,
				istBerufsgenossenschaftBekannt: false,
				istPrivateOderUnbekannteKrankenkasse: false,
			},
			verrechenbar(
				Einsatzart.KTP_BG_Unfall,
				Tarif.KTP_KTR_BG,
				Kostenträger.KTR,
			),
		);
	});

	test("BG unbekannt, Selbstzahler", async () => {
		await runTest(
			{
				...unfall,
				istBerufsgenossenschaftBekannt: false,
				istPrivateOderUnbekannteKrankenkasse: true,
			},
			verrechenbar(Einsatzart.KTP_BG_Unfall, Tarif.KTP_SZ, Kostenträger.SZ),
		);
	});
});

describe.each<{
	name: string;
	grund: t.NotfallTyp_Downgrade;
	einsatzart: Einsatzart;
}>([
	{
		name: "Sonstiger Unfall = EA 95",
		grund: t.NotfallTyp_Downgrade.SonstigerUnfall,
		einsatzart: Einsatzart.KTP_Sonstiger_Unfall,
	},
	{
		name: "Sonstiger Einsatz = EA 10",
		grund: t.NotfallTyp_Downgrade.SonstigerEinsatz,
		einsatzart: Einsatzart.KTP_zum_KH,
	},
])("$name, ohne BG", ({ grund, einsatzart }) => {
	test.each<{
		name: string;
		privat: boolean;
		tarif: Tarif;
		target: Kostenträger;
	}>([
		{
			name: "Krankenkasse",
			privat: false,
			tarif: Tarif.KTP_KTR_BG,
			target: Kostenträger.KTR,
		},
		{
			name: "Selbstzahler",
			privat: true,
			tarif: Tarif.KTP_SZ,
			target: Kostenträger.SZ,
		},
	])("$name", async ({ privat, tarif, target }) => {
		await runTest(
			{
				...rtw,
				herabstufungGrundKTP: grund,
				istPrivateOderUnbekannteKrankenkasse: privat,
			},
			verrechenbar(einsatzart, tarif, target),
		);
	});
});

describe("Verlegung = EA 11", () => {
	const verlegung = {
		...rtw,
		herabstufungGrundKTP: t.NotfallTyp_Downgrade.Verlegung,
	} satisfies PromptAnswersMap;
	const keinKrankenhaus = {
		verlegungInKrankenhausNiedrigerVersorungsstufe: false,
	};

	test.each<{
		name: string;
		antworten: PromptAnswersMap;
		tarif: Tarif;
		target: Kostenträger;
	}>([
		{
			name: "Krankenhaus",
			antworten: { verlegungInKrankenhausNiedrigerVersorungsstufe: true },
			tarif: Tarif.KTP_KHS,
			target: Kostenträger.KHS,
		},
		{
			name: "BG",
			antworten: { ...keinKrankenhaus, ...BG_FALL },
			tarif: Tarif.KTP_KTR_BG,
			target: Kostenträger.BG,
		},
		{
			name: "Krankenkasse",
			antworten: { ...keinKrankenhaus, ...KEIN_BG_FALL },
			tarif: Tarif.KTP_KTR_BG,
			target: Kostenträger.KTR,
		},
		{
			name: "Selbstzahler",
			antworten: { ...keinKrankenhaus, ...SELBSTZAHLER },
			tarif: Tarif.KTP_SZ,
			target: Kostenträger.SZ,
		},
	])("$name", async ({ antworten, tarif, target }) => {
		await runTest(
			{ ...verlegung, ...antworten },
			verrechenbar(Einsatzart.KTP_Verlegung, tarif, target),
		);
	});
});

describe("Holdienst = EA 11, ohne BG", () => {
	const holdienst = {
		...rtw,
		herabstufungGrundKTP: t.NotfallTyp_Downgrade.Holdienst,
	} satisfies PromptAnswersMap;

	test.each<{
		name: string;
		antworten: PromptAnswersMap;
		tarif: Tarif;
		target: Kostenträger;
	}>([
		{
			name: "Krankenhaus",
			antworten: { verlegungInKrankenhausNiedrigerVersorungsstufe: true },
			tarif: Tarif.KTP_KHS,
			target: Kostenträger.KHS,
		},
		{
			name: "Krankenkasse",
			antworten: {
				verlegungInKrankenhausNiedrigerVersorungsstufe: false,
				istPrivateOderUnbekannteKrankenkasse: false,
			},
			tarif: Tarif.KTP_KTR_BG,
			target: Kostenträger.KTR,
		},
		{
			name: "Selbstzahler",
			antworten: {
				verlegungInKrankenhausNiedrigerVersorungsstufe: false,
				istPrivateOderUnbekannteKrankenkasse: true,
			},
			tarif: Tarif.KTP_SZ,
			target: Kostenträger.SZ,
		},
	])("$name", async ({ antworten, tarif, target }) => {
		await runTest(
			{ ...holdienst, ...antworten },
			verrechenbar(Einsatzart.KTP_Verlegung, tarif, target),
		);
	});
});
