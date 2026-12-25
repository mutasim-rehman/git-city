import type { Here } from "@/lib/city/genesis/inside";

/**
 * Which room the player is in, if any. The walker keeps it (see indoors.ts). Rain, snow, the
 * umbrella and the caption with the name of the room read it.
 */
export const shelter = { here: null as Here | null, /** 0 outside, 1 inside, moving smoothly between them. */ dry: 0 };
