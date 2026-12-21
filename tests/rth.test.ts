import * as t from "../source/core/prompts/types.js";

import { Kostenträger, Tarif } from "../source/core/logic/billing/types.js";
import { Einsatzart, Transportart } from "../source/core/logic/einsatzarten.js";

import {
	benannt,
	erwarteMeldung,
	GESETZLICH_VERSICHERT,
	KEIN_BG_FALL,
	keinTransport,
	ohneAntwort,
	runTest,
	runTestAbbruch,
	transport,
	verrechenbar,
	type PromptAnswersMap,
} from "./util.js";

const R = t.RthTransportTyp;

// Einstieg A: kein Transport, Übergabe an ein Luftrettungsmittel
function übergabeLuft(
	fahrzeug: t.Fahrzeug = t.Fahrzeug.RTW,
	stichwort = t.Stichwort.RD_1,
) {
	return {
		...keinTransport(stichwort, fahrzeug),
		anderesFahrzeugTransportiert: t.ÜbergabeTyp.Luftgebunden,
		// Wird von der Abrechnung gefragt
		transportUrsprungOderZielHuLaPla: false,
	} satisfies PromptAnswersMap;
}

// Ohne Abrechnung wird nicht nach dem Hubschrauberlandeplatz gefragt
function übergabeLuftOhneAbrechnung() {
	return ohneAntwort(übergabeLuft(), "transportUrsprungOderZielHuLaPla");
}

// Einstieg B: Transport, Notarzt kam mit dem Luftrettungsmittel
const transportMitRthNotarzt = {
	...transport(t.Stichwort.RD_2, t.Fahrzeug.RTW),
	warNotarztBeteiligt: true,
	ablehnungsgrundNotarzt_Auswahl: t.AblehungsgrundNotarzt.Luftrettungsmittel,
} satisfies PromptAnswersMap;

// Einstieg C: kein Transport, Notarzt kam mit dem Luftrettungsmittel
const keinTransportMitRthNotarzt = {
	...keinTransport(t.Stichwort.RD_2, t.Fahrzeug.RTW),
	anderesFahrzeugTransportiert: t.ÜbergabeTyp.Keine,
	warNotarztBeteiligt: true,
	ablehnungsgrundNotarzt_NurRdAusreichend: false,
	ablehnungsgrundNotarzt_Auswahl: t.AblehungsgrundNotarzt.Luftrettungsmittel,
	transportUrsprungOderZielHuLaPla: false,
} satisfies PromptAnswersMap;

const notarztAbrechnung = {
	notfallSzenarioMitNA: t.NotarzteinsatzTyp.Internistisch,
	...GESETZLICH_VERSICHERT,
} satisfies PromptAnswersMap;

describe("Bodengebundener Notarzt beteiligt", () => {
	const mitBodenNotarzt = (transportTyp: t.RthTransportTyp) =>
		({
			bodengebundenerNotarzt: true,
			transportBeiHeliBeteiligung: transportTyp,
		}) satisfies PromptAnswersMap;

	test("Übergabe, kein Transport = NAV (EA 67)", async () => {
		const lauf = await runTest(
			{
				...übergabeLuft(),
				...mitBodenNotarzt(R.KeinTransport),
				...notarztAbrechnung,
			},
			verrechenbar(
				Einsatzart.NA_kein_Transport_Internistisch,
				Tarif.NA_KTR_BG,
				Kostenträger.KTR,
			),
		);

		await erwarteMeldung(lauf, "hinweisBodengebundenenNotarztAngeben");
		await erwarteMeldung(lauf, "hinweiseNAV");
	});

	// TODO: Fachlich prüfen! Trotz bodengebundenem Transport bleibt es bei
	// "kein Transport", weil diese Antwort schon feststeht.
	test("Übergabe, bodengebundener Transport = NAV (EA 67)", async () => {
		await runTest(
			{
				...übergabeLuft(),
				...mitBodenNotarzt(R.Bodengebunden),
				...notarztAbrechnung,
			},
			verrechenbar(
				Einsatzart.NA_kein_Transport_Internistisch,
				Tarif.NA_KTR_BG,
				Kostenträger.KTR,
			),
		);
	});

	test("Übergabe, Lufttransport = Notarzteinsatz (EA 65)", async () => {
		await runTest(
			{
				...übergabeLuft(),
				...mitBodenNotarzt(R.Luftgebunden),
				...notarztAbrechnung,
			},
			verrechenbar(
				Einsatzart.NA_Internistisch,
				Tarif.NA_KTR_BG,
				Kostenträger.KTR,
			),
		);
	});

	test.each(benannt(R, [R.Bodengebunden, R.Luftgebunden]))(
		"Transport mit RTH-Notarzt, %s = Notarzteinsatz (EA 65)",
		async (_name, transportTyp) => {
			await runTest(
				{
					...transportMitRthNotarzt,
					...mitBodenNotarzt(transportTyp),
					...notarztAbrechnung,
				},
				verrechenbar(
					Einsatzart.NA_Internistisch,
					Tarif.NA_KTR_BG,
					Kostenträger.KTR,
				),
			);
		},
	);

	// TODO: Fachlich prüfen! Der Patient wurde transportiert, abgerechnet wird
	// aber eine Notarztversorgung ohne Transport.
	test("Transport mit RTH-Notarzt, kein Transport = NAV (EA 67)", async () => {
		await runTest(
			{
				...transportMitRthNotarzt,
				...mitBodenNotarzt(R.KeinTransport),
				wurdePatientAngetroffen: true,
				beiEintreffenSichereTodeszeichen: false,
				...notarztAbrechnung,
			},
			verrechenbar(
				Einsatzart.NA_kein_Transport_Internistisch,
				Tarif.NA_KTR_BG,
				Kostenträger.KTR,
			),
		);
	});
});

