import { NextResponse } from "next/server";

const ALLOWED_ROLES = new Set(["company_admin", "headhunter", "candidate"]);

function resolveApiUrl(reqUrl: string) {
  const base =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.API_URL ||
    "cme-monolith.vercel.app/api";
  try {
    new URL(base);
    return base.replace(/\/$/, "");
  } catch {
    const u = new URL(reqUrl);
    return new URL(base, u.origin).toString().replace(/\/$/, "");
  }
}

/** Mensajes en español para los motivos que devuelve el backend al registrarse. */
function friendlySignupError(code: string, status: number): string {
  const c = code.toLowerCase();
  if (c.includes("email_rate_limit")) {
    return "Se enviaron demasiados correos de confirmación en poco tiempo. Espera unos minutos e inténtalo de nuevo.";
  }
  if (c.includes("email_already_registered") || c.includes("already") || status === 409) {
    return "Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña.";
  }
  if (c.includes("weak_password")) return "La contraseña es muy débil. Usa al menos 8 caracteres con letras y números.";
  if (c.includes("email_invalid")) return "El correo no es válido.";
  if (c.includes("role_not_allowed")) return "Ese tipo de cuenta no está permitido.";
  if (status >= 500) return "No pudimos crear la cuenta por un problema del servidor. Inténtalo de nuevo en unos minutos.";
  return code;
}

function isValidEmail(email: unknown): email is string {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req: Request) {
  try {
    const { email, password, fullName, phone, role } = await req.json();

    const normalizedRole = String(role || "").trim();
    if (!ALLOWED_ROLES.has(normalizedRole)) {
      return NextResponse.json(
        { error: `Role inválido. Usa uno de: ${[...ALLOWED_ROLES].join(", ")}` },
        { status: 400 }
      );
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Email inválido" }, { status: 400 });
    }
    if (typeof password !== "string" || password.length < 6) {
      return NextResponse.json(
        { error: "Password requerido (mínimo 6 caracteres)" },
        { status: 400 }
      );
    }
    if (!fullName || typeof fullName !== "string") {
      return NextResponse.json({ error: "fullName es requerido" }, { status: 400 });
    }
    if (!phone || typeof phone !== "string") {
      return NextResponse.json({ error: "phone es requerido" }, { status: 400 });
    }

    const API = resolveApiUrl(req.url);

    const upstream = await fetch(`${API}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      // el backend espera full_name (snake_case); se envían ambos por compatibilidad
      body: JSON.stringify({ email, password, full_name: fullName, fullName, phone, role: normalizedRole }),
      cache: "no-store",
      credentials: "include",
    });

    const raw = await upstream.text();
    let data: any = null;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      return NextResponse.json(
        { error: "upstream_not_json", details: raw?.slice(0, 300) },
        { status: 502 }
      );
    }

    if (!upstream.ok) {
      // Nest manda el motivo en "message" ("error" es solo el nombre del código HTTP)
      const rawMsg = Array.isArray(data?.message) ? data.message[0] : data?.message;
      const msg = String(rawMsg || data?.error || `auth_signup_upstream_${upstream.status}`);
      // registro de diagnóstico sin datos sensibles (nunca la contraseña)
      console.error("[register] upstream_not_ok", { status: upstream.status, msg, role: normalizedRole });
      const status = /conflict|already|23505/i.test(String(msg)) ? 409 : upstream.status || 400;
      return NextResponse.json({ error: friendlySignupError(msg, status), code: msg }, { status });
    }

    const user = data?.user || data?.profile || null;
    const session = data?.session || data;

    const accessToken =
      session?.access_token || session?.accessToken || session?.access || data?.access_token;
    const refreshToken =
      session?.refresh_token || session?.refreshToken || session?.refresh || data?.refresh_token;

    if (!accessToken) {
      // algunos backends devuelven user pero no token: en ese caso solo devolvemos el user
      return NextResponse.json({ user }, { status: 201 });
    }

    const res = NextResponse.json({ user }, { status: 201 });

    // TTLs: 1h access; 7d refresh
    res.cookies.set("access_token", String(accessToken), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60,
    });

    if (refreshToken) {
      res.cookies.set("refresh_token", String(refreshToken), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }

    return res;
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
