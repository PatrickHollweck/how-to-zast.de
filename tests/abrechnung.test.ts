import * as t from "../source/core/prompts/types.js";

import {
	AbrechnungsContext,
	Kostenträger,
	Tarif,
} from "../source/core/logic/billing/types.js";

import { findBillingType } from "../source/core/logic/billing/billing.js";

import {
	handle_BG_KTR_SZ,
	handle_BG_SZ,
	handle_BG_SZ_forced,
	handle_KHS_KTR_BG_SZ,
	handle_KTR_SZ,
} from "../source/core/logic/billing/util.js";

import {
	abrechnung,
	BG_FALL,
	benannt,
	erwarteMeldung,
	KEIN_BG_FALL,
	runFunktion,
	runFunktionAbbruch,
	SELBSTZAHLER,
	type PromptAnswersMap,
} from "./util.js";

// Tarife je Abrechnungskontext: Krankenkasse/BG, Selbstzahler, Krankenhaus
const TARIFE: [string, AbrechnungsContext, Tarif, Tarif, Tarif][] = [
	[
		"KTP",
		AbrechnungsContext.KTP,
		Tarif.KTP_KTR_BG,
		Tarif.KTP_SZ,
		Tarif.KTP_KHS,
	],
	[
		"KTP-Herabstufung",
		AbrechnungsContext.KTP_Herabstufung,
		Tarif.KTP_KTR_BG,
		Tarif.KTP_SZ,
		Tarif.KTP_KHS,
	],
	[
		"Notfall",
		AbrechnungsContext.NF,
		Tarif.NF_KTR_BG,
		Tarif.NF_SZ,
		Tarif.NF_KHS,
	],
	[
		"Notfall mit KVB-Verlegungsarzt",
		AbrechnungsContext.NF_KVB_Verlegungsarzt,
		Tarif.NF_VERLEGUNG_KVB_KTR_BG,
		Tarif.NF_VERLEGUNG_KVB_SZ,
		Tarif.NF_VERLEGUNG_KVB_KHS,
	],
	[
		"Notarzt",
		AbrechnungsContext.NA,
		Tarif.NA_KTR_BG,
		Tarif.NA_SZ,
		Tarif.NA_KHS,
	],
];

const BG_UNBEKANNT = {
	istUrsacheBG: true,
	istBerufsgenossenschaftBekannt: false,
} satisfies PromptAnswersMap;
const KEIN_KRANKENHAUS = {
	verlegungInKrankenhausNiedrigerVersorungsstufe: false,
} satisfies PromptAnswersMap;

