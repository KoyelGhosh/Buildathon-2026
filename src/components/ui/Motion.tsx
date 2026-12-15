"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cards = Array.from(document.querySelectorAll<HTMLElement>(".card"));
    const onMove = (event: MouseEvent) => {
      const card = event.currentTarget as HTMLElement;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mouse-x", `${event.clientX - rect.left}px`);
      card.style.setProperty("--mouse-y", `${event.clientY - rect.top}px`);
    };
    if (!reduceMotion) cards.forEach((card) => card.addEventListener("mousemove", onMove));

    const reveal = Array.from(document.querySelectorAll<HTMLElement>("[data-scroll]"));
    if (reduceMotion || !("IntersectionObserver" in window)) {
      reveal.forEach((element) => element.classList.add("is-visible"));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) entry.target.classList.add("is-visible");
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
      );
      reveal.forEach((element) => observer.observe(element));
      return () => {
        observer.disconnect();
        cards.forEach((card) => card.removeEventListener("mousemove", onMove));
      };
    }

    const parallaxNodes = Array.from(
      document.querySelectorAll<HTMLElement>("[data-parallax]")
    );
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const scrollY = window.scrollY;
        parallaxNodes.forEach((node) => {
          const speed = Number(node.dataset.parallax) || 0.08;
          const offset = Math.max(-36, Math.min(36, scrollY * speed));
          node.style.transform = `translate3d(0, ${offset}px, 0)`;
        });
        ticking = false;
      });
    };
    if (!reduceMotion && parallaxNodes.length) {
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    return () => {
      cards.forEach((card) => card.removeEventListener("mousemove", onMove));
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  return null;
}
