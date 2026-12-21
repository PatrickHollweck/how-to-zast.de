import * as t from "../source/core/prompts/types.js";

import { Kostenträger, Tarif } from "../source/core/logic/billing/types.js";
import { Einsatzart } from "../source/core/logic/einsatzarten.js";

import {
	BG_FALL,
	benannt,
	erwarteMeldung,
	KEIN_BG_FALL,
	runTest,
	runTestAbbruch,
	SELBSTZAHLER,
	transport,
	verrechenbar,
	type PromptAnswersMap,
} from "./util.js";

// Transport mit abrechenbarem Notarzt
function notarzteinsatz(fahrzeug: t.Fahrzeug = t.Fahrzeug.RTW) {
	return {
		...transport(t.Stichwort.RD_2, fahrzeug),
		warNotarztBeteiligt: true,
		ablehnungsgrundNotarzt_Auswahl: t.AblehungsgrundNotarzt.KeinGrund,
	} satisfies PromptAnswersMap;
}

const rtw = notarzteinsatz();

describe.each<{
	name: string;
	typ: t.NotarzteinsatzTyp;
	einsatzart: Einsatzart;
}>([
	{
		name: "Verkehrsunfall = EA 60",
		typ: t.NotarzteinsatzTyp.Verkehrsunfall,
		einsatzart: Einsatzart.NA_Verkehrsunfall,
	},
	{
		name: "Internistisch = EA 65",
		typ: t.NotarzteinsatzTyp.Internistisch,
		einsatzart: Einsatzart.NA_Internistisch,
	},
])("$name", ({ typ, einsatzart }) => {
	test.each<{
		name: string;
		privat: boolean;
		tarif: Tarif;
		target: Kostenträger;
	}>([
		{
			name: "Krankenkasse",
			privat: false,
			tarif: Tarif.NA_KTR_BG,
			target: Kostenträger.KTR,
		},
		{
			name: "Selbstzahler",
			privat: true,
			tarif: Tarif.NA_SZ,
			target: Kostenträger.SZ,
		},
	])("$name", async ({ privat, tarif, target }) => {
		await runTest(
			{
				...rtw,
				notfallSzenarioMitNA: typ,
				istPrivateOderUnbekannteKrankenkasse: privat,
			},
			verrechenbar(einsatzart, tarif, target),
		);
	});
});

describe("Verlegung = EA 61", () => {
	const verlegung = {
		...rtw,
		notfallSzenarioMitNA: t.NotarzteinsatzTyp.Verlegung,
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
			tarif: Tarif.NA_KHS,
			target: Kostenträger.KHS,
		},
		{
			name: "BG",
			antworten: { ...keinKrankenhaus, ...BG_FALL },
			tarif: Tarif.NA_KTR_BG,
			target: Kostenträger.BG,
		},
		{
			name: "Krankenkasse",
			antworten: { ...keinKrankenhaus, ...KEIN_BG_FALL },
			tarif: Tarif.NA_KTR_BG,
			target: Kostenträger.KTR,
		},
		{
			name: "Selbstzahler",
			antworten: { ...keinKrankenhaus, ...SELBSTZAHLER },
			tarif: Tarif.NA_SZ,
			target: Kostenträger.SZ,
		},
	])("$name", async ({ antworten, tarif, target }) => {
		await runTest(
			{ ...verlegung, ...antworten },
			verrechenbar(Einsatzart.NA_Verlegung, tarif, target),
		);
	});
});

