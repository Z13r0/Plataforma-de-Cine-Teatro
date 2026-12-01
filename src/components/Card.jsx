import { Link } from "react-router-dom";

// Apariencia de la card por tipo de contenido: etiqueta del badge, colores y estilo del botón.
const ESTILOS_POR_TIPO = {
  cine: {
    etiqueta: "Cine",
    insignia: "bg-danger",
    reloj: "text-danger",
    boton: "btn-outline-danger",
  },
  teatro: {
    etiqueta: "Teatro",
    insignia: "bg-primary",
    reloj: "text-primary",
    boton: "btn-outline-primary",
  },
};

/**
 * Card.jsx — Tarjeta de película u obra.
 * Recibe el contenido ya resuelto (modelo de vista) mediante props.
 * acciones: slot opcional de botones que reemplaza al enlace "Ver Detalle" (lo usa el admin).
 * inactiva: tono desactivado para el borrado lógico del admin.
 * destacado: badge de contenido destacado en el carrusel (lo usa el admin).
 */
export default function Card({ contenido, acciones = null, inactiva = false, destacado = false }) {
  if (!contenido) {
    return null;
  }

  const { id, tipo, titulo, genero, duracion, valoracion, imagen } = contenido;
  const descripcion = Array.isArray(genero) ? genero.join(", ") : genero;
  const estilo = ESTILOS_POR_TIPO[tipo] || ESTILOS_POR_TIPO.cine;

  return (
    <div className={`card h-100 bg-secondary bg-opacity-10 border-secondary text-light card-hover shadow-sm${inactiva ? " card-inactiva" : ""}`}>
      <span className={`position-absolute top-0 start-0 m-2 badge ${estilo.insignia}`}>
        {estilo.etiqueta}
      </span>
      {(destacado || inactiva) && (
        <div className="position-absolute top-0 end-0 m-2 d-flex flex-column gap-1 align-items-end">
          {destacado && (
            <span className="badge bg-warning text-dark">Destacado</span>
          )}
          {inactiva && (
            <span className="badge bg-secondary">Inactivo</span>
          )}
        </div>
      )}
      {imagen ? (
        <img
          src={imagen}
          alt={titulo}
          className="card-img-top object-fit-cover"
          style={{ height: "280px" }}
        />
      ) : (
        <div
          className="card-img-top bg-body-secondary d-flex align-items-center justify-content-center"
          style={{ height: "280px" }}
        >
          <i className="bi bi-film fs-1 text-secondary" />
        </div>
      )}
      <div className="card-body d-flex flex-column">
        <h5 className="card-title fw-bold text-truncate">{titulo}</h5>
        <p className="card-text text-secondary small mb-2">{descripcion}</p>
        <div className="d-flex justify-content-between align-items-center small mb-3">
          <span>
            <i className={`bi bi-clock me-1 ${estilo.reloj}`} />
            {duracion}
          </span>
          <span className="badge bg-dark border border-secondary text-warning">
            ⭐ {valoracion ?? "—"}
          </span>
        </div>
        {acciones ? (
          <div className="d-flex gap-2 mt-auto">{acciones}</div>
        ) : (
          <Link
            to={`/contenido/${tipo}/${id}`}
            className={`btn ${estilo.boton} w-100 mt-auto`}>
            Ver Detalle
          </Link>
        )}
      </div>
    </div>
  );
}
