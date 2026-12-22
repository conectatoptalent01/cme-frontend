"use client";
import { useEffect } from "react";

/** Registra el service worker para que la app se pueda instalar en el celular. */
export default function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* si falla, la web sigue funcionando normal */
    });
  }, []);
  return null;
}
