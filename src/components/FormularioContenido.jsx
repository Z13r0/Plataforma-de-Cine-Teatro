import { useEffect, useState } from "react";
import Modal from "react-bootstrap/Modal";
import {
  listarDirectores,
  listarFormatos,
  listarGeneros,
  listarReparto,
  obtenerOCrearDirector,
  obtenerOCrearReparto,
} from "../api/contenido";

// Opciones del select de clasificación por edad (valor real del backend).
const CLASIFICACIONES = [
  { valor: 0, etiqueta: "TE" },
  { valor: 7, etiqueta: "TE+7" },
  { valor: 14, etiqueta: "+14" },
  { valor: 18, etiqueta: "+18" },
];

// Compara nombres sin distinguir mayúsculas ni espacios al borde.
function comparable(texto) {
  return String(texto).trim().toLowerCase();
}

// ===== PIEZAS INTERNAS DEL FORMULARIO =====

// Barra de chips multi-select para elegir varios elementos existentes (géneros, formatos).
function ChipsSeleccion({ titulo, opciones, seleccion, onAlternar }) {
  return (
    <div className="mb-3">
      <label className="form-label">{titulo}</label>
      <div className="d-flex flex-wrap gap-2">
        {opciones.map((opcion) => {
          const activo = seleccion.some((item) => item.id === opcion.id);
          return (
            <button
              key={opcion.id}
              type="button"
              className={`btn btn-sm ${activo ? "btn-secondary" : "btn-outline-secondary"}`}
              onClick={() => onAlternar(opcion)}
            >
              {opcion.nombre}
            </button>
          );
        })}
        {opciones.length === 0 && (
          <span className="text-secondary small">Sin opciones disponibles</span>
        )}
      </div>
    </div>
  );
}

// Desplegable que agrega elementos como chips (géneros): al elegir uno se agrega
// a la selección y el desplegable vuelve a su estado inicial. Los chips se quitan con ✕.
function CampoDesplegable({ titulo, placeholder, opciones, seleccion, onCambiar }) {
  const disponibles = opciones.filter(
    (opcion) => !seleccion.some((item) => item.id === opcion.id)
  );

  const agregar = (evento) => {
    const id = Number(evento.target.value);
    const opcion = opciones.find((item) => item.id === id);
    if (opcion) {
      onCambiar([...seleccion, opcion]);
    }
  };

  const quitar = (item) => onCambiar(seleccion.filter((otro) => otro.id !== item.id));

  return (
    <div className="mb-3">
      <label className="form-label">{titulo}</label>
      <select
        className="form-select"
        aria-label={titulo}
        value=""
        onChange={agregar}
        disabled={disponibles.length === 0}
      >
        <option value="">{placeholder}</option>
        {disponibles.map((opcion) => (
          <option key={opcion.id} value={opcion.id}>
            {opcion.nombre}
          </option>
        ))}
      </select>
      <div className="d-flex flex-wrap gap-2 mt-2">
        {seleccion.map((item) => (
          <button
            key={item.id}
            type="button"
            className="btn btn-sm btn-secondary"
            title="Quitar"
            onClick={() => quitar(item)}
          >
            {item.nombre} ✕
          </button>
        ))}
      </div>
    </div>
  );
}

// Campo con sugerencias para agregar varios elementos (directores, reparto):
// si el texto coincide con uno existente se reutiliza su id; si no, se marca como nuevo.
function CampoAutocompletar({ titulo, placeholder, opciones, seleccion, onCambiar }) {
  const [texto, setTexto] = useState("");

  const sugerencias =
    texto.trim() === ""
      ? []
      : opciones
          .filter((opcion) => comparable(opcion.nombre).includes(comparable(texto)))
          .filter((opcion) => !seleccion.some((item) => item.id === opcion.id))
          .slice(0, 6);

  const agregar = (nombre, id = null) => {
    const limpio = String(nombre).trim();
    if (limpio === "") return;
    if (seleccion.some((item) => comparable(item.nombre) === comparable(limpio))) return;
    onCambiar([...seleccion, { id, nombre: limpio }]);
    setTexto("");
  };

  const quitar = (item) => onCambiar(seleccion.filter((otro) => otro !== item));

  return (
    <div className="mb-3">
      <label className="form-label">{titulo}</label>
      <input
        type="text"
        className="form-control"
        aria-label={titulo}
        placeholder={placeholder}
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
        onKeyDown={(evento) => {
          if (evento.key === "Enter") {
            evento.preventDefault();
            agregar(texto);
          }
        }}
      />
      {sugerencias.length > 0 && (
        <ul className="list-group position-absolute mt-1" style={{ zIndex: 10, maxWidth: "400px" }}>
          {sugerencias.map((opcion) => (
            <button
              key={opcion.id}
              type="button"
              className="list-group-item list-group-item-action"
              onMouseDown={() => agregar(opcion.nombre, opcion.id)}
            >
              {opcion.nombre}
            </button>
          ))}
        </ul>
      )}
      <div className="d-flex flex-wrap gap-2 mt-2">
        {seleccion.map((item) => (
          <button
            key={item.id ?? `nuevo-${item.nombre}`}
            type="button"
            className={"btn btn-sm btn-secondary"}
            title={item.id ? "Existente en la base de datos" : "Se creará al guardar"}
            onClick={() => quitar(item)}
          >
            {item.nombre} {item.id ? "✕" : "· nuevo ✕"}
          </button>
        ))}
      </div>
    </div>
  );
}

