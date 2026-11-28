/**
 * AdminContenido.jsx — Página de gestión de contenido para el admin (compartida).
 * Lista el contenido real del backend en secciones Activas e Inactivas (borrado lógico)
 * con Buscador, y permite destacar (📌), editar (✏️) y desactivar/restaurar (🗑️).
 * Recibe el tipo a gestionar: "pelicula" (cine) o "obra_teatro" (teatro).
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Buscador from "./Buscador";
import Card from "./Card";
import FormularioContenido from "./FormularioContenido";
import {
  actualizarContenido,
  cambiarActivo,
  cambiarDestacado,
  crearContenido,
  listarTodosContenidos,
} from "../api/contenido";
import { filtrarContenido, obtenerGeneros } from "../data/db";

const FILTROS_INICIALES = { texto: "", genero: "", clasificacion: "" };

// Textos y tipo de vista según el contenido gestionado.
const TEXTOS = {
  pelicula: {
    titulo: "Gestión de Películas",
    singular: "película",
    plural: "películas",
    tipoVista: "cine",
  },
  obra_teatro: {
    titulo: "Gestión de Obras de Teatro",
    singular: "obra",
    plural: "obras",
    tipoVista: "teatro",
  },
};

// Botones de acción de cada card: destacar (📌), editar (✏️) y desactivar/restaurar (🗑️).
function AccionesCard({ item, procesando, guardando, onDestacar, onEditar, onActivo }) {
  return (
    <>
      <button
        type="button"
        className={`btn btn-sm ${item.destacado ? "btn-warning" : "btn-outline-warning"}`}
        title={item.destacado ? "Quitar de destacados" : "Destacar en el carrusel"}
        disabled={procesando}
        onClick={() => onDestacar(item)}
      >
        <i className={`bi ${item.destacado ? "bi-pin-fill" : "bi-pin"}`} />
      </button>
      <button
        type="button"
        className="btn btn-sm btn-outline-light"
        title="Editar"
        disabled={procesando || guardando}
        onClick={() => onEditar(item)}
      >
        <i className="bi bi-pencil" />
      </button>
      <button
        type="button"
        className={`btn btn-sm ${item.activo ? "btn-outline-danger" : "btn-outline-success"}`}
        title={item.activo ? "Desactivar (papelera)" : "Restaurar"}
        disabled={procesando}
        onClick={() => onActivo(item)}
      >
        <i className={`bi ${item.activo ? "bi-trash" : "bi-arrow-counterclockwise"}`} />
      </button>
    </>
  );
}

export default function AdminContenido({ tipo }) {
  const textos = TEXTOS[tipo] ?? TEXTOS.pelicula;

  const [contenidos, setContenidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [mensaje, setMensaje] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [editando, setEditando] = useState(null);
  const [agregando, setAgregando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  // Catálogo completo (incluye inactivos) desde el backend, filtrado por tipo.
  useEffect(() => {
    let vivo = true;

    listarTodosContenidos()
      .then((lista) => {
        if (vivo) {
          setContenidos(lista.filter((contenido) => contenido.tipo === textos.tipoVista));
        }
      })
      .catch(() => {
        if (vivo) setError(true);
      })
      .finally(() => {
        if (vivo) setCargando(false);
      });

    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipo]);

  const generos = obtenerGeneros(contenidos);
  const resultados = filtrarContenido(contenidos, filtros);
  const activas = resultados.filter((item) => item.activo);
  const inactivas = resultados.filter((item) => !item.activo);

  // Abre el formulario de creación (cierra el de edición si estuviera abierto).
  const manejarAgregar = () => {
    setEditando(null);
    setAgregando(true);
    setMensaje(null);
  };

  // Guarda un contenido nuevo (POST al backend).
  const manejarCrear = async (datos) => {
    setGuardando(true);
    try {
      const creada = await crearContenido(datos);
      setContenidos((previo) => [...previo, creada]);
      setAgregando(false);
      setMensaje({
        tipo: "success",
        texto: `«${creada.titulo}» se creó correctamente y aparece en la sección de Activas.`,
      });
    } catch {
      setMensaje({
        tipo: "danger",
        texto: `No se pudo crear la ${textos.singular}. Revisa los datos e intenta nuevamente.`,
      });
    } finally {
      setGuardando(false);
    }
  };

  // Abre el formulario de edición con los datos actuales del contenido.
  const manejarEditar = (item) => {
    setAgregando(false);
    setEditando(item);
    setMensaje(null);
  };

  // Guarda la edición de un contenido (PUT al backend).
  const manejarGuardar = async (datos) => {
    setGuardando(true);
    try {
      const actualizado = await actualizarContenido(editando.id, datos);
      setContenidos((previo) =>
        previo.map((item) => (item.id === actualizado.id ? actualizado : item))
      );
      setEditando(null);
      setMensaje({
        tipo: "success",
        texto: `«${actualizado.titulo}» se actualizó correctamente.`,
      });
    } catch {
      setMensaje({
        tipo: "danger",
        texto: `No se pudo actualizar la ${textos.singular}. Revisa los datos e intenta nuevamente.`,
      });
    } finally {
      setGuardando(false);
    }
  };

  // Desactiva (papelera) o restaura un contenido. Al cambiar, la card pasa
  // automáticamente a la sección correspondiente (Activas / Inactivas).
  const manejarActivo = async (item) => {
    if (item.activo) {
      const aceptar = window.confirm(
        `¿Desactivar «${item.titulo}»? Pasará a la sección de Inactivas y dejará de mostrarse al público.`
      );
      if (!aceptar) return;
    }

    setProcesando(true);
    try {
      const actualizado = await cambiarActivo(item.id, !item.activo);
      setContenidos((previo) =>
        previo.map((otro) => (otro.id === actualizado.id ? actualizado : otro))
      );
      setMensaje({
        tipo: "success",
        texto: actualizado.activo
          ? `«${actualizado.titulo}» se restauró y pasó a la sección de Activas.`
          : `«${actualizado.titulo}» se desactivó y pasó a la sección de Inactivas.`,
      });
    } catch {
      setMensaje({
        tipo: "danger",
        texto: "No se pudo cambiar el estado del contenido. Intenta nuevamente.",
      });
    } finally {
      setProcesando(false);
    }
  };

  // Marca o quita el destacado de un contenido (el carrusel de inicio lo muestra).
  const manejarDestacado = async (item) => {
    setProcesando(true);
    try {
      const actualizado = await cambiarDestacado(item.id, !item.destacado);
      setContenidos((previo) =>
        previo.map((otro) => (otro.id === actualizado.id ? actualizado : otro))
      );
      setMensaje({
        tipo: "success",
        texto: actualizado.destacado
          ? `«${actualizado.titulo}» ahora aparece en el carrusel de inicio.`
          : `«${actualizado.titulo}» se quitó de los destacados.`,
      });
    } catch {
      setMensaje({
        tipo: "danger",
        texto: "No se pudo actualizar el destacado. Intenta nuevamente.",
      });
    } finally {
      setProcesando(false);
    }
  };

  const accionesDe = (item) => (
    <AccionesCard
      item={item}
      procesando={procesando}
      guardando={guardando}
      onDestacar={manejarDestacado}
      onEditar={manejarEditar}
      onActivo={manejarActivo}
    />
  );

  return (
    <main className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h3 fw-bold">{textos.titulo}</h2>
        <div className="d-flex gap-2">
          <Link to="/admin" className="btn btn-outline-light">
            <i className="bi bi-arrow-left me-2" />
            Volver al panel
          </Link>
          <button type="button" className="btn btn-danger" onClick={manejarAgregar} disabled={guardando}>
            <i className="bi bi-plus-lg me-2" />
            Agregar contenido
          </button>
        </div>
      </div>

      {editando && (
        <FormularioContenido
          tipo={tipo}
          contenido={editando}
          onGuardar={manejarGuardar}
          onCancelar={() => setEditando(null)}
          guardando={guardando}
        />
      )}

      {agregando && (
        <FormularioContenido
          tipo={tipo}
          contenido={null}
          onGuardar={manejarCrear}
          onCancelar={() => setAgregando(false)}
          guardando={guardando}
        />
      )}

      <Buscador filtros={filtros} onCambiar={setFiltros} generos={generos} />

      {mensaje && (
        <div className={`alert alert-${mensaje.tipo} py-2 d-flex justify-content-between align-items-center`}>
          <span>{mensaje.texto}</span>
          <button type="button" className="btn-close" onClick={() => setMensaje(null)} />
        </div>
      )}

      {cargando && (
        <div className="text-center py-5">
          <div className="spinner-border text-danger" role="status" />
          <p className="text-secondary mt-2">Cargando {textos.plural}…</p>
        </div>
      )}

      {error && (
        <div className="text-center text-white py-5">
          <p className="fs-5">No se pudo cargar el catálogo. Intenta nuevamente más tarde.</p>
        </div>
      )}

      {!cargando && !error && (
        <>
          <h5 className="text-secondary mt-4 mb-3">Activas</h5>
          {activas.length > 0 ? (
            <div className="row g-3">
              {activas.map((item) => (
                <div className="col-md-6 col-lg-4" key={item.id}>
                  <Card contenido={item} destacado={item.destacado} acciones={accionesDe(item)} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-secondary">No hay {textos.plural} activas.</p>
          )}

          <h5 className="text-secondary mt-5 mb-3">Inactivas</h5>
          {inactivas.length > 0 ? (
            <div className="row g-3">
              {inactivas.map((item) => (
                <div className="col-md-6 col-lg-4" key={item.id}>
                  <Card contenido={item} inactiva destacado={item.destacado} acciones={accionesDe(item)} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-secondary">No hay {textos.plural} inactivas.</p>
          )}
        </>
      )}
    </main>
  );
}
