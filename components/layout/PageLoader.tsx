"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NAVIGATION_EVENT, type NavigationDetail } from "@/lib/navigation-event";
import wordmark from "@/public/brand/logo-wordmark.png";

/** Long enough to read as a deliberate moment rather than a flicker. */
const INTRO_MS = 1100;
const NAVIGATION_MS = 550;
/** Photos on screen get this long to arrive; on a slow connection the page opens without them. */
const PHOTOS_MS = 4000;
/** A navigation that never lands (offline, redirect back here) must not trap the visitor. */
const GIVE_UP_MS = 8000;

function onScreen(img: HTMLImageElement) {
  const { top, bottom, width } = img.getBoundingClientRect();
  return width > 0 && top < window.innerHeight && bottom > 0 && getComputedStyle(img).opacity !== "0";
}

/** The address can change before the page itself has streamed in; every page has a heading. */
async function contentArrived(deadline: number) {
  while (!document.querySelector("main h1") && performance.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
}

/** Resolves once the page is there and every photo visible without scrolling is loaded, or time is up. */
async function photosReady(): Promise<void> {
  const deadline = performance.now() + PHOTOS_MS;
  await contentArrived(deadline);
  const photos = [...document.querySelectorAll<HTMLImageElement>("main img")].filter(onScreen);
  const loaded = photos.map((img) => {
    img.loading = "eager";
    if (img.complete) return undefined;
    return new Promise((resolve) => {
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", resolve, { once: true }); // A broken photo must not hold the page.
    });
  });
  await Promise.race([Promise.all(loaded), new Promise((resolve) => setTimeout(resolve, deadline - performance.now()))]);
}

/** Then the photos further down start loading, before the visitor scrolls to them. */
function loadPhotosAhead() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;
  const limit = window.innerHeight * 4;
  for (const img of document.querySelectorAll<HTMLImageElement>('main img[loading="lazy"]')) {
    if (img.getBoundingClientRect().top < limit && getComputedStyle(img).opacity !== "0") img.loading = "eager";
  }
}

/**
 * Full-screen plum curtain with the logo inside a turning gold ring: on first load, and while
 * another page opens. It lifts once the photos on screen are ready. The state lives on the DOM node, because a React state update fired from
 * a navigation joins its transition and would only show once the new page is already there.
 * Styles, and the fallback that lifts the curtain without JavaScript, are in globals.css.
 */
export function PageLoader() {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const ref = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const giveUp = useRef<number>(undefined);

  useEffect(() => {
    const onStart = (event: Event) => {
      const { url, type } = (event as CustomEvent<NavigationDetail>).detail;
      const target = new URL(url, window.location.href).pathname;
      const node = ref.current;
      // Back/forward is instant from cache; filters, sorting and anchors stay on the same page.
      if (!node || type === "traverse" || target === window.location.pathname || target.startsWith("/admin")) return;
      shownAt.current = performance.now();
      node.dataset.state = "on";
      window.clearTimeout(giveUp.current);
      giveUp.current = window.setTimeout(() => (node.dataset.state = "off"), GIVE_UP_MS);
    };
    window.addEventListener(NAVIGATION_EVENT, onStart);
    return () => {
      window.removeEventListener(NAVIGATION_EVENT, onStart);
      window.clearTimeout(giveUp.current);
    };
  }, []);

  // Runs on first load and every time a new page has been committed.
  useEffect(() => {
    const node = ref.current;
    if (!node || node.dataset.state === "off") return;
    const minimum = node.dataset.state === "intro" ? INTRO_MS : NAVIGATION_MS;
    const rest = Math.max(0, shownAt.current + minimum - performance.now());
    let cancelled = false;
    void Promise.all([photosReady(), new Promise((resolve) => setTimeout(resolve, rest))]).then(() => {
      if (cancelled) return;
      window.clearTimeout(giveUp.current);
      node.dataset.state = "off";
      loadPhotosAhead();
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (isAdmin) return null;

  return (
    <div ref={ref} data-state="intro" aria-hidden="true" className="page-loader">
      <div className="page-loader-stage">
        <svg viewBox="0 0 100 100" className="page-loader-pearls">
          <circle cx="50" cy="50" r="45" pathLength="40" />
        </svg>
        <span className="page-loader-ring" />
        <span className="page-loader-bead" />
        <Image src={wordmark} alt="" loading="eager" sizes="(min-width: 1024px) 200px, 150px" className="page-loader-logo" />
      </div>
    </div>
  );
}
