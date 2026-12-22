import * as t from "../source/core/prompts/types.js";

import { Kostenträger, Tarif } from "../source/core/logic/billing/types.js";
import { Einsatzart } from "../source/core/logic/einsatzarten.js";

import {
	BG_FALL,
	erwarteKeineMeldung,
	erwarteMeldung,
	GESETZLICH_VERSICHERT,
	KEIN_BG_FALL,
	meldungen,
	runTest,
	SELBSTZAHLER,
	transport,
	verrechenbar,
	type PromptAnswersMap,
	type TestLauf,
} from "./util.js";

const K = t.KrankentransportTyp;

// RD KTP mit KTW, kein Notarzt, nicht als Notfall wahrgenommen
function krankentransport(typ: t.KrankentransportTyp) {
	return {
		...transport(t.Stichwort.RD_KTP, t.Fahrzeug.KTW),
		warNotarztBeteiligt: false,
		wahrnehmungAlsNotfall: false,
		krankentransportSzenario: typ,
		...(typ === K.Dialyse
			? { istErstdialyseWährendKrankenhausaufenthalt: false }
			: {}),
	} satisfies PromptAnswersMap;
}

// Der Hinweis auf die medizinische Begründung erscheint nur bei KTR und BG
async function prüfeMedBegründung(lauf: TestLauf, target: Kostenträger) {
	if (target === Kostenträger.KTR || target === Kostenträger.BG) {
		await erwarteMeldung(lauf, "ktpDokumentationZwingendeMedBegründung");
	} else {
		await erwarteKeineMeldung(lauf, "ktpDokumentationZwingendeMedBegründung");
	}
}

interface Fall {
	name: string;
	antworten: PromptAnswersMap;
	tarif: Tarif;
	target: Kostenträger;
}

const KTR_SZ: Fall[] = [
	{
		name: "Krankenkasse",
		antworten: GESETZLICH_VERSICHERT,
		tarif: Tarif.KTP_KTR_BG,
		target: Kostenträger.KTR,
	},
	{
		name: "Selbstzahler",
		antworten: { istPrivateOderUnbekannteKrankenkasse: true },
		tarif: Tarif.KTP_SZ,
		target: Kostenträger.SZ,
	},
];

const BG_KTR_SZ: Fall[] = [
	{
		name: "BG",
		antworten: BG_FALL,
		tarif: Tarif.KTP_KTR_BG,
		target: Kostenträger.BG,
	},
	{
		name: "Krankenkasse",
		antworten: KEIN_BG_FALL,
		tarif: Tarif.KTP_KTR_BG,
		target: Kostenträger.KTR,
	},
	{
		name: "Selbstzahler",
		antworten: SELBSTZAHLER,
		tarif: Tarif.KTP_SZ,
		target: Kostenträger.SZ,
	},
];

const KHS_KTR_BG_SZ: Fall[] = [
	{
		name: "Krankenhaus",
		antworten: { verlegungInKrankenhausNiedrigerVersorungsstufe: true },
		tarif: Tarif.KTP_KHS,
		target: Kostenträger.KHS,
	},
	...BG_KTR_SZ.map((fall) => ({
		...fall,
		antworten: {
			verlegungInKrankenhausNiedrigerVersorungsstufe: false,
			...fall.antworten,
		},
	})),
];

const OHNE_FRAGE = (tarif: Tarif, target: Kostenträger): Fall[] => [
	{ name: "ohne weitere Frage", antworten: {}, tarif, target },
];

