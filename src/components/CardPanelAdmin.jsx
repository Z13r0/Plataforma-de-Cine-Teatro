/**
 * CardPanelAdmin.jsx — Card de navegación del panel de administración.
 * Muestra una sección del admin (icono, título, descripción) y enlaza a ella.
 * Recibe el contenedor de columna para que el panel solo tenga que mapear datos.
 */
import { Link } from "react-router-dom";

export default function CardPanelAdmin({ icono, titulo, descripcion, ruta, accion }) {
  return (
    <div className="col-md-6 col-lg-4">
      <div className="card bg-card h-100">
        <div className="card-body">
          <h5 className="card-title">
            <i className={`bi ${icono} me-2`} />
            {titulo}
          </h5>
          <p className="card-text text-muted-theme">{descripcion}</p>
          <Link to={ruta} className="btn btn-outline-light w-100">
            {accion}
          </Link>
        </div>
      </div>
    </div>
  );
}
