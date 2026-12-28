import "server-only";
import { headers } from "next/headers";
import { env } from "./env.ts";
import { siteAddress } from "./siteAddress.ts";

export async function siteUrl(): Promise<string> {
	return siteAddress(await headers(), env.fallbackSiteUrl());
}
