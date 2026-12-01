import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import Card from "../components/Card";

const PELICULA = {
    id: 777,
    tipo: "cine",
    titulo: "titulo test",
    genero: ["Acción", "Ciencia Ficción"],
    duracion: "2h 28m",
    clasificacion: "TE+7",
    formatos: ["2D", "IMAX"],
    director: "director test",
    reparto: "actor test",
    valoracion: 4.8,
    imagen: "https://example.com/poster.jpg",
    sinopsis: "Un ladrón que roba secretos corporativos.",
    activo: true,
    destacado: false,
};

// Renderiza la Card con las props que reciba (contenido, acciones, inactiva, destacado).
const renderCard = (props) =>
    render(
        <MemoryRouter>
            <Card {...props} />
        </MemoryRouter>
    );

describe("Card (cine)", () => {
    it("muestra título, géneros, duración y valoración", () => {
        renderCard({ contenido: PELICULA });
        expect(screen.getByText("titulo test")).toBeTruthy();
        expect(screen.getByText("Acción, Ciencia Ficción")).toBeTruthy();
        expect(screen.getByText("2h 28m")).toBeTruthy();
        expect(screen.getByText(/4\.8/)).toBeTruthy();
    });

    it("muestra '—' cuando el contenido no tiene valoración", () => {
        renderCard({ contenido: { ...PELICULA, valoracion: null } });
        expect(screen.getByText(/—/)).toBeTruthy();
    });

    it("no renderiza nada si el contenido es nulo", () => {
        const { container } = renderCard({ contenido: null });
        expect(container.firstChild).toBeNull();
    });

    it("el enlace 'Ver Detalle' apunta al detalle con el tipo y el id", () => {
        renderCard({ contenido: PELICULA });
        const enlace = screen.getByRole("link", { name: /ver detalle/i });
        expect(enlace.getAttribute("href")).toBe("/contenido/cine/777");
    });
});

describe("Card — slot de acciones (modo admin)", () => {
    it("renderiza los botones que recibe en 'acciones' en lugar de 'Ver Detalle'", () => {
        const alDestacar = vi.fn();
        renderCard({
            contenido: PELICULA,
            acciones: <button type="button" onClick={alDestacar}>Destacar</button>,
        });

        // getByRole falla si el botón del slot no aparece
        expect(screen.getByRole("button", { name: "Destacar" })).toBeTruthy();
        // queryByRole devuelve null cuando algo NO debe existir (el enlace público)
        expect(screen.queryByRole("link", { name: /ver detalle/i })).toBeNull();
    });

    it("el botón del slot dispara su handler al hacer clic", () => {
        const alDestacar = vi.fn();
        renderCard({
            contenido: PELICULA,
            acciones: <button type="button" onClick={alDestacar}>Destacar</button>,
        });

        fireEvent.click(screen.getByRole("button", { name: "Destacar" }));
        expect(alDestacar).toHaveBeenCalledTimes(1);
    });

    it("con acciones vacías no muestra botones ni el enlace", () => {
        renderCard({ contenido: PELICULA, acciones: [] });
        expect(screen.queryByRole("link", { name: /ver detalle/i })).toBeNull();
        expect(screen.queryByRole("button")).toBeNull();
    });
});

describe("Card — estado inactivo", () => {
    it("aplica la clase de tono desactivado y el badge 'Inactivo'", () => {
        const { container } = renderCard({ contenido: PELICULA, inactiva: true });

        // Las clases CSS no tienen rol accesible: se consultan sobre el DOM renderizado
        expect(container.querySelector(".card-inactiva")).toBeTruthy();
        expect(screen.getByText("Inactivo")).toBeTruthy();
    });

    it("sin inactiva no muestra el badge 'Inactivo'", () => {
        renderCard({ contenido: PELICULA });
        expect(screen.queryByText("Inactivo")).toBeNull();
    });
});

describe("Card — badge destacado", () => {
    it("muestra el badge 'Destacado' cuando destacado es true", () => {
        renderCard({ contenido: PELICULA, destacado: true });
        expect(screen.getByText("Destacado")).toBeTruthy();
    });

    it("muestra ambos badges si está destacado e inactivo a la vez", () => {
        renderCard({ contenido: PELICULA, destacado: true, inactiva: true });
        expect(screen.getByText("Destacado")).toBeTruthy();
        expect(screen.getByText("Inactivo")).toBeTruthy();
    });
});
