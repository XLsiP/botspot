import type { Metadata } from "next";
import { Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
	title: "AI Playtester: bots that play your Roblox game like new players",
	description:
		"A Roblox Studio plugin. Bots play the first few minutes of your game and report where they got stuck, died, gave up or hit an error.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" className={`${display.variable} ${mono.variable}`}>
			<body>{children}</body>
		</html>
	);
}
