import { beantworteteFragen, spiele } from "./ablauf.js";

import type { Antworten, Frage, Stand } from "./ablauf.js";

/** Ein möglicher Wert im Ergebnis; `null` heißt „keine Angabe“ */
export type Wert = string | number | null;

export const FELDER = [
	"Transportart",
	"Einsatzart",
	"Tarif",
	"Kostenträger",
] as const;

/** Was von einer Stelle im Entscheidungsbaum aus noch möglich ist */
export interface Vorausschau {
	/** Mögliche Werte in der Reihenfolge von `FELDER` */
	felder: Wert[][];
	/** Kürzester und längster Weg bis zum Ergebnis in Fragen */
	min: number;
	max: number;
	wege: number;
}

/** Wert je Feld aus einem fertigen Durchlauf, in der Reihenfolge von `FELDER` */
export function ergebnisWerte({ ergebnis }: Stand): Wert[] {
	if (ergebnis == null || "error" in ergebnis) {
		return FELDER.map(() => null);
	}

	if (!("billing" in ergebnis)) {
		return [ergebnis.transportType, null, null, null];
	}

	return [
		ergebnis.transportType,
		ergebnis.callType,
		ergebnis.billing.tariff,
		kostenträger(ergebnis.billing.target).kürzel,
	];
}

/** Zerlegt `"KTR # Krankenkasse des Patienten"` */
export function kostenträger(wert: string) {
	const [kürzel = wert, name = ""] = wert.split(" # ");

	return { kürzel, name };
}

/** Antworten mit demselben Wert führen zum selben Weg und zählen einmal. */
function stelleDesWerts({ optionen }: Frage, stelle: number) {
	const wert = optionen.choices[stelle]?.value;

	return optionen.choices.findIndex((choice) => choice.value === wert);
}

/** Schlüssel der Stelle im Entscheidungsbaum, an der ein Durchlauf steht */
export function wegSchlüssel(stand: Stand) {
	return beantworteteFragen(stand)
		.map((frage) => stelleDesWerts(frage, frage.wahl))
		.join(".");
}

/** Geht alle Wege durch, die mit diesen Antworten beginnen. */
export async function alleWege(
	antworten: Antworten,
	beiEnde: (stand: Stand) => void,
) {
	const offen = [antworten];

	for (let weg = offen.pop(); weg != null; weg = offen.pop()) {
		const stand = await spiele(weg, () => true);
		const frage = stand.schritte.at(-1);

		if (stand.ergebnis != null || frage?.art !== "frage") {
			beiEnde(stand);
			continue;
		}

		for (const stelle of frage.optionen.choices.keys()) {
			if (stelleDesWerts(frage, stelle) === stelle) {
				offen.push({ ...weg, [frage.name]: stelle });
			}
		}
	}
}

/** Sammelt die Enden aller Wege zu einer Vorausschau. */
export class Sammler {
	private felder = FELDER.map(() => new Set<Wert>());
	private min = Infinity;
	private max = 0;
	private wege = 0;

	public ergänze(werte: Wert[], fragen: number) {
		this.wege += 1;
		this.min = Math.min(this.min, fragen);
		this.max = Math.max(this.max, fragen);

		for (const [index, feld] of this.felder.entries()) {
			feld.add(werte[index] ?? null);
		}
	}

	public ergebnis(): Vorausschau {
		return {
			felder: this.felder.map((feld) => [...feld].sort(vergleiche)),
			min: this.min,
			max: this.max,
			wege: this.wege,
		};
	}
}

/** Zahlen und Kürzel aufsteigend, „keine Angabe“ zuletzt */
function vergleiche(a: Wert, b: Wert) {
	if (a == null || b == null) {
		return Number(a == null) - Number(b == null);
	}

	return a < b ? -1 : 1;
}

export async function berechneVorausschau(stand: Stand): Promise<Vorausschau> {
	const beantwortet = beantworteteFragen(stand);
	const sammler = new Sammler();

	await alleWege(
		Object.fromEntries(beantwortet.map(({ name, wahl }) => [name, wahl])),
		(ende) => {
			sammler.ergänze(
				ergebnisWerte(ende),
				beantworteteFragen(ende).length - beantwortet.length,
			);
		},
	);

	return sammler.ergebnis();
}
