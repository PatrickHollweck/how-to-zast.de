import * as t from "../source/core/prompts/types.js";

import { Kostenträger, Tarif } from "../source/core/logic/billing/types.js";
import { Einsatzart } from "../source/core/logic/einsatzarten.js";

import {
	BG_FALL,
	benannt,
	erwarteMeldung,
	GESETZLICH_VERSICHERT,
	KEIN_BG_FALL,
	runTest,
	runTestAbbruch,
	SELBSTZAHLER,
	transport,
	verrechenbar,
	type PromptAnswersMap,
} from "./util.js";

// RTW-Notfall: RD 1, Transport, kein Notarzt, als Notfall wahrgenommen
const rtwNotfall = {
	...transport(t.Stichwort.RD_1, t.Fahrzeug.RTW),
	warNotarztBeteiligt: false,
	wahrnehmungAlsNotfall: true,
} satisfies PromptAnswersMap;

interface AbrechnungsFall {
	name: string;
	antworten: PromptAnswersMap;
	tarif: Tarif;
	target: Kostenträger;
}

// Kostenträger bei Krankenkasse oder Selbstzahler
function ktrOderSz(ktr: Tarif, sz: Tarif): AbrechnungsFall[] {
	return [
		{
			name: "Krankenkasse",
			antworten: GESETZLICH_VERSICHERT,
			tarif: ktr,
			target: Kostenträger.KTR,
		},
		{
			name: "Selbstzahler",
			antworten: { istPrivateOderUnbekannteKrankenkasse: true },
			tarif: sz,
			target: Kostenträger.SZ,
		},
	];
}

// Kostenträger bei Krankenhaus, BG, Krankenkasse oder Selbstzahler
function khsKtrBgSz(ktrBg: Tarif, sz: Tarif, khs: Tarif): AbrechnungsFall[] {
	const keinKrankenhaus = {
		verlegungInKrankenhausNiedrigerVersorungsstufe: false,
	};

	return [
		{
			name: "Krankenhaus",
			antworten: { verlegungInKrankenhausNiedrigerVersorungsstufe: true },
			tarif: khs,
			target: Kostenträger.KHS,
		},
		{
			name: "BG",
			antworten: { ...keinKrankenhaus, ...BG_FALL },
			tarif: ktrBg,
			target: Kostenträger.BG,
		},
		{
			name: "Krankenkasse",
			antworten: { ...keinKrankenhaus, ...KEIN_BG_FALL },
			tarif: ktrBg,
			target: Kostenträger.KTR,
		},
		{
			name: "Selbstzahler",
			antworten: { ...keinKrankenhaus, ...SELBSTZAHLER },
			tarif: sz,
			target: Kostenträger.SZ,
		},
	];
}

describe.each<{
	name: string;
	typ: t.NotfalleinsatzTyp;
	einsatzart: Einsatzart;
}>([
	{
		name: "Verkehrsunfall = EA 20",
		typ: t.NotfalleinsatzTyp.Verkehrsunfall,
		einsatzart: Einsatzart.NF_Verkehrsunfall,
	},
	{
		name: "Internistisch = EA 25",
		typ: t.NotfalleinsatzTyp.Internistisch,
		einsatzart: Einsatzart.NF_Internistisch,
	},
	{
		name: "Sonstiger Unfall = EA 26",
		typ: t.NotfalleinsatzTyp.SonstigerUnfall,
		einsatzart: Einsatzart.NF_Sonstiger_Unfall,
	},
])("$name", ({ typ, einsatzart }) => {
	test.each(ktrOderSz(Tarif.NF_KTR_BG, Tarif.NF_SZ))(
		"$name",
		async ({ antworten, tarif, target }) => {
			await runTest(
				{ ...rtwNotfall, notfallSzenarioOhneNA: typ, ...antworten },
				verrechenbar(einsatzart, tarif, target),
			);
		},
	);
});

describe.each<{
	name: string;
	typ: t.NotfalleinsatzTyp;
	einsatzart: Einsatzart;
	kvb?: boolean;
}>([
	{
		name: "Verlegung = EA 21",
		typ: t.NotfalleinsatzTyp.Verlegung,
		einsatzart: Einsatzart.NF_Verlegung,
		kvb: false,
	},
	{
		name: "Verlegung mit V-RTW = EA 24",
		typ: t.NotfalleinsatzTyp.Verlegung_VRTW,
		einsatzart: Einsatzart.NF_Verlegung_VRTW,
	},
])("$name", ({ typ, einsatzart, kvb }) => {
	test.each(khsKtrBgSz(Tarif.NF_KTR_BG, Tarif.NF_SZ, Tarif.NF_KHS))(
		"$name",
		async ({ antworten, tarif, target }) => {
			await runTest(
				{
					...rtwNotfall,
					notfallSzenarioOhneNA: typ,
					...(kvb === undefined ? {} : { verlegungBegleitungKVB: kvb }),
					...antworten,
				},
				verrechenbar(einsatzart, tarif, target),
			);
		},
	);
});

