export default function BotonLike({ likes, dioLike, onLike }) {
  return (
    <button
      type="button"
      className={`btn btn-sm ${
        dioLike ? "btn-danger" : "btn-outline-danger"
      }`}
      onClick={onLike}
    >
      <i
        className={`bi ${
          dioLike ? "bi-heart-fill" : "bi-heart"
        } me-1`}
      />
      {likes}
    </button>
  );
}