import { gespeicherteVorausschau } from "virtual:vorausschau";

import { spiele, vorFrage } from "./ablauf.js";
import {
	bewegeStrecke,
	bewegungErlaubt,
	gleite,
	merkeLagen,
	merkeOben,
	wachse,
} from "./bewegung.js";
import { erkläre } from "./fachbegriffe.js";
import { fehlerLink } from "./fehlermeldung.js";
import {
	bestätigterHinweisHtml,
	ergebnisHtml,
	frageHtml,
	offenerHinweisHtml,
	REST_AM_ANFANG,
	restHtml,
	softwareFehlerHtml,
	START,
	STARTFRAGE,
	stationHtml,
	STRECKENTITEL,
	vorschauHtml,
} from "./halte.js";
import { öffneKvListe } from "./kv-nummern.js";
import {
	berechneVorausschau,
	ergebnisWerte,
	wegSchlüssel,
} from "./vorausschau.js";
import { öffneWerte } from "./werte.js";
import { zähleAntwort } from "./zählung.js";

import type { Antworten, Stand } from "./ablauf.js";
import type { Vorausschau } from "./vorausschau.js";

/** Alles, was die Seite zum Zeichnen braucht. Liegt im Verlauf des Browsers. */
interface Zustand {
	/** Abstand zum Anfang, damit „Zurück“ die Seite nie verlässt */
	tiefe: number;
	antworten: Antworten;
	bestätigt: string[];
	/** Name der Frage, deren Antwort gerade geändert wird */
	ändern: string | null;
}

interface Halt {
	schlüssel: string;
	klasse: string;
	html: string;
}

const ANFANG: Zustand = {
	tiefe: 0,
	antworten: {},
	bestätigt: [],
	ändern: null,
};

/** Der Regelrettungsdienst beantwortet diese beiden Fragen mit der ersten Antwort. */
const REGELFALL: Antworten = { kvTyp: 0, vorhaltung: 0 };

/** So lange ist die gewählte Antwort zu sehen, bevor es weitergeht. */
const AUSWAHL_ZEIGEN = 140;

const PLATZ_DARÜBER = 12;

/** Fehlen nur so viele Zeilen, steht ein Text gleich ganz da. */
const ZEILEN_ZUGABE = 2;

export class Strecke {
	private zustand = ANFANG;
	/** Der gezeichnete Durchlauf, `null` vor der ersten Antwort */
	private stand: Stand | null = null;
	private lauf = 0;
	private gesperrt = false;
	/** Jeder Einsatz zählt einmal, auch wenn danach Antworten geändert werden. */
	private gezählt = false;

	private readonly strecke = hole("strecke");
	private readonly einleitung = hole("einleitung");
	private readonly zurück = hole("zurück");

	constructor(private meldeFehler: (error: unknown) => void) {}

	public async starte() {
		// Die Seite bestimmt ihre Lage selbst, auch nach „Zurück“
		history.scrollRestoration = "manual";
		history.replaceState(ANFANG, "");

		this.strecke.addEventListener("click", (event) => {
			this.beiKlick(event);
		});

		// Ein Link im verborgenen Teil eines Textes klappt ihn beim Ansteuern auf
		this.strecke.addEventListener("focusin", ({ target }) => {
			const knopf =
				target instanceof Element && target.closest(".anriss-text") != null
					? target.closest(".anriss")?.querySelector("[data-anriss]")
					: null;

			if (
				knopf instanceof HTMLElement &&
				!knopf.hidden &&
				knopf.ariaExpanded !== "true"
			) {
				klappeAnriss(knopf);
			}
		});

		// Der Weg zur Antwort unter dem Zeiger leuchtet auf dem Gleis auf
		this.strecke.addEventListener("pointerover", ({ target, pointerType }) => {
			zeigeWeg(
				this.strecke,
				pointerType === "mouse" && target instanceof Element
					? target.closest(".auswahl > li")
					: null,
			);
		});

		this.strecke.addEventListener("pointerleave", () => {
			zeigeWeg(this.strecke, null);
		});

		// Nach einem Wechsel liegt oft eine neue Antwort unter dem ruhenden Zeiger.
		// Sie hebt sich erst hervor, wenn er sich wieder bewegt.
		window.addEventListener("pointermove", ({ movementX, movementY }) => {
			if (movementX !== 0 || movementY !== 0) {
				this.strecke.classList.remove("ruht");
			}
		});

		// Mit der richtigen Schrift ändern sich die Zeilenumbrüche
		void document.fonts.ready.then(() => {
			prüfeAnrisse(this.strecke);
		});

		window.addEventListener("resize", () => {
			prüfeAnrisse(this.strecke);
			zeichneWeg(this.strecke);
		});

		this.zurück.addEventListener("click", () => {
			history.back();
		});

		window.addEventListener("popstate", (event) => {
			this.zustand = (event.state as Zustand | null) ?? ANFANG;
			void this.zeichne(false);
		});

		await this.zeichne(true, true);
	}

