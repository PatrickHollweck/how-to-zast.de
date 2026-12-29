import { texteHtml } from "virtual:texte-html";

import { absatzHtml } from "./html-text.js";
import { Transportart } from "../../logic/einsatzarten.js";
import { MessageType, OutputProvider } from "../output-provider.js";
import { InputProvider, type SelectOptions } from "../input-provider.js";

import type { ProgramResultNonError } from "../../logic/types.js";
import { KvTräger } from "../../prompts/types.js";

// Aus Bootstrap Icons, Copyright 2019-2024 The Bootstrap Authors, MIT:
// https://github.com/twbs/icons/blob/main/LICENSE
const ICONS = {
	info: "M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m.93-9.412-1 4.705c-.07.34.029.533.304.533.194 0 .487-.07.686-.246l-.088.416c-.287.346-.92.598-1.465.598-.703 0-1.002-.422-.808-1.319l.738-3.468c.064-.293.006-.399-.287-.47l-.451-.081.082-.381 2.29-.287zM8 5.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2",
	warnung:
		"M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5m.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2",
	erfolg:
		"M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0m-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z",
	fehler:
		"M11.251.068a.5.5 0 0 1 .227.58L9.677 6.5H13a.5.5 0 0 1 .364.843l-8 8.5a.5.5 0 0 1-.842-.49L6.323 9.5H3a.5.5 0 0 1-.364-.843l8-8.5a.5.5 0 0 1 .615-.09z",
};

export class HtmlOutputProvider extends OutputProvider {
	public override result(result: ProgramResultNonError): Promise<void> {
		const angabe = (wert: string | number) =>
			`<strong>${wert.toString()}</strong>`;
		const abrechnung =
			result.transportType === Transportart.Verrechenbar ? result : null;
		const keine = "<em>keine Angabe</em>";

		const display$ = document.createElement("div");
		display$.classList.add("fs-5", "md2html");

		display$.innerHTML = `
			<ul>
				<li>KV-Nummer: ${this.ctx.kvType === KvTräger.HauptKv ? "Haupt-KV" : angabe("Sonderfahrdienst-KV")}</li>
				<li>Transportart: ${angabe(result.transportType)}</li>
				<li>Einsatzart: ${abrechnung ? angabe(abrechnung.callType) : keine}</li>
				<li>Tarif: ${abrechnung ? angabe(abrechnung.billing.tariff) : keine}</li>
				<li>Kostenträgertyp: ${abrechnung ? angabe(abrechnung.billing.target) : keine}</li>
			</ul>`;

		createCard("Einsatzabrechnung", [display$], {
			description:
				"Angaben ohne Gewähr. Um eine neue Abfrage zu starten, einfach die Seite neu laden.",
			cardClasses: ["text-bg-primary"],
		});

		appendResultButtons();

		return Promise.resolve();
	}

	protected override message(
		type: MessageType,
		messages: string[],
	): Promise<void> {
		const container$ = document.createElement("div");
		const textId = neueId();

		// Kein role="alert": Der Hinweis bekommt den Fokus und würde sonst doppelt vorgelesen.
		container$.setAttribute("role", "group");
		container$.setAttribute("aria-labelledby", textId);
		container$.tabIndex = -1;

		container$.classList.add(
			"alert",
			"d-flex",
			"align-items-center",
			"row",
			"mt-4",
			"mb-2",
			"border-2",
			"shadow",
			"fs-5",
		);

		let icon: string;
		let bezeichnung = "Hinweis";
		switch (type) {
			case MessageType.Info:
				icon = ICONS.info;
				container$.classList.add("alert-primary");
				break;
			case MessageType.Warning:
				icon = ICONS.warnung;
				bezeichnung = "Warnung";
				container$.classList.add("alert-warning");
				break;
			case MessageType.Alert:
				icon = ICONS.warnung;
				bezeichnung = "Warnung";
				container$.classList.add(
					"alert-warning",
					"border",
					"border-danger",
					"border-2",
				);
				break;
			case MessageType.Success:
				icon = ICONS.erfolg;
				container$.classList.add("alert-success");
				break;
			case MessageType.Error:
				icon = ICONS.fehler;
				bezeichnung = "Fehler";
				container$.classList.add("alert-danger");
				break;
		}

		const text = messages.join(" ");
		const vorsatz = /^\W*Fehler/.test(text)
			? ""
			: `<span class="nur-vorlesen">${bezeichnung}:</span>`;

		container$.innerHTML = `
      <div class="d-flex mb-2">
        ${iconHtml(icon, "me-3")}
        <div id="${textId}">
          ${vorsatz}
          ${textZuHtml(text)}
        </div>
      </div>`;

		const divider$ = document.createElement("hr");
		container$.appendChild(divider$);

		const confirmButton$ = document.createElement("button");
		confirmButton$.classList.add("btn", "btn-primary");
		confirmButton$.textContent = "Bestätigen";

		container$.appendChild(confirmButton$);

		appendToRoot(container$);

		scrollToTargetAdjusted(container$);
		container$.focus({ preventScroll: true });

		if (type === MessageType.Error) {
			appendResultButtons();
		}

		return new Promise((resolve) => {
			confirmButton$.addEventListener("click", () => {
				divider$.remove();
				confirmButton$.remove();
				// Der fokussierte Button ist weg. Folgt noch eine Frage, übernimmt sie den Fokus.
				container$.focus({ preventScroll: true });
				resolve();
			});
		});
	}
}

