import type { Metadata } from "next";
import SignInPage, { type Search } from "../login/SignInPage";

export const metadata: Metadata = { title: "Create a BotSpot account" };

export default function SignUp({ searchParams }: Search) {
	return <SignInPage mode="signup" searchParams={searchParams} />;
}