describe("Verlegung mit KVB-Verlegungsarzt = EA 97", () => {
	test.each(
		khsKtrBgSz(
			Tarif.NF_VERLEGUNG_KVB_KTR_BG,
			Tarif.NF_VERLEGUNG_KVB_SZ,
			Tarif.NF_VERLEGUNG_KVB_KHS,
		),
	)("$name", async ({ antworten, tarif, target }) => {
		await runTest(
			{
				...rtwNotfall,
				notfallSzenarioOhneNA: t.NotfalleinsatzTyp.Verlegung,
				verlegungBegleitungKVB: true,
				...antworten,
			},
			verrechenbar(Einsatzart.NF_Verlegung_KVB, tarif, target),
		);
	});
});

describe.each<{
	name: string;
	typ: t.NotfalleinsatzTyp;
	einsatzart: Einsatzart;
}>([
	{
		name: "Arbeits- oder Wegeunfall = EA 22",
		typ: t.NotfalleinsatzTyp.ArbeitsOderWegeUnfall,
		einsatzart: Einsatzart.NF_Arbeitsunfall,
	},
	{
		name: "Schulunfall = EA 23",
		typ: t.NotfalleinsatzTyp.Schulunfall,
		einsatzart: Einsatzart.NF_Schulunfall,
	},
])("$name", ({ typ, einsatzart }) => {
	const unfall = {
		...rtwNotfall,
		notfallSzenarioOhneNA: typ,
	} satisfies PromptAnswersMap;

	test("BG bekannt", async () => {
		const lauf = await runTest(
			{ ...unfall, ...BG_FALL },
			verrechenbar(einsatzart, Tarif.NF_KTR_BG, Kostenträger.BG),
		);

		await erwarteMeldung(lauf, "hinweisEintragungAbrechnungsdatenBG");
	});

	test("BG unbekannt, Selbstzahler", async () => {
		const lauf = await runTest(
			{
				...unfall,
				istUrsacheBG: true,
				istBerufsgenossenschaftBekannt: false,
				istPrivateOderUnbekannteKrankenkasse: true,
			},
			verrechenbar(einsatzart, Tarif.NF_SZ, Kostenträger.SZ),
		);

		await erwarteMeldung(lauf, "hinweiseUnbekannterKTR");
	});

	test("Keine BG, Selbstzahler", async () => {
		await runTest(
			{ ...unfall, ...SELBSTZAHLER },
			verrechenbar(einsatzart, Tarif.NF_SZ, Kostenträger.SZ),
		);
	});

	test("Keine BG, Krankenkasse = Abbruch", async () => {
		const lauf = await runTestAbbruch(
			{ ...unfall, ...KEIN_BG_FALL },
			"Abrechnung nicht möglich!",
		);

		await erwarteMeldung(lauf, "keinKostenträgerFehlermeldung");
	});
});

describe("Sonstiger Notfall = EA 29, ohne BG", () => {
	const sonstigerNotfall = {
		...rtwNotfall,
		notfallSzenarioOhneNA: t.NotfalleinsatzTyp.SonstigerNofall,
	} satisfies PromptAnswersMap;

	test("Krankenhaus", async () => {
		await runTest(
			{
				...sonstigerNotfall,
				verlegungInKrankenhausNiedrigerVersorungsstufe: true,
			},
			verrechenbar(
				Einsatzart.NF_Sonstiger_Nofall,
				Tarif.NF_KHS,
				Kostenträger.KHS,
			),
		);
	});

	test.each(ktrOderSz(Tarif.NF_KTR_BG, Tarif.NF_SZ))(
		"$name",
		async ({ antworten, tarif, target }) => {
			await runTest(
				{
					...sonstigerNotfall,
					verlegungInKrankenhausNiedrigerVersorungsstufe: false,
					...antworten,
				},
				verrechenbar(Einsatzart.NF_Sonstiger_Nofall, tarif, target),
			);
		},
	);
});

