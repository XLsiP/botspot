import type { Metadata } from "next";
import SignInPage, { type Search } from "./SignInPage";

export const metadata: Metadata = { title: "Sign in to BotSpot" };

export default function Login({ searchParams }: Search) {
	return <SignInPage mode="login" searchParams={searchParams} />;
}
