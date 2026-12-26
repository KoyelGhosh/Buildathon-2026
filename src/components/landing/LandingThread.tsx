"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Point = { x: number; y: number };

type ThreadCard = {
  x: number;
  y: number;
  w: number;
  h: number;
  horizontal: boolean;
  entry: Point;
  exit: Point;
  entryOut: Point;
  exitOut: Point;
};

type ThreadNode = { x: number; y: number; fraction: number; end?: boolean };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function relativeBox(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    const parent: Element | null = node.offsetParent;
    node = parent instanceof HTMLElement ? parent : null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

function sameRow(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) {
  const overlap = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  const horizontalGap =
    a.x + a.w <= b.x + 2 || b.x + b.w <= a.x + 2;
  return overlap > Math.min(a.h, b.h) * 0.5 && horizontalGap;
}

function cubicPoint(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const mt = 1 - t;
  return {
    x: mt * mt * mt * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * p1.x,
    y: mt * mt * mt * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * p1.y
  };
}

function cubicLength(p0: Point, c1: Point, c2: Point, p1: Point): number {
  let length = 0;
  let previous = p0;
  for (let step = 1; step <= 14; step += 1) {
    const point = cubicPoint(p0, c1, c2, p1, step / 14);
    length += Math.hypot(point.x - previous.x, point.y - previous.y);
    previous = point;
  }
  return length;
}

function rounded(value: number): string {
  return Number(value.toFixed(2)).toString();
}

function buildPath(cards: ThreadCard[], width: number, height: number) {
  const parts: string[] = [];
  const nodeLengths: number[] = [];
  let approxLength = 0;
  const first = cards[0];
  parts.push(`M ${rounded(first.entry.x)} ${rounded(first.entry.y)}`);
  nodeLengths.push(0);

  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    if (index > 0) {
      const previous = cards[index - 1];
      const distance = Math.hypot(card.entry.x - previous.exit.x, card.entry.y - previous.exit.y);
      const reach = clamp(distance * 0.4, 8, 140);
      const c1 = {
        x: clamp(previous.exit.x + previous.exitOut.x * reach, 6, width - 6),
        y: clamp(previous.exit.y + previous.exitOut.y * reach, 6, height - 6)
      };
      const c2 = {
        x: clamp(card.entry.x + card.entryOut.x * reach, 6, width - 6),
        y: clamp(card.entry.y + card.entryOut.y * reach, 6, height - 6)
      };
      parts.push(
        `C ${rounded(c1.x)} ${rounded(c1.y)}, ${rounded(c2.x)} ${rounded(c2.y)}, ${rounded(card.entry.x)} ${rounded(card.entry.y)}`
      );
      approxLength += cubicLength(previous.exit, c1, c2, card.entry);
    }
    nodeLengths.push(approxLength);
    parts.push(`L ${rounded(card.exit.x)} ${rounded(card.exit.y)}`);
    approxLength += Math.hypot(card.exit.x - card.entry.x, card.exit.y - card.entry.y);
  }

  const finalCard = cards[cards.length - 1];
  const nodes: ThreadNode[] = nodeLengths.map((length, index) => ({
    x: cards[index].entry.x,
    y: cards[index].entry.y,
    fraction: approxLength > 0 ? length / approxLength : 0
  }));
  nodes.push({
    x: finalCard.exit.x,
    y: finalCard.exit.y,
    fraction: 1,
    end: true
  });

  return {
    d: parts.join(" "),
    nodes
  };
}

