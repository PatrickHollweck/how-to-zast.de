import * as t from "../source/core/prompts/types.js";

import { Kostenträger, Tarif } from "../source/core/logic/billing/types.js";
import { Einsatzart } from "../source/core/logic/einsatzarten.js";
import { handleNotarztAblehnung } from "../source/core/logic/einsatz-typ/kein-transport.js";

import {
	benannt,
	GESETZLICH_VERSICHERT,
	KEIN_BG_FALL,
	meldungen,
	meldungsTexte,
	runTest,
	runTestAbbruch,
	transport,
	verrechenbar,
	type PromptAnswersMap,
} from "./util.js";

// Transport mit Notarztbeteiligung, der Notarzt ist aber nicht abrechenbar
function transportMitNotarzt(
	fahrzeug: t.Fahrzeug,
	grund: t.AblehungsgrundNotarzt,
) {
	return {
		...transport(t.Stichwort.RD_2, fahrzeug),
		warNotarztBeteiligt: true,
		ablehnungsgrundNotarzt_Auswahl: grund,
	} satisfies PromptAnswersMap;
}

const NICHT_ABRECHNUNGSFÄHIG = "erfüllt nicht die Kriterien für die Abrechnung";

describe.each(
	benannt(t.AblehungsgrundNotarzt, [
		t.AblehungsgrundNotarzt.MehrerePatienten,
		t.AblehungsgrundNotarzt.NichtImDienst,
		t.AblehungsgrundNotarzt.KeineLeistung,
	]),
)("Notarzt nicht abrechnungsfähig (%s)", (_name, grund) => {
	test("RTW rechnet einen Notfalleinsatz ab", async () => {
		const lauf = await runTest(
			{
				...transportMitNotarzt(t.Fahrzeug.RTW, grund),
				notfallSzenarioOhneNA: t.NotfalleinsatzTyp.Internistisch,
				...GESETZLICH_VERSICHERT,
			},
			verrechenbar(
				Einsatzart.NF_Internistisch,
				Tarif.NF_KTR_BG,
				Kostenträger.KTR,
			),
		);

		expect(meldungsTexte(lauf)).toContainEqual(
			expect.stringContaining(NICHT_ABRECHNUNGSFÄHIG),
		);
	});

	test("KTW wird auf einen Krankentransport herabgestuft", async () => {
		const lauf = await runTest(
			{
				...transportMitNotarzt(t.Fahrzeug.KTW, grund),
				herabstufungGrundKTP: t.NotfallTyp_Downgrade.SonstigerUnfall,
				...GESETZLICH_VERSICHERT,
			},
			verrechenbar(
				Einsatzart.KTP_Sonstiger_Unfall,
				Tarif.KTP_KTR_BG,
				Kostenträger.KTR,
			),
		);

		expect(meldungsTexte(lauf)).toContainEqual(
			expect.stringContaining(NICHT_ABRECHNUNGSFÄHIG),
		);
	});
});

// TODO: Fachlich prüfen! Trotz Transport wird eine Einsatzart "kein Transport"
// (EA 27/28) vergeben, sobald der Notarzt nicht aus Bayern stammt.
describe("Notarzt nicht aus Bayern, mit Transport = Notfalleinsatz", () => {
	const nichtAusBayern = transportMitNotarzt(
		t.Fahrzeug.RTW,
		t.AblehungsgrundNotarzt.NichtAusBayern,
	);

	test.each<{
		name: string;
		typ: t.NotfalleinsatzTyp;
		kostenträger: PromptAnswersMap;
		einsatzart: Einsatzart;
		tarif: Tarif;
		target: Kostenträger;
	}>([
		{
			name: "Verkehrsunfall = EA 20",
			typ: t.NotfalleinsatzTyp.Verkehrsunfall,
			kostenträger: GESETZLICH_VERSICHERT,
			einsatzart: Einsatzart.NF_Verkehrsunfall,
			tarif: Tarif.NF_KTR_BG,
			target: Kostenträger.KTR,
		},
		{
			name: "Internistisch = EA 25",
			typ: t.NotfalleinsatzTyp.Internistisch,
			kostenträger: GESETZLICH_VERSICHERT,
			einsatzart: Einsatzart.NF_Internistisch,
			tarif: Tarif.NF_KTR_BG,
			target: Kostenträger.KTR,
		},
		{
			name: "Verlegung = EA 21",
			typ: t.NotfalleinsatzTyp.Verlegung,
			kostenträger: {
				verlegungBegleitungKVB: false,
				verlegungInKrankenhausNiedrigerVersorungsstufe: true,
			},
			einsatzart: Einsatzart.NF_Verlegung,
			tarif: Tarif.NF_KHS,
			target: Kostenträger.KHS,
		},
		{
			name: "Verlegung mit V-RTW = EA 24",
			typ: t.NotfalleinsatzTyp.Verlegung_VRTW,
			kostenträger: { verlegungInKrankenhausNiedrigerVersorungsstufe: true },
			einsatzart: Einsatzart.NF_Verlegung_VRTW,
			tarif: Tarif.KTP_KHS,
			target: Kostenträger.KHS,
		},
		{
			name: "Neugeborenen-Holdienst = EA 92",
			typ: t.NotfalleinsatzTyp.NeugeborenenHoldienst,
			kostenträger: {
				holdienstBegleitungDurchKlinik: true,
				holdienstRegion: t.HoldienstTyp.Andere,
				verlegungInKrankenhausNiedrigerVersorungsstufe: true,
			},
			einsatzart: Einsatzart.NF_Neugeborenen_Holdienst,
			tarif: Tarif.NF_KHS,
			target: Kostenträger.KHS,
		},
	])("$name", async ({ typ, kostenträger, einsatzart, tarif, target }) => {
		const lauf = await runTest(
			{ ...nichtAusBayern, notfallSzenarioOhneNA: typ, ...kostenträger },
			verrechenbar(einsatzart, tarif, target),
		);

		expect(meldungsTexte(lauf)).toContainEqual(
			expect.stringContaining("Notarztstandort"),
		);
	});

	test("KTW = KTP-Notfall (EA 17)", async () => {
		await runTest(
			{
				...transportMitNotarzt(
					t.Fahrzeug.KTW,
					t.AblehungsgrundNotarzt.NichtAusBayern,
				),
				...KEIN_BG_FALL,
			},
			verrechenbar(Einsatzart.KTP_Notfall, Tarif.KTP_KTR_BG, Kostenträger.KTR),
		);
	});
});

