
export default function Publicaciones({
  titulo,
  setTitulo,
  texto,
  setTexto,
  categoria,
  setCategoria,
  publicar
}) {
  return (
    <div className="card bg-dark border-secondary text-light mb-4">
      <div className="card-body">
        <h2 className="h5 fw-bold mb-3">
          <i className="bi bi-pencil-square text-danger me-2" />
          Crear publicación
        </h2>

        <form onSubmit={publicar}>
          <div className="mb-3">
            <label htmlFor="titulo" className="form-label">
              Título
            </label>

            <input
              id="titulo"
              type="text"
              className="form-control bg-dark text-light border-secondary"
              placeholder="¿De qué quieres opinar hoy?"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              required
              maxLength={100}
            />
          </div>

          <div className="mb-3">
            <label htmlFor="contenido" className="form-label">
              Tu opinión o reseña
            </label>

            <textarea
              id="contenido"
              className="form-control bg-dark text-light border-secondary"
              placeholder="Escribe aquí tus comentarios, críticas o recomendaciones..."
              rows="3"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              required
              maxLength={1000}
            />
          </div>

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div className="d-flex align-items-center gap-2">
              <label htmlFor="categoria" className="form-label mb-0">
                Categoría:
              </label>

              <select
                id="categoria"
                className="form-select form-select-sm bg-dark text-light border-secondary"
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
              >
                <option value="Cine">Cine</option>
                <option value="Teatro">Teatro</option>
              </select>
            </div>

            <button type="submit" className="btn btn-danger">
              <i className="bi bi-send me-2" /> 
              Publicar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
