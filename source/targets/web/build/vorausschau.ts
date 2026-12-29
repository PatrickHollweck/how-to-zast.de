/**
 * Berechnet beim Build, welche Ergebnisse von jeder Stelle des
 * Entscheidungsbaums aus noch möglich sind. Am Anfang des Baums wären das im
 * Browser zehntausende Durchläufe; nah am Ende rechnet er selbst.
 */
import { beantworteteFragen } from "../ablauf.js";
import {
	alleWege,
	ergebnisWerte,
	Sammler,
	wegSchlüssel,
} from "../vorausschau.js";

import type { Plugin } from "vite";
import type { Vorausschau } from "../vorausschau.js";

const MODUL = "virtual:vorausschau";
const AUFGELÖST = `\0${MODUL}`;

/** Stellen mit höchstens so vielen Wegen rechnet der Browser selbst aus. */
const WEGE_IM_BROWSER = 60;

export async function erstelleVorausschau(): Promise<
	Record<string, Vorausschau>
> {
	const stellen = new Map<string, Sammler>();

	await alleWege({}, (ende) => {
		const werte = ergebnisWerte(ende);
		const weg = wegSchlüssel(ende).split(".");
		const fragen = beantworteteFragen(ende).length;

		for (let länge = 0; länge <= fragen; länge++) {
			const schlüssel = weg.slice(0, länge).join(".");
			const sammler = stellen.get(schlüssel) ?? new Sammler();

			sammler.ergänze(werte, fragen - länge);
			stellen.set(schlüssel, sammler);
		}
	});

	return Object.fromEntries(
		[...stellen]
			.map(([schlüssel, sammler]) => [schlüssel, sammler.ergebnis()] as const)
			.filter(([, { wege }]) => wege > WEGE_IM_BROWSER),
	);
}

export function vorausschauPlugin(): Plugin {
	return {
		name: "vorausschau",
		resolveId: (id) => (id === MODUL ? AUFGELÖST : undefined),
		load: async (id) => {
			if (id !== AUFGELÖST) {
				return;
			}

			// Viele Stellen teilen sich dieselben Werte: je Kombination einmal ablegen
			const felder: string[] = [];
			const tabelle: Record<string, number[]> = {};

			for (const [schlüssel, stelle] of Object.entries(
				await erstelleVorausschau(),
			)) {
				const text = JSON.stringify(stelle.felder);

				if (!felder.includes(text)) {
					felder.push(text);
				}

				tabelle[schlüssel] = [
					felder.indexOf(text),
					stelle.min,
					stelle.max,
					stelle.wege,
				];
			}

			return `const felder = [${felder.join(",")}];
const tabelle = ${JSON.stringify(tabelle)};
export function gespeicherteVorausschau(schlüssel) {
	const stelle = tabelle[schlüssel];
	return stelle && { felder: felder[stelle[0]], min: stelle[1], max: stelle[2], wege: stelle[3] };
}`;
		},
	};
}
