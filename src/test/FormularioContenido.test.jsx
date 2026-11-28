/**
 * Tests de FormularioContenido (crear/editar contenido en el admin).
 * Vitest + React Testing Library: se prueban los comportamientos visibles del
 * formulario (campos, chips, autocompletar, validación y payload) sin tocar su estado interno.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FormularioContenido from "../components/FormularioContenido";
import {
    listarDirectores,
    listarFormatos,
    listarGeneros,
    listarReparto,
    obtenerOCrearDirector,
    obtenerOCrearReparto,
} from "../api/contenido";

// Se simula el servicio de contenido: el formulario solo debe consumir sus funciones,
// sin depender del backend ni del fetch.
vi.mock("../api/contenido", () => ({
    listarGeneros: vi.fn(),
    listarFormatos: vi.fn(),
    listarDirectores: vi.fn(),
    listarReparto: vi.fn(),
    obtenerOCrearDirector: vi.fn(),
    obtenerOCrearReparto: vi.fn(),
}));

// Catálogos de ejemplo que el formulario carga al montar.
const GENEROS = [
    { id: 1, nombre: "Drama" },
    { id: 2, nombre: "Acción" },
];
const FORMATOS = [
    { id: 10, nombre: "2D" },
    { id: 11, nombre: "IMAX" },
];
const DIRECTORES = [{ id: 20, nombre: "director test" }];
const REPARTO = [{ id: 30, nombre: "actor test" }];

// Prepara las respuestas del servicio para que el formulario termine de cargar.
function prepararCatalogos() {
    listarGeneros.mockResolvedValue(GENEROS);
    listarFormatos.mockResolvedValue(FORMATOS);
    listarDirectores.mockResolvedValue(DIRECTORES);
    listarReparto.mockResolvedValue(REPARTO);
}

// Rellena los campos básicos obligatorios (título, duración, clasificación, imagen, sinopsis).
function rellenarCamposBasicos() {
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "titulo test" } });
    fireEvent.change(screen.getByLabelText("Duración"), { target: { value: "120" } });
    fireEvent.change(screen.getByLabelText("Clasificación"), { target: { value: "14" } });
    fireEvent.change(screen.getByLabelText("Imagen (URL)"), { target: { value: "https://example.com/p.jpg" } });
    fireEvent.change(screen.getByLabelText("Sinopsis"), { target: { value: "Una sinopsis de prueba." } });
}

// Contenido de ejemplo para el modo edición (incluye campos crudos y relaciones).
const CONTENIDO_A_EDITAR = {
    id: 777,
    tipo: "cine",
    titulo: "titulo test",
    genero: ["Drama"],
    duracion: "2h 28m",
    clasificacion: "+14",
    formatos: ["2D"],
    director: "director test",
    reparto: "",
    valoracion: 4.5,
    imagen: "https://example.com/original.jpg",
    sinopsis: "Sinopsis original.",
    activo: true,
    destacado: false,
    duracionMinutos: 148,
    clasificacionEdad: 14,
    relaciones: {
        generos: [{ id: 1, nombre: "Drama" }],
        directores: [{ id: 20, nombre: "director test" }],
        formatos: [{ id: 10, nombre: "2D" }],
        repartos: [],
    },
};

beforeEach(() => {
    vi.clearAllMocks();
    prepararCatalogos();
});

describe("FormularioContenido — carga", () => {
    it("muestra el formulario con sus campos tras cargar los catálogos", async () => {
        render(<FormularioContenido tipo="pelicula" onGuardar={vi.fn()} onCancelar={vi.fn()} />);

        // findByText espera (async) a que desaparezca el spinner y aparezca el formulario.
        // Ojo: Modal.Title renderiza un div (clase modal-title), no un h1/h2 con rol heading.
        expect(await screen.findByText(/nueva película/i)).toBeTruthy();
        expect(screen.getByLabelText("Título")).toBeTruthy();
        expect(screen.getByLabelText("Duración")).toBeTruthy();
    });

    it("muestra el estado de carga mientras llegan los catálogos", () => {
        // Promesa que nunca se resuelve: el formulario debe quedarse "cargando"
        listarGeneros.mockReturnValue(new Promise(() => {}));
        render(<FormularioContenido tipo="pelicula" onGuardar={vi.fn()} onCancelar={vi.fn()} />);

        expect(screen.getByText("Cargando formulario…")).toBeTruthy();
    });

    it("muestra un error si los catálogos no se pueden cargar", async () => {
        listarGeneros.mockRejectedValue(new Error("falló"));
        render(<FormularioContenido tipo="pelicula" onGuardar={vi.fn()} onCancelar={vi.fn()} />);

        expect(await screen.findByText(/no se pudieron cargar los catálogos/i)).toBeTruthy();
    });

    it("adapta los textos al tipo obra_teatro", async () => {
        render(<FormularioContenido tipo="obra_teatro" onGuardar={vi.fn()} onCancelar={vi.fn()} />);

        expect(await screen.findByText(/nueva obra/i)).toBeTruthy();
    });
});

describe("FormularioContenido — clasificación", () => {
    it("ofrece solo TE, TE+7, +14 y +18 en un select (sin escritura manual)", async () => {
        render(<FormularioContenido tipo="pelicula" onGuardar={vi.fn()} onCancelar={vi.fn()} />);
        const select = await screen.findByLabelText("Clasificación");

        // Es un select nativo: el navegador impide escribir texto libre
        expect(select.tagName).toBe("SELECT");
        const etiquetas = Array.from(select.options).map((opcion) => opcion.textContent);
        expect(etiquetas).toEqual(["Selecciona…", "TE", "TE+7", "+14", "+18"]);
    });
});

describe("FormularioContenido — géneros (desplegable + chips)", () => {
    it("agrega géneros como chips al elegirlos y los quita del desplegable", async () => {
        render(<FormularioContenido tipo="pelicula" onGuardar={vi.fn()} onCancelar={vi.fn()} />);
        const desplegable = await screen.findByLabelText("Géneros (uno o más)");

        // Elegir una opción del select la agrega como chip (estilo "agregar", no "toggle")
        fireEvent.change(desplegable, { target: { value: "1" } });
        expect(screen.getByRole("button", { name: /drama ✕/i })).toBeTruthy();

        // El género ya elegido deja de ofrecerse en el desplegable (evita duplicados)
        const opciones = Array.from(desplegable.options).map((opcion) => opcion.textContent);
        expect(opciones).not.toContain("Drama");
    });

    it("quitar el chip devuelve el género al desplegable", async () => {
        render(<FormularioContenido tipo="pelicula" onGuardar={vi.fn()} onCancelar={vi.fn()} />);
        const desplegable = await screen.findByLabelText("Géneros (uno o más)");

        fireEvent.change(desplegable, { target: { value: "1" } });
        fireEvent.click(screen.getByRole("button", { name: /drama ✕/i }));

        // El chip desaparece y la opción vuelve a estar disponible
        expect(screen.queryByRole("button", { name: /drama ✕/i })).toBeNull();
        const opciones = Array.from(desplegable.options).map((opcion) => opcion.textContent);
        expect(opciones).toContain("Drama");
    });
});

describe("FormularioContenido — autocompletar (directores y reparto)", () => {
    it("sugiere los existentes mientras se escribe", async () => {
        render(<FormularioContenido tipo="pelicula" onGuardar={vi.fn()} onCancelar={vi.fn()} />);
        const campo = await screen.findByLabelText("Directores (uno o más)");

        fireEvent.change(campo, { target: { value: "director" } });

        // La sugerencia aparece en la lista flotante (coincide sin distinguir mayúsculas)
        expect(await screen.findByRole("button", { name: "director test" })).toBeTruthy();
    });

    it("elegir una sugerencia la agrega como chip existente (reutiliza su id)", async () => {
        render(<FormularioContenido tipo="pelicula" onGuardar={vi.fn()} onCancelar={vi.fn()} />);
        const campo = await screen.findByLabelText("Directores (uno o más)");

        fireEvent.change(campo, { target: { value: "director" } });
        // onMouseDown (no click) para que se ejecute antes de que el input pierda el foco
        fireEvent.mouseDown(await screen.findByRole("button", { name: "director test" }));

        // El chip existe (sin la marca "· nuevo")
        expect(screen.getByRole("button", { name: /director test ✕/i })).toBeTruthy();
        expect(screen.queryByText(/· nuevo/)).toBeNull();
    });

    it("un nombre que no existe se agrega como nuevo con Enter", async () => {
        render(<FormularioContenido tipo="pelicula" onGuardar={vi.fn()} onCancelar={vi.fn()} />);
        const campo = await screen.findByLabelText("Directores (uno o más)");

        fireEvent.change(campo, { target: { value: "director test 2" } });
        fireEvent.keyDown(campo, { key: "Enter" });

        // El chip queda marcado como nuevo (se creará al guardar)
        expect(screen.getByRole("button", { name: /director test 2 · nuevo ✕/i })).toBeTruthy();
    });

    it("no permite duplicar un elemento ya seleccionado", async () => {
        render(<FormularioContenido tipo="pelicula" onGuardar={vi.fn()} onCancelar={vi.fn()} />);
        const campo = await screen.findByLabelText("Directores (uno o más)");

        fireEvent.change(campo, { target: { value: "director" } });
        fireEvent.mouseDown(await screen.findByRole("button", { name: "director test" }));

        // Segundo intento con el mismo nombre: debe ignorarse
        fireEvent.change(campo, { target: { value: "director test" } });
        fireEvent.keyDown(campo, { key: "Enter" });

        expect(screen.getAllByRole("button", { name: /director test ✕/i })).toHaveLength(1);
    });
});

describe("FormularioContenido — validación y envío", () => {
    it("exige al menos un elemento en géneros, formatos, directores y reparto", async () => {
        const onGuardar = vi.fn();
        render(<FormularioContenido tipo="pelicula" onGuardar={onGuardar} onCancelar={vi.fn()} />);
        await screen.findByLabelText("Título");

        // Campos básicos llenos, pero los 4 grupos vacíos
        rellenarCamposBasicos();
        fireEvent.click(screen.getByRole("button", { name: /guardar película/i }));

        // La validación propia muestra el error y NO se llama a onGuardar
        expect(await screen.findByText(/deben tener al menos un elemento/i)).toBeTruthy();
        expect(onGuardar).not.toHaveBeenCalled();
    });

    it("al guardar entrega el request con los ids de las relaciones (modo creación)", async () => {
        const onGuardar = vi.fn();
        // El reparto nuevo se crea en el servicio; devuelve su id asignado
        obtenerOCrearReparto.mockResolvedValue({ id: 99, nombre: "actor test 2" });

        render(<FormularioContenido tipo="pelicula" onGuardar={onGuardar} onCancelar={vi.fn()} />);
        await screen.findByLabelText("Título");

        rellenarCamposBasicos();

        // Género por desplegable
        fireEvent.change(screen.getByLabelText("Géneros (uno o más)"), { target: { value: "1" } });
        // Formato por chip de la barra (alternar)
        fireEvent.click(screen.getByRole("button", { name: "2D" }));
        // Director existente por sugerencia
        fireEvent.change(screen.getByLabelText("Directores (uno o más)"), { target: { value: "director" } });
        fireEvent.mouseDown(await screen.findByRole("button", { name: "director test" }));
        // Reparto nuevo por Enter
        fireEvent.change(screen.getByLabelText("Reparto (uno o más)"), { target: { value: "actor test 2" } });
        fireEvent.keyDown(screen.getByLabelText("Reparto (uno o más)"), { key: "Enter" });

        fireEvent.click(screen.getByRole("button", { name: /guardar película/i }));

        // El request final lleva ids de relaciones y los valores crudos del backend
        await waitFor(() =>
            expect(onGuardar).toHaveBeenCalledWith({
                titulo: "titulo test",
                tipoContenido: "pelicula",
                duracionMinutos: 120,
                clasificacionEdad: 14,
                sinopsis: "Una sinopsis de prueba.",
                posterUrl: "https://example.com/p.jpg",
                valoracion: null,
                generoIds: [1],
                directorIds: [20],
                formatoIds: [10],
                repartoIds: [99],
            })
        );

        // El director existente NO pasa por "crear" (anti-duplicados); el nuevo sí
        expect(obtenerOCrearDirector).not.toHaveBeenCalled();
        expect(obtenerOCrearReparto).toHaveBeenCalledWith("actor test 2", REPARTO);
    });
});

describe("FormularioContenido — modo edición", () => {
    it("precarga los datos del contenido a editar", async () => {
        render(
            <FormularioContenido
                tipo="pelicula"
                contenido={CONTENIDO_A_EDITAR}
                onGuardar={vi.fn()}
                onCancelar={vi.fn()}
            />
        );

        expect(await screen.findByText(/editar película/i)).toBeTruthy();
        expect(screen.getByLabelText("Título")).toHaveValue("titulo test");
        // El valor crudo en minutos, no el texto "2h 28m"
        expect(screen.getByLabelText("Duración")).toHaveValue(148);
        expect(screen.getByLabelText("Clasificación")).toHaveValue("14");
        // Las relaciones precargan como chips ya existentes
        expect(screen.getByRole("button", { name: /drama ✕/i })).toBeTruthy();
        expect(screen.getByRole("button", { name: /director test ✕/i })).toBeTruthy();
    });
});
