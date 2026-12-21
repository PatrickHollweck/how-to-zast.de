import type { Prompts } from "../../prompts/prompts.js";
import type { ProgramResultNonError } from "../../logic/types.js";

import { MessageType, OutputProvider } from "../output-provider.js";
import { InputProvider, type SelectOptions } from "../input-provider.js";

import {
	EMPTY_PROMISE_FUNCTION,
	type PickAssignableKeys,
} from "../../util/types.js";

type PromptKeys = PickAssignableKeys<Prompts, () => unknown>;

export type PromptAnswersMap = Partial<{
	[Key in PromptKeys]: Awaited<ReturnType<Prompts[Key]>>;
}>;

export interface TestMeldung {
	type: MessageType;
	text: string;
}

export class TestOutputProvider extends OutputProvider {
	private isSilentMode: boolean;
	private meldungen: TestMeldung[] = [];

	constructor(isSilentMode = true) {
		super();

		this.isSilentMode = isSilentMode;
	}

	protected override message(
		type: MessageType,
		messages: string[],
	): Promise<void> {
		this.meldungen.push({ type, text: messages.join(" ") });

		if (!this.isSilentMode) {
			console.log(type, ...messages);
		}

		return new Promise(EMPTY_PROMISE_FUNCTION);
	}

	public override async result(result: ProgramResultNonError): Promise<void> {
		await this.info(JSON.stringify(result));
	}

	public getMeldungen() {
		return this.meldungen;
	}
}

export class TestInputProvider extends InputProvider {
	private answers: PromptAnswersMap;
	private askedQuestions: PromptKeys[];

	private currentQuestionKey: PromptKeys | null = null;

	// Mit `nurAngeboteneAntworten = false` sind auch Antworten erlaubt, die
	// die Frage nicht zur Auswahl stellt (für Zweige, die die Oberfläche
	// derzeit nicht erreicht).
	constructor(
		answers: PromptAnswersMap,
		private nurAngeboteneAntworten = true,
	) {
		super();

		this.answers = answers;
		this.askedQuestions = [];
	}

	public setCurrentQuestion(key: PromptKeys) {
		this.currentQuestionKey = key;
	}

	public override select<T>(options: SelectOptions<T>): Promise<T> {
		if (this.currentQuestionKey == null) {
			throw new Error(`Die aktuelle Frage wurde nicht gesetzt!`);
		}

		this.askedQuestions.push(this.currentQuestionKey);

		const answer = this.answers[this.currentQuestionKey] as T;

		if (answer == null) {
			throw new Error(
				`Es wurde keine Antwort auf folgende die Frage mit diesem Titel bereitgestellt: "${options.title}"`,
			);
		}

		if (
			this.nurAngeboteneAntworten &&
			!options.choices.some((choice) => choice.value === answer)
		) {
			throw new Error(
				`Die Antwort "${String(answer)}" steht bei der Frage "${options.title}" nicht zur Auswahl!`,
			);
		}

		return new Promise((resolve) => {
			resolve(answer);
		});
	}

	public getAskedQuestions() {
		return this.askedQuestions;
	}
}
