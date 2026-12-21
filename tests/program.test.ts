import * as t from "../source/core/prompts/types.js";

import { MessageType } from "../source/core/io/output-provider.js";
import { Kostenträger, Tarif } from "../source/core/logic/billing/types.js";
import { Einsatzart, Transportart } from "../source/core/logic/einsatzarten.js";

import {
	benannt,
	meldungen,
	meldungsTexte,
	REGELVORHALTUNG,
	runTest,
	transport,
	verrechenbar,
} from "./util.js";

describe("Rahmen des Einsatzes", () => {
	test("Öffentlich-rechtliche Vorhaltung = Haupt-KV", async () => {
		const lauf = await runTest(
			{
				...REGELVORHALTUNG,
				dispositionsStichwort: t.Stichwort.RD_Absicherung_Dienstfahrt,
			},
			{ transportType: Transportart.Dienstfahrt },
		);

		expect(lauf.ctx.kvType).toBe(t.KvTräger.HauptKv);
	});

	test.each([
		{ finanzierungDurchKtr: true, kvTräger: t.KvTräger.HauptKv },
		{ finanzierungDurchKtr: false, kvTräger: t.KvTräger.SonderfahrdienstKv },
	])(
		"Temporäre Vorhalteerhöhung, Finanzierung durch Kostenträger = $finanzierungDurchKtr",
		async ({ finanzierungDurchKtr, kvTräger }) => {
			const lauf = await runTest(
				{
					kvTyp: t.KvTyp.TemporäreVohalteerhöhung,
					vorhalteErhöhungFinanzierungDurchKtr: finanzierungDurchKtr,
					vorhaltung: t.Vorhaltung.Regelvorhaltung,
					dispositionsStichwort: t.Stichwort.RD_Absicherung_Dienstfahrt,
				},
				{ transportType: Transportart.Dienstfahrt },
			);

			expect(lauf.ctx.kvType).toBe(kvTräger);
		},
	);

	test("Berg- und Wasserrettung = nicht implementiert", async () => {
		await runTest(
			{ kvTyp: t.KvTyp.WasserrettungBergrettung },
			{
				error:
					"Berg-, Wasser-, und Einsätze des Luftrettungsdienst aktuell nicht implementiert!",
			},
		);
	});

	test("Einsatz nach BayKSG = TA 8", async () => {
		await runTest(
			{ kvTyp: t.KvTyp.BayKSG },
			{ transportType: Transportart.NichtVerrechenbar },
		);
	});

	test("Privater Einsatz = keine Abrechnung über die ZAST", async () => {
		const lauf = await runTest({ kvTyp: t.KvTyp.Privat }, { error: "" });

		expect(lauf.meldungen).toEqual([
			{
				type: MessageType.Error,
				text: expect.stringContaining(
					"Keine Erfassung und Abrechnung über die ZAST!",
				) as string,
			},
		]);
	});

	test("Sondereinsatz = TA 0", async () => {
		const lauf = await runTest(
			{
				kvTyp: t.KvTyp.ÖffentlicheRechtlicheVorhaltung,
				vorhaltung: t.Vorhaltung.Sondereinsatz,
			},
			{ transportType: Transportart.Sonstig },
		);

		expect(lauf.meldungen[0]?.type).toBe(MessageType.Alert);
	});
});

describe("Dispositionsstichwort", () => {
	test("MANV = Abrechnung direkt mit der ZAST klären", async () => {
		await runTest(
			{ ...REGELVORHALTUNG, dispositionsStichwort: t.Stichwort.RD_MANV },
			{ error: meldungen.ABRECHNUNG_MANV },
		);
	});

	test("Werkstattfahrt weist auf die Rückfahrt hin", async () => {
		const lauf = await runTest(
			{
				...REGELVORHALTUNG,
				dispositionsStichwort: t.Stichwort.RD_Sonstige_Werkstattfahrt,
			},
			{ transportType: Transportart.Werkstattfahrt },
		);

		expect(lauf.meldungen[0]?.type).toBe(MessageType.Warning);
	});

	describe.each(
		benannt(t.Stichwort, [
			t.Stichwort.RD_KTP,
			t.Stichwort.RD_1,
			t.Stichwort.RD_2,
		]),
	)("Stichwort %s", (_name, stichwort) => {
		test.each<{
			name: string;
			fahrzeug: t.Fahrzeug;
			transportart: Transportart.NEF_Einsatz | Transportart.VEF_Einsatz;
		}>([
			{
				name: "NEF",
				fahrzeug: t.Fahrzeug.NEF,
				transportart: Transportart.NEF_Einsatz,
			},
			{
				name: "VEF",
				fahrzeug: t.Fahrzeug.VEF,
				transportart: Transportart.VEF_Einsatz,
			},
		])(
			"$name ist kein Transportmittel = TA $transportart",
			async ({ fahrzeug, transportart }) => {
				const lauf = await runTest(
					{
						...REGELVORHALTUNG,
						dispositionsStichwort: stichwort,
						welchesEingesetzteFahrzeug: fahrzeug,
					},
					{ transportType: transportart },
				);

				expect(meldungsTexte(lauf)).toContain(meldungen.KEIN_TRANSPORTMITTEL);
			},
		);
	});
});

