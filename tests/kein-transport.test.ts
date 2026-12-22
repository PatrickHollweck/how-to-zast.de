import * as t from "../source/core/prompts/types.js";

import { Kostenträger, Tarif } from "../source/core/logic/billing/types.js";
import { Einsatzart, Transportart } from "../source/core/logic/einsatzarten.js";
import { handleKeinTransport } from "../source/core/logic/einsatz-typ/kein-transport.js";

import {
	benannt,
	GESETZLICH_VERSICHERT,
	KEIN_BG_FALL,
	keinTransport,
	meldungen,
	meldungsTexte,
	runTest,
	transportEinsatz,
	verrechenbar,
	type PromptAnswersMap,
} from "./util.js";

// RTW ohne Transport, Patient angetroffen, kein anderes Fahrzeug beteiligt
const ohneÜbergabe = {
	...keinTransport(t.Stichwort.RD_2, t.Fahrzeug.RTW),
	anderesFahrzeugTransportiert: t.ÜbergabeTyp.Keine,
} satisfies PromptAnswersMap;

// ...und ein diensthabender Notarzt war notwendig an der Versorgung beteiligt
const mitNotarzt = {
	...ohneÜbergabe,
	warNotarztBeteiligt: true,
	ablehnungsgrundNotarzt_NurRdAusreichend: false,
} satisfies PromptAnswersMap;

describe("Übergabe an ein anderes Landrettungsmittel", () => {
	test.each(benannt(t.Fahrzeug, [t.Fahrzeug.KTW, t.Fahrzeug.RTW]))(
		"%s = TA 8",
		async (_name, fahrzeug) => {
			await runTest(
				{
					...keinTransport(t.Stichwort.RD_1, fahrzeug),
					anderesFahrzeugTransportiert: t.ÜbergabeTyp.Bodengebunden,
				},
				{ transportType: Transportart.NichtVerrechenbar },
			);
		},
	);

	test.each(benannt(t.Fahrzeug, [t.Fahrzeug.NAW, t.Fahrzeug.ITW]))(
		"%s schreibt eine NAV",
		async (_name, fahrzeug) => {
			const lauf = await runTest(
				{
					...keinTransport(t.Stichwort.RD_1, fahrzeug),
					anderesFahrzeugTransportiert: t.ÜbergabeTyp.Bodengebunden,
					notfallSzenarioMitNA: t.NotarzteinsatzTyp.Internistisch,
					...GESETZLICH_VERSICHERT,
				},
				verrechenbar(
					Einsatzart.NA_kein_Transport_Internistisch,
					Tarif.NA_KTR_BG,
					Kostenträger.KTR,
				),
			);

			expect(meldungsTexte(lauf)).toContainEqual(
				expect.stringContaining(
					"Das arztbesetzte Rettungsmittel schreibt eine NAV",
				),
			);
		},
	);

	// Über das Programm nicht erreichbar: NEF und VEF werden vorher abgefangen
	test.each(benannt(t.Fahrzeug, [t.Fahrzeug.NEF, t.Fahrzeug.VEF]))(
		"%s ist kein Transportmittel",
		async (_name, fahrzeug) => {
			await runTest(
				{
					wurdePatientAngetroffen: true,
					transportUrsprungOderZielHuLaPla: false,
					beiEintreffenSichereTodeszeichen: false,
					anderesFahrzeugTransportiert: t.ÜbergabeTyp.Bodengebunden,
					welchesEingesetzteFahrzeug: fahrzeug,
				},
				{ error: meldungen.KEIN_TRANSPORTMITTEL },
				{ start: handleKeinTransport },
			);
		},
	);
});

describe("Sichere Todeszeichen", () => {
	test("Hinweis, dass keine Abrechnung möglich ist", async () => {
		const lauf = await runTest(
			{
				...transportEinsatz(t.Stichwort.RD_2, t.Fahrzeug.RTW),
				wurdePatientTransportiert: false,
				wurdePatientAngetroffen: true,
				transportUrsprungOderZielHuLaPla: false,
				beiEintreffenSichereTodeszeichen: true,
			},
			{ transportType: Transportart.NichtVerrechenbar },
		);

		expect(meldungsTexte(lauf)).toContainEqual(
			expect.stringContaining("sichere Todeszeichen"),
		);
	});
});

describe("Notarzt beteiligt, kein Transport", () => {
	test("Hilfeleistung ohne Notarzt hätte ausgereicht = TA 8", async () => {
		await runTest(
			{
				...ohneÜbergabe,
				warNotarztBeteiligt: true,
				ablehnungsgrundNotarzt_NurRdAusreichend: true,
			},
			{ transportType: Transportart.NichtVerrechenbar },
		);
	});

	test.each(
		benannt(t.AblehungsgrundNotarzt, [
			t.AblehungsgrundNotarzt.MehrerePatienten,
			t.AblehungsgrundNotarzt.NichtImDienst,
			t.AblehungsgrundNotarzt.KeineLeistung,
		]),
	)("Notarzt nicht abrechnungsfähig (%s) = TA 8", async (_name, grund) => {
		await runTest(
			{ ...mitNotarzt, ablehnungsgrundNotarzt_Auswahl: grund },
			{ transportType: Transportart.NichtVerrechenbar },
		);
	});

	// "NAW_ITW" steht derzeit nicht zur Auswahl, der Zweig ist aber vorhanden
	test("Notarzt von NAW oder ITW = TA 8", async () => {
		await runTest(
			{
				...mitNotarzt,
				ablehnungsgrundNotarzt_Auswahl: t.AblehungsgrundNotarzt.NAW_ITW,
			},
			{ transportType: Transportart.NichtVerrechenbar },
			{ nichtAngeboteneAntwortenErlauben: true },
		);
	});
});

