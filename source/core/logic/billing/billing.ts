import * as t from "../../prompts/types.js";

import type { BillingInfo } from "../types.js";
import type { PromptContext } from "../../context.js";

import { AbrechnungsContext, Kostenträger, Tarif } from "./types.js";

import {
	handle_BG_KTR,
	handle_KTR_SZ,
	handle_BG_KTR_SZ,
	handle_BG_SZ_forced,
	handle_KHS_KTR_BG_SZ,
} from "./util.js";

export async function findBillingType(
	ctx: PromptContext,
	billingContext: AbrechnungsContext,
): Promise<BillingInfo> {
	switch (billingContext) {
		case AbrechnungsContext.KTP:
			return await handleKrankentransport(ctx);
		case AbrechnungsContext.KTP_Herabstufung:
			return await handleKTPHerabstufung(ctx);
		case AbrechnungsContext.NF:
			return await handleNotfall(ctx);
		case AbrechnungsContext.NF_KVB_Verlegungsarzt:
			return await handle_KHS_KTR_BG_SZ(
				ctx,
				AbrechnungsContext.NF_KVB_Verlegungsarzt,
			);
		case AbrechnungsContext.NF_ITW:
			return await handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.NF_ITW);
		case AbrechnungsContext.NA:
			return await handleDoctorCall(ctx);
	}
}

async function handleNotfall(ctx: PromptContext): Promise<BillingInfo> {
	const szenario = await ctx.prompts.notfallSzenarioOhneNA();

	if (!(await ctx.prompts.wurdePatientTransportiert())) {
		if (
			szenario === t.NotfalleinsatzTyp.Schulunfall ||
			szenario === t.NotfalleinsatzTyp.ArbeitsOderWegeUnfall
		) {
			ctx.setCached("istUrsacheBG", true);
		}

		return handle_BG_KTR_SZ(ctx, AbrechnungsContext.NF);
	}

	switch (szenario) {
		case t.NotfalleinsatzTyp.Verkehrsunfall:
		case t.NotfalleinsatzTyp.Internistisch:
		case t.NotfalleinsatzTyp.SonstigerUnfall:
			return handle_KTR_SZ(ctx, AbrechnungsContext.NF);
		case t.NotfalleinsatzTyp.Verlegung_VRTW: {
			const billing = await handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.NF);

			// Zahlt das Krankenhaus, gilt für VRTW-Verlegungen der Krankentransport-Tarif
			return billing.target === Kostenträger.KHS
				? { ...billing, tariff: Tarif.KTP_KHS }
				: billing;
		}
		case t.NotfalleinsatzTyp.Verlegung:
			return handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.NF);
		case t.NotfalleinsatzTyp.Schulunfall:
		case t.NotfalleinsatzTyp.ArbeitsOderWegeUnfall:
			return handle_BG_SZ_forced(ctx, AbrechnungsContext.NF);
		case t.NotfalleinsatzTyp.SonstigerNofall:
			return handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.NF, true);
		case t.NotfalleinsatzTyp.NeugeborenenHoldienst: {
			const region = await ctx.prompts.holdienstRegion();

			switch (region) {
				case t.HoldienstTyp.Andere:
					return await handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.NF, true);
				case t.HoldienstTyp.Landshut:
					return {
						tariff: Tarif.NF_NEUGEBORENEN_LANDSHUT,
						target: (
							await handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.NF, true)
						).target,
					};
				case t.HoldienstTyp.Augsburg:
					return {
						tariff: Tarif.NF_NEUGEBORENEN_AUGSBURG,
						target: (
							await handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.NF, true)
						).target,
					};
			}
		}
	}
}

