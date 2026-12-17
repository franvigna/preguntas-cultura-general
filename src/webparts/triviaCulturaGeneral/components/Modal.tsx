import * as React from 'react';
import { createPortal } from 'react-dom';
import styles from './Trivia.module.scss';

export interface ModalProps {
  /** id del título del diálogo (aria-labelledby). */
  tituloId: string;
  /** Elemento que recibe el foco al abrir. */
  foco: React.RefObject<HTMLElement>;
  alCerrar(): void;
  /** Diálogo de confirmación: más angosto y con role="alertdialog". */
  confirmacion?: boolean;
  children: React.ReactNode;
}

/**
 * Popup accesible: se cierra con Esc o con clic afuera, y al cerrar devuelve el foco.
 * Va en un portal al body: la raíz .trivia usa container queries, que encierran a position: fixed.
 */
export function Modal(props: ModalProps): JSX.Element {
  const { tituloId, foco, alCerrar, confirmacion, children } = props;

  React.useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    foco.current?.focus();
    const alTeclear = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        alCerrar();
      }
    };
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      previo?.focus();
    };
  }, [alCerrar, foco]);

  return createPortal(
    <div className={`${styles.trivia} ${styles.modalLayer}`}>
      <div
        className={styles.modalBackdrop}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) alCerrar();
        }}
      >
        <div
          className={`${styles.modal} ${confirmacion ? styles.modalConfirm : ''}`}
          role={confirmacion ? 'alertdialog' : 'dialog'}
          aria-modal="true"
          aria-labelledby={tituloId}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
