/**
 * Tests de AdminContenido (página de gestión del admin, compartida por tipo).
 * Vitest + React Testing Library: se prueban las secciones Activas/Inactivas,
 * las acciones de la card (📌 destacar, ✏️ editar, 🗑️ desactivar/restaurar),
 * los modales (formulario y avisos) y los estados de carga/error.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import AdminContenido from "../components/AdminContenido";
import {
    actualizarContenido,
    cambiarActivo,
    cambiarDestacado,
    listarGeneros,
    listarFormatos,
    listarDirectores,
    listarReparto,
    listarTodosContenidos,
    obtenerOCrearDirector,
    obtenerOCrearReparto,
} from "../api/contenido";

// Se simula el servicio de contenido completo: la página no depende del backend.
vi.mock("../api/contenido", () => ({
    listarTodosContenidos: vi.fn(),
    listarGeneros: vi.fn(),
    listarFormatos: vi.fn(),
    listarDirectores: vi.fn(),
    listarReparto: vi.fn(),
    crearContenido: vi.fn(),
    actualizarContenido: vi.fn(),
    cambiarActivo: vi.fn(),
    cambiarDestacado: vi.fn(),
    obtenerOCrearDirector: vi.fn(),
    obtenerOCrearReparto: vi.fn(),
}));

// Modelo de vista de una película (activo y sin destacar, con datos crudos para editar).
const PELICULA_ACTIVA = {
    id: 1,
    tipo: "cine",
    titulo: "titulo test 1",
    genero: ["Acción", "Ciencia Ficción"],
    duracion: "2h 28m",
    clasificacion: "TE+7",
    formatos: ["2D", "IMAX"],
    director: "director test",
    reparto: "actor test",
    valoracion: 4.8,
    imagen: "https://example.com/1.jpg",
    sinopsis: "Un ladrón que roba secretos.",
    activo: true,
    destacado: false,
    duracionMinutos: 148,
    clasificacionEdad: 7,
    relaciones: {
        generos: [{ id: 1, nombre: "Acción" }],
        directores: [{ id: 20, nombre: "director test" }],
        formatos: [{ id: 10, nombre: "2D" }],
        repartos: [{ id: 30, nombre: "actor test" }],
    },
};

// Película desactivada (borrado lógico): debe ir a la sección "Inactivas".
const PELICULA_INACTIVA = { ...PELICULA_ACTIVA, id: 2, titulo: "titulo test 2", activo: false };

// Obra de teatro: NO debe aparecer en la gestión de películas (filtro por tipo).
const OBRA = { ...PELICULA_ACTIVA, id: 101, tipo: "teatro", titulo: "titulo test 3" };

const CATALOGO = [PELICULA_ACTIVA, PELICULA_INACTIVA, OBRA];

// Acota las consultas al contenedor de una card concreta (varias cards comparten botones).
function cardDe(titulo) {
    return screen.getByText(titulo).closest(".card");
}

// Catálogos que el formulario modal carga al abrirse.
function prepararCatalogos() {
    listarGeneros.mockResolvedValue([{ id: 1, nombre: "Acción" }]);
    listarFormatos.mockResolvedValue([{ id: 10, nombre: "2D" }]);
    listarDirectores.mockResolvedValue([{ id: 20, nombre: "director test" }]);
    listarReparto.mockResolvedValue([{ id: 30, nombre: "actor test" }]);
    obtenerOCrearDirector.mockResolvedValue({ id: 20, nombre: "director test" });
    obtenerOCrearReparto.mockResolvedValue({ id: 30, nombre: "actor test" });
}

const renderPagina = (tipo = "pelicula") =>
    render(
        <MemoryRouter>
            <AdminContenido tipo={tipo} />
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    // window.confirm devuelve true por defecto (acepta la confirmación de desactivar)
    vi.spyOn(window, "confirm").mockReturnValue(true);
    listarTodosContenidos.mockResolvedValue(CATALOGO);
    prepararCatalogos();
});

describe("AdminContenido — carga y secciones", () => {
    it("muestra las secciones Activas e Inactivas con sus cards y filtra por tipo", async () => {
        renderPagina();

        expect(await screen.findByText("titulo test 1")).toBeTruthy();
        // Las secciones separan por el estado activo
        expect(screen.getByText("Activas")).toBeTruthy();
        expect(screen.getByText("Inactivas")).toBeTruthy();
        expect(screen.getByText("titulo test 2")).toBeTruthy();
        // La obra (tipo teatro) no aparece en la gestión de películas
        expect(screen.queryByText("titulo test 3")).toBeNull();
    });

    it("las cards inactivas muestran el tono desactivado", async () => {
        const { container } = renderPagina();
        await screen.findByText("titulo test 2");

        // La clase CSS da el tono (grayscale/opacity) y el badge lo indica
        expect(container.querySelector(".card-inactiva")).toBeTruthy();
        expect(screen.getByText("Inactivo")).toBeTruthy();
    });

    it("muestra el estado de carga mientras llega el catálogo", () => {
        listarTodosContenidos.mockReturnValue(new Promise(() => {}));
        renderPagina();

        expect(screen.getByText(/cargando películas/i)).toBeTruthy();
    });

    it("muestra un error si el catálogo no se puede cargar", async () => {
        listarTodosContenidos.mockRejectedValue(new Error("falló"));
        renderPagina();

        expect(await screen.findByText(/no se pudo cargar el catálogo/i)).toBeTruthy();
    });

    it("muestra mensajes de vacío cuando no hay contenido", async () => {
        listarTodosContenidos.mockResolvedValue([]);
        renderPagina();

        expect(await screen.findByText(/no hay películas activas/i)).toBeTruthy();
        expect(screen.getByText(/no hay películas inactivas/i)).toBeTruthy();
    });

    it("adapta los textos al tipo obra_teatro", async () => {
        renderPagina("obra_teatro");

        expect(await screen.findByText("titulo test 3")).toBeTruthy();
        expect(screen.getByText("Gestión de Obras de Teatro")).toBeTruthy();
    });
});

describe("AdminContenido — destacar (📌)", () => {
    it("alterna el destacado, muestra el aviso y actualiza la card", async () => {
        renderPagina();
        await screen.findByText("titulo test 1");

        // IMPORTANTE: configurar el mock ANTES del clic (el handler lo consume al instante)
        cambiarDestacado.mockResolvedValue({ ...PELICULA_ACTIVA, destacado: true });

        // Consulta acotada a la card de la película (otras cards tienen el mismo botón)
        fireEvent.click(within(cardDe("titulo test 1")).getByTitle("Destacar en el carrusel"));

        // Se llama al servicio con el id y el nuevo estado
        await waitFor(() => expect(cambiarDestacado).toHaveBeenCalledWith(1, true));

        // El resultado aparece en el modal de avisos (ModalAvisos)
        expect(await screen.findByText("Operación exitosa")).toBeTruthy();
        expect(screen.getByText(/aparece en el carrusel de inicio/i)).toBeTruthy();

        // La card queda actualizada: badge "Destacado" y el botón cambia de título
        expect(screen.getByText("Destacado")).toBeTruthy();
        expect(within(cardDe("titulo test 1")).getByTitle("Quitar de destacados")).toBeTruthy();

        // "Aceptar" cierra el modal de avisos
        fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
        await waitFor(() => expect(screen.queryByText("Operación exitosa")).toBeNull());
    });

    it("muestra el aviso de error si el servicio falla", async () => {
        renderPagina();
        await screen.findByText("titulo test 1");

        cambiarDestacado.mockRejectedValue(new Error("falló"));
        fireEvent.click(within(cardDe("titulo test 1")).getByTitle("Destacar en el carrusel"));

        expect(await screen.findByText("Error")).toBeTruthy();
        expect(screen.getByText(/no se pudo actualizar el destacado/i)).toBeTruthy();
    });
});

describe("AdminContenido — desactivar y restaurar (🗑️)", () => {
    it("desactivar pide confirmación y mueve la card a Inactivas", async () => {
        renderPagina();
        await screen.findByText("titulo test 1");

        cambiarActivo.mockResolvedValue({ ...PELICULA_ACTIVA, activo: false });
        fireEvent.click(within(cardDe("titulo test 1")).getByTitle("Desactivar (papelera)"));

        // Se confirma antes de tocar el servicio
        expect(window.confirm).toHaveBeenCalled();
        await waitFor(() => expect(cambiarActivo).toHaveBeenCalledWith(1, false));

        // El aviso confirma el movimiento entre secciones
        expect(await screen.findByText(/pasó a la sección de inactivas/i)).toBeTruthy();
        // La card ahora tiene el tono desactivado
        expect(cardDe("titulo test 1").classList.contains("card-inactiva")).toBeTruthy();
    });

    it("si se cancela la confirmación no se desactiva", async () => {
        window.confirm.mockReturnValue(false);
        renderPagina();
        await screen.findByText("titulo test 1");

        fireEvent.click(within(cardDe("titulo test 1")).getByTitle("Desactivar (papelera)"));

        expect(cambiarActivo).not.toHaveBeenCalled();
    });

    it("restaurar no pide confirmación y devuelve la card a Activas", async () => {
        renderPagina();
        await screen.findByText("titulo test 2");

        cambiarActivo.mockResolvedValue({ ...PELICULA_INACTIVA, activo: true });

        // En las inactivas el botón es "Restaurar" (icono de deshacer)
        fireEvent.click(within(cardDe("titulo test 2")).getByTitle("Restaurar"));

        await waitFor(() => expect(cambiarActivo).toHaveBeenCalledWith(2, true));
        // Restaurar no pide confirmación (solo la pide desactivar)
        expect(window.confirm).not.toHaveBeenCalled();
        expect(await screen.findByText(/pasó a la sección de activas/i)).toBeTruthy();
    });
});

describe("AdminContenido — modales crear y editar", () => {
    it("'Agregar contenido' abre el modal de creación", async () => {
        renderPagina();
        await screen.findByText("titulo test 1");

        fireEvent.click(screen.getByRole("button", { name: /agregar contenido/i }));

        // El formulario modal aparece en modo creación
        expect(await screen.findByText(/nueva película/i)).toBeTruthy();
    });

    it("guardar la edición llama a actualizarContenido y muestra el aviso", async () => {
        // Lista de una sola card para localizar el botón Editar sin ambigüedad
        listarTodosContenidos.mockResolvedValue([PELICULA_ACTIVA]);
        renderPagina();
        await screen.findByText("titulo test 1");

        fireEvent.click(within(cardDe("titulo test 1")).getByTitle("Editar"));
        // El modal de edición se abre precargado
        expect(await screen.findByText(/editar película/i)).toBeTruthy();

        actualizarContenido.mockResolvedValue({ ...PELICULA_ACTIVA, titulo: "titulo test 1 editado" });
        // Como la precarga ya trae los 4 grupos con elementos, el formulario está completo
        fireEvent.click(screen.getByRole("button", { name: /guardar película/i }));

        await waitFor(() => expect(actualizarContenido).toHaveBeenCalledTimes(1));
        // El aviso confirma la edición y el modal se cierra
        expect(await screen.findByText(/se actualizó correctamente/i)).toBeTruthy();
        await waitFor(() => expect(screen.queryByText(/editar película/i)).toBeNull());
    });
});
