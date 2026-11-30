/**
 * AuthContext.jsx
 * Sesión del usuario contra el microservicio de usuarios (JWT) a través del Gateway.
 * Se mantiene la misma forma de `user` que usaba el resto de la app:
 *   { id, nombre, email, rol }  con rol = "admin" | "user"
 */
import { createContext, useContext, useMemo, useState } from "react";
import { authApi, borrarSesion, guardarSesion, leerSesion } from "../api/usuarios.js";

const AuthContext = createContext(null);

/** Convierte la respuesta del backend (rol ADMIN/USUARIO) al formato que usa React. */
function aUsuarioLocal(u) {
  return { id: u.id, nombre: u.nombre, email: u.email, rol: String(u.rol).toLowerCase() };
}

/** Lee la fecha de vencimiento (exp, en segundos) del payload del JWT. */
function vencimiento(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.exp * 1000;
  } catch {
    return Date.now() + 15 * 60 * 1000;
  }
}

/** Lee la sesión guardada y descarta el token si ya venció. */
function sesionVigente() {
  const s = leerSesion();
  if (!s || !s.accessToken || !s.user) return null;
  if (s.expiresAt && Date.now() >= s.expiresAt) {
    borrarSesion();
    return null;
  }
  return s;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => sesionVigente()?.user ?? null);

  const abrirSesion = (resp) => {
    const local = aUsuarioLocal(resp.usuario);
    guardarSesion({
      accessToken: resp.accessToken,
      refreshToken: resp.refreshToken,
      expiresAt: vencimiento(resp.accessToken),
      user: local,
    });
    setUser(local);
    return local;
  };

  /** Iniciar sesión. Devuelve una Promise: { ok, user } o { ok:false, error } */
  const login = async (email, password) => {
    try {
      const resp = await authApi.login(String(email).trim().toLowerCase(), password);
      return { ok: true, user: abrirSesion(resp) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  };

  /** Crear cuenta e iniciar sesión al instante. */
  const register = async ({ nombre, email, password }) => {
    try {
      const resp = await authApi.registro(String(nombre).trim(), String(email).trim().toLowerCase(), password);
      return { ok: true, user: abrirSesion(resp) };
    } catch (e) {
      const detalle = Object.values(e.campos || {})[0];
      return { ok: false, error: detalle || e.message };
    }
  };

  const logout = () => {
    borrarSesion();
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user, // null | { id, nombre, email, rol }
      isAdmin: user?.rol === "admin",
      isLoggedIn: !!user,
      login,
      register,
      logout,
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
