/**
 * Tests de CardPanelAdmin (card de navegación del panel de administración).
 * Vitest + React Testing Library: se prueban el renderizado de las props
 * y el enlace de navegación de cada sección.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import CardPanelAdmin from "../components/CardPanelAdmin";

// Sección de ejemplo (misma forma que las del array SECCIONES del panel).
const SECCION = {
    icono: "bi-film",
    titulo: "Películas",
    descripcion: "Gestiona el catálogo de películas en cartelera.",
    ruta: "/admin/peliculas",
    accion: "Ver películas",
};

const renderCard = (props = SECCION) =>
    render(
        <MemoryRouter>
            <CardPanelAdmin {...props} />
        </MemoryRouter>
    );

describe("CardPanelAdmin", () => {
    it("muestra el icono, el título y la descripción de la sección", () => {
        const { container } = renderCard();

        expect(screen.getByText("Películas")).toBeTruthy();
        expect(screen.getByText("Gestiona el catálogo de películas en cartelera.")).toBeTruthy();
        // El icono se dibuja con las clases de bootstrap-icons que llegan por props
        expect(container.querySelector(".bi-film")).toBeTruthy();
    });

    it("el enlace usa el texto de acción y apunta a la ruta de la sección", () => {
        renderCard();

        const enlace = screen.getByRole("link", { name: "Ver películas" });
        expect(enlace.getAttribute("href")).toBe("/admin/peliculas");
    });

    it("renderiza una card independiente por cada sección", () => {
        render(
            <MemoryRouter>
                <CardPanelAdmin {...SECCION} />
                <CardPanelAdmin
                    {...SECCION}
                    icono="bi-people"
                    titulo="Usuarios"
                    descripcion="Consulta los usuarios registrados."
                    ruta="/admin/usuarios"
                    accion="Ver usuarios"
                />
            </MemoryRouter>
        );

        // Cada card muestra sus propios datos y su propio enlace
        expect(screen.getByText("Películas")).toBeTruthy();
        expect(screen.getByText("Usuarios")).toBeTruthy();
        expect(screen.getByRole("link", { name: "Ver usuarios" }).getAttribute("href")).toBe("/admin/usuarios");
    });
});