	private beiKlick({ target }: MouseEvent) {
		const knopf = target instanceof Element ? target.closest("button") : null;

		if (knopf == null || this.gesperrt) {
			return;
		}

		if ("begriff" in knopf.dataset) {
			erkläre(knopf);
			return;
		}

		const { antwort, ändern, kv, werte, ergebnis } = knopf.dataset;

		if (antwort != null) {
			this.wähle(knopf, Number(antwort));
		} else if (ändern != null) {
			this.weiter({ ändern });
		} else if ("bestätigen" in knopf.dataset) {
			this.bestätige();
		} else if ("abbrechen" in knopf.dataset) {
			history.back();
		} else if ("neu" in knopf.dataset) {
			this.gezählt = false;
			this.weiter({ ...ANFANG });
		} else if (kv != null) {
			öffneKvListe(kv);
		} else if (werte != null) {
			öffneWerte(werte, (ergebnis ?? "").split(","));
		} else if ("anriss" in knopf.dataset) {
			klappeAnriss(knopf);
		}
	}

	private wähle(knopf: HTMLElement, stelle: number) {
		const name = knopf.closest<HTMLElement>("[data-frage]")?.dataset["frage"];

		if (name == null) {
			return;
		}

		for (const zeile of this.strecke.querySelectorAll(".gewählt")) {
			zeile.classList.remove("gewählt");
		}

		knopf.closest("li")?.classList.add("gewählt");
		zeichneWeg(this.strecke);

		const { antworten } = this.zustand;

		// Eine andere Antwort führt auf einen neuen Weg: Alles danach beginnt neu
		const bisher =
			antworten[name] == null || antworten[name] === stelle
				? this.zustand
				: this.bisZu(name);
		const neu: Antworten = { ...bisher.antworten, [name]: stelle };

		if (name === START && stelle === 0) {
			Object.assign(neu, { ...REGELFALL, ...neu });
		}

		this.gesperrt = true;

		setTimeout(
			() => {
				this.weiter({
					antworten: neu,
					bestätigt: bisher.bestätigt,
					ändern: null,
				});
			},
			bewegungErlaubt() ? AUSWAHL_ZEIGEN : 0,
		);
	}

	/** Antworten und bestätigte Hinweise vor einer Frage */
	private bisZu(name: string) {
		if (name === START || this.stand == null) {
			return { antworten: {}, bestätigt: [] };
		}

		const { antworten, bestätigt } = vorFrage(this.stand, name);

		return {
			antworten: { [START]: this.zustand.antworten[START], ...antworten },
			bestätigt,
		};
	}

	private bestätige() {
		// Bei Hinweisen ist der Text zugleich der Schlüssel der Haltestelle
		const text = this.strecke
			.querySelector(".halt-offen")
			?.getAttribute("data-halt");

		if (text != null) {
			this.weiter({
				bestätigt: [...this.zustand.bestätigt, text],
			});
		}
	}