// ===== FORMULARIO PRINCIPAL =====

// Formulario crear/editar de películas y obras, compartido entre las páginas del admin.
// Se muestra como modal flotante (react-bootstrap).
// Recibe el contenido a editar (modelo de vista con campos crudos) o null para crear.
// onGuardar entrega el request ya resuelto (ids de relaciones incluidos); la página hace la llamada.
export default function FormularioContenido({ tipo, contenido = null, onGuardar, onCancelar, guardando = false }) {
  const esObra = tipo === "obra_teatro";
  const etiquetaTipo = esObra ? "Obra" : "Película";

  const [catalogos, setCatalogos] = useState({ generos: [], formatos: [], directores: [], repartos: [] });
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true);
  const [errorCatalogos, setErrorCatalogos] = useState(false);
  const [error, setError] = useState("");

  const [campos, setCampos] = useState(() => ({
    titulo: contenido?.titulo ?? "",
    duracionMinutos: contenido?.duracionMinutos ?? "",
    clasificacionEdad: contenido?.clasificacionEdad ?? "",
    sinopsis: contenido?.sinopsis ?? "",
    posterUrl: contenido?.imagen ?? "",
    valoracion: contenido?.valoracion ?? "",
  }));

  const [generos, setGeneros] = useState(() => contenido?.relaciones?.generos ?? []);
  const [formatos, setFormatos] = useState(() => contenido?.relaciones?.formatos ?? []);
  const [directores, setDirectores] = useState(() => contenido?.relaciones?.directores ?? []);
  const [repartos, setRepartos] = useState(() => contenido?.relaciones?.repartos ?? []);

  // Carga los catálogos del backend para las chips y el autocompletar.
  useEffect(() => {
    let vivo = true;

    Promise.all([listarGeneros(), listarFormatos(), listarDirectores(), listarReparto()])
      .then(([generosApi, formatosApi, directoresApi, repartosApi]) => {
        if (vivo) {
          setCatalogos({
            generos: generosApi,
            formatos: formatosApi,
            directores: directoresApi,
            repartos: repartosApi,
          });
        }
      })
      .catch(() => {
        if (vivo) setErrorCatalogos(true);
      })
      .finally(() => {
        if (vivo) setCargandoCatalogos(false);
      });

    return () => {
      vivo = false;
    };
  }, []);

  const cambiarCampo = (campo) => (evento) =>
    setCampos((previo) => ({ ...previo, [campo]: evento.target.value }));

  const alternarChip = (setter) => (opcion) =>
    setter((previo) =>
      previo.some((item) => item.id === opcion.id)
        ? previo.filter((item) => item.id !== opcion.id)
        : [...previo, opcion]
    );

  const manejarEnvio = async (evento) => {
    evento.preventDefault();
    setError("");

    if (generos.length === 0 || formatos.length === 0 || directores.length === 0 || repartos.length === 0) {
      setError("Géneros, formatos, directores y reparto deben tener al menos un elemento cada uno.");
      return;
    }

    try {
      // Los elementos nuevos se crean ahora; los existentes se reutilizan por id (sin duplicar).
      const directoresResueltos = await Promise.all(
        directores.map((item) =>
          item.id ? item : obtenerOCrearDirector(item.nombre, catalogos.directores)
        )
      );
      const repartosResueltos = await Promise.all(
        repartos.map((item) =>
          item.id ? item : obtenerOCrearReparto(item.nombre, catalogos.repartos)
        )
      );

      await onGuardar({
        titulo: campos.titulo.trim(),
        tipoContenido: esObra ? "obra_teatro" : "pelicula",
        duracionMinutos: Number(campos.duracionMinutos),
        clasificacionEdad: Number(campos.clasificacionEdad),
        sinopsis: campos.sinopsis.trim(),
        posterUrl: campos.posterUrl.trim(),
        valoracion: campos.valoracion === "" ? null : Number(campos.valoracion),
        generoIds: generos.map((item) => item.id),
        directorIds: directoresResueltos.map((item) => item.id),
        formatoIds: formatos.map((item) => item.id),
        repartoIds: repartosResueltos.map((item) => item.id),
      });
    } catch {
      setError("No se pudieron guardar los directores o el reparto nuevos. Intenta nuevamente.");
    }
  };

  return (
    <Modal show onHide={onCancelar} size="lg" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title>
          {contenido ? "Editar" : "Nueva"} {etiquetaTipo}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {cargandoCatalogos && (
          <div className="text-center py-4">
            <div className="spinner-border text-danger" role="status" />
            <p className="text-secondary mt-2 mb-0">Cargando formulario…</p>
          </div>
        )}

        {errorCatalogos && (
          <p className="text-danger mb-0">
            No se pudieron cargar los catálogos (géneros, formatos, directores, reparto).
            Intenta nuevamente más tarde.
          </p>
        )}

        {!cargandoCatalogos && !errorCatalogos && (
          <form onSubmit={manejarEnvio}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Título</label>
              <input
                type="text"
                className="form-control"
                aria-label="Título"
                value={campos.titulo}
                onChange={cambiarCampo("titulo")}
                required
              />
            </div>

            <div className="col-md-3">
              <label className="form-label">Duración</label>
              <input
                type="number"
                className="form-control"
                aria-label="Duración"
                placeholder="minutos..."
                min="1"
                value={campos.duracionMinutos}
                onChange={cambiarCampo("duracionMinutos")}
                required
              />
            </div>

            <div className="col-md-3">
              <label className="form-label">Clasificación</label>
              <select
                className="form-select"
                aria-label="Clasificación"
                value={campos.clasificacionEdad}
                onChange={cambiarCampo("clasificacionEdad")}
                required
              >
                <option value="">Selecciona…</option>
                {CLASIFICACIONES.map((opcion) => (
                  <option key={opcion.valor} value={opcion.valor}>
                    {opcion.etiqueta}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label">Imagen (URL)</label>
              <input
                type="url"
                className="form-control"
                aria-label="Imagen (URL)"
                value={campos.posterUrl}
                onChange={cambiarCampo("posterUrl")}
                required
              />
            </div>

            <div className="col-md-3">
              <label className="form-label">Valoración</label>
              <input
                type="number"
                placeholder="1.0 a 5.0"
                className="form-control"
                aria-label="Valoración"
                min="1"
                max="5"
                step="0.1"
                value={campos.valoracion}
                onChange={cambiarCampo("valoracion")}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">Sinopsis</label>
              <textarea
                className="form-control"
                aria-label="Sinopsis"
                rows="3"
                value={campos.sinopsis}
                onChange={cambiarCampo("sinopsis")}
                required
              />
            </div>

            <div className="col-md-6">
              <ChipsSeleccion
                titulo="Formatos (uno o más)"
                opciones={catalogos.formatos}
                seleccion={formatos}
                onAlternar={alternarChip(setFormatos)}
              />
            </div>

            <div className="col-md-6">
              <CampoAutocompletar
                titulo="Directores (uno o más)"
                placeholder="Enter para agregar..."
                opciones={catalogos.directores}
                seleccion={directores}
                onCambiar={setDirectores}
              />
              <CampoAutocompletar
                titulo="Reparto (uno o más)"
                placeholder="Enter para agregar..."
                opciones={catalogos.repartos}
                seleccion={repartos}
                onCambiar={setRepartos}
              />
            </div>

            <div className="col-md-6">
              <CampoDesplegable
                titulo="Géneros (uno o más)"
                placeholder="Selecciona un género…"
                opciones={catalogos.generos}
                seleccion={generos}
                onCambiar={setGeneros}
              />
            </div>

            {error && (
              <div className="col-12">
                <div className="alert alert-danger py-2 mb-0">{error}</div>
              </div>
            )}

            <div className="col-12 d-flex gap-2">
              <button type="submit" className="btn btn-success" disabled={guardando}>
                <i className="bi bi-check-lg me-2" />
                {guardando ? "Guardando…" : `Guardar ${etiquetaTipo}`}
              </button>
              <button
                type="button"
                className="btn btn-outline-light"
                onClick={onCancelar}
                disabled={guardando}
              >
                Cancelar
              </button>
            </div>
          </div>
        </form>
        )}
      </Modal.Body>
    </Modal>
  );
}
