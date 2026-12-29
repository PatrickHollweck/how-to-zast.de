import { PromptContext } from "../../core/context.js";
import { InputProvider } from "../../core/io/input-provider.js";
import { IOProvider } from "../../core/io/io-provider.js";
import { MessageType, OutputProvider } from "../../core/io/output-provider.js";
import { run } from "../../core/program.js";

import type { SelectOptions } from "../../core/io/input-provider.js";
import type { ProgramResult } from "../../core/logic/types.js";
import type { KvTräger } from "../../core/prompts/types.js";

export interface Frage {
	art: "frage";
	/** Name der Methode in `Prompts` */
	name: string;
	optionen: SelectOptions<unknown>;
	/** Stelle der gewählten Antwort, `null` bei der offenen Frage */
	wahl: number | null;
}

export interface Hinweis {
	art: "hinweis";
	typ: MessageType;
	text: string;
	bestätigt: boolean;
}

export type Schritt = Frage | Hinweis;

/** Stelle der gewählten Antwort je Frage */
export type Antworten = Partial<Record<string, number>>;

export interface Stand {
	schritte: Schritt[];
	/** `null`, solange eine Frage oder ein Hinweis offen ist */
	ergebnis: ProgramResult | null;
	kvTräger: KvTräger | null;
}

/**
 * Spielt die Antworten von vorn durch und hält an der ersten offenen Frage
 * oder dem ersten unbestätigten Hinweis. Die Logik kennt kein Zurück; weil sie
 * bei gleichen Antworten immer gleich abläuft, genügt ein neuer Durchlauf.
 */
export function spiele(
	antworten: Antworten,
	istBestätigt: (text: string) => boolean,
): Promise<Stand> {
	return new Promise((fertig, abbruch) => {
		const schritte: Schritt[] = [];

		const anhalten = () => {
			fertig({ schritte, ergebnis: null, kvTräger: ctx.kvType });

			// Der Durchlauf bleibt hier stehen und wird verworfen
			return new Promise<never>(() => undefined);
		};

		class Eingabe extends InputProvider {
			private name = "";

			public override setCurrentQuestion(name: string) {
				this.name = name;
			}

			public override select<T>(optionen: SelectOptions<T>): Promise<T> {
				const stelle = antworten[this.name];
				const antwort =
					stelle == null ? undefined : optionen.choices.at(stelle);
				const wahl = antwort == null ? null : (stelle ?? null);

				schritte.push({ art: "frage", name: this.name, optionen, wahl });

				return antwort == null ? anhalten() : Promise.resolve(antwort.value);
			}
		}

		class Ausgabe extends OutputProvider {
			protected override message(typ: MessageType, messages: string[]) {
				const text = messages.join(" ");

				// Den Fehler am Ende eines Durchlaufs enthält schon das Ergebnis
				if (typ === MessageType.Error && text.startsWith("Fehler: ")) {
					return Promise.resolve();
				}

				const bestätigt = istBestätigt(text);

				schritte.push({ art: "hinweis", typ, text, bestätigt });

				return bestätigt ? Promise.resolve() : anhalten();
			}

			public override result() {
				return Promise.resolve();
			}
		}

		const ctx = new PromptContext(new IOProvider(new Eingabe(), new Ausgabe()));

		run(ctx).then((ergebnis) => {
			fertig({ schritte, ergebnis, kvTräger: ctx.kvType });
		}, abbruch);
	});
}

/** Was vor einer Frage schon beantwortet und bestätigt war */
export function vorFrage({ schritte }: Stand, name: string) {
	const stelle = schritte.findIndex(
		(schritt) => schritt.art === "frage" && schritt.name === name,
	);
	const antworten: Antworten = {};
	const bestätigt: string[] = [];

	for (const schritt of schritte.slice(0, Math.max(0, stelle))) {
		if (schritt.art === "hinweis") {
			bestätigt.push(schritt.text);
		} else if (schritt.wahl != null) {
			antworten[schritt.name] = schritt.wahl;
		}
	}

	return { antworten, bestätigt };
}

export function beantworteteFragen(stand: Stand) {
	return stand.schritte.filter(
		(schritt): schritt is Frage & { wahl: number } =>
			schritt.art === "frage" && schritt.wahl != null,
	);
}