describe.each(TARIFE)(
	"Abrechnungskontext %s",
	(_name, kontext, ktrBg, sz, khs) => {
		test.each<[string, boolean, Tarif, Kostenträger]>([
			["Krankenkasse", false, ktrBg, Kostenträger.KTR],
			["Selbstzahler", true, sz, Kostenträger.SZ],
		])("handle_KTR_SZ: %s", async (_fall, privat, tarif, target) => {
			const { ergebnis } = await runFunktion(
				{ istPrivateOderUnbekannteKrankenkasse: privat },
				(ctx) => handle_KTR_SZ(ctx, kontext),
			);

			expect(ergebnis).toEqual(abrechnung(tarif, target));
		});

		describe("handle_BG_SZ", () => {
			test("BG bekannt", async () => {
				const { ergebnis, lauf } = await runFunktion(BG_FALL, (ctx) =>
					handle_BG_SZ(ctx, kontext),
				);

				expect(ergebnis).toEqual(abrechnung(ktrBg, Kostenträger.BG));
				await erwarteMeldung(lauf, "hinweisEintragungAbrechnungsdatenBG");
			});

			test.each<[string, PromptAnswersMap]>([
				["BG unbekannt", BG_UNBEKANNT],
				["keine BG", { istUrsacheBG: false }],
			])("%s, Selbstzahler", async (_fall, antworten) => {
				const { ergebnis, lauf } = await runFunktion(
					{ ...antworten, istPrivateOderUnbekannteKrankenkasse: true },
					(ctx) => handle_BG_SZ(ctx, kontext),
				);

				expect(ergebnis).toEqual(abrechnung(sz, Kostenträger.SZ));
				await erwarteMeldung(lauf, "hinweiseUnbekannterKTR");
			});

			test.each<[string, PromptAnswersMap]>([
				["BG unbekannt", BG_UNBEKANNT],
				["keine BG", { istUrsacheBG: false }],
			])("%s, Krankenkasse = kein Ergebnis", async (_fall, antworten) => {
				const { ergebnis } = await runFunktion(
					{ ...antworten, istPrivateOderUnbekannteKrankenkasse: false },
					(ctx) => handle_BG_SZ(ctx, kontext),
				);

				expect(ergebnis).toBeNull();
			});
		});

		describe("handle_BG_SZ_forced", () => {
			test("BG bekannt", async () => {
				const { ergebnis } = await runFunktion(BG_FALL, (ctx) =>
					handle_BG_SZ_forced(ctx, kontext),
				);

				expect(ergebnis).toEqual(abrechnung(ktrBg, Kostenträger.BG));
			});

			test("Selbstzahler", async () => {
				const { ergebnis } = await runFunktion(SELBSTZAHLER, (ctx) =>
					handle_BG_SZ_forced(ctx, kontext),
				);

				expect(ergebnis).toEqual(abrechnung(sz, Kostenträger.SZ));
			});

			test("Krankenkasse = Abbruch mit Fehlermeldung", async () => {
				const lauf = await runFunktionAbbruch(
					KEIN_BG_FALL,
					(ctx) => handle_BG_SZ_forced(ctx, kontext),
					"Abrechnung nicht möglich!",
				);

				await erwarteMeldung(lauf, "keinKostenträgerFehlermeldung");
			});
		});

		test.each<[string, PromptAnswersMap, Tarif, Kostenträger]>([
			["BG", BG_FALL, ktrBg, Kostenträger.BG],
			[
				"BG unbekannt, Krankenkasse",
				{ ...BG_UNBEKANNT, istPrivateOderUnbekannteKrankenkasse: false },
				ktrBg,
				Kostenträger.KTR,
			],
			["Krankenkasse", KEIN_BG_FALL, ktrBg, Kostenträger.KTR],
			["Selbstzahler", SELBSTZAHLER, sz, Kostenträger.SZ],
		])("handle_BG_KTR_SZ: %s", async (_fall, antworten, tarif, target) => {
			const { ergebnis } = await runFunktion(antworten, (ctx) =>
				handle_BG_KTR_SZ(ctx, kontext),
			);

			expect(ergebnis).toEqual(abrechnung(tarif, target));
		});

		test.each<[string, PromptAnswersMap, Tarif, Kostenträger]>([
			[
				"Krankenhaus",
				{ verlegungInKrankenhausNiedrigerVersorungsstufe: true },
				khs,
				Kostenträger.KHS,
			],
			["BG", { ...KEIN_KRANKENHAUS, ...BG_FALL }, ktrBg, Kostenträger.BG],
			[
				"Krankenkasse",
				{ ...KEIN_KRANKENHAUS, ...KEIN_BG_FALL },
				ktrBg,
				Kostenträger.KTR,
			],
			[
				"Selbstzahler",
				{ ...KEIN_KRANKENHAUS, ...SELBSTZAHLER },
				sz,
				Kostenträger.SZ,
			],
		])("handle_KHS_KTR_BG_SZ: %s", async (_fall, antworten, tarif, target) => {
			const { ergebnis } = await runFunktion(antworten, (ctx) =>
				handle_KHS_KTR_BG_SZ(ctx, kontext),
			);

			expect(ergebnis).toEqual(abrechnung(tarif, target));
		});

		test.each<[string, PromptAnswersMap, Tarif, Kostenträger]>([
			[
				"Krankenhaus",
				{ verlegungInKrankenhausNiedrigerVersorungsstufe: true },
				khs,
				Kostenträger.KHS,
			],
			[
				"Krankenkasse",
				{ ...KEIN_KRANKENHAUS, istPrivateOderUnbekannteKrankenkasse: false },
				ktrBg,
				Kostenträger.KTR,
			],
			[
				"Selbstzahler",
				{ ...KEIN_KRANKENHAUS, istPrivateOderUnbekannteKrankenkasse: true },
				sz,
				Kostenträger.SZ,
			],
		])(
			"handle_KHS_KTR_BG_SZ ohne BG: %s",
			async (_fall, antworten, tarif, target) => {
				const { ergebnis } = await runFunktion(antworten, (ctx) =>
					handle_KHS_KTR_BG_SZ(ctx, kontext, true),
				);

				expect(ergebnis).toEqual(abrechnung(tarif, target));
			},
		);

		test.each<[string, boolean, Tarif, Kostenträger]>([
			["Krankenkasse", false, Tarif.KTP_KTR_BG, Kostenträger.KTR],
			["Selbstzahler", true, Tarif.KTP_SZ, Kostenträger.SZ],
		])(
			"findBillingType: Hubschrauberlandeplatz wird immer als KTP abgerechnet (%s)",
			async (_fall, privat, tarif, target) => {
				const { ergebnis } = await runFunktion(
					{
						transportUrsprungOderZielHuLaPla: true,
						istPrivateOderUnbekannteKrankenkasse: privat,
					},
					(ctx) => findBillingType(ctx, kontext),
				);

				expect(ergebnis).toEqual(abrechnung(tarif, target));
			},
		);
	},
);

