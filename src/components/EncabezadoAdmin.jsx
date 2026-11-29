/**
 * EncabezadoAdmin.jsx — Encabezado de las páginas de gestión del admin.
 * Título + botón "Volver al panel" + botón de acción "Agregar" (opcional:
 * solo se muestra si la página recibe onAgregar).
 */
import { Link } from "react-router-dom";

export default function EncabezadoAdmin({ titulo, onAgregar, textoAccion = "Agregar contenido", guardando = false }) {
  return (
    <div className="d-flex justify-content-between align-items-center mb-4">
      <h2 className="h3 fw-bold">{titulo}</h2>
      <div className="d-flex gap-2">
        <Link to="/admin" className="btn btn-outline-light">
          <i className="bi bi-arrow-left me-2" />
          Volver al panel
        </Link>
        {onAgregar && (
          <button type="button" className="btn btn-danger" onClick={onAgregar} disabled={guardando}>
            <i className="bi bi-plus-lg me-2" />
            {textoAccion}
          </button>
        )}
      </div>
    </div>
  );
}