	private weiter(änderung: Partial<Zustand>) {
		this.zustand = {
			...this.zustand,
			...änderung,
			tiefe: this.zustand.tiefe + 1,
		};

		history.pushState(this.zustand, "");
		void this.zeichne(true);
	}

	private async zeichne(vorwärts: boolean, erstesMal = false) {
		const zustand = this.zustand;
		const lauf = ++this.lauf;

		try {
			const stand =
				zustand.antworten[START] == null
					? null
					: await spiele(zustand.antworten, (text) =>
							zustand.bestätigt.includes(text),
						);
			const vorausschau =
				stand == null
					? (gespeicherteVorausschau("") ?? null)
					: await ermittleVorausschau(stand);

			// Inzwischen kann schon der nächste Stand gezeichnet sein
			if (lauf === this.lauf) {
				this.stand = stand;
				this.zeige(baueHalte(zustand, stand, vorausschau), vorwärts, erstesMal);
				setzeFehlerLinks({ antworten: zustand.antworten, stand });

				if (stand?.ergebnis != null && !this.gezählt) {
					this.gezählt = true;
					zähleAntwort(
						stand,
						zustand.antworten[START] === 0 ? Object.keys(REGELFALL) : [],
					);
				}
			}
		} catch (error: unknown) {
			this.meldeFehler(error);
			this.zeige(
				[
					{
						schlüssel: "ziel",
						klasse: "halt-ziel",
						html: softwareFehlerHtml(error),
					},
				],
				vorwärts,
				false,
			);
			setzeFehlerLinks({
				antworten: zustand.antworten,
				stand: null,
				fehler: String(error),
			});
		} finally {
			this.gesperrt = false;
		}
	}

	private zeige(halte: Halt[], vorwärts: boolean, erstesMal: boolean) {
		const alt = merkeLagen(this.strecke);
		const einleitungOben = merkeOben(this.einleitung);

		this.zurück.hidden = this.zustand.tiefe === 0;

		document.body.style.minHeight = `${document.body.offsetHeight.toString()}px`;
		this.gleicheAb(halte);
		prüfeAnrisse(this.strecke);
		zeichneWeg(this.strecke);

		if (erstesMal) {
			document.body.style.minHeight = "";
			// Die erste Frage steht schon beim Laden da, der Fokus bleibt am Anfang
			return;
		}

		this.strecke.classList.add("ruht");
		zeigeWeg(this.strecke, null);
		this.richteAus();
		bewegeStrecke(this.strecke, alt, vorwärts);
		gleite(
			this.einleitung,
			einleitungOben - this.einleitung.getBoundingClientRect().top,
		);
	}

	/** Übernimmt unveränderte Haltestellen, damit nur Neues gezeichnet wird. */
	private gleicheAb(halte: Halt[]) {
		const vorhanden = new Map(
			[...this.strecke.children].map((element) => [
				element.getAttribute("data-halt"),
				element,
			]),
		);

		const elemente = halte.map(({ schlüssel, klasse, html }) => {
			const element = vorhanden.get(schlüssel) ?? document.createElement("li");

			element.setAttribute("data-halt", schlüssel);
			element.className = `halt ${klasse}`;
			ersetze(element, html);

			return element;
		});

		// Nur einhängen, was nicht schon richtig steht: Umhängen bricht Animationen ab
		for (const element of [...this.strecke.children]) {
			if (!elemente.includes(element)) {
				element.remove();
			}
		}

		for (const [index, element] of elemente.entries()) {
			const jetzt = this.strecke.children.item(index);

			if (jetzt !== element) {
				this.strecke.insertBefore(element, jetzt);
			}
		}
	}