export class HtmlInputProivder extends InputProvider {
	override select<T>(options: SelectOptions<T>): Promise<T> {
		const buttons: { option: T; button: HTMLButtonElement }[] = [];
		const elements: HTMLElement[] = [];

		for (const option of options.choices) {
			const button$ = document.createElement("button");
			button$.innerHTML = textZuHtml(option.name);

			button$.classList.add(
				"btn",
				"btn-primary",
				"col",
				"py-2",
				"px-4",
				"fs-6",
				"rounded-top",
				options.choices.length > 2 ? "text-start" : "text-center",
			);

			buttons.push({
				button: button$,
				option: option.value,
			});

			const container$ = document.createElement("div");
			container$.classList.add("mx-2", "my-2", "flex-grow-1");
			container$.append(button$);

			if (option.description?.trim() != null) {
				container$.classList.add(
					"d-flex",
					"flex-column",
					"bg-primary-subtle",
					"rounded-bottom",
				);

				const description$ = document.createElement("span");
				description$.innerHTML = textZuHtml(option.description);
				description$.id = neueId();

				description$.classList.add(
					"option-description",
					"border",
					"border-top-0",
					"border-primary-subtle",
					"border-3",
					"md2html",
					"p-2",
					"d-none",
				);

				container$.append(description$);
			} else {
				container$.classList.add("d-flex");
			}

			elements.push(container$);
		}

		const explainButton$ = document.createElement("button");
		explainButton$.innerHTML = "<b>?</b>";
		explainButton$.setAttribute("aria-label", "Erklärungen zu den Antworten");
		explainButton$.setAttribute("aria-expanded", "false");
		explainButton$.classList.add(
			"btn",
			"btn-sm",
			"btn-dark",
			"btn-hilfe",
			"flex-shrink-0",
		);

		let descriptionShown = false;
		explainButton$.addEventListener("click", () => {
			for (const { button: button$ } of buttons) {
				const description$ = button$.parentElement?.querySelector(
					".option-description",
				);

				description$?.classList.toggle("d-none");

				if (description$ != null && !descriptionShown) {
					button$.setAttribute("aria-describedby", description$.id);
				} else {
					button$.removeAttribute("aria-describedby");
				}

				button$.parentElement?.classList.toggle("rounded-bottom");

				if (descriptionShown) {
					button$.style.removeProperty("--btn-radius");
				} else {
					button$.style.setProperty("--btn-radius", "0");
				}
			}

			descriptionShown = !descriptionShown;
			explainButton$.setAttribute("aria-expanded", String(descriptionShown));
		});

		const card$ = createCard(options.title, elements, {
			description: options.description ?? null,
			cardClasses: ["border-primary"],
			extraHeaderElements: options.choices.some(
				(option) => option.description != null,
			)
				? [explainButton$]
				: null,
		});

		return new Promise((resolve) => {
			for (const { button: button$, option } of buttons) {
				button$.addEventListener("click", () => {
					for (const { button: innerButton } of buttons) {
						innerButton.classList.add("btn-secondary");
						innerButton.disabled = true;
					}

					card$.classList.remove("border-primary");
					button$.classList.add("btn-success", "btn-gewählt");
					button$.insertAdjacentHTML(
						"afterbegin",
						`${iconHtml(ICONS.erfolg)}<span class="nur-vorlesen">Gewählt:</span>`,
					);

					resolve(option);
				});
			}
		});
	}
}

function appendToRoot(element: HTMLElement) {
	const renderArea = document.getElementById("render-area");

	if (renderArea == null) {
		throw new Error("Could not find #render-area");
	}

	renderArea.insertAdjacentElement("beforeend", element);
}

