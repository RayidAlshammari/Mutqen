"use client";

import { useEffect } from "react";
import { whenMQ } from "./chrome-client";

/** Starts the designer's moving backgrounds (canvas[data-gl]) on a page rendered in React. */
export function MqLights() {
  useEffect(() => whenMQ((mq) => mq.lights()), []);
  return null;
}
