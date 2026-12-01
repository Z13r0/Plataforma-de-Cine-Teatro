/**
 * Tests de EncabezadoAdmin (encabezado compartido de las páginas de gestión del admin).
 * Vitest + React Testing Library: título, botón "Volver al panel" y botón de
 * acción "Agregar" (opcional).
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import EncabezadoAdmin from "../components/EncabezadoAdmin";

const renderEncabezado = (props) =>
    render(
        <MemoryRouter>
            <EncabezadoAdmin {...props} />
        </MemoryRouter>
    );

describe("EncabezadoAdmin", () => {
    it("muestra el título y el enlace 'Volver al panel' a /admin", () => {
        renderEncabezado({ titulo: "Gestión de Usuarios" });

        expect(screen.getByText("Gestión de Usuarios")).toBeTruthy();
        const enlace = screen.getByRole("link", { name: /volver al panel/i });
        expect(enlace.getAttribute("href")).toBe("/admin");
    });

    it("con onAgregar muestra el botón con texto por defecto y dispara el handler", () => {
        const onAgregar = vi.fn();
        renderEncabezado({ titulo: "Gestión de Películas", onAgregar });

        const boton = screen.getByRole("button", { name: /agregar contenido/i });
        fireEvent.click(boton);
        expect(onAgregar).toHaveBeenCalledTimes(1);
    });

    it("respeta un texto de acción personalizado", () => {
        renderEncabezado({ titulo: "Gestión de Funciones", onAgregar: vi.fn(), textoAccion: "Agregar Función" });

        expect(screen.getByRole("button", { name: /agregar función/i })).toBeTruthy();
    });

    it("sin onAgregar no muestra el botón de acción (solo título y volver)", () => {
        renderEncabezado({ titulo: "Historial de Ventas" });

        // Páginas como Usuarios o Ventas solo necesitan el botón de volver
        expect(screen.queryByRole("button")).toBeNull();
        expect(screen.getByRole("link", { name: /volver al panel/i })).toBeTruthy();
    });

    it("deshabilita el botón mientras guardando sea true", () => {
        renderEncabezado({ titulo: "Gestión de Películas", onAgregar: vi.fn(), guardando: true });

        expect(screen.getByRole("button", { name: /agregar contenido/i })).toBeDisabled();
    });
});
