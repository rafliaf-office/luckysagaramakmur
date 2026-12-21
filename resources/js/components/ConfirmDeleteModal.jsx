import { Button, Modal, Spinner } from 'react-bootstrap';

export default function ConfirmDeleteModal({
  show,
  title = 'Konfirmasi Hapus Data',
  itemName = '',
  message,
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      show={show}
      onHide={loading ? undefined : onCancel}
      centered
      animation
      backdrop={loading ? 'static' : true}
    >
      <Modal.Header closeButton={!loading}>
        <Modal.Title className="h5 d-flex align-items-center gap-2 text-danger">
          <i className="bi bi-exclamation-triangle-fill" aria-hidden="true" />
          <span>{title}</span>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <p className="mb-2">
          {message || (
            <>
              Apakah Anda yakin ingin menghapus{' '}
              {itemName ? <strong>&ldquo;{itemName}&rdquo;</strong> : 'data ini'}?
            </>
          )}
        </p>
        <p className="small text-body-secondary mb-0">
          Tindakan ini bersifat permanen dan tidak dapat dibatalkan.
        </p>
      </Modal.Body>

      <Modal.Footer>
        <Button type="button" variant="outline-secondary" onClick={onCancel} disabled={loading}>
          Batal
        </Button>
        <Button type="button" variant="danger" onClick={onConfirm} disabled={loading}>
          {loading ? (
            <>
              <Spinner animation="border" size="sm" className="me-1" aria-hidden="true" />
              Menghapus...
            </>
          ) : (
            <>
              <i className="bi bi-trash me-1" aria-hidden="true" />
              Ya, Hapus
            </>
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
