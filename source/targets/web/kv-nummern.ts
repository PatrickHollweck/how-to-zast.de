/** Die Liste der KV- und Wachnummern, die sich beim Ergebnis öffnen lässt. */
import { KvTräger } from "../../core/prompts/types.js";
import { KREISVERBÄNDE, STAND } from "./kreisverbände.js";

export function kvName(träger: KvTräger | null) {
	return träger === KvTräger.SonderfahrdienstKv
		? "Sonderfahrdienst-KV"
		: "Haupt-KV";
}

/**
 * Kreisverbände, die zur Suche passen. Trifft sie nur einzelne Wachen, bleiben
 * auch nur diese übrig.
 */
export function sucheKv(träger: string, suche: string) {
	const haupt = träger === kvName(KvTräger.HauptKv);
	const wörter = suche.toLowerCase().split(/\s+/).filter(Boolean);
	const passt = (text: string) =>
		wörter.every((wort) => text.toLowerCase().includes(wort));

	return KREISVERBÄNDE.flatMap(
		({ name, hauptKv, sonderfahrdienstKv, wachen }) => {
			const nummer = haupt ? hauptKv : sonderfahrdienstKv;

			if (nummer == null) {
				return [];
			}

			const ganzer = passt(`${name} ${nummer}`);
			const treffer = ganzer
				? wachen
				: wachen.filter(([, wache]) => passt(`${name} ${wache}`));

			return treffer.length === 0
				? []
				: [{ name, nummer, wachen: treffer, überWache: !ganzer }];
		},
	);
}

/** Öffnet die Liste mit den Nummern, die zu diesem Einsatz gehören. */
export function öffneKvListe(träger: string) {
	const dialog = document.getElementById("kv");
	const suche = document.getElementById("kv-suche");
	const liste = document.getElementById("kv-liste");
	const text = document.getElementById("kv-text");
	const quelle = document.getElementById("kv-quelle");

	if (
		!(dialog instanceof HTMLDialogElement) ||
		!(suche instanceof HTMLInputElement) ||
		liste == null ||
		text == null ||
		quelle == null
	) {
		throw new Error("Der Dialog für die KV-Nummern fehlt");
	}

	const zeige = () => {
		const treffer = sucheKv(träger, suche.value);

		liste.innerHTML =
			treffer
				.map(
					({ name, nummer, wachen, überWache }) =>
						`<li><details${überWache || treffer.length === 1 ? " open" : ""}><summary><span>${name}</span><b>${nummer}</b></summary><ul>${wachen
							.map(
								([wache, ort]) =>
									`<li><span>${ort}</span><span><span class="nur-vorlesen">Wachnummer </span>${wache}</span></li>`,
							)
							.join("")}</ul></details></li>`,
				)
				.join("") || '<li class="leer">Nichts gefunden</li>';
		liste.scrollTop = 0;
	};

	text.textContent = `Diesen Einsatz rechnest du über die ${träger} deines Kreisverbands ab. Tippe auf ihn, um die Wachnummern zu sehen.`;
	quelle.textContent = `Quelle: ZAST, Übersicht der Kreisverbände und Rettungswachen (Stand ${STAND})`;
	suche.value = "";
	suche.oninput = zeige;
	zeige();
	dialog.showModal();

	// Am Handy verdeckte die Tastatur sonst gleich die halbe Liste
	if (matchMedia("(hover: hover)").matches) {
		suche.focus();
	}
}
