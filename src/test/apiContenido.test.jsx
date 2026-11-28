import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    actualizarContenido,
    cambiarActivo,
    cambiarDestacado,
    crearDirector,
    crearContenido,
    crearReparto,
    listarContenidos,
    listarDestacados,
    listarDirectores,
    listarFormatos,
    listarGeneros,
    listarReparto,
    listarTodosContenidos,
    obtenerContenido,
    obtenerOCrearDirector,
    obtenerOCrearReparto,
} from "../api/contenido";

const DTO = {
    idContenido: 3,
    titulo: "titulo test",
    tipoContenido: "pelicula",
    duracionMinutos: 165,
    clasificacionEdad: 7,
    sinopsis: "Una aventura intergaláctica.",
    posterUrl: "https://example.com/poster.jpg",
    activo: true,
    destacado: true,
    valoracion: 4.6,
    generos: [{ idGenero: 1, nombre: "Aventura" }],
    directores: [{ idDirector: 1, nombre: "director test" }],
    formatos: [{ idFormato: 1, tipoFormato: "IMAX" }],
    repartos: [{ idActor: 1, nombreActor: "actor test" }],
};

function respuestaOk(datos) {
    return { ok: true, status: 200, json: async () => datos };
}

function respuestaError(status) {
    return { ok: false, status, json: async () => ({}) };
}

/** Simula fetch devolviendo la respuesta indicada. */
function simularFetch(respuesta) {
    global.fetch = vi.fn().mockResolvedValue(respuesta);
}

beforeEach(() => {
    global.fetch = vi.fn();
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe("listarContenidos", () => {
    it("mapea el catálogo y excluye el contenido inactivo", async () => {
        simularFetch(respuestaOk([DTO, { ...DTO, idContenido: 4, activo: false }]));

        const lista = await listarContenidos();

        expect(lista).toHaveLength(1);
        expect(lista[0]).toMatchObject({
            id: 3,
            tipo: "cine",
            titulo: "titulo test",
            valoracion: 4.6,
        });
        expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/api/v1/contenidos"));
    });

    it("propaga el error si el catálogo no responde", async () => {
        simularFetch(respuestaError(500));

        await expect(listarContenidos()).rejects.toThrow(/Error 500/);
    });
});

describe("obtenerContenido", () => {
    it("devuelve el contenido mapeado", async () => {
        simularFetch(respuestaOk(DTO));

        const contenido = await obtenerContenido(3);

        expect(contenido).toMatchObject({ id: 3, tipo: "cine", titulo: "titulo test" });
        expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/api/v1/contenidos/3"));
    });

    it("devuelve null si el contenido no existe (404)", async () => {
        simularFetch(respuestaError(404));

        expect(await obtenerContenido(999)).toBeNull();
    });

    it("devuelve null si el contenido no está activo", async () => {
        simularFetch(respuestaOk({ ...DTO, activo: false }));

        expect(await obtenerContenido(3)).toBeNull();
    });

    it("propaga errores del servidor distintos de 404", async () => {
        simularFetch(respuestaError(500));

        await expect(obtenerContenido(3)).rejects.toThrow(/Error 500/);
    });
});

describe("listarDestacados", () => {
    it("mapea el contenido destacado", async () => {
        simularFetch(respuestaOk([DTO]));

        const destacados = await listarDestacados();

        expect(destacados).toHaveLength(1);
        expect(destacados[0]).toMatchObject({ id: 3, destacado: true });
        expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/api/v1/contenidos/destacados"));
    });
});

// Request del backend (ContenidoRequestDTO): valores crudos e ids de relaciones.
const REQUEST = {
    titulo: "titulo test",
    tipoContenido: "pelicula",
    duracionMinutos: 165,
    clasificacionEdad: 7,
    sinopsis: "Una aventura intergaláctica.",
    posterUrl: "https://example.com/poster.jpg",
    valoracion: 4.6,
    generoIds: [1],
    directorIds: [1],
    formatoIds: [1],
    repartoIds: [1],
};

describe("crearContenido", () => {
    it("envía un POST con el request en JSON y devuelve el contenido creado", async () => {
        simularFetch(respuestaOk(DTO));

        const creada = await crearContenido(REQUEST);

        // El fetch debe ser POST con el body serializado tal cual
        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/contenidos"),
            expect.objectContaining({
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(REQUEST),
            })
        );
        // La respuesta vuelve en modelo de vista (ya mapeado)
        expect(creada).toMatchObject({ id: 3, tipo: "cine", titulo: "titulo test" });
    });

    it("propaga el error si el backend rechaza los datos", async () => {
        simularFetch(respuestaError(400));

        await expect(crearContenido(REQUEST)).rejects.toThrow(/Error 400/);
    });
});

describe("actualizarContenido", () => {
    it("envía un PUT al contenido indicado con el request", async () => {
        simularFetch(respuestaOk(DTO));

        const actualizada = await actualizarContenido(3, REQUEST);

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/contenidos/3"),
            expect.objectContaining({ method: "PUT", body: JSON.stringify(REQUEST) })
        );
        expect(actualizada.id).toBe(3);
    });
});

describe("cambiarActivo", () => {
    it("activa un contenido con PATCH y query param", async () => {
        simularFetch(respuestaOk({ ...DTO, activo: true }));

        const resultado = await cambiarActivo(3, true);

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/contenidos/3/activo?activo=true"),
            expect.objectContaining({ method: "PATCH" })
        );
        expect(resultado.activo).toBe(true);
    });

    it("desactiva un contenido con PATCH y query param", async () => {
        simularFetch(respuestaOk({ ...DTO, activo: false }));

        const resultado = await cambiarActivo(3, false);

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/contenidos/3/activo?activo=false"),
            expect.objectContaining({ method: "PATCH" })
        );
        expect(resultado.activo).toBe(false);
    });
});