// "NAW_ITW" steht derzeit nicht zur Auswahl (die Auswahl wird immer ohne die
// Option für Transporte erzeugt), die Zweige sind aber vorhanden.
describe("Notarzt von NAW oder ITW, eigenes Fahrzeug transportiert nur", () => {
	test.each(benannt(t.Fahrzeug, [t.Fahrzeug.KTW, t.Fahrzeug.RTW]))(
		"%s rechnet einen Krankentransport ab = EA 10",
		async (_name, fahrzeug) => {
			const lauf = await runTest(
				{
					...transportMitNotarzt(fahrzeug, t.AblehungsgrundNotarzt.NAW_ITW),
					herabstufungGrundKTP: t.NotfallTyp_Downgrade.SonstigerUnfall,
					...GESETZLICH_VERSICHERT,
				},
				verrechenbar(Einsatzart.KTP_zum_KH, Tarif.KTP_KTR_BG, Kostenträger.KTR),
				{ nichtAngeboteneAntwortenErlauben: true },
			);

			expect(meldungsTexte(lauf)).toContainEqual(
				expect.stringContaining("nur einen Krankentransport abrechnen"),
			);
		},
	);

	// Die folgenden Zweige sind auch mit der Antwort nicht über das Programm
	// erreichbar und werden deshalb direkt angesteuert.
	const direkt = {
		start: handleNotarztAblehnung,
		vorbereitung: (ctx: Parameters<typeof handleNotarztAblehnung>[0]) => {
			ctx.setCached("ablehnungsgrundNotarzt", t.AblehungsgrundNotarzt.NAW_ITW);
		},
	};

	test.each(benannt(t.Fahrzeug, [t.Fahrzeug.NEF, t.Fahrzeug.VEF]))(
		"%s ist kein Transportmittel",
		async (_name, fahrzeug) => {
			await runTest(
				{ welchesEingesetzteFahrzeug: fahrzeug },
				{ error: meldungen.KEIN_TRANSPORTMITTEL },
				direkt,
			);
		},
	);

	test("NAW kann nicht ohne Arzt transportieren", async () => {
		await runTest(
			{ welchesEingesetzteFahrzeug: t.Fahrzeug.NAW },
			{ error: meldungen.NAW_OHNE_ARZT },
			direkt,
		);
	});

	test("ITW rechnet einen Notfalleinsatz ab", async () => {
		const lauf = await runTest(
			{
				welchesEingesetzteFahrzeug: t.Fahrzeug.ITW,
				notfallSzenarioOhneNA: t.NotfalleinsatzTyp.Internistisch,
				wurdePatientTransportiert: true,
				...GESETZLICH_VERSICHERT,
			},
			verrechenbar(
				Einsatzart.NF_Internistisch,
				Tarif.NF_KTR_BG,
				Kostenträger.KTR,
			),
			direkt,
		);

		expect(meldungsTexte(lauf)).toContainEqual(
			expect.stringContaining(NICHT_ABRECHNUNGSFÄHIG),
		);
	});
});

test("Ohne Ablehnungsgrund darf die Ablehnung nicht aufgerufen werden", async () => {
	await runTestAbbruch({}, "Unreachable!", {
		start: handleNotarztAblehnung,
		vorbereitung: (ctx) => {
			ctx.setCached(
				"ablehnungsgrundNotarzt",
				t.AblehungsgrundNotarzt.KeinGrund,
			);
		},
	});
});