describe("Neugeborenen-Holdienst", () => {
	const holdienst = {
		...rtwNotfall,
		notfallSzenarioOhneNA: t.NotfalleinsatzTyp.NeugeborenenHoldienst,
	} satisfies PromptAnswersMap;

	const mitBegleitung = {
		...holdienst,
		holdienstBegleitungDurchKlinik: true,
	} satisfies PromptAnswersMap;

	test.each<{ name: string; region: t.HoldienstTyp; tarif: Tarif }>([
		{
			name: "Andere Region",
			region: t.HoldienstTyp.Andere,
			tarif: Tarif.NF_KTR_BG,
		},
		{
			name: "Landshut",
			region: t.HoldienstTyp.Landshut,
			tarif: Tarif.NF_NEUGEBORENEN_LANDSHUT,
		},
		{
			name: "Augsburg",
			region: t.HoldienstTyp.Augsburg,
			tarif: Tarif.NF_NEUGEBORENEN_AUGSBURG,
		},
	])("$name, Krankenkasse = EA 92", async ({ region, tarif }) => {
		await runTest(
			{
				...mitBegleitung,
				holdienstRegion: region,
				verlegungInKrankenhausNiedrigerVersorungsstufe: false,
				...GESETZLICH_VERSICHERT,
			},
			verrechenbar(
				Einsatzart.NF_Neugeborenen_Holdienst,
				tarif,
				Kostenträger.KTR,
			),
		);
	});

	test.each<{ name: string; region: t.HoldienstTyp; tarif: Tarif }>([
		{
			name: "Andere Region",
			region: t.HoldienstTyp.Andere,
			tarif: Tarif.NF_KHS,
		},
		{
			name: "Landshut",
			region: t.HoldienstTyp.Landshut,
			tarif: Tarif.NF_NEUGEBORENEN_LANDSHUT,
		},
		{
			name: "Augsburg",
			region: t.HoldienstTyp.Augsburg,
			tarif: Tarif.NF_NEUGEBORENEN_AUGSBURG,
		},
	])("$name, Krankenhaus = EA 92", async ({ region, tarif }) => {
		await runTest(
			{
				...mitBegleitung,
				holdienstRegion: region,
				verlegungInKrankenhausNiedrigerVersorungsstufe: true,
			},
			verrechenbar(
				Einsatzart.NF_Neugeborenen_Holdienst,
				tarif,
				Kostenträger.KHS,
			),
		);
	});

	test("Andere Region, Selbstzahler", async () => {
		await runTest(
			{
				...mitBegleitung,
				holdienstRegion: t.HoldienstTyp.Andere,
				verlegungInKrankenhausNiedrigerVersorungsstufe: false,
				istPrivateOderUnbekannteKrankenkasse: true,
			},
			verrechenbar(
				Einsatzart.NF_Neugeborenen_Holdienst,
				Tarif.NF_SZ,
				Kostenträger.SZ,
			),
		);
	});

	test("Ohne Begleitung durch die Klinik, als Notfall = Verlegung (EA 21)", async () => {
		await runTest(
			{
				...holdienst,
				holdienstBegleitungDurchKlinik: false,
				verlegungBegleitungKVB: false,
				verlegungInKrankenhausNiedrigerVersorungsstufe: false,
				...KEIN_BG_FALL,
			},
			verrechenbar(Einsatzart.NF_Verlegung, Tarif.NF_KTR_BG, Kostenträger.KTR),
		);
	});

	// Nur erreichbar, wenn die Wahrnehmung als Notfall noch nicht feststeht,
	// z. B. nach einem nicht abrechnungsfähigen Notarzt
	describe("Ohne Begleitung, Notarzt nicht abrechnungsfähig", () => {
		const ohneBegleitung = {
			...transport(t.Stichwort.RD_2, t.Fahrzeug.RTW),
			warNotarztBeteiligt: true,
			ablehnungsgrundNotarzt_Auswahl: t.AblehungsgrundNotarzt.KeineLeistung,
			notfallSzenarioOhneNA: t.NotfalleinsatzTyp.NeugeborenenHoldienst,
			holdienstBegleitungDurchKlinik: false,
		} satisfies PromptAnswersMap;

		test("als Notfall = Verlegung (EA 97 mit KVB)", async () => {
			await runTest(
				{
					...ohneBegleitung,
					wahrnehmungAlsNotfall: true,
					verlegungBegleitungKVB: true,
					verlegungInKrankenhausNiedrigerVersorungsstufe: true,
				},
				verrechenbar(
					Einsatzart.NF_Verlegung_KVB,
					Tarif.NF_VERLEGUNG_KVB_KHS,
					Kostenträger.KHS,
				),
			);
		});

		test("nicht als Notfall = Herabstufung auf KTP-Verlegung (EA 11)", async () => {
			const lauf = await runTest(
				{
					...ohneBegleitung,
					wahrnehmungAlsNotfall: false,
					verlegungInKrankenhausNiedrigerVersorungsstufe: false,
					...GESETZLICH_VERSICHERT,
				},
				verrechenbar(
					Einsatzart.KTP_Verlegung,
					Tarif.KTP_KTR_BG,
					Kostenträger.KTR,
				),
			);

			await erwarteMeldung(lauf, "disponierterNotfallNichtSoWahrgenommen");
		});
	});
});

test.each(benannt(t.Stichwort, [t.Stichwort.RD_KTP, t.Stichwort.RD_1]))(
	"RTW, %s, als Notfall wahrgenommen = Notfalleinsatz",
	async (_name, stichwort) => {
		await runTest(
			{
				...rtwNotfall,
				dispositionsStichwort: stichwort,
				notfallSzenarioOhneNA: t.NotfalleinsatzTyp.Internistisch,
				...GESETZLICH_VERSICHERT,
			},
			verrechenbar(
				Einsatzart.NF_Internistisch,
				Tarif.NF_KTR_BG,
				Kostenträger.KTR,
			),
		);
	},
);
