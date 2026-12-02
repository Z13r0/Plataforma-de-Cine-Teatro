
import { API_BASE_URL } from "../api/config";

const API_URL = `${API_BASE_URL}/api/v1/comunidad`;

const headers = {
    "Content-Type": "application/json",
    "X-User-Id": "1"
};

async function peticion(ruta, opciones = {}) {
    const respuesta = await fetch(`${API_URL}${ruta}`, opciones);

    if (!respuesta.ok) {
        throw new Error(`Error HTTP: ${respuesta.status}`);
    }

    const texto = await respuesta.text();
    return texto ? JSON.parse(texto) : null;
}

// Obtener publicaciones
export function obtenerPublicaciones() {
    return peticion("/publicaciones");
}

// Crear publicación
export function crearPublicacion(titulo, contenido, categoria) {
    return peticion("/publicaciones", {
        method: "POST",
        headers,
        body: JSON.stringify({
            titulo,
            contenido,
            categoria: categoria.toUpperCase(),
            idContenido: null
        })
    });
}

// Dar like
export function darLike(id) {
    return peticion(`/publicaciones/${id}/likes`, {
        method: "POST",
        headers
    });
}

// Quitar like
export function quitarLike(id) {
    return peticion(`/publicaciones/${id}/likes`, {
        method: "DELETE",
        headers
    });
}

// Obtener contadores
export function obtenerContadores(id) {
    return peticion(`/publicaciones/${id}/contadores`);
}