async function handleKrankentransport(
	ctx: PromptContext,
): Promise<BillingInfo> {
	switch (await ctx.prompts.krankentransportSzenario()) {
		case t.KrankentransportTyp.KtpZumKh:
			return await handle_BG_KTR_SZ(ctx, AbrechnungsContext.KTP);
		case t.KrankentransportTyp.Verlegung:
			return await handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.KTP);
		case t.KrankentransportTyp.VerlegungInHeimkrankenhaus:
			return await handle_BG_KTR(ctx, AbrechnungsContext.KTP);
		case t.KrankentransportTyp.Heimfahrt:
			return await handle_BG_KTR_SZ(ctx, AbrechnungsContext.KTP);
		case t.KrankentransportTyp.HeimfahrtWohnungswechel:
			return {
				tariff: Tarif.KTP_SZ,
				target: Kostenträger.SZ,
			};
		case t.KrankentransportTyp.AmbulanzfahrtKonsil:
			return {
				tariff: Tarif.KTP_KHS,
				target: Kostenträger.KHS,
			};
		case t.KrankentransportTyp.AmbulanzfahrtBraunauSimbach:
			return {
				tariff: Tarif.KTP_KTR_BG,
				target: Kostenträger.KHS,
			};
		case t.KrankentransportTyp.AmbulanzfahrtGenehmigt:
		case t.KrankentransportTyp.AmbulanzfahrtNichtGenehmigt_KHS:
		case t.KrankentransportTyp.AmbulanzfahrtNichtGenehmigt_Ambulanz:
		case t.KrankentransportTyp.Dialyse:
			return handle_BG_KTR_SZ(ctx, AbrechnungsContext.KTP);
		case t.KrankentransportTyp.Sonstiger:
			return handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.KTP);
		case t.KrankentransportTyp.TransportMedGerät:
			// TODO: Nachricht schreiben, wie Kostenträger einzutragen ist
			return {
				tariff: Tarif.KTP_KHS,
				target: Kostenträger.KHS,
			};
		case t.KrankentransportTyp.TransplantatTransport:
			// TODO: Nachricht schreiben, wie Kostenträger einzutragen ist
			return {
				tariff: Tarif.KTP_KHS,
				target: Kostenträger.KHS,
			};
		case t.KrankentransportTyp.Versorgungsleiden:
			return handle_KTR_SZ(ctx, AbrechnungsContext.KTP);
		case t.KrankentransportTyp.Serienfahrt:
			return handle_BG_KTR_SZ(ctx, AbrechnungsContext.KTP);
	}
}

async function handleKTPHerabstufung(ctx: PromptContext): Promise<BillingInfo> {
	switch (await ctx.prompts.herabstufungGrundKTP()) {
		case t.NotfallTyp_Downgrade.ArbeitsOderWegeOderSchulUnfall:
			return await handle_BG_SZ_forced(
				ctx,
				AbrechnungsContext.KTP_Herabstufung,
			);

		case t.NotfallTyp_Downgrade.SonstigerEinsatz:
			ctx.setCached("istUrsacheBG", false);
			return await handle_BG_KTR_SZ(ctx, AbrechnungsContext.KTP_Herabstufung);

		case t.NotfallTyp_Downgrade.Verlegung:
			return handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.KTP_Herabstufung);

		case t.NotfallTyp_Downgrade.Holdienst:
			return handle_KHS_KTR_BG_SZ(
				ctx,
				AbrechnungsContext.KTP_Herabstufung,
				true,
			);

		case t.NotfallTyp_Downgrade.SonstigerUnfall:
			return await handle_KTR_SZ(ctx, AbrechnungsContext.KTP_Herabstufung);
	}
}

async function handleDoctorCall(ctx: PromptContext): Promise<BillingInfo> {
	switch (await ctx.prompts.notfallSzenarioMitNA()) {
		case t.NotarzteinsatzTyp.Verlegung:
			return await handle_KHS_KTR_BG_SZ(ctx, AbrechnungsContext.NA);
		case t.NotarzteinsatzTyp.Schulunfall:
		case t.NotarzteinsatzTyp.ArbeitsOderWegeUnfall:
			return await handle_BG_SZ_forced(ctx, AbrechnungsContext.NA);

		case t.NotarzteinsatzTyp.SonstigerNofall:
		case t.NotarzteinsatzTyp.SonstigerUnfall:
			// Die Berufsgenossenschaft ist hier nur ohne Transport (NAV) vorgesehen
			return (await ctx.prompts.wurdePatientTransportiert())
				? await handle_KTR_SZ(ctx, AbrechnungsContext.NA)
				: await handle_BG_KTR_SZ(ctx, AbrechnungsContext.NA);

		case t.NotarzteinsatzTyp.Internistisch:
		case t.NotarzteinsatzTyp.Verkehrsunfall:
			return await handle_KTR_SZ(ctx, AbrechnungsContext.NA);

		default:
			throw new Error("Unbekannter Notfalltyp");
	}
}
