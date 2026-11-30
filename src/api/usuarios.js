// Microservicio de usuarios: transporte HTTP, sesión (JWT) y administración de usuarios.
// Un solo archivo por microservicio (igual que contenido.js). Todo pasa por el gateway.

import { API_BASE_URL } from "./config";

// ============ SESIÓN (localStorage) ============

const SESSION_KEY = "ct_sesion";

export function leerSesion() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
  } catch {
    return null;
  }
}

export function guardarSesion(sesion) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(sesion));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function borrarSesion() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* almacenamiento no disponible */
  }
}

// ============ TRANSPORTE HTTP ============

// Error con el estado HTTP y el mensaje que devolvió el backend.
export class ApiError extends Error {
  constructor(status, message, campos = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.campos = campos;
  }
}

// Llama al gateway. Agrega el JWT guardado y convierte los errores HTTP en ApiError.
async function pedir(ruta, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = leerSesion()?.accessToken;
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_BASE_URL}${ruta}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor.");
  }

  if (respuesta.status === 204) return null;
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new ApiError(
      respuesta.status,
      datos?.mensaje || "Ocurrió un error inesperado.",
      datos?.campos || {},
    );
  }
  return datos;
}

// ============ AUTENTICACIÓN ============

export const authApi = {
  login: (email, password) =>
    pedir("/api/auth/login", { method: "POST", body: { email, password }, auth: false }),
  registro: (nombre, email, password) =>
    pedir("/api/auth/registro", { method: "POST", body: { nombre, email, password }, auth: false }),
  me: () => pedir("/api/auth/me"),
};

// ============ USUARIOS (solo ADMIN) ============

export const usuariosApi = {
  listar: () => pedir("/api/usuarios"),
  crear: (usuario) => pedir("/api/usuarios", { method: "POST", body: usuario }),
  editar: (id, usuario) => pedir(`/api/usuarios/${id}`, { method: "PUT", body: usuario }),
  eliminar: (id) => pedir(`/api/usuarios/${id}`, { method: "DELETE" }),
};