function appendResultButtons() {
	const container$ = document.createElement("div");
	container$.classList.add("row", "mt-4", "d-flex", "gap-2", "flex-row");

	const resetButton$ = document.createElement("button");
	resetButton$.classList.add("btn", "btn-secondary", "w-auto");
	resetButton$.innerText = "Abfrage zurücksetzen";
	resetButton$.addEventListener("click", () => {
		window.location.reload();
	});

	const reportButton$ = document.createElement("button");
	reportButton$.classList.add("btn", "btn-secondary", "w-auto");
	reportButton$.innerText = "Fehler melden";
	reportButton$.addEventListener("click", () =>
		window.open("mailto:info@patrickhollweck.de"),
	);

	container$.append(resetButton$);
	container$.append(reportButton$);

	appendToRoot(container$);
}

function createCard(
	title: string,
	content: HTMLElement[],
	options?: {
		description?: string | null;
		cardClasses?: string[];
		extraHeaderElements?: HTMLElement[] | null;
		extraFooterElements?: HTMLElement[] | null;
	},
) {
	const container$ = document.createElement("div");
	container$.classList.add(
		"card",
		"row",
		"mt-4",
		"mb-2",
		"border-2",
		"shadow",
		...(options?.cardClasses ?? []),
	);

	const titleDisplay$ = document.createElement("div");
	titleDisplay$.classList.add(
		"card-header",
		"fs-5",
		"d-flex",
		"px-4",
		"justify-content-between",
		"align-items-center",
	);

	const title$ = document.createElement("h2");
	title$.id = neueId();
	title$.tabIndex = -1;
	title$.innerHTML = textZuHtml(title);
	titleDisplay$.appendChild(title$);

	container$.setAttribute("role", "group");
	container$.setAttribute("aria-labelledby", title$.id);

	for (const extraElement of options?.extraHeaderElements ?? []) {
		titleDisplay$.appendChild(extraElement);
	}

	container$.appendChild(titleDisplay$);

	const bodyContainer$ = document.createElement("div");
	bodyContainer$.classList.add("card-body", "d-flex");

	// Spalten dürfen nicht umbrechen, sonst werden sie so breit wie ihr längster Text.
	if (content.length >= 4) {
		bodyContainer$.classList.add("flex-column");
	} else {
		bodyContainer$.classList.add("flex-row", "flex-wrap");
	}

	for (const element of content) {
		bodyContainer$.append(element);
	}

	container$.append(bodyContainer$);

	if (
		options?.description != null ||
		(options?.extraFooterElements?.length ?? 0) > 0
	) {
		const descriptionContainer$ = document.createElement("div");

		descriptionContainer$.classList.add("card-footer", "md2html");

		if (options?.description) {
			descriptionContainer$.innerHTML = textZuHtml(options.description);
			descriptionContainer$.id = neueId();
			container$.setAttribute("aria-describedby", descriptionContainer$.id);
		}

		if (options?.extraFooterElements) {
			for (const element of options.extraFooterElements) {
				descriptionContainer$.appendChild(element);
			}
		}

		container$.appendChild(descriptionContainer$);
	}

	// Die erste Frage steht schon beim Laden da, der Fokus bleibt dann am Seitenanfang.
	const istErsteKarte = isFirstScroll;

	appendToRoot(container$);
	scrollToTargetAdjusted(container$);

	if (!istErsteKarte) {
		title$.focus({ preventScroll: true });
	}

	return container$;
}

let letzteId = 0;
function neueId() {
	letzteId += 1;
	return `element-${letzteId.toString()}`;
}

function iconHtml(pfad: string, klasse = "") {
	return `<svg class="icon flex-shrink-0 ${klasse}" viewBox="0 0 16 16" aria-hidden="true"><path d="${pfad}"/></svg>`;
}

let isFirstScroll = true;
function scrollToTargetAdjusted(element: HTMLElement, offset = 100) {
	if (isFirstScroll) {
		isFirstScroll = false;
		return;
	}

	const elementPosition = element.getBoundingClientRect().top;
	const offsetPosition = elementPosition + window.pageYOffset - offset;

	// Ob sanft gescrollt wird, regelt styles.css (prefers-reduced-motion).
	window.scrollTo({ top: offsetPosition <= 0 ? 0 : offsetPosition });
}

function textZuHtml(text: string) {
	return `<div class="md2html">${texteHtml[text] ?? absatzHtml(text)}</div>`;
}
