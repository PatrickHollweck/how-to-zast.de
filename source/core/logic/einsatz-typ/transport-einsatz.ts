import type { PromptContext } from "../../context.js";
import type { ProgramResult } from "../../logic/types.js";

import * as t from "../../prompts/types.js";

import { AbrechnungsContext } from "../billing/types.js";
import { Transportart, Einsatzart } from "../einsatzarten.js";

import { handle_KTR_SZ } from "../billing/util.js";
import { findBillingType } from "../billing/billing.js";
import { handleRtwNotfall } from "../transport-typ/notfall.js";
import { handleKtpNotfall } from "../transport-typ/ktp-notfall.js";
import { handleKtpDowngrade } from "../transport-typ/ktp-downgrade.js";
import { handleNotarzteinsatz } from "../transport-typ/notarzt.js";
import { handleKrankentransport } from "../transport-typ/krankentransport.js";

import {
	handleKeinTransport,
	handleNotarztAblehnung,
} from "./kein-transport.js";

export async function handleCallToTransport(
	ctx: PromptContext,
): Promise<ProgramResult> {
	if (!(await ctx.prompts.wurdePatientTransportiert())) {
		return await handleKeinTransport(ctx);
	}

	// Bei Transport von oder zu HuLaPla ist eine Arztbeteiligung o.ä irrelevant,
	// es wird immer nur ein 1/19 abgerechnet
	if (await ctx.prompts.transportUrsprungOderZielHuLaPla()) {
		return {
			transportType: Transportart.Verrechenbar,
			callType: Einsatzart.KTP_Sonstige,
			billing: await handle_KTR_SZ(ctx, AbrechnungsContext.KTP),
		};
	}

	const currentVehicle = await ctx.prompts.welchesEingesetzteFahrzeug();
	const alarmType = await ctx.prompts.dispositionsStichwort();

	// Der ITW ist immer arztbesetzt, der ITW-Einsatz zählt trotzdem nicht als Notarzteinsatz
	if (currentVehicle === t.Fahrzeug.ITW && alarmType === t.Stichwort.RD_ITW) {
		return {
			transportType: Transportart.Verrechenbar,
			callType: Einsatzart.NF_ITW,
			billing: await findBillingType(ctx, AbrechnungsContext.NF_ITW),
		};
	}

	const doctorInvolvement = await ctx.prompts.warNotarztBeteiligt();

	if (
		doctorInvolvement &&
		(await ctx.prompts.ablehnungsgrundNotarzt()) !==
			t.AblehungsgrundNotarzt.KeinGrund
	) {
		return await handleNotarztAblehnung(ctx);
	}

	if (doctorInvolvement) {
		return await handleNotarzteinsatz(ctx);
	}

	switch (currentVehicle) {
		case t.Fahrzeug.KTW:
		case t.Fahrzeug.RTW:
			if (alarmType === t.Stichwort.RD_VEF) {
				return {
					transportType: Transportart.Verrechenbar,
					callType: Einsatzart.NA_Verlegung,
					billing: await findBillingType(ctx, AbrechnungsContext.NA),
				};
			}

			if (
				alarmType === t.Stichwort.RD_2 &&
				!(await ctx.prompts.warNotarztBeteiligt())
			) {
				await ctx.messages.disponierterNotarzteinsatzOhneNotarzt();
				ctx.setCached("dispositionsStichwort", t.Stichwort.RD_1);

				return await handleCallToTransport(ctx);
			}

			break;
		case t.Fahrzeug.NEF:
		case t.Fahrzeug.VEF:
		case t.Fahrzeug.NAW:
		case t.Fahrzeug.ITW:
			break;
	}

	const perceptionAsEmergency = await ctx.prompts.wahrnehmungAlsNotfall();

	if (alarmType === t.Stichwort.RD_KTP && !perceptionAsEmergency) {
		return await handleKrankentransport(ctx);
	}

	if (currentVehicle === t.Fahrzeug.KTW && perceptionAsEmergency) {
		return await handleKtpNotfall(ctx);
	}

	if (alarmType > t.Stichwort.RD_KTP && !perceptionAsEmergency) {
		return await handleKtpDowngrade(ctx);
	}

	switch (currentVehicle) {
		case t.Fahrzeug.RTW:
		case t.Fahrzeug.NAW:
		case t.Fahrzeug.ITW:
			return await handleRtwNotfall(ctx);
		default:
			throw new Error("Unreachable!");
	}
}
