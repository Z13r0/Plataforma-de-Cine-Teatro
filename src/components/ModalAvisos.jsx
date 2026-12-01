/**
 * ModalAvisos.jsx — Modal flotante de avisos para las acciones del admin.
 * Muestra el resultado de una operación (éxito o error) y se cierra con
 * "Aceptar", la ✕, ESC o un clic fuera.
 */
import Modal from "react-bootstrap/Modal";

// Presentación del aviso según el tipo de resultado.
const PRESENTACION = {
  success: { titulo: "Operación exitosa", icono: "bi-check-circle-fill text-success" },
  danger: { titulo: "Error", icono: "bi-x-octagon-fill text-danger" },
};

export default function ModalAvisos({ mensaje, onCerrar }) {
  const presentacion = PRESENTACION[mensaje?.tipo] ?? PRESENTACION.danger;

  return (
    <Modal show onHide={onCerrar} centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <i className={`bi ${presentacion.icono} me-2`} />
          {presentacion.titulo}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>{mensaje?.texto}</Modal.Body>
      <Modal.Footer>
        <button type="button" className="btn btn-danger" onClick={onCerrar}>
          Aceptar
        </button>
      </Modal.Footer>
    </Modal>
  );
}
