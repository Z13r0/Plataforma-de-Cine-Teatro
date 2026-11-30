import { useState, useEffect } from "react";
import Publicaciones from "../components/Publicaciones";
import BotonLike from "../components/BotonLike";
import { useAuth } from "../contexts/AuthContext";

import {
  obtenerPublicaciones,
  crearPublicacion,
  obtenerContadores,
  darLike,
  quitarLike
} from "../services/comunidadService";



export default function Comunidad() {
  const { user, isLoggedIn } = useAuth();

  const [publicaciones, setPublicaciones] = useState([]);  const [titulo, setTitulo] = useState("");

  const [texto, setTexto] = useState("");
  const [categoria, setCategoria] = useState("Cine");
  const [filtro, setFiltro] = useState("Todos");

  const [likesUsuario, setLikesUsuario] = useState([]);
  const [republicadosUsuario, setRepublicadosUsuario] = useState([]);
  const [comentarioAbierto, setComentarioAbierto] = useState({});
  const [nuevoComentarioTexto, setNuevoComentarioTexto] = useState({});

async function cargarPublicaciones() {
  try {
    const datos = await obtenerPublicaciones();

    const publicacionesAdaptadas = await Promise.all(
      datos.map(async (pub) => {
        const contadores = await obtenerContadores(pub.idPublicacion);

        const nombre =
          user && String(user.id) === String(pub.idUsuario)
            ? user.nombre
            : `Usuario ${pub.idUsuario}`;

        return {
          id: pub.idPublicacion,
          usuario: nombre,
          iniciales: nombre.substring(0, 2).toUpperCase(),
          categoria:
            pub.categoria === "CINE" ? "Cine" :
            pub.categoria === "TEATRO" ? "Teatro" : "General",
          fecha: new Date(pub.fechaCreacion).toLocaleString("es-CL"),
          titulo: pub.titulo,
          contenido: pub.contenido,
          likes: contadores.likes,
          republicaciones: contadores.republicaciones,
          comentarios: []
        };
      })
    );

    setPublicaciones(publicacionesAdaptadas);

  } catch (error) {
    console.error("Error al cargar publicaciones:", error);
  }
}

useEffect(() => {
  cargarPublicaciones();
}, [user]);

  
async function publicar(e) {
  e.preventDefault();

  if (!isLoggedIn) {
    alert("Debes iniciar sesión para publicar.");
    return;
  }

  if (!titulo.trim() || !texto.trim()) return;

  try {
    await crearPublicacion(
      titulo.trim(),
      texto.trim(),
      categoria,
      user.id
    );

    setTitulo("");
    setTexto("");

    await cargarPublicaciones();

  } catch (error) {
    console.error(error);
    alert("No se pudo crear la publicación.");
  }
}


  

async function toggleLike(id) {
  if (!isLoggedIn) {
    alert("Debes iniciar sesión para dar like.");
    return;
  }

  const yaTieneLike = likesUsuario.includes(id);

  try {
    if (yaTieneLike) {
      await quitarLike(id, user.id);
    } else {
      await darLike(id, user.id);
    }

    setLikesUsuario((prev) =>
      yaTieneLike
        ? prev.filter((item) => item !== id)
        : [...prev, id]
    );

    const contadores = await obtenerContadores(id);

    setPublicaciones((prev) =>
      prev.map((pub) =>
        pub.id === id
          ? { ...pub, likes: contadores.likes }
          : pub
      )
    );

  } catch (error) {
    console.error("Error al gestionar like:", error);
    alert("No se pudo actualizar el like.");
  }
}



  function toggleRepublicar(id) {
    const yaRepublico = republicadosUsuario.includes(id);

    setRepublicadosUsuario((prev) =>
      yaRepublico ? prev.filter((item) => item !== id) : [...prev, id]
    );

    setPublicaciones((prev) =>
      prev.map((pub) =>
        pub.id === id
          ? {
              ...pub,
              republicaciones: pub.republicaciones + (yaRepublico ? -1 : 1),
            }
          : pub
      )
    );
  }

  function toggleSeccionComentarios(id) {
    setComentarioAbierto((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function agregarComentario(e, pubId) {
    e.preventDefault();
    const textoComentario = nuevoComentarioTexto[pubId];
    if (!textoComentario || !textoComentario.trim()) return;

    const nuevoComentario = {
      id: Date.now(),
      usuario: "TuUsuario",
      texto: textoComentario.trim(),
    };

    setPublicaciones((prev) =>
      prev.map((pub) =>
        pub.id === pubId
          ? { ...pub, comentarios: [...pub.comentarios, nuevoComentario] }
          : pub
      )
    );

    setNuevoComentarioTexto((prev) => ({ ...prev, [pubId]: "" }));
  }

  const publicacionesFiltradas =
    filtro === "Todos"
      ? publicaciones
      : publicaciones.filter((pub) => pub.categoria === filtro);

  
  return (
    <main className="container py-4 text-light flex-grow-1">
      <section className="mb-4">
        <span className="badge bg-danger mb-2">
          <i className="bi bi-people-fill me-1" /> Comunidad
        </span>

        <h1 className="display-5 fw-bold">
          Tu pasión, nuestra comunidad
        </h1>

        <p className="text-secondary">
          Comparte opiniones, descubre recomendaciones y conversa con otros amantes del cine y el teatro.
        </p>
      </section>

      <div className="row g-4">
        <section className="col-lg-8">

          <Publicaciones
            titulo={titulo}
            setTitulo={setTitulo}
            texto={texto}
            setTexto={setTexto}
            categoria={categoria}
            setCategoria={setCategoria}
            publicar={publicar}
          />

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <h2 className="h4 fw-bold mb-0">Conversaciones</h2>

            <div className="btn-group" role="group" aria-label="Filtrar publicaciones">
              {["Todos", "Cine", "Teatro"].map((opcion) => (
                <button
                  key={opcion}
                  type="button"
                  className={`btn btn-sm ${
                    filtro === opcion
                      ? "btn-danger"
                      : "btn-outline-secondary"
                  }`}
                  onClick={() => setFiltro(opcion)}
                >
                  {opcion}
                </button>
              ))}
            </div>
          </div>



          {publicacionesFiltradas.length === 0 ? (
            <div className="alert alert-dark border-secondary">
              No hay publicaciones en esta categoría todavía.
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {publicacionesFiltradas.map((pub) => {
                const dioLike = likesUsuario.includes(pub.id);
                const republico = republicadosUsuario.includes(pub.id);
                const estanAbiertosComentarios = comentarioAbierto[pub.id];

                return (
                  <article key={pub.id} className="card bg-dark border-secondary text-light">
                    <div className="card-body">
                      <div className="d-flex align-items-center gap-3 mb-3">
                        <div
                          className="rounded-circle bg-danger d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                          style={{ width: 44, height: 44 }}
                        >
                          {pub.iniciales}
                        </div>
                        <div className="flex-grow-1">
                          <h3 className="h6 fw-bold mb-0">{pub.usuario}</h3>
                          <small className="text-secondary">{pub.fecha}</small>
                        </div>
                        <span className={`badge ${pub.categoria === "Cine" ? "bg-danger" : "bg-primary"}`}>
                          {pub.categoria}
                        </span>
                      </div>

                      <h4 className="h5 fw-bold">{pub.titulo}</h4>
                      <p className="text-secondary mb-3">{pub.contenido}</p>

                      <div className="d-flex flex-wrap gap-2 border-top border-secondary pt-3">
                       <BotonLike
                        likes={pub.likes}
                        dioLike={dioLike}
                        onLike={() => toggleLike(pub.id)}
                      />

                        <button
                          type="button"
                          className={`btn btn-sm ${republico ? "btn-success" : "btn-outline-success"}`}
                          onClick={() => toggleRepublicar(pub.id)}
                        >
                          <i className="bi bi-arrow-repeat me-1" />
                          {pub.republicaciones}
                        </button>

                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary text-light"
                          onClick={() => toggleSeccionComentarios(pub.id)}
                        >
                          <i className="bi bi-chat-left-text me-1" />
                          {pub.comentarios.length} comentarios
                        </button>
                      </div>

                      {estanAbiertosComentarios && (
                        <div className="mt-3 pt-3 border-top border-secondary">
                          <h5 className="h6 fw-bold mb-2">Comentarios</h5>

                          <div className="d-flex flex-column gap-2 mb-3">
                            {pub.comentarios.map((c) => (
                              <div key={c.id} className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary">
                                <strong className="d-block small text-danger">{c.usuario}</strong>
                                <span className="small text-light">{c.texto}</span>
                              </div>
                            ))}
                          </div>

                          <form
                            onSubmit={(e) => agregarComentario(e, pub.id)}
                            className="d-flex gap-2"
                          >
                            <input
                              type="text"
                              className="form-control form-control-sm bg-dark text-light border-secondary"
                              placeholder="Escribe un comentario..."
                              value={nuevoComentarioTexto[pub.id] || ""}
                              onChange={(e) =>
                                setNuevoComentarioTexto({
                                  ...nuevoComentarioTexto,
                                  [pub.id]: e.target.value,
                                })
                              }
                            />
                            <button type="submit" className="btn btn-sm btn-danger">
                              Responder
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="col-lg-4">
          <div className="card bg-dark border-secondary text-light mb-4">
            <div className="card-body">
              <h2 className="h5 fw-bold mb-3">
                <i className="bi bi-stars text-danger me-2" />
                Tu espacio cultural
              </h2>
              <p className="text-secondary small">
                Un lugar para compartir lo que te apasiona, descubrir nuevas historias y conocer otras perspectivas.
              </p>

              <hr className="border-secondary" />

              <div className="d-flex justify-content-between mb-2">
                <span className="text-secondary">Publicaciones totales</span>
                <strong>{publicaciones.length}</strong>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span className="text-secondary">Cine</span>
                <strong>{publicaciones.filter((p) => p.categoria === "Cine").length}</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Teatro</span>
                <strong>{publicaciones.filter((p) => p.categoria === "Teatro").length}</strong>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}