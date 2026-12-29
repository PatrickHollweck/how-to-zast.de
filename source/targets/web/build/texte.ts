/**
 * Wandelt die Markdown-Texte des Programms beim Build in HTML um, damit der
 * Browser keinen Markdown-Parser laden muss. Läuft nur in Vite und Tests.
 */
import { marked } from "marked";

import { PromptContext } from "../../../core/context.js";
import { InputProvider } from "../../../core/io/input-provider.js";
import { IOProvider } from "../../../core/io/io-provider.js";
import { absatzHtml } from "../../../core/io/impl/html-text.js";
import { Messages } from "../../../core/io/messages.js";
import { OutputProvider } from "../../../core/io/output-provider.js";
import { Prompts } from "../../../core/prompts/prompts.js";

import type { Plugin } from "vite";
import type { SelectOptions } from "../../../core/io/input-provider.js";
import type { MessageType } from "../../../core/io/output-provider.js";

const MODUL = "virtual:texte-html";
const AUFGELÖST = `\0${MODUL}`;

export function texteEinerFrage(options: SelectOptions<unknown>): string[] {
	return [
		options.title,
		options.description,
		...options.choices.flatMap(({ name, description }) => [name, description]),
	].filter((text) => text != null);
}

class SammelEingabe extends InputProvider {
	constructor(private texte: Set<string>) {
		super();
	}

	public override select<T>(options: SelectOptions<T>): Promise<T> {
		for (const text of texteEinerFrage(options)) {
			this.texte.add(text);
		}

		const [erste] = options.choices;

		if (erste == null) {
			throw new Error(`Frage ohne Auswahl: ${options.title}`);
		}

		return Promise.resolve(erste.value);
	}
}

class SammelAusgabe extends OutputProvider {
	constructor(private texte: Set<string>) {
		super();
	}

	protected override message(_type: MessageType, messages: string[]) {
		this.texte.add(messages.join(" "));

		return Promise.resolve();
	}

	public override result() {
		return Promise.resolve();
	}
}

async function alleMethodenAufrufen(objekt: object) {
	const klasse = Object.getPrototypeOf(objekt) as object;

	for (const name of Object.getOwnPropertyNames(klasse)) {
		const methode: unknown = Reflect.get(objekt, name);

		if (name !== "constructor" && typeof methode === "function") {
			await Reflect.apply(methode, objekt, []);
		}
	}
}

/** Stellt jede Frage und gibt jeden Hinweis einmal aus. */
async function alleTexte(): Promise<Set<string>> {
	const texte = new Set<string>();
	const io = new IOProvider(new SammelEingabe(texte), new SammelAusgabe(texte));
	const messages = new Messages(io);

	await alleMethodenAufrufen(new Prompts(new PromptContext(io)));
	await alleMethodenAufrufen(messages);

	for (const wert of Object.values(messages) as unknown[]) {
		if (typeof wert === "string") {
			texte.add(wert);
			// So gibt `run` Fehlerergebnisse aus
			texte.add(`Fehler: ${wert}`);
		}
	}

	return texte;
}

/** Texte ohne Formatierung fehlen, für sie genügt `absatzHtml`. */
export async function erstelleTexteHtml(): Promise<Record<string, string>> {
	const tabelle: Record<string, string> = {};

	for (const text of await alleTexte()) {
		const html = (await marked.parse(text.trim(), { gfm: true })).trim();

		if (html !== absatzHtml(text)) {
			tabelle[text] = html;
		}
	}

	return tabelle;
}

export function textePlugin(): Plugin {
	return {
		name: "texte-html",
		resolveId: (id) => (id === MODUL ? AUFGELÖST : undefined),
		load: async (id) =>
			id === AUFGELÖST
				? `export const texteHtml = ${JSON.stringify(await erstelleTexteHtml())};`
				: undefined,
	};
}