	/**
	 * Stellt die offene Haltestelle in die Mitte des Fensters. Ist sie höher,
	 * beginnt sie direkt unter dem Kopf.
	 */
	private richteAus() {
		const aktiv = this.strecke.querySelector<HTMLElement>(
			".halt-offen, .halt-ziel",
		);
		const kopf = document.querySelector<HTMLElement>(".kopf");

		if (aktiv == null || kopf == null) {
			return;
		}

		// offsetTop kennt laufende Bewegungen nicht, getBoundingClientRect schon
		const oben = aktiv.offsetTop;
		const kopfHöhe = kopf.offsetHeight;
		const frei = innerHeight - kopfHöhe - aktiv.offsetHeight;
		// Über der ersten Frage steht nur die Einleitung, die bleibt sichtbar
		const top =
			aktiv.previousElementSibling == null
				? 0
				: Math.max(0, oben - kopfHöhe - Math.max(PLATZ_DARÜBER, frei / 2));

		// Unter der offenen Haltestelle steht oft zu wenig, um sie in die Mitte zu
		// rücken. Die Seite wird dann so lang wie nötig.
		// Kürzer wird sie nie zwischendurch, sonst verschöbe der Browser alles.
		document.body.style.minHeight = `${(top + innerHeight).toString()}px`;
		scrollTo({ top, behavior: "instant" });
		aktiv.querySelector<HTMLElement>(".titel")?.focus({ preventScroll: true });
	}
}

function baueHalte(
	zustand: Zustand,
	stand: Stand | null,
	vorausschau: Vorausschau | null,
): Halt[] {
	const wahl = zustand.antworten[START];
	const schritte = [
		{ ...STARTFRAGE, wahl: wahl ?? null },
		...(stand?.schritte ?? []),
	];
	const halte: Halt[] = [];

	if (wahl != null && zustand.ändern !== START) {
		halte.push({
			schlüssel: "titel",
			klasse: "halt-titel",
			html: STRECKENTITEL,
		});
	}

	for (const schritt of schritte) {
		if (schritt.art === "frage") {
			const { name, wahl } = schritt;
			const wirdGeändert = name === zustand.ändern;
			const offen = wahl == null || wirdGeändert;

			// Beim Ändern bleibt die eigentlich offene Frage so lange weg
			if (wahl == null && zustand.ändern != null) {
				continue;
			}

			halte.push({
				schlüssel: name,
				klasse: offen ? "halt-offen" : "",
				html: `<div data-frage="${name}">${
					offen
						? frageHtml(schritt, wirdGeändert && schritt !== schritte.at(-1))
						: stationHtml({ ...schritt, wahl })
				}</div>`,
			});
		} else if (schritt.bestätigt || zustand.ändern == null) {
			halte.push({
				schlüssel: schritt.text,
				klasse: schritt.bestätigt ? "halt-notiz" : "halt-offen",
				html: schritt.bestätigt
					? bestätigterHinweisHtml(schritt)
					: offenerHinweisHtml(schritt),
			});
		}
	}

	if (zustand.ändern != null) {
		return halte;
	}

	if (stand == null) {
		halte.push({
			schlüssel: "rest",
			klasse: "halt-rest",
			html: REST_AM_ANFANG + (vorausschau ? vorschauHtml(vorausschau) : ""),
		});
	} else if (stand.ergebnis != null) {
		halte.push({
			schlüssel: "ziel",
			klasse: "halt-ziel",
			html: ergebnisHtml(stand),
		});
	} else if (vorausschau != null) {
		halte.push({
			schlüssel: "rest",
			klasse: "halt-rest",
			html:
				restHtml(vorausschau, stand.schritte.at(-1)?.art === "hinweis") +
				vorschauHtml(vorausschau),
		});
	}

	return halte;
}

async function ermittleVorausschau(stand: Stand): Promise<Vorausschau> {
	if (stand.ergebnis != null) {
		return {
			felder: ergebnisWerte(stand).map((wert) => [wert]),
			min: 0,
			max: 0,
			wege: 1,
		};
	}

	return (
		gespeicherteVorausschau(wegSchlüssel(stand)) ??
		(await berechneVorausschau(stand))
	);
}

