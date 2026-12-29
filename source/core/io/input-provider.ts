import type { PromptContext } from "../context.js";

export interface SelectOptions<T> {
	title: string;
	description?: string;
	choices: { name: string; value: T; description?: string }[];
}

export abstract class InputProvider {
	protected ctx!: PromptContext;

	public setContext(ctx: PromptContext) {
		this.ctx = ctx;
	}

	/** Nennt vor jeder Frage den Namen ihrer Methode in `Prompts`. */
	public setCurrentQuestion(_name: string) {
		// Nur nötig, wenn Antworten einer Frage zugeordnet werden
	}

	public abstract select<T>(options: SelectOptions<T>): Promise<T>;

	public async selectBool(
		title: string,
		description?: string,
		yesOptionName = "Ja",
		noOptionName = "Nein",
	): Promise<boolean> {
		const args = {
			title,
			choices: [
				{ name: yesOptionName, value: true },
				{ name: noOptionName, value: false },
			],
		} as SelectOptions<boolean>;

		if (description != null) {
			args.description = description;
		}

		return this.select(args);
	}
}