describe("Kein bodengebundener Notarzt", () => {
	const ohneBodenNotarzt = (transportTyp: t.RthTransportTyp) =>
		({
			bodengebundenerNotarzt: false,
			transportBeiHeliBeteiligung: transportTyp,
		}) satisfies PromptAnswersMap;

	describe("Bodengebundener Transport = als Notfall transportiert", () => {
		test("RTW = Notfalleinsatz", async () => {
			const lauf = await runTest(
				{
					...übergabeLuft(),
					...ohneBodenNotarzt(R.Bodengebunden),
					notfallSzenarioOhneNA: t.NotfalleinsatzTyp.Internistisch,
					...GESETZLICH_VERSICHERT,
				},
				verrechenbar(
					Einsatzart.NF_Internistisch,
					Tarif.NF_KTR_BG,
					Kostenträger.KTR,
				),
			);

			await erwarteMeldung(lauf, "hinweisLuftrettungsmittelNotarztAngeben");
		});

		test("RTW, RD 2 = Notfalleinsatz wie RD 1", async () => {
			const lauf = await runTest(
				{
					...übergabeLuft(t.Fahrzeug.RTW, t.Stichwort.RD_2),
					...ohneBodenNotarzt(R.Bodengebunden),
					notfallSzenarioOhneNA: t.NotfalleinsatzTyp.Internistisch,
					...GESETZLICH_VERSICHERT,
				},
				verrechenbar(
					Einsatzart.NF_Internistisch,
					Tarif.NF_KTR_BG,
					Kostenträger.KTR,
				),
			);

			await erwarteMeldung(lauf, "disponierterNotarzteinsatzOhneNotarzt");
		});

		test("KTW = KTP-Notfall", async () => {
			await runTest(
				{
					...übergabeLuft(t.Fahrzeug.KTW),
					...ohneBodenNotarzt(R.Bodengebunden),
					krankentransportSzenario: t.KrankentransportTyp.KtpZumKh,
					...KEIN_BG_FALL,
				},
				verrechenbar(
					Einsatzart.KTP_Notfall,
					Tarif.KTP_KTR_BG,
					Kostenträger.KTR,
				),
			);
		});

		test("ITW, ITW-Einsatz = EA 99", async () => {
			await runTest(
				{
					...übergabeLuft(t.Fahrzeug.ITW, t.Stichwort.RD_ITW),
					...ohneBodenNotarzt(R.Bodengebunden),
					verlegungInKrankenhausNiedrigerVersorungsstufe: true,
				},
				verrechenbar(Einsatzart.NF_ITW, Tarif.NF_KHS, Kostenträger.KHS),
			);
		});

		// Bekannter Fehler: Für arztbesetzte Fahrzeuge ohne Notarzt gibt es
		// keinen passenden Zweig in `handleCallToTransport`.
		test.each(
			benannt(t.Fahrzeug, [t.Fahrzeug.NAW, t.Fahrzeug.ITW]).flatMap(
				([name, fahrzeug]) =>
					benannt(t.Stichwort, [
						t.Stichwort.RD_KTP,
						t.Stichwort.RD_1,
						t.Stichwort.RD_2,
					]).map(
						([stichwortName, stichwort]) =>
							[`${name}, ${stichwortName}`, fahrzeug, stichwort] as const,
					),
			),
		)("%s = Abbruch (Unreachable!)", async (_name, fahrzeug, stichwort) => {
			await runTestAbbruch(
				{
					...übergabeLuft(fahrzeug, stichwort),
					...ohneBodenNotarzt(R.Bodengebunden),
				},
				"Unreachable!",
			);
		});
	});

	test("Kein Transport, Rettungsdienst hätte ausgereicht = TA 8", async () => {
		await runTest(
			{
				...übergabeLuftOhneAbrechnung(),
				...ohneBodenNotarzt(R.KeinTransport),
				ablehnungsgrundNotarzt_NurRdAusreichend: true,
			},
			{ transportType: Transportart.NichtVerrechenbar },
		);
	});

	// Ohne Transport, aber mit Versorgung durch den RTH-Notarzt
	const notfallOhneTransport: [string, t.RthTransportTyp, PromptAnswersMap][] =
		[
			[
				"Kein Transport",
				R.KeinTransport,
				{ ablehnungsgrundNotarzt_NurRdAusreichend: false },
			],
			["Lufttransport", R.Luftgebunden, {}],
		];

	describe.each(notfallOhneTransport)(
		"%s = Notfall ohne Transport",
		(_name, transportTyp, zusatz) => {
			const basis = {
				...übergabeLuft(),
				...ohneBodenNotarzt(transportTyp),
				...zusatz,
			} satisfies PromptAnswersMap;

			test("Unfall = EA 28", async () => {
				await runTest(
					{
						...basis,
						notfallSzenarioOhneNA: t.NotfalleinsatzTyp.Verkehrsunfall,
						...KEIN_BG_FALL,
					},
					verrechenbar(
						Einsatzart.NF_kein_Transport_Unfall,
						Tarif.NF_KTR_BG,
						Kostenträger.KTR,
					),
				);
			});

			test("Internistisch = EA 27", async () => {
				await runTest(
					{
						...basis,
						notfallSzenarioOhneNA: t.NotfalleinsatzTyp.Internistisch,
						...KEIN_BG_FALL,
					},
					verrechenbar(
						Einsatzart.NF_kein_Transport_SonstNotfall,
						Tarif.NF_KTR_BG,
						Kostenträger.KTR,
					),
				);
			});

			// TODO: Fachlich prüfen! Eine Verlegung ohne Transport wird hier nicht
			// als Fehler erkannt.
			test("Verlegung = EA 27", async () => {
				await runTest(
					{
						...basis,
						notfallSzenarioOhneNA: t.NotfalleinsatzTyp.Verlegung,
						...KEIN_BG_FALL,
					},
					verrechenbar(
						Einsatzart.NF_kein_Transport_SonstNotfall,
						Tarif.NF_KTR_BG,
						Kostenträger.KTR,
					),
				);
			});
		},
	);

	test("Kein Transport mit RTH-Notarzt = Notfall ohne Transport (EA 27)", async () => {
		await runTest(
			{
				...keinTransportMitRthNotarzt,
				...ohneBodenNotarzt(R.KeinTransport),
				notfallSzenarioOhneNA: t.NotfalleinsatzTyp.Internistisch,
				...KEIN_BG_FALL,
			},
			verrechenbar(
				Einsatzart.NF_kein_Transport_SonstNotfall,
				Tarif.NF_KTR_BG,
				Kostenträger.KTR,
			),
		);
	});

	test("Transport mit RTH-Notarzt, Lufttransport = Notfall ohne Transport (EA 28)", async () => {
		await runTest(
			{
				...transportMitRthNotarzt,
				...ohneBodenNotarzt(R.Luftgebunden),
				notfallSzenarioOhneNA: t.NotfalleinsatzTyp.SonstigerUnfall,
				...GESETZLICH_VERSICHERT,
			},
			verrechenbar(
				Einsatzart.NF_kein_Transport_Unfall,
				Tarif.NF_KTR_BG,
				Kostenträger.KTR,
			),
		);
	});
});

test("Unbekannter Transport-Typ = Abbruch", async () => {
	await runTestAbbruch(
		{
			...übergabeLuftOhneAbrechnung(),
			bodengebundenerNotarzt: false,
			transportBeiHeliBeteiligung: 99 as t.RthTransportTyp,
		},
		"Unbekannter Transport-Typ!",
		{ nichtAngeboteneAntwortenErlauben: true },
	);
});
