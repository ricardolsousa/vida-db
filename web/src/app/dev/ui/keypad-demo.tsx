"use client";

import { useState } from "react";

import { Amount, applyKey, Keypad } from "@/components/vida/keypad";

export function KeypadDemo() {
  const [v, setV] = useState("12.5");
  return (
    <div className="space-y-3">
      <Amount value={v} />
      <Keypad onKey={(k) => setV((x) => applyKey(x, k))} />
    </div>
  );
}
