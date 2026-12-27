"use client";

import { useEffect, useRef } from "react";
import { whenMQ } from "@/components/mq/chrome-client";

/* Mounts the designer's home page markup and starts its motion (js/home.js initHome):
   the dotted hands, the photo player, the fields accordion, the steps, the rail and the comparison. */
export function HomeClient({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let leave: (() => void) | undefined;
    let raf = 0;
    const stop = whenMQ((mq) => {
      raf = requestAnimationFrame(() => {
        leave = mq.home();
      });
    });
    return () => {
      stop();
      cancelAnimationFrame(raf);
      leave?.();
    };
  }, [html]);
  return <div ref={ref} className="mq mq-home" dangerouslySetInnerHTML={{ __html: html }} />;
}