describe.each<{
	name: string;
	typ: t.KrankentransportTyp;
	einsatzart: Einsatzart;
	fälle: Fall[];
}>([
	{
		name: "KTP zum Krankenhaus = EA 10",
		typ: K.KtpZumKh,
		einsatzart: Einsatzart.KTP_zum_KH,
		fälle: BG_KTR_SZ,
	},
	{
		name: "Verlegung = EA 11",
		typ: K.Verlegung,
		einsatzart: Einsatzart.KTP_Verlegung,
		fälle: KHS_KTR_BG_SZ,
	},
	{
		name: "Heimfahrt = EA 12",
		typ: K.Heimfahrt,
		einsatzart: Einsatzart.KTP_Heimfahrt,
		fälle: BG_KTR_SZ,
	},
	{
		name: "Heimfahrt bei Wohnungswechsel = EA 12",
		typ: K.HeimfahrtWohnungswechel,
		einsatzart: Einsatzart.KTP_Heimfahrt,
		fälle: OHNE_FRAGE(Tarif.KTP_SZ, Kostenträger.SZ),
	},
	{
		name: "Ambulanzfahrt Konsil = EA 13",
		typ: K.AmbulanzfahrtKonsil,
		einsatzart: Einsatzart.KTP_Ambulanzfahrt,
		fälle: OHNE_FRAGE(Tarif.KTP_KHS, Kostenträger.KHS),
	},
	{
		name: "Ambulanzfahrt genehmigt = EA 15",
		typ: K.AmbulanzfahrtGenehmigt,
		einsatzart: Einsatzart.KTP_Ambulanzfahrt_genehmigt,
		fälle: BG_KTR_SZ,
	},
	{
		name: "Ambulanzfahrt Braunau/Simbach = EA 18",
		typ: K.AmbulanzfahrtBraunauSimbach,
		einsatzart: Einsatzart.KTP_Ambulanzfahrt_KV211,
		fälle: OHNE_FRAGE(Tarif.KTP_KTR_BG, Kostenträger.KHS),
	},
	{
		name: "Transport med. Gerät = EA 91",
		typ: K.TransportMedGerät,
		einsatzart: Einsatzart.KTP_MedTransport,
		fälle: OHNE_FRAGE(Tarif.KTP_KHS, Kostenträger.KHS),
	},
	{
		name: "Transplantat-Transport = EA 93",
		typ: K.TransplantatTransport,
		einsatzart: Einsatzart.KTP_Transplantat,
		fälle: OHNE_FRAGE(Tarif.KTP_KHS, Kostenträger.KHS),
	},
	{
		name: "Versorgungsleiden = EA 96",
		typ: K.Versorgungsleiden,
		einsatzart: Einsatzart.KTP_Versorgungsleiden,
		fälle: KTR_SZ,
	},
])("$name, ohne Genehmigungsfrage", ({ typ, einsatzart, fälle }) => {
	test.each(fälle)("$name", async ({ antworten, tarif, target }) => {
		const lauf = await runTest(
			{ ...krankentransport(typ), ...antworten },
			verrechenbar(einsatzart, tarif, target),
		);

		await prüfeMedBegründung(lauf, target);
	});
});

test("Erstdialyse während eines Krankenhausaufenthalts = EA 16, Krankenhaus", async () => {
	await runTest(
		{
			...krankentransport(K.Dialyse),
			istErstdialyseWährendKrankenhausaufenthalt: true,
		},
		verrechenbar(Einsatzart.KTP_Dialyse, Tarif.KTP_KHS, Kostenträger.KHS),
	);
});

describe("Genehmigung der Krankenkasse liegt vor", () => {
	const genehmigt = (typ: t.KrankentransportTyp, dak = false) =>
		({
			...krankentransport(typ),
			liegtKrankentransportGenehmigungVor: true,
			istBeiDakVersichert: dak,
		}) satisfies PromptAnswersMap;

	describe.each<{
		name: string;
		typ: t.KrankentransportTyp;
		einsatzart: Einsatzart;
		fälle: Fall[];
	}>([
		{
			name: "Dialyse = EA 16",
			typ: K.Dialyse,
			einsatzart: Einsatzart.KTP_Dialyse,
			fälle: BG_KTR_SZ,
		},
		{
			name: "Sonstiger = EA 19",
			typ: K.Sonstiger,
			einsatzart: Einsatzart.KTP_Sonstige,
			fälle: KHS_KTR_BG_SZ,
		},
		{
			name: "Serienfahrt = EA 98",
			typ: K.Serienfahrt,
			einsatzart: Einsatzart.KTP_Serienfahrt,
			fälle: BG_KTR_SZ,
		},
		{
			name: "Ambulanzfahrt KHS = EA 15",
			typ: K.AmbulanzfahrtNichtGenehmigt_KHS,
			einsatzart: Einsatzart.KTP_Ambulanzfahrt_genehmigt,
			fälle: BG_KTR_SZ,
		},
		{
			name: "Ambulanzfahrt Ambulanz = EA 15",
			typ: K.AmbulanzfahrtNichtGenehmigt_Ambulanz,
			einsatzart: Einsatzart.KTP_Ambulanzfahrt_genehmigt,
			fälle: BG_KTR_SZ,
		},
	])("$name", ({ typ, einsatzart, fälle }) => {
		test.each(fälle)("$name", async ({ antworten, tarif, target }) => {
			const lauf = await runTest(
				{ ...genehmigt(typ), ...antworten },
				verrechenbar(einsatzart, tarif, target),
			);

			await erwarteMeldung(lauf, "ktpGenehmigungsnummerEintragen");
			await prüfeMedBegründung(lauf, target);
		});
	});

	test("Dialyse, DAK-versichert = EA 16", async () => {
		await runTest(
			{ ...genehmigt(K.Dialyse, true), ...KEIN_BG_FALL },
			verrechenbar(Einsatzart.KTP_Dialyse, Tarif.KTP_KTR_BG, Kostenträger.KTR),
		);
	});

	test("Ambulanzfahrt Ambulanz, DAK-versichert = EA 19", async () => {
		const lauf = await runTest(
			{
				...genehmigt(K.AmbulanzfahrtNichtGenehmigt_Ambulanz, true),
				...KEIN_BG_FALL,
			},
			verrechenbar(Einsatzart.KTP_Sonstige, Tarif.KTP_KTR_BG, Kostenträger.KTR),
		);

		await erwarteMeldung(
			lauf,
			"ktpDakHinfahrtZuNichtKhsAmbulanterBehandlungHinweis",
		);
	});

	describe("Verlegung in Heimkrankenhaus = EA 90, nur BG oder Krankenkasse", () => {
		const heimKh = genehmigt(K.VerlegungInHeimkrankenhaus);

		test("BG", async () => {
			await runTest(
				{ ...heimKh, ...BG_FALL },
				verrechenbar(
					Einsatzart.KTP_Verlegung_HeimKHS,
					Tarif.KTP_KTR_BG,
					Kostenträger.BG,
				),
			);
		});

		test.each<[string, PromptAnswersMap]>([
			["Keine BG", { istUrsacheBG: false }],
			[
				"BG unbekannt",
				{ istUrsacheBG: true, istBerufsgenossenschaftBekannt: false },
			],
		])("%s = Krankenkasse", async (_name, antworten) => {
			await runTest(
				{ ...heimKh, ...antworten },
				verrechenbar(
					Einsatzart.KTP_Verlegung_HeimKHS,
					Tarif.KTP_KTR_BG,
					Kostenträger.KTR,
				),
			);
		});
	});
});