describe.each<{
	name: string;
	typ: t.NotarzteinsatzTyp;
	einsatzart: Einsatzart;
}>([
	{
		name: "Arbeits- oder Wegeunfall = EA 62",
		typ: t.NotarzteinsatzTyp.ArbeitsOderWegeUnfall,
		einsatzart: Einsatzart.NA_Arbeitsunfall,
	},
	{
		name: "Schulunfall = EA 63",
		typ: t.NotarzteinsatzTyp.Schulunfall,
		einsatzart: Einsatzart.NA_Schulunfall,
	},
])("$name, Ursache BG steht fest", ({ typ, einsatzart }) => {
	const unfall = {
		...rtw,
		notfallSzenarioMitNA: typ,
	} satisfies PromptAnswersMap;

	test("BG bekannt", async () => {
		await runTest(
			{ ...unfall, istBerufsgenossenschaftBekannt: true },
			verrechenbar(einsatzart, Tarif.NA_KTR_BG, Kostenträger.BG),
		);
	});

	test("BG unbekannt, Selbstzahler", async () => {
		await runTest(
			{
				...unfall,
				istBerufsgenossenschaftBekannt: false,
				istPrivateOderUnbekannteKrankenkasse: true,
			},
			verrechenbar(einsatzart, Tarif.NA_SZ, Kostenträger.SZ),
		);
	});

	test("BG unbekannt, Krankenkasse = Abbruch", async () => {
		const lauf = await runTestAbbruch(
			{
				...unfall,
				istBerufsgenossenschaftBekannt: false,
				istPrivateOderUnbekannteKrankenkasse: false,
			},
			"Abrechnung nicht möglich!",
		);

		await erwarteMeldung(lauf, "keinKostenträgerFehlermeldung");
	});
});

const bgKtrSz: {
	name: string;
	antworten: PromptAnswersMap;
	tarif: Tarif;
	target: Kostenträger;
}[] = [
	{
		name: "BG",
		antworten: BG_FALL,
		tarif: Tarif.NA_KTR_BG,
		target: Kostenträger.BG,
	},
	{
		name: "BG unbekannt, Krankenkasse",
		antworten: {
			istUrsacheBG: true,
			istBerufsgenossenschaftBekannt: false,
			istPrivateOderUnbekannteKrankenkasse: false,
		},
		tarif: Tarif.NA_KTR_BG,
		target: Kostenträger.KTR,
	},
	{
		name: "Krankenkasse",
		antworten: KEIN_BG_FALL,
		tarif: Tarif.NA_KTR_BG,
		target: Kostenträger.KTR,
	},
	{
		name: "Selbstzahler",
		antworten: SELBSTZAHLER,
		tarif: Tarif.NA_SZ,
		target: Kostenträger.SZ,
	},
];

describe("Sonstiger Unfall = EA 66", () => {
	test.each(bgKtrSz)("$name", async ({ antworten, tarif, target }) => {
		await runTest(
			{
				...rtw,
				notfallSzenarioMitNA: t.NotarzteinsatzTyp.SonstigerUnfall,
				...antworten,
			},
			verrechenbar(Einsatzart.NA_Sonstiger_Unfall, tarif, target),
		);
	});
});

describe("Sonstiger Notfall = EA 69", () => {
	const sonstigerNotfall = {
		...rtw,
		notfallSzenarioMitNA: t.NotarzteinsatzTyp.SonstigerNofall,
	} satisfies PromptAnswersMap;

	test("Krankenhaus ist Träger", async () => {
		await runTest(
			{ ...sonstigerNotfall, sonstigerNotfallKrankenhausTräger: true },
			verrechenbar(
				Einsatzart.NA_Sonstiger_Notfall,
				Tarif.NA_KHS,
				Kostenträger.KHS,
			),
		);
	});

	test.each(bgKtrSz)("$name", async ({ antworten, tarif, target }) => {
		await runTest(
			{
				...sonstigerNotfall,
				sonstigerNotfallKrankenhausTräger: false,
				...antworten,
			},
			verrechenbar(Einsatzart.NA_Sonstiger_Notfall, tarif, target),
		);
	});
});

test.each(benannt(t.Fahrzeug, [t.Fahrzeug.KTW, t.Fahrzeug.RTW]))(
	"%s mit abrechenbarem Notarzt = Notarzteinsatz",
	async (_name, fahrzeug) => {
		await runTest(
			{
				...notarzteinsatz(fahrzeug),
				notfallSzenarioMitNA: t.NotarzteinsatzTyp.Internistisch,
				istPrivateOderUnbekannteKrankenkasse: false,
			},
			verrechenbar(
				Einsatzart.NA_Internistisch,
				Tarif.NA_KTR_BG,
				Kostenträger.KTR,
			),
		);
	},
);
