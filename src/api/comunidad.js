import { API_BASE_URL } from "./config";
import { leerSesion } from "./usuarios";

const API_URL = `${API_BASE_URL}/api/v1/comunidad`;

// ============ TRANSPORTE HTTP ============

async function peticion(ruta, { method = "GET", body } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };

  const token = leerSesion()?.accessToken;

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(`${API_URL}${ruta}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!respuesta.ok) {
    throw new Error(`Error HTTP: ${respuesta.status}`);
  }

  const texto = await respuesta.text();
  return texto ? JSON.parse(texto) : null;
}

// ============ PUBLICACIONES ============

export async function obtenerPublicaciones() {
  return peticion("/publicaciones");
}

export async function crearPublicacion(titulo, contenido, categoria) {
  return peticion("/publicaciones", {
    method: "POST",
    body: {
      titulo,
      contenido,
      categoria: categoria.toUpperCase(),
      idContenido: null,
    },
  });
}

// ============ LIKES ============

export async function darLike(id) {
  return peticion(`/publicaciones/${id}/likes`, {
    method: "POST",
  });
}

export async function quitarLike(id) {
  return peticion(`/publicaciones/${id}/likes`, {
    method: "DELETE",
  });
}

// ============ CONTADORES ============

export async function obtenerContadores(id) {
  return peticion(`/publicaciones/${id}/contadores`);
}