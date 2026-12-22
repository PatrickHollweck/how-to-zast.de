import type { PromptContext } from "../../context.js";
import type { ProgramResult } from "../types.js";

import { handle_BG_KTR_SZ } from "../billing/util.js";
import { AbrechnungsContext } from "../billing/types.js";
import { Transportart, Einsatzart } from "../einsatzarten.js";

/** Notfall, der mit einem KTW transportiert wurde. Eine Hochstufung zum Notfalleinsatz ist nicht erlaubt. */
export async function handleKtpNotfall(
	ctx: PromptContext,
): Promise<ProgramResult> {
	await ctx.messages.ktpNotfallHerabstufung();

	return {
		transportType: Transportart.Verrechenbar,
		callType: Einsatzart.KTP_Notfall,
		billing: await handle_BG_KTR_SZ(ctx, AbrechnungsContext.KTP),
	};
}