describe("Keine Genehmigung", () => {
	const ohneGenehmigung = (typ: t.KrankentransportTyp) =>
		({
			...krankentransport(typ),
			liegtKrankentransportGenehmigungVor: false,
			// Nur bei der Ambulanzfahrt zu einer Ambulanz wird vorab nach der DAK gefragt
			...(typ === K.AmbulanzfahrtNichtGenehmigt_Ambulanz
				? { istBeiDakVersichert: false }
				: {}),
		}) satisfies PromptAnswersMap;

	test("Ambulanzfahrt Ambulanz, DAK-versichert = EA 19, Selbstzahler", async () => {
		await runTest(
			{
				...krankentransport(K.AmbulanzfahrtNichtGenehmigt_Ambulanz),
				liegtKrankentransportGenehmigungVor: false,
				istBeiDakVersichert: true,
			},
			verrechenbar(Einsatzart.KTP_Sonstige, Tarif.KTP_SZ, Kostenträger.SZ),
		);
	});

	test("Verlegung in Heimkrankenhaus = Fehler", async () => {
		await runTest(ohneGenehmigung(K.VerlegungInHeimkrankenhaus), {
			error: meldungen.VERLEGUNG_HEIMATNAHES_KH_OHNE_GENEHMIGUNG,
		});
	});

	const typen: {
		name: string;
		typ: t.KrankentransportTyp;
		einsatzart: Einsatzart;
	}[] = [
		{ name: "Dialyse", typ: K.Dialyse, einsatzart: Einsatzart.KTP_Dialyse },
		{
			name: "Sonstiger",
			typ: K.Sonstiger,
			einsatzart: Einsatzart.KTP_Sonstige,
		},
		{
			name: "Serienfahrt",
			typ: K.Serienfahrt,
			einsatzart: Einsatzart.KTP_Serienfahrt,
		},
		{
			name: "Ambulanzfahrt KHS",
			typ: K.AmbulanzfahrtNichtGenehmigt_KHS,
			einsatzart: Einsatzart.KTP_Ambulanzfahrt,
		},
		{
			name: "Ambulanzfahrt Ambulanz",
			typ: K.AmbulanzfahrtNichtGenehmigt_Ambulanz,
			einsatzart: Einsatzart.KTP_Ambulanzfahrt,
		},
	];

	const istAmbulanzfahrt = (typ: t.KrankentransportTyp) =>
		typ === K.AmbulanzfahrtNichtGenehmigt_KHS ||
		typ === K.AmbulanzfahrtNichtGenehmigt_Ambulanz;

	describe.each(typen)(
		"$name, keine Hinfahrt zur Behandlung",
		({ typ, einsatzart }) => {
			const rückfahrt = {
				...ohneGenehmigung(typ),
				ktpIstHinfahrtZuBehandlungseinrichtung: false,
			} satisfies PromptAnswersMap;

			test("Keine Kulanz = Selbstzahler", async () => {
				await runTest(
					{
						...rückfahrt,
						liegtGenehmigungsKulanzausnahmeVor: t.KtpKulanzGrund.Keiner,
					},
					verrechenbar(einsatzart, Tarif.KTP_SZ, Kostenträger.SZ),
				);
			});

			test("Kulanz aller Krankenkassen = EA 19, Krankenkasse", async () => {
				await runTest(
					{
						...rückfahrt,
						liegtGenehmigungsKulanzausnahmeVor:
							t.KtpKulanzGrund.AlleKrankenkassen,
					},
					verrechenbar(
						Einsatzart.KTP_Sonstige,
						Tarif.KTP_KTR_BG,
						Kostenträger.KTR,
					),
				);
			});

			if (istAmbulanzfahrt(typ)) {
				test("Kulanz außer DAK = Selbstzahler", async () => {
					await runTest(
						{
							...rückfahrt,
							liegtGenehmigungsKulanzausnahmeVor:
								t.KtpKulanzGrund.AlleAußerDakVersicherte,
						},
						verrechenbar(einsatzart, Tarif.KTP_SZ, Kostenträger.SZ),
					);
				});
			} else {
				test.each<{
					name: string;
					dak: boolean;
					tarif: Tarif;
					target: Kostenträger;
				}>([
					{
						name: "DAK = Selbstzahler",
						dak: true,
						tarif: Tarif.KTP_SZ,
						target: Kostenträger.SZ,
					},
					{
						name: "andere Kasse = Krankenkasse",
						dak: false,
						tarif: Tarif.KTP_KTR_BG,
						target: Kostenträger.KTR,
					},
				])("Kulanz außer DAK, $name", async ({ dak, tarif, target }) => {
					await runTest(
						{
							...rückfahrt,
							liegtGenehmigungsKulanzausnahmeVor:
								t.KtpKulanzGrund.AlleAußerDakVersicherte,
							istBeiDakVersichert: dak,
						},
						verrechenbar(einsatzart, tarif, target),
					);
				});
			}
		},
	);

	describe.each(typen)(
		"$name, Hinfahrt zur Behandlung",
		({ typ, einsatzart }) => {
			const hinfahrt = {
				...ohneGenehmigung(typ),
				ktpIstHinfahrtZuBehandlungseinrichtung: true,
			} satisfies PromptAnswersMap;

			// TODO: Fachlich prüfen! Laut Kommentar soll hier der Selbstzahler
			// erzwungen werden, die Abrechnung fragt aber weiter nach der Kasse.
			test("Keine Kulanz, Krankenkasse", async () => {
				await runTest(
					{
						...hinfahrt,
						liegtGenehmigungsKulanzausnahmeVor: t.KtpKulanzGrund.Keiner,
						...GESETZLICH_VERSICHERT,
					},
					verrechenbar(einsatzart, Tarif.KTP_KTR_BG, Kostenträger.KTR),
				);
			});

			test("Keine Kulanz, Selbstzahler", async () => {
				await runTest(
					{
						...hinfahrt,
						liegtGenehmigungsKulanzausnahmeVor: t.KtpKulanzGrund.Keiner,
						istPrivateOderUnbekannteKrankenkasse: true,
					},
					verrechenbar(einsatzart, Tarif.KTP_SZ, Kostenträger.SZ),
				);
			});

			test("Kulanz aller Krankenkassen = Krankenkasse", async () => {
				await runTest(
					{
						...hinfahrt,
						liegtGenehmigungsKulanzausnahmeVor:
							t.KtpKulanzGrund.AlleKrankenkassen,
					},
					verrechenbar(einsatzart, Tarif.KTP_KTR_BG, Kostenträger.KTR),
				);
			});

			if (typ !== K.AmbulanzfahrtNichtGenehmigt_Ambulanz) {
				// TODO: Fachlich prüfen! Bei DAK wird unabhängig vom Typ EA 13 vergeben.
				test("Kulanz außer DAK, DAK = EA 13, Selbstzahler", async () => {
					await runTest(
						{
							...hinfahrt,
							liegtGenehmigungsKulanzausnahmeVor:
								t.KtpKulanzGrund.AlleAußerDakVersicherte,
							istBeiDakVersichert: true,
						},
						verrechenbar(
							Einsatzart.KTP_Ambulanzfahrt,
							Tarif.KTP_SZ,
							Kostenträger.SZ,
						),
					);
				});
			}

			test("Kulanz außer DAK, andere Kasse = Krankenkasse", async () => {
				await runTest(
					{
						...hinfahrt,
						liegtGenehmigungsKulanzausnahmeVor:
							t.KtpKulanzGrund.AlleAußerDakVersicherte,
						istBeiDakVersichert: false,
					},
					verrechenbar(einsatzart, Tarif.KTP_KTR_BG, Kostenträger.KTR),
				);
			});
		},
	);
});