describe("cambiarDestacado", () => {
    it("marca el destacado con PATCH y query param", async () => {
        simularFetch(respuestaOk({ ...DTO, destacado: true }));

        const resultado = await cambiarDestacado(3, true);

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/contenidos/3/destacado?destacado=true"),
            expect.objectContaining({ method: "PATCH" })
        );
        expect(resultado.destacado).toBe(true);
    });

    it("propaga el error si el contenido no existe (404)", async () => {
        simularFetch(respuestaError(404));

        await expect(cambiarDestacado(999, true)).rejects.toThrow(/Error 404/);
    });
});

describe("listarTodosContenidos", () => {
    it("incluye el contenido inactivo (a diferencia de listarContenidos)", async () => {
        simularFetch(respuestaOk([DTO, { ...DTO, idContenido: 4, activo: false }]));

        const lista = await listarTodosContenidos();

        // La vista admin lo ve todo: listarContenidos filtraría el inactivo
        expect(lista).toHaveLength(2);
        expect(lista.map((contenido) => contenido.id)).toEqual([3, 4]);
    });
});

describe("catálogos", () => {
    it("listarGeneros devuelve pares id y nombre", async () => {
        simularFetch(respuestaOk([{ idGenero: 1, nombre: "Drama" }]));

        const generos = await listarGeneros();

        expect(generos).toEqual([{ id: 1, nombre: "Drama" }]);
        expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/api/v1/generos"));
    });

    it("listarFormatos usa tipoFormato como nombre", async () => {
        simularFetch(respuestaOk([{ idFormato: 2, tipoFormato: "IMAX" }]));

        const formatos = await listarFormatos();

        // El backend lo llama tipoFormato; el formulario lo usa como "nombre"
        expect(formatos).toEqual([{ id: 2, nombre: "IMAX" }]);
    });

    it("listarDirectores y listarReparto normalizan sus campos", async () => {
        simularFetch(respuestaOk([{ idDirector: 7, nombre: "director test" }]));
        expect(await listarDirectores()).toEqual([{ id: 7, nombre: "director test" }]);

        simularFetch(respuestaOk([{ idActor: 8, nombreActor: "actor test" }]));
        // El backend lo llama nombreActor; aquí sale como "nombre"
        expect(await listarReparto()).toEqual([{ id: 8, nombre: "actor test" }]);
    });

    it("crearDirector envía POST con el nombre", async () => {
        simularFetch(respuestaOk({ idDirector: 9, nombre: "director test 2" }));

        const creada = await crearDirector("director test 2");

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/directores"),
            expect.objectContaining({
                method: "POST",
                body: JSON.stringify({ nombre: "director test 2" }),
            })
        );
        expect(creada).toEqual({ id: 9, nombre: "director test 2" });
    });

    it("crearReparto envía POST con nombreActor", async () => {
        simularFetch(respuestaOk({ idActor: 10, nombreActor: "actor test 2" }));

        const creada = await crearReparto("actor test 2");

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/repartos"),
            expect.objectContaining({
                method: "POST",
                body: JSON.stringify({ nombreActor: "actor test 2" }),
            })
        );
        expect(creada).toEqual({ id: 10, nombre: "actor test 2" });
    });

    it("obtenerOCrearDirector reutiliza el existente sin crearlo", async () => {
        const existentes = [{ id: 7, nombre: "director test" }];

        const resultado = await obtenerOCrearDirector("director test", existentes);

        // Devuelve el par existente y NO llama al servicio (regla anti-duplicados)
        expect(resultado).toEqual(existentes[0]);
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it("obtenerOCrearDirector crea uno nuevo si no coincide con ninguno", async () => {
        simularFetch(respuestaOk({ idDirector: 9, nombre: "director test 2" }));

        const resultado = await obtenerOCrearDirector(
            "director test 2",
            [{ id: 7, nombre: "director test" }]
        );

        expect(resultado).toEqual({ id: 9, nombre: "director test 2" });
        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/directores"),
            expect.objectContaining({ method: "POST" })
        );
    });

    it("obtenerOCrearDirector compara sin mayúsculas ni espacios al borde", async () => {
        const existentes = [{ id: 7, nombre: "director test" }];

        // "  DIRECTOR TEST " coincide con "director test" → se reutiliza y no se crea
        const resultado = await obtenerOCrearDirector("  DIRECTOR TEST ", existentes);

        expect(resultado).toEqual(existentes[0]);
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it("obtenerOCrearReparto reutiliza o crea según corresponda", async () => {
        const existentes = [{ id: 8, nombre: "actor test" }];

        // Existente: se reutiliza sin crear
        expect(await obtenerOCrearReparto("actor test", existentes)).toEqual(existentes[0]);
        expect(global.fetch).not.toHaveBeenCalled();

        // Nuevo: se crea con nombreActor y la respuesta sale normalizada
        simularFetch(respuestaOk({ idActor: 10, nombreActor: "actor test 2" }));
        const creada = await obtenerOCrearReparto("actor test 2", existentes);
        expect(creada).toEqual({ id: 10, nombre: "actor test 2" });
    });

    it("propaga el error si el servicio de catálogos falla", async () => {
        simularFetch(respuestaError(500));

        await expect(listarGeneros()).rejects.toThrow(/Error 500/);
    });
});
