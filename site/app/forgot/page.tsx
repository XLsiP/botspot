import type { Metadata } from "next";
import SignInPage, { type Search } from "../login/SignInPage";

export const metadata: Metadata = { title: "Forgot your password? BotSpot" };

export default function Forgot({ searchParams }: Search) {
	return <SignInPage mode="forgot" searchParams={searchParams} />;
}
