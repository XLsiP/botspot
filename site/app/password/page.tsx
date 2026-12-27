import type { Metadata } from "next";
import SignInPage, { type Search } from "../login/SignInPage";

export const metadata: Metadata = { title: "Choose a password: BotSpot" };

export default function Password({ searchParams }: Search) {
	return <SignInPage mode="password" searchParams={searchParams} />;
}
