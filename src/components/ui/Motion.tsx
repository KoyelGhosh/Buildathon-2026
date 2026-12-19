"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const reveal = Array.from(document.querySelectorAll<HTMLElement>("[data-scroll]"));
    let observer: IntersectionObserver | null = null;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      reveal.forEach((element) => element.classList.add("is-visible"));
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.02, rootMargin: "0px 0px -24px 0px" }
      );
      reveal.forEach((element) => observer?.observe(element));
    }

    const parallaxNodes = Array.from(
      document.querySelectorAll<HTMLElement>("[data-parallax]")
    );
    let ticking = false;
    let frame = 0;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      frame = window.requestAnimationFrame(() => {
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
      onScroll();
    }

    let pointerFrame = 0;
    let pointerCard: HTMLElement | null = null;
    let pointerX = 0;
    let pointerY = 0;
    const flushPointer = () => {
      pointerFrame = 0;
      if (pointerCard) {
        const rect = pointerCard.getBoundingClientRect();
        pointerCard.style.setProperty("--mouse-x", `${pointerX - rect.left}px`);
        pointerCard.style.setProperty("--mouse-y", `${pointerY - rect.top}px`);
        pointerCard = null;
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      pointerCard = target?.closest<HTMLElement>(".card") ?? null;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(flushPointer);
    };
    if (!reduceMotion) {
      document.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onPointerMove);
      window.cancelAnimationFrame(pointerFrame);
    };
  }, [pathname]);

  return null;
}
