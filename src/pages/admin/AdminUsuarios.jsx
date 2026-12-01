/**
 * AdminUsuarios - Gestión de usuarios registrados (conectado al microservicio de usuarios).
 * Solo accesible para administradores: el backend exige ROLE_ADMIN en /api/usuarios.
 */

import { useCallback, useEffect, useState } from "react";
import { usuariosApi } from "../../api/usuarios.js";
import { useAuth } from "../../contexts/AuthContext.jsx";
import EncabezadoAdmin from "../../components/EncabezadoAdmin";


export default function AdminUsuarios() {
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setError("");
    try {
      setUsuarios(await usuariosApi.listar());
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarRol = async (u) => {
    const rol = u.rol === "ADMIN" ? "USER" : "ADMIN";
    try {
      await usuariosApi.editar(u.id, { nombre: u.nombre, email: u.email, rol });
      cargar();
    } catch (e) {
      setError(e.message);
    }
  };

  const eliminar = async (u) => {
    if (!window.confirm(`¿Desactivar a ${u.nombre}?`)) return;
    try {
      await usuariosApi.eliminar(u.id);
      cargar();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
  <div className="container py-4">
    <EncabezadoAdmin titulo="Gestión de Usuarios" />
      {error && <div className="alert alert-danger py-2">{error}</div>}
      {cargando ? (
        <p className="text-muted">Cargando…</p>
      ) : usuarios.length === 0 ? (
        <div className="card bg-card p-4 text-center">
          <p className="text-muted mb-0">No hay usuarios registrados</p>
        </div>
      ) : (
        <div className="card bg-card">
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-dark table-hover">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Correo</th>
                    <th>Rol</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((u) => (
                    <tr key={u.id}>
                      <td>{u.id}</td>
                      <td>{u.nombre}</td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`badge ${u.rol === "ADMIN" ? "bg-danger" : "bg-primary"}`}>
                          {u.rol.toLowerCase()}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline-light me-2"
                          title="Cambiar rol"
                          onClick={() => cambiarRol(u)}
                        >
                          <i className="bi bi-arrow-repeat" />
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          title="Desactivar"
                          disabled={String(u.id) === String(user?.id)}
                          onClick={() => eliminar(u)}
                        >
                          <i className="bi bi-trash" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
