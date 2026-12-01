export function mapearPublicacion(pub, contadores, user) {
  const nombre =
    user && String(user.id) === String(pub.idUsuario)
      ? user.nombre
      : `Usuario ${pub.idUsuario}`;

  return {
    id: pub.idPublicacion,
    usuario: nombre,
    iniciales: nombre.substring(0, 2).toUpperCase(),

    categoria:
      pub.categoria === "CINE"
        ? "Cine"
        : pub.categoria === "TEATRO"
          ? "Teatro"
          : "General",

    fecha: new Date(pub.fechaCreacion).toLocaleString("es-CL"),
    titulo: pub.titulo,
    contenido: pub.contenido,
    likes: contadores.likes,
    republicaciones: contadores.republicaciones,
    comentarios: [],
  };
}