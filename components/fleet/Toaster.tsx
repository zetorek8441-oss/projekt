"use client";

import { useEffect, useState } from "react";

const EVENT = "flota:toast";

// Call from any client component. The Toaster lives in the root layout, so a message
// sent right before router.push() is still shown on the next page.
export function notify(message: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: message }));
}

export default function Toaster() {
  const [items, setItems] = useState<{ id: number; text: string }[]>([]);

  useEffect(() => {
    let counter = 0;
    const onToast = (e: Event) => {
      const id = ++counter;
      const text = (e as CustomEvent<string>).detail;
      setItems((p) => [...p, { id, text }]);
      setTimeout(() => setItems((p) => p.filter((i) => i.id !== id)), 3500);
    };
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);

  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
      {items.map((i) => (
        <div key={i.id} role="status" className="rise pointer-events-auto flex items-center gap-2 rounded-lg bg-nav px-4 py-3 text-sm font-medium text-white shadow-lg">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-ok-bg text-ok" aria-hidden="true">✓</span>
          {i.text}
        </div>
      ))}
    </div>
  );
}
