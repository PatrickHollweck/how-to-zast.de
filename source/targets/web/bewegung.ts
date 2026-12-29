/**
 * Übergänge zwischen zwei Ständen der Strecke. Alles, was stehen bleibt,
 * gleitet gemeinsam und gleich schnell an seine neue Stelle; Altes blendet
 * aus, während Neues erscheint, damit nichts aufblitzt.
 */
const DAUER = 380;
const KURVE = "cubic-bezier(.25, .1, .1, 1)";

const NEU_AB = 90;
const ALT_BIS = 170;

const ANTWORT_DAUER = 260;

/** Die alte Frage blendet dann noch aus, sonst wäre kurz nichts zu sehen. */
const NEUE_FRAGE_AB = 80;

/** Weiter als so fliegt nichts durchs Bild, es blendet am neuen Platz ein. */
const WEITESTER_WEG = 240;

export function bewegungErlaubt() {
	return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface Lage {
	oben: number;
	höhe: number;
	innenabstand: string;
	/** Inhalt vor dem Übergang, zum Ausblenden */
	inhalt: string;
	/** Lage des gewählten Antworttexts im Fenster */
	antwort: DOMRect | null;
}

export type Lagen = Map<HTMLElement, Lage>;

/**
 * Merkt sich, wo alles gerade zu sehen ist, und beendet dann laufende
 * Bewegungen. Sonst würden sie die neue Lage verfälschen, wenn jemand schneller
 * antwortet, als sich die Strecke bewegt.
 */
export function merkeLagen(strecke: HTMLElement): Lagen {
	for (const abgang of strecke.querySelectorAll(".abgang")) {
		abgang.remove();
	}

	const lagen: Lagen = new Map(
		[...strecke.children]
			.filter((element) => element instanceof HTMLElement)
			.map((element) => [
				element,
				{
					oben: element.getBoundingClientRect().top,
					höhe: element.offsetHeight,
					innenabstand: getComputedStyle(element).paddingTop,
					inhalt: element.innerHTML,
					antwort:
						element
							.querySelector(".gewählt .antworttext")
							?.getBoundingClientRect() ?? null,
				},
			]),
	);

	beende(strecke);

	return lagen;
}

/** Wie `merkeLagen`, für ein einzelnes Element */
export function merkeOben(element: HTMLElement) {
	const { top } = element.getBoundingClientRect();

	beende(element);

	return top;
}

function beende(element: HTMLElement) {
	for (const bewegung of element.getAnimations({ subtree: true })) {
		// Übergänge aus dem Stylesheet (Hover) laufen weiter
		if (!(bewegung instanceof CSSTransition)) {
			bewegung.cancel();
		}
	}
}

export function bewegeStrecke(
	strecke: HTMLElement,
	alt: Lagen,
	vorwärts: boolean,
) {
	if (!bewegungErlaubt()) {
		return;
	}

	const halte = [...strecke.children].filter(
		(element) => element instanceof HTMLElement,
	);

	// Erst alles messen, dann bewegen: laufende Animationen verfälschen die Lage
	const lagen = halte.map((halt) => halt.getBoundingClientRect());
	const ziele = halte.map((halt) =>
		halt.querySelector(".station .antworttext")?.getBoundingClientRect(),
	);

	for (const [index, halt] of halte.entries()) {
		const lage = lagen[index];
		const vorher = alt.get(halt);

		if (lage == null) {
			continue;
		}

		const versatz = vorher == null ? 0 : vorher.oben - lage.top;
		const zuWeit =
			halt.classList.contains("halt-rest") && Math.abs(versatz) > WEITESTER_WEG;

		if (vorher == null || zuWeit) {
			erscheine(halt, vorwärts);
			continue;
		}

		const sichtbar = lage.bottom > 0 && lage.top < innerHeight;
		const warSichtbar = vorher.oben > -lage.height && vorher.oben < innerHeight;

		if (versatz !== 0 && (sichtbar || warSichtbar)) {
			gleite(halt, versatz);
		}

		if (vorher.inhalt !== halt.innerHTML) {
			wechsle(halt, vorher, lage, ziele[index]);
		}
	}
}

/** Alles, was stehen bleibt, gleitet mit derselben Bewegung. */
export function gleite(element: HTMLElement, versatz: number) {
	if (bewegungErlaubt()) {
		element.animate(
			{ transform: [`translateY(${versatz.toString()}px)`, "none"] },
			{ duration: DAUER, easing: KURVE },
		);
	}
}

function erscheine(halt: HTMLElement, vorwärts: boolean) {
	halt.animate(
		{
			opacity: [0, 1],
			transform: [`translateY(${vorwärts ? "12px" : "0"})`, "none"],
		},
		{
			duration: DAUER - NEUE_FRAGE_AB,
			delay: NEUE_FRAGE_AB,
			easing: "cubic-bezier(.2, .7, .2, 1)",
			fill: "backwards",
		},
	);
}

/** Alter Inhalt blendet aus, der gewählte Text wandert an seinen neuen Platz. */
function wechsle(
	halt: HTMLElement,
	vorher: Lage,
	lage: DOMRect,
	zielLage: DOMRect | undefined,
) {
	const neu = [...halt.children];
	const ziel = halt.querySelector<HTMLElement>(".station .antworttext");

	if (ziel == null) {
		const wuchs = Math.max(0, lage.height - vorher.höhe);

		for (const element of neu) {
			element.animate([{ opacity: 0 }, { opacity: 1 }], {
				duration: DAUER - NEU_AB,
				delay: NEU_AB,
				fill: "backwards",
			});

			// Nur so weit zeigen, wie die späteren Haltestellen schon gewichen sind.
			// Der Rand bleibt frei für Schatten und Abzweige vom Gleis.
			element.animate(
				{
					clipPath: [
						`inset(-3rem -3rem ${wuchs.toString()}px -4rem)`,
						"inset(-3rem -3rem -3rem -4rem)",
					],
				},
				{ duration: DAUER, easing: KURVE },
			);
		}
	}

	if (ziel != null && zielLage != null && vorher.antwort != null) {
		// Das Ziel gleitet schon mit seiner Haltestelle, hier zählt nur der Rest
		const x = vorher.antwort.left - zielLage.left;
		const y = vorher.antwort.top - vorher.oben - (zielLage.top - lage.top);

		ziel.animate(
			{
				transform: [`translate(${x.toString()}px, ${y.toString()}px)`, "none"],
			},
			{ duration: ANTWORT_DAUER, easing: "cubic-bezier(.2, .7, .2, 1)" },
		);

		for (const element of halt.querySelectorAll(".thema, .station .icon")) {
			element.animate([{ opacity: 0 }, { opacity: 1 }], {
				duration: DAUER - NEU_AB,
				delay: NEU_AB,
				fill: "backwards",
			});
		}
	}

	const altesBild = document.createElement("div");

	altesBild.className = "abgang";
	altesBild.style.paddingTop = vorher.innenabstand;
	altesBild.inert = true;
	altesBild.innerHTML = vorher.inhalt;

	for (const element of altesBild.querySelectorAll("[id]")) {
		element.removeAttribute("id");
	}

	// Den gewählten Text zeigt schon die wandernde Antwort
	if (ziel != null) {
		altesBild
			.querySelector<HTMLElement>(".gewählt .antworttext")
			?.style.setProperty("visibility", "hidden");
	}

	halt.append(altesBild);

	const abgang = altesBild.animate([{ opacity: 1 }, { opacity: 0 }], {
		duration: ALT_BIS,
		easing: "ease-out",
		fill: "forwards",
	});

	abgang.addEventListener("finish", () => {
		altesBild.remove();
	});
}

/** Lässt einen Bereich weich von seiner früheren auf die jetzige Höhe wachsen. */
export function wachse(element: HTMLElement, vorher: number) {
	if (bewegungErlaubt()) {
		element.animate(
			{
				height: [
					`${vorher.toString()}px`,
					`${element.offsetHeight.toString()}px`,
				],
				maxHeight: ["none", "none"],
				overflow: ["clip", "clip"],
			},
			{ duration: 220, easing: KURVE },
		);
	}
}
