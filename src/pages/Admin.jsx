/**
 * Admin.jsx — Panel de administración para gestionar contenido, funciones, usuarios y ventas.
 * Protegido por el guard: solo accesible para usuarios con rol admin.
 */
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.jsx";
import CardPanelAdmin from "../components/CardPanelAdmin.jsx";

// Secciones del panel: agregar una nueva es agregar una entrada a este arreglo.
const SECCIONES = [
  {
    icono: "bi-film",
    titulo: "Películas",
    descripcion: "Gestiona el catálogo de películas en cartelera.",
    ruta: "/admin/peliculas",
    accion: "Ver películas",
  },
  {
    icono: "bi-masks",
    titulo: "Obras de Teatro",
    descripcion: "Administra las obras y funciones teatrales.",
    ruta: "/admin/obras",
    accion: "Ver obras",
  },
  {
    icono: "bi-calendar-event",
    titulo: "Funciones",
    descripcion: "Configura horarios y salas para las funciones.",
    ruta: "/admin/funciones",
    accion: "Ver funciones",
  },
  {
    icono: "bi-people",
    titulo: "Usuarios",
    descripcion: "Consulta los usuarios registrados en el sistema.",
    ruta: "/admin/usuarios",
    accion: "Ver usuarios",
  },
  {
    icono: "bi-ticket-perforated",
    titulo: "Ventas",
    descripcion: "Revisa el historial de ventas y transacciones.",
    ruta: "/admin/ventas",
    accion: "Ver ventas",
  },
];

export default function Admin() {
  const { user, isAdmin } = useAuth();

  // Guard: sin sesión o sin rol admin, redirige al login (navegación SPA, sin recargar)
  if (!user || !isAdmin) {
    return <Navigate to="/login" replace />;
  }

  return (
    <main className="container py-4">
      <div className="row mb-4">
        <div className="col-12">
          <h1 className="h3 fw-bold">Panel de Administración</h1>
          <p className="text-muted">Bienvenido, {user.nombre}</p>
        </div>
      </div>

      <div className="row g-4">
        {SECCIONES.map((seccion) => (
          <CardPanelAdmin key={seccion.ruta} {...seccion} />
        ))}
      </div>
    </main>
  );
}
