"use client";

import { useEffect, useRef } from "react";
import "./public.css";
import { useSignedIn } from "./useSignedIn";

const ANCHORS = [
	{ id: "checks", label: "What it checks" },
	{ id: "install", label: "Install" },
	{ id: "pricing", label: "Pricing" },
];

// One highlight that glides between the links instead of each link switching on by itself. With no
// pointer on the bar, it rests on the section being read.
export default function TopNav() {
	const signedIn = useSignedIn();
	const nav = useRef<HTMLElement>(null);
	const glide = useRef<HTMLSpanElement>(null);
	const reading = useRef<HTMLElement | null>(null);
	const pointed = useRef(false);
	const at = useRef<HTMLElement | null>(null);

	function moveTo(link: HTMLElement | null) {
		at.current = link;
		const g = glide.current;
		if (!g) return;
		// offsetWidth is 0 for links that are hidden on phones.
		if (!link || link.offsetWidth === 0) {
			g.style.opacity = "0";
			return;
		}
		const place = () => {
			g.style.transform = `translateX(${link.offsetLeft}px)`;
			g.style.width = `${link.offsetWidth}px`;
		};
		if (g.style.opacity !== "1") {
			// Appear in place rather than sliding in from the last spot.
			g.style.transition = "opacity 0.25s";
			place();
			void g.offsetWidth;
			g.style.transition = "";
		} else {
			place();
		}
		g.style.opacity = "1";
	}

	useEffect(() => {
		const links = new Map<Element, HTMLElement>();
		for (const { id } of ANCHORS) {
			const section = document.getElementById(id)?.closest("section");
			const link = nav.current?.querySelector<HTMLElement>(`a[href="#${id}"]`);
			if (section && link) links.set(section, link);
		}
		// A section counts as being read while it crosses the middle of the screen.
		const seen = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					const link = links.get(e.target) ?? null;
					if (e.isIntersecting) reading.current = link;
					else if (reading.current === link) reading.current = null;
				}
				for (const link of links.values()) {
					if (link === reading.current) link.setAttribute("aria-current", "true");
					else link.removeAttribute("aria-current");
				}
				if (!pointed.current) moveTo(reading.current);
			},
			{ rootMargin: "-50% 0px -50% 0px" },
		);
		for (const section of links.keys()) seen.observe(section);
		// Links move and change size when the window does, and when the web font arrives.
		const resized = new ResizeObserver(() => moveTo(at.current));
		if (nav.current) resized.observe(nav.current);
		for (const link of links.values()) resized.observe(link);
		return () => {
			seen.disconnect();
			resized.disconnect();
		};
	}, []);

	const enter = (link: HTMLElement) => {
		pointed.current = true;
		moveTo(link);
	};
	const leave = () => {
		pointed.current = false;
		moveTo(reading.current);
	};
	const follow = {
		onPointerEnter: (e: React.PointerEvent<HTMLElement>) => {
			if (e.pointerType === "mouse") enter(e.currentTarget);
		},
		onFocus: (e: React.FocusEvent<HTMLElement>) => {
			if (e.currentTarget.matches(":focus-visible")) enter(e.currentTarget);
		},
	};

	return (
		<nav aria-label="Main" ref={nav} onPointerLeave={leave} onBlur={() => !nav.current?.matches(":hover") && leave()}>
			<span className="nav-glide" ref={glide} aria-hidden="true" />
			{ANCHORS.map((a) => (
				<a key={a.id} className="top-anchor" href={`#${a.id}`} {...follow}>
					{a.label}
				</a>
			))}
			{signedIn ? (
				<a className="button small" href="/dashboard" onPointerEnter={leave}>
					Open dashboard
				</a>
			) : (
				<>
					<a className="button secondary small" href="/login" onPointerEnter={leave}>
						Log in
					</a>
					<a className="button small" href="/signup" onPointerEnter={leave}>
						Sign up
					</a>
				</>
			)}
		</nav>
	);
}
