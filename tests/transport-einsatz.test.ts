import * as t from "../source/core/prompts/types.js";

import { Kostenträger, Tarif } from "../source/core/logic/billing/types.js";
import { Einsatzart } from "../source/core/logic/einsatzarten.js";
import { handleCallToTransport } from "../source/core/logic/einsatz-typ/transport-einsatz.js";

import {
	benannt,
	erwarteKeineMeldung,
	erwarteMeldung,
	GESETZLICH_VERSICHERT,
	KEIN_BG_FALL,
	runTest,
	runTestAbbruch,
	transport,
	transportEinsatz,
	verrechenbar,
	type PromptAnswersMap,
} from "./util.js";

describe("Transport von oder zu einem Hubschrauberlandeplatz = EA 19", () => {
	test.each(
		benannt(t.Fahrzeug, [
			t.Fahrzeug.KTW,
			t.Fahrzeug.RTW,
			t.Fahrzeug.NAW,
			t.Fahrzeug.ITW,
		]).flatMap(
			([name, fahrzeug]) =>
				[
					[
						`${name}, Krankenkasse`,
						fahrzeug,
						false,
						Tarif.KTP_KTR_BG,
						Kostenträger.KTR,
					],
					[
						`${name}, Selbstzahler`,
						fahrzeug,
						true,
						Tarif.KTP_SZ,
						Kostenträger.SZ,
					],
				] as const,
		),
	)("%s", async (_name, fahrzeug, privat, tarif, target) => {
		// Notarzt und Notfall spielen keine Rolle und werden nicht abgefragt
		await runTest(
			{
				...transportEinsatz(t.Stichwort.RD_2, fahrzeug),
				wurdePatientTransportiert: true,
				transportUrsprungOderZielHuLaPla: true,
				istPrivateOderUnbekannteKrankenkasse: privat,
			},
			verrechenbar(Einsatzart.KTP_Sonstige, tarif, target),
		);
	});
});

describe("VEF-Verlegung mit KTW oder RTW ohne Notarzt = EA 61", () => {
	// TODO: Fachlich prüfen! Die Einsatzart steht fest, die Abrechnung fragt
	// trotzdem nach dem Notarzteinsatz-Szenario.
	test.each(benannt(t.Fahrzeug, [t.Fahrzeug.KTW, t.Fahrzeug.RTW]))(
		"%s",
		async (_name, fahrzeug) => {
			await runTest(
				{
					...transport(t.Stichwort.RD_VEF, fahrzeug),
					anderesFahrzeugTransportiert: t.ÜbergabeTyp.Keine,
					warNotarztBeteiligt: false,
					notfallSzenarioMitNA: t.NotarzteinsatzTyp.Internistisch,
					...GESETZLICH_VERSICHERT,
				},
				verrechenbar(
					Einsatzart.NA_Verlegung,
					Tarif.NA_KTR_BG,
					Kostenträger.KTR,
				),
			);
		},
	);
});

describe("RD 2 ohne Notarzt wird wie RD 1 behandelt", () => {
	const rd2OhneNotarzt = (fahrzeug: t.Fahrzeug) =>
		({
			...transport(t.Stichwort.RD_2, fahrzeug),
			warNotarztBeteiligt: false,
		}) satisfies PromptAnswersMap;

	test("RTW, als Notfall wahrgenommen = Notfalleinsatz", async () => {
		const lauf = await runTest(
			{
				...rd2OhneNotarzt(t.Fahrzeug.RTW),
				wahrnehmungAlsNotfall: true,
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
		expect(lauf.ctx.getCached("dispositionsStichwort")).toBe(t.Stichwort.RD_1);
	});

	test("KTW, als Notfall wahrgenommen = KTP-Notfall", async () => {
		const lauf = await runTest(
			{
				...rd2OhneNotarzt(t.Fahrzeug.KTW),
				wahrnehmungAlsNotfall: true,
				krankentransportSzenario: t.KrankentransportTyp.KtpZumKh,
				...KEIN_BG_FALL,
			},
			verrechenbar(Einsatzart.KTP_Notfall, Tarif.KTP_KTR_BG, Kostenträger.KTR),
		);

		await erwarteMeldung(lauf, "disponierterNotarzteinsatzOhneNotarzt");
		await erwarteMeldung(lauf, "ktpNotfallHerabstufung");
	});
});

describe("KTW als Notfall wahrgenommen = KTP-Notfall (EA 17)", () => {
	// TODO: Fachlich prüfen! Die Abrechnung fragt beim KTP-Notfall nach dem
	// Krankentransport-Szenario, um den Kostenträger zu bestimmen.
	test.each(benannt(t.Stichwort, [t.Stichwort.RD_KTP, t.Stichwort.RD_1]))(
		"%s",
		async (_name, stichwort) => {
			const lauf = await runTest(
				{
					...transport(stichwort, t.Fahrzeug.KTW),
					warNotarztBeteiligt: false,
					wahrnehmungAlsNotfall: true,
					krankentransportSzenario: t.KrankentransportTyp.Verlegung,
					verlegungInKrankenhausNiedrigerVersorungsstufe: true,
				},
				verrechenbar(Einsatzart.KTP_Notfall, Tarif.KTP_KHS, Kostenträger.KHS),
			);

			await erwarteMeldung(lauf, "ktpNotfallHerabstufung");
			await erwarteKeineMeldung(lauf, "ktpDokumentationZwingendeMedBegründung");
		},
	);
});

test.each(benannt(t.Fahrzeug, [t.Fahrzeug.KTW, t.Fahrzeug.RTW]))(
	"%s, RD KTP, kein Notfall = Krankentransport",
	async (_name, fahrzeug) => {
		const lauf = await runTest(
			{
				...transport(t.Stichwort.RD_KTP, fahrzeug),
				warNotarztBeteiligt: false,
				wahrnehmungAlsNotfall: false,
				krankentransportSzenario: t.KrankentransportTyp.KtpZumKh,
				...KEIN_BG_FALL,
			},
			verrechenbar(Einsatzart.KTP_zum_KH, Tarif.KTP_KTR_BG, Kostenträger.KTR),
		);

		await erwarteMeldung(lauf, "ktpDokumentationZwingendeMedBegründung");
	},
);

// Über das Programm nicht erreichbar: NEF und VEF werden vorher abgefangen.
// Direkt aufgerufen findet der Transport für sie keinen Zweig.
test.each(benannt(t.Fahrzeug, [t.Fahrzeug.NEF, t.Fahrzeug.VEF]))(
	"%s mit Transport ohne Notarzt = Abbruch (Unreachable!)",
	async (_name, fahrzeug) => {
		await runTestAbbruch(
			{
				wurdePatientTransportiert: true,
				transportUrsprungOderZielHuLaPla: false,
				warNotarztBeteiligt: false,
				welchesEingesetzteFahrzeug: fahrzeug,
				dispositionsStichwort: t.Stichwort.RD_1,
				wahrnehmungAlsNotfall: true,
			},
			"Unreachable!",
			{ start: handleCallToTransport },
		);
	},
);
