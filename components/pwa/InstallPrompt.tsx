"use client";
import { useEffect, useState } from "react";
import styles from "./pwa.module.css";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "cme_install_dismissed_at";
const DISMISS_DAYS = 14;

function isStandalone(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    // iPhone/iPad
    (navigator as any).standalone === true
  );
}

function isIos(): boolean {
  const ua = navigator.userAgent || "";
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return /iphone|ipad|ipod/i.test(ua) || iPadOs;
}

function recentlyDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/**
 * Aviso para instalar CME en el celular.
 * - Android/Chrome: botón "Instalar" que abre el diálogo del sistema.
 * - iPhone/iPad (Safari): instrucciones, porque iOS no permite un botón de instalación.
 * No aparece si la app ya está instalada o si el usuario lo cerró hace menos de 14 días.
 */
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIos, setShowIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setHidden(false);
    };
    const onInstalled = () => setHidden(true);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    if (isIos()) {
      setShowIos(true);
      setHidden(false);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* sin almacenamiento: solo se oculta esta vez */
    }
    setHidden(true);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => null);
    setDeferred(null);
    setHidden(true);
  };

  if (hidden || (!deferred && !showIos)) return null;

  return (
    <div className={styles.banner} role="dialog" aria-label="Instalar la app CME">
      <img src="/icons/icon-192.png" alt="" className={styles.icon} />
      <div className={styles.text}>
        <strong>Instala CME en tu celular</strong>
        {deferred ? (
          <span>Ábrela como una app, con su ícono en tu pantalla de inicio.</span>
        ) : (
          <span>
            Toca <b>Compartir</b> <span aria-hidden="true">⎋</span> y luego{" "}
            <b>Agregar a pantalla de inicio</b>.
          </span>
        )}
      </div>
      {deferred && (
        <button type="button" className={styles.install} onClick={install}>
          Instalar
        </button>
      )}
      <button type="button" className={styles.close} onClick={dismiss} aria-label="Cerrar">
        ✕
      </button>
    </div>
  );
}