describe("findBillingType im Notfall", () => {
	const notfall = {
		transportUrsprungOderZielHuLaPla: false,
	} satisfies PromptAnswersMap;

	test("KTW mit Übergabe an ein Luftrettungsmittel = Abbruch", async () => {
		const antworten = {
			...notfall,
			welchesEingesetzteFahrzeug: t.Fahrzeug.KTW,
			anderesFahrzeugTransportiert: t.ÜbergabeTyp.Luftgebunden,
		} satisfies PromptAnswersMap;

		const lauf = await runFunktionAbbruch(
			antworten,
			(ctx) => findBillingType(ctx, AbrechnungsContext.NF),
			"Einsatz mit diesem Fahrzeug nicht abrechenbar!",
		);

		await erwarteMeldung(lauf, "einsatzNichtVerrechenbarAlsKTW");
	});

	test.each(
		benannt(t.ÜbergabeTyp, [t.ÜbergabeTyp.Keine, t.ÜbergabeTyp.Bodengebunden]),
	)(
		"KTW, Übergabe %s, kein Transport = BG/Krankenkasse/Selbstzahler",
		async (_name, übergabe) => {
			const { ergebnis } = await runFunktion(
				{
					...notfall,
					welchesEingesetzteFahrzeug: t.Fahrzeug.KTW,
					anderesFahrzeugTransportiert: übergabe,
					dispositionsStichwort: t.Stichwort.RD_1,
					wurdePatientTransportiert: false,
					...BG_FALL,
				},
				(ctx) => findBillingType(ctx, AbrechnungsContext.NF),
			);

			expect(ergebnis).toEqual(abrechnung(Tarif.NF_KTR_BG, Kostenträger.BG));
		},
	);

	test("ITW beim ITW-Einsatz = Krankenhaus/Krankenkasse/BG/Selbstzahler", async () => {
		const { ergebnis } = await runFunktion(
			{
				...notfall,
				welchesEingesetzteFahrzeug: t.Fahrzeug.ITW,
				dispositionsStichwort: t.Stichwort.RD_ITW,
				verlegungInKrankenhausNiedrigerVersorungsstufe: false,
				...BG_FALL,
			},
			(ctx) => findBillingType(ctx, AbrechnungsContext.NF),
		);

		expect(ergebnis).toEqual(abrechnung(Tarif.NF_KTR_BG, Kostenträger.BG));
	});
});

test("findBillingType beim Notarzt: unbekannter Notfalltyp = Abbruch", async () => {
	await runFunktionAbbruch(
		{
			transportUrsprungOderZielHuLaPla: false,
			notfallSzenarioMitNA: 99 as t.NotarzteinsatzTyp,
		},
		(ctx) => findBillingType(ctx, AbrechnungsContext.NA),
		"Unbekannter Notfalltyp",
		{ nichtAngeboteneAntwortenErlauben: true },
	);
});