describe("VEF-Verlegung", () => {
	const vefVerlegung = {
		...REGELVORHALTUNG,
		dispositionsStichwort: t.Stichwort.RD_VEF,
	};

	test("VEF = TA 7, ohne Hinweis auf fehlendes Transportmittel", async () => {
		const lauf = await runTest(
			{ ...vefVerlegung, welchesEingesetzteFahrzeug: t.Fahrzeug.VEF },
			{ transportType: Transportart.VEF_Einsatz },
		);

		expect(meldungsTexte(lauf)).not.toContain(meldungen.KEIN_TRANSPORTMITTEL);
	});

	test.each(benannt(t.Fahrzeug, [t.Fahrzeug.NEF, t.Fahrzeug.NAW]))(
		"%s kann nicht zur VEF-Verlegung alarmiert werden",
		async (_name, fahrzeug) => {
			await runTest(
				{ ...vefVerlegung, welchesEingesetzteFahrzeug: fahrzeug },
				{ error: meldungen.NEF_ODER_NAW_ZU_VEF_VERLEGUNG },
			);
		},
	);

	const transportmittel = benannt(t.Fahrzeug, [
		t.Fahrzeug.KTW,
		t.Fahrzeug.RTW,
		t.Fahrzeug.ITW,
	]);

	test.each(transportmittel)(
		"%s ohne Transport = Fehler",
		async (_name, fahrzeug) => {
			await runTest(
				{
					...vefVerlegung,
					welchesEingesetzteFahrzeug: fahrzeug,
					wurdePatientTransportiert: false,
				},
				{ error: meldungen.VERLEGUNG_OHNE_TRANSPORT },
			);
		},
	);

	describe.each(transportmittel)("%s", (_name, fahrzeug) => {
		test.each(
			benannt(t.ÜbergabeTyp, [
				t.ÜbergabeTyp.Luftgebunden,
				t.ÜbergabeTyp.Bodengebunden,
			]),
		)(
			"Übergabe (%s) an anderes Rettungsmittel = TA 8",
			async (_übergabeName, übergabe) => {
				const lauf = await runTest(
					{
						...vefVerlegung,
						welchesEingesetzteFahrzeug: fahrzeug,
						wurdePatientTransportiert: true,
						anderesFahrzeugTransportiert: übergabe,
					},
					{ transportType: Transportart.NichtVerrechenbar },
				);

				expect(meldungsTexte(lauf)).toContain(
					meldungen.VEF_VERLEGUNG_ÜBERGABE_NICHT_MÖGL,
				);
			},
		);
	});

	test("ITW ohne Übergabe = Notarzteinsatz, Notarzt gilt als beteiligt", async () => {
		await runTest(
			{
				...transport(t.Stichwort.RD_VEF, t.Fahrzeug.ITW),
				anderesFahrzeugTransportiert: t.ÜbergabeTyp.Keine,
				notfallSzenarioMitNA: t.NotarzteinsatzTyp.Verlegung,
				verlegungInKrankenhausNiedrigerVersorungsstufe: true,
			},
			verrechenbar(Einsatzart.NA_Verlegung, Tarif.NA_KHS, Kostenträger.KHS),
		);
	});
});

describe("ITW-Einsatz", () => {
	test.each(
		benannt(t.Fahrzeug, [
			t.Fahrzeug.KTW,
			t.Fahrzeug.RTW,
			t.Fahrzeug.NEF,
			t.Fahrzeug.VEF,
			t.Fahrzeug.NAW,
		]),
	)(
		"%s kann nicht zum ITW-Einsatz alarmiert werden",
		async (_name, fahrzeug) => {
			await runTest(
				{
					...REGELVORHALTUNG,
					dispositionsStichwort: t.Stichwort.RD_ITW,
					welchesEingesetzteFahrzeug: fahrzeug,
				},
				{ error: meldungen.DISPOSITION_NICHT_ITW_ZU_ITW_EINSATZ },
			);
		},
	);

	test("ITW = Notarzteinsatz, Notarzt gilt als beteiligt", async () => {
		await runTest(
			{
				...transport(t.Stichwort.RD_ITW, t.Fahrzeug.ITW),
				notfallSzenarioMitNA: t.NotarzteinsatzTyp.Internistisch,
				istPrivateOderUnbekannteKrankenkasse: false,
			},
			verrechenbar(
				Einsatzart.NA_Internistisch,
				Tarif.NA_KTR_BG,
				Kostenträger.KTR,
			),
		);
	});
});

describe("Arztbesetzte Rettungsmittel", () => {
	test.each(benannt(t.Fahrzeug, [t.Fahrzeug.NAW, t.Fahrzeug.ITW]))(
		"%s: Notarzt gilt ohne Nachfrage als beteiligt und abrechenbar",
		async (_name, fahrzeug) => {
			await runTest(
				{
					...transport(t.Stichwort.RD_1, fahrzeug),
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
});

// Über die Oberfläche nicht erreichbar: Die Frage bietet nur bekannte Werte an
test("Unbekanntes Einsatzszenario = Fehler", async () => {
	await runTest(
		{
			...REGELVORHALTUNG,
			dispositionsStichwort: t.Stichwort.RD_1,
			welchesEingesetzteFahrzeug: t.Fahrzeug.RTW,
			einsatzSzenario: 99 as t.EinsatzZweck,
		},
		{ error: "Unbekanntes Einsatzszenario!" },
		{ nichtAngeboteneAntwortenErlauben: true },
	);
});