describe("Notarztversorgung ohne Transport (NAV)", () => {
	const nav = {
		...mitNotarzt,
		ablehnungsgrundNotarzt_Auswahl: t.AblehungsgrundNotarzt.KeinGrund,
	} satisfies PromptAnswersMap;

	test.each<{
		name: string;
		typ: t.NotarzteinsatzTyp;
		kostenträger: PromptAnswersMap;
		target: Kostenträger;
	}>([
		{
			name: "Verkehrsunfall",
			typ: t.NotarzteinsatzTyp.Verkehrsunfall,
			kostenträger: GESETZLICH_VERSICHERT,
			target: Kostenträger.KTR,
		},
		{
			name: "Arbeits- oder Wegeunfall",
			typ: t.NotarzteinsatzTyp.ArbeitsOderWegeUnfall,
			kostenträger: { istBerufsgenossenschaftBekannt: true },
			target: Kostenträger.BG,
		},
		{
			name: "Schulunfall",
			typ: t.NotarzteinsatzTyp.Schulunfall,
			kostenträger: { istBerufsgenossenschaftBekannt: true },
			target: Kostenträger.BG,
		},
		{
			name: "Sonstiger Unfall",
			typ: t.NotarzteinsatzTyp.SonstigerUnfall,
			kostenträger: KEIN_BG_FALL,
			target: Kostenträger.KTR,
		},
	])("$name = EA 68", async ({ typ, kostenträger, target }) => {
		const lauf = await runTest(
			{ ...nav, notfallSzenarioMitNA: typ, ...kostenträger },
			verrechenbar(
				Einsatzart.NA_kein_Transport_Unfall,
				Tarif.NA_KTR_BG,
				target,
			),
		);

		expect(meldungsTexte(lauf)).toContainEqual(
			expect.stringContaining('von "Notarztversorgung" nach'),
		);
	});

	test.each<{
		name: string;
		typ: t.NotarzteinsatzTyp;
		kostenträger: PromptAnswersMap;
	}>([
		{
			name: "Internistisch",
			typ: t.NotarzteinsatzTyp.Internistisch,
			kostenträger: GESETZLICH_VERSICHERT,
		},
		{
			name: "Sonstiger Notfall",
			typ: t.NotarzteinsatzTyp.SonstigerNofall,
			kostenträger: KEIN_BG_FALL,
		},
	])("$name = EA 67", async ({ typ, kostenträger }) => {
		await runTest(
			{ ...nav, notfallSzenarioMitNA: typ, ...kostenträger },
			verrechenbar(
				Einsatzart.NA_kein_Transport_Internistisch,
				Tarif.NA_KTR_BG,
				Kostenträger.KTR,
			),
		);
	});

	test("Verlegung ohne Transport = Fehler", async () => {
		await runTest(
			{
				...nav,
				notfallSzenarioMitNA: t.NotarzteinsatzTyp.Verlegung,
			},
			{ error: meldungen.VERLEGUNG_OHNE_TRANSPORT },
		);
	});
});

describe("Notarzt nicht aus Bayern, kein Transport", () => {
	const nichtAusBayern = {
		...mitNotarzt,
		ablehnungsgrundNotarzt_Auswahl: t.AblehungsgrundNotarzt.NichtAusBayern,
	} satisfies PromptAnswersMap;

	test.each(
		benannt(t.NotfalleinsatzTyp, [
			t.NotfalleinsatzTyp.Verkehrsunfall,
			t.NotfalleinsatzTyp.SonstigerUnfall,
		]),
	)("%s = EA 28", async (_name, typ) => {
		const lauf = await runTest(
			{ ...nichtAusBayern, notfallSzenarioOhneNA: typ, ...KEIN_BG_FALL },
			verrechenbar(
				Einsatzart.NF_kein_Transport_Unfall,
				Tarif.NF_KTR_BG,
				Kostenträger.KTR,
			),
		);

		expect(meldungsTexte(lauf)).toContainEqual(
			expect.stringContaining("Notarztstandort"),
		);
	});

	test.each(
		benannt(t.NotfalleinsatzTyp, [
			t.NotfalleinsatzTyp.ArbeitsOderWegeUnfall,
			t.NotfalleinsatzTyp.Schulunfall,
		]),
	)("%s = EA 28, Ursache BG steht fest", async (_name, typ) => {
		await runTest(
			{
				...nichtAusBayern,
				notfallSzenarioOhneNA: typ,
				istBerufsgenossenschaftBekannt: true,
			},
			verrechenbar(
				Einsatzart.NF_kein_Transport_Unfall,
				Tarif.NF_KTR_BG,
				Kostenträger.BG,
			),
		);
	});

	test.each(
		benannt(t.NotfalleinsatzTyp, [
			t.NotfalleinsatzTyp.Internistisch,
			t.NotfalleinsatzTyp.SonstigerNofall,
		]),
	)("%s = EA 27", async (_name, typ) => {
		await runTest(
			{ ...nichtAusBayern, notfallSzenarioOhneNA: typ, ...KEIN_BG_FALL },
			verrechenbar(
				Einsatzart.NF_kein_Transport_SonstNotfall,
				Tarif.NF_KTR_BG,
				Kostenträger.KTR,
			),
		);
	});

	test.each(
		benannt(t.NotfalleinsatzTyp, [
			t.NotfalleinsatzTyp.Verlegung,
			t.NotfalleinsatzTyp.Verlegung_VRTW,
			t.NotfalleinsatzTyp.NeugeborenenHoldienst,
		]),
	)("%s ohne Transport = Fehler", async (_name, typ) => {
		await runTest(
			{ ...nichtAusBayern, notfallSzenarioOhneNA: typ },
			{ error: meldungen.VERLEGUNG_OHNE_TRANSPORT },
		);
	});
});