/** Füllt alle Links „Fehler melden“ mit dem jetzigen Stand. */
function setzeFehlerLinks(lage: Parameters<typeof fehlerLink>[0]) {
	for (const link of document.querySelectorAll<HTMLAnchorElement>(
		"[data-melden]",
	)) {
		link.href = fehlerLink(lage);
	}
}

const gezeichnet = new WeakMap<Element, string>();

/** Setzt den Inhalt nur, wenn er sich geändert hat. */
function ersetze(element: Element, html: string) {
	if (gezeichnet.get(element) !== html) {
		element.innerHTML = html;
		gezeichnet.set(element, html);
	}
}

/** Zeigt den Knopf nur dort, wo vom Text wirklich etwas fehlt. */
function prüfeAnrisse(strecke: HTMLElement) {
	for (const text of strecke.querySelectorAll<HTMLElement>(".anriss-text")) {
		const anriss = text.closest(".anriss");
		const knopf = anriss?.querySelector<HTMLElement>("[data-anriss]");

		if (knopf != null && knopf.ariaExpanded !== "true") {
			text.classList.remove("anriss-ganz");

			const fehlt = text.scrollHeight - text.clientHeight;
			const zeile = parseFloat(getComputedStyle(text).lineHeight);
			const ganz =
				anriss?.classList.contains("beschreibung") === true &&
				fehlt <= ZEILEN_ZUGABE * zeile + 4;
			const gekürzt = !ganz && fehlt > 4;

			text.classList.toggle("anriss-ganz", ganz);

			anriss?.classList.toggle("anriss-gekürzt", gekürzt);
			knopf.hidden = !gekürzt;
		}

		prüfeBegriffe(text);
	}
}

/** Was im verborgenen Teil eines Textes steht, ist auch per Tastatur nicht da. */
function prüfeBegriffe(text: HTMLElement) {
	const { bottom } = text.getBoundingClientRect();

	for (const begriff of text.querySelectorAll<HTMLElement>(".begriff")) {
		begriff.tabIndex =
			begriff.getBoundingClientRect().top < bottom - 4 ? 0 : -1;
	}
}

/** Das kräftige Gleis reicht bis zum Abzweig der gewählten Antwort. */
function zeichneWeg(strecke: HTMLElement) {
	setzeWeg(strecke, "--weg", strecke.querySelector(".halt-offen .gewählt"));
}

function zeigeWeg(strecke: HTMLElement, antwort: Element | null) {
	setzeWeg(strecke, "--zeiger", antwort);

	for (const zeile of strecke.querySelectorAll(".gezeigt")) {
		zeile.classList.toggle("gezeigt", zeile === antwort);
	}

	antwort?.classList.add("gezeigt");
}

/** Länge des Gleises vom Anfang der offenen Haltestelle bis zu einem Abzweig */
function setzeWeg(strecke: HTMLElement, name: string, antwort: Element | null) {
	const halt = strecke.querySelector<HTMLElement>(".halt-offen");

	if (halt == null || antwort == null) {
		halt?.style.removeProperty(name);
		return;
	}

	const weg =
		antwort.getBoundingClientRect().top -
		halt.getBoundingClientRect().top +
		parseFloat(getComputedStyle(antwort, "::before").marginTop);

	halt.style.setProperty(name, `${weg.toString()}px`);
}

function klappeAnriss(knopf: HTMLElement) {
	const anriss = knopf.closest(".anriss");
	const text = anriss?.querySelector<HTMLElement>(".anriss-text");

	if (anriss == null || text == null) {
		return;
	}

	const vorher = text.offsetHeight;
	const auf = anriss.classList.toggle("anriss-offen");

	knopf.setAttribute("aria-expanded", String(auf));
	prüfeBegriffe(text);

	const strecke = anriss.closest<HTMLElement>("#strecke");

	if (strecke != null) {
		zeichneWeg(strecke);
	}

	wachse(text, vorher);
}

function hole(id: string): HTMLElement {
	const element = document.getElementById(id);

	if (element == null) {
		throw new Error(`Element #${id} fehlt`);
	}

	return element;
}