export function LandingThread({ children }: { children: ReactNode }) {
  const flowRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const baseRef = useRef<SVGPathElement | null>(null);
  const progressRef = useRef<SVGPathElement | null>(null);
  const beadRef = useRef<SVGGElement | null>(null);
  const nodesSvgRef = useRef<SVGSVGElement | null>(null);
  const totalLengthRef = useRef(0);
  const nodesRef = useRef<ThreadNode[]>([]);
  const [nodes, setNodes] = useState<ThreadNode[]>([]);

  useEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;

    let frame = 0;
    let disposed = false;

    const updateProgress = () => {
      const path = progressRef.current;
      const bead = beadRef.current;
      const total = totalLengthRef.current;
      if (!path || total <= 0) return;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let progress = 1;
      if (!reduceMotion) {
        const rect = flow.getBoundingClientRect();
        const readingLine = window.innerHeight * 0.58;
        progress = clamp((readingLine - rect.top) / Math.max(1, rect.height), 0, 1);
      }
      path.style.strokeDashoffset = String(total * (1 - progress));
      if (bead) {
        if (progress <= 0.004) {
          bead.style.opacity = "0";
        } else {
          const point = path.getPointAtLength(total * progress);
          bead.setAttribute("transform", `translate(${rounded(point.x)} ${rounded(point.y)})`);
          bead.style.opacity = "1";
        }
      }
      const nodeEls = nodesSvgRef.current?.querySelectorAll<SVGGElement>(".thread-node");
      if (nodeEls) {
        nodeEls.forEach((el, index) => {
          const fraction = nodesRef.current[index]?.fraction ?? 1;
          el.classList.toggle("is-lit", progress >= fraction - 0.003);
        });
      }
    };

    const measure = () => {
      if (disposed) return;
      const width = Math.max(1, flow.offsetWidth);
      const height = Math.max(1, flow.offsetHeight);
      const cardEls = Array.from(
        flow.querySelectorAll<HTMLElement>("[data-thread-card]")
      );
      const boxes = cardEls
        .map((el) => ({ el, ...relativeBox(el, flow) }))
        .filter((box) => box.w > 0 && box.h > 0);
      if (!boxes.length) {
        totalLengthRef.current = 0;
        return;
      }
      const cards: ThreadCard[] = boxes.map((box, index) => {
        const horizontal = boxes.some(
          (other, otherIndex) => otherIndex !== index && sameRow(box, other)
        );
        const entry = horizontal
          ? { x: box.x, y: box.y + box.h / 2 }
          : { x: box.x + box.w / 2, y: box.y };
        const exit = horizontal
          ? { x: box.x + box.w, y: box.y + box.h / 2 }
          : { x: box.x + box.w / 2, y: box.y + box.h };
        return {
          x: box.x,
          y: box.y,
          w: box.w,
          h: box.h,
          horizontal,
          entry,
          exit,
          entryOut: horizontal ? { x: -1, y: 0 } : { x: 0, y: -1 },
          exitOut: horizontal ? { x: 1, y: 0 } : { x: 0, y: 1 }
        };
      });

      const { d, nodes: nextNodes } = buildPath(cards, width, height);
      const svg = svgRef.current;
      const base = baseRef.current;
      const progress = progressRef.current;
      const nodesSvg = nodesSvgRef.current;
      if (!svg || !base || !progress || !nodesSvg) return;

      const viewBox = `0 0 ${width} ${height}`;
      svg.setAttribute("viewBox", viewBox);
      nodesSvg.setAttribute("viewBox", viewBox);
      svg.setAttribute("preserveAspectRatio", "none");
      nodesSvg.setAttribute("preserveAspectRatio", "none");
      base.setAttribute("d", d);
      progress.setAttribute("d", d);
      const total = progress.getTotalLength();
      totalLengthRef.current = total;
      progress.style.strokeDasharray = String(total);
      progress.style.strokeDashoffset = String(total);
      nodesRef.current = nextNodes;
      setNodes(nextNodes);
      updateProgress();
    };

    const scheduleMeasure = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    };

    scheduleMeasure();

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleMeasure) : null;
    resizeObserver?.observe(flow);
    const mutationObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(scheduleMeasure)
        : null;
    mutationObserver?.observe(flow, {
      childList: true,
      subtree: true,
      characterData: true
    });
    if (document.fonts?.ready) {
      void document.fonts.ready.then(scheduleMeasure);
    }
    window.addEventListener("resize", scheduleMeasure);

    let scrollFrame = 0;
    const onScroll = () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        updateProgress();
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("load", scheduleMeasure);

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("load", scheduleMeasure);
      if (frame) window.cancelAnimationFrame(frame);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    };
  }, []);

  return (
    <div className="landing-flow" ref={flowRef}>
      {children}
      <svg
        ref={svgRef}
        className="landing-thread"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path ref={baseRef} className="landing-thread-base" />
        <path ref={progressRef} className="landing-thread-progress" />
        <g ref={beadRef} className="landing-thread-bead-group" style={{ opacity: 0 }}>
          <circle className="landing-thread-bead-halo" r="10" />
          <circle className="landing-thread-bead" r="3.4" />
        </g>
      </svg>
      <svg
        ref={nodesSvgRef}
        className="landing-thread-nodes"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        {nodes.map((node, index) => (
          <g
            key={`${index}-${node.x}-${node.y}`}
            className={`thread-node${node.end ? " thread-node-end" : ""}`}
            transform={`translate(${rounded(node.x)} ${rounded(node.y)})`}
          >
            <circle className="thread-node-halo" r="9" />
            <circle className="thread-node-dot" r="3.2" />
          </g>
        ))}
      </svg>
    </div>
  );
}
