import Modal from './Modal.jsx'

export default function ConfirmModal({ title, text, confirmLabel = 'O‘chirish', onConfirm, onClose, busy }) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn btn--danger" onClick={onConfirm} disabled={busy}>{confirmLabel}</button>
        </>
      }
    >
      <p>{text}</p>
    </Modal>
  )
}
