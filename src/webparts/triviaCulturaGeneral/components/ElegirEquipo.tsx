import * as React from 'react';
import { Icono } from './Iconos';
import styles from './Trivia.module.scss';

export interface ElegirEquipoProps {
  actual: string;
  conocidos: readonly string[];
  alGuardar(equipo: string): void;
  alCancelar?: () => void;
}

/** El equipo es el cliente/cuenta en el que trabaja la persona: aparece junto a su nombre en el ranking. */
export function ElegirEquipo(props: ElegirEquipoProps): JSX.Element {
  const { actual, conocidos, alGuardar, alCancelar } = props;
  const [valor, setValor] = React.useState(actual);
  const limpio = valor.trim();
  return (
    <div className={styles.webpartNarrow}>
      <form
        className={styles.card}
        onSubmit={(e) => {
          e.preventDefault();
          if (limpio !== '') alGuardar(limpio);
        }}
      >
        <h2 className={styles.cardTitle}>¿En qué equipo jugás?</h2>
        <p className={styles.cardText}>
          En el concurso cada equipo de trabajo (por cliente) presenta hasta 3 representantes. Elegí tu equipo para aparecer con él en el ranking.
        </p>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor="trivia-equipo">
            Nombre del cliente / equipo
          </label>
          <input
            id="trivia-equipo"
            className={styles.input}
            list="trivia-equipos"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            autoComplete="off"
            autoFocus
          />
          <datalist id="trivia-equipos">
            {conocidos.map((e) => (
              <option key={e} value={e} />
            ))}
          </datalist>
        </div>
        {conocidos.length > 0 ? (
          <>
            <p className={styles.chipLabel}>Equipos existentes</p>
            <div className={styles.chipRow}>
              {conocidos.map((e) => {
                const activo = e.toLowerCase() === limpio.toLowerCase();
                return (
                  <button key={e} type="button" className={`${styles.chip} ${activo ? styles.chipOn : ''}`} onClick={() => setValor(e)}>
                    {activo ? <Icono nombre="check" tam="sm" /> : null}
                    {e}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}
        <div className={styles.formActions}>
          <button type="submit" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnLg}`} disabled={limpio === ''}>
            Guardar
          </button>
          {alCancelar ? (
            <button type="button" className={`${styles.btn} ${styles.btnGhost} ${styles.btnLg}`} onClick={alCancelar}>
              Cancelar
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
