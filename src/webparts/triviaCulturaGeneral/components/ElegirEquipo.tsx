import * as React from 'react';
import styles from './Trivia.module.scss';

export interface ElegirEquipoProps {
  actual: string;
  conocidos: readonly string[];
  alGuardar(equipo: string): void;
  alCancelar?: () => void;
}

/** El equipo es el cliente/cuenta en el que trabaja la persona: define con quiénes se arma el team. */
export function ElegirEquipo(props: ElegirEquipoProps): JSX.Element {
  const { actual, conocidos, alGuardar, alCancelar } = props;
  const [valor, setValor] = React.useState(actual);
  const limpio = valor.trim();
  return (
    <div className={styles.inicio}>
      <form
        className={styles.panel}
        onSubmit={(e) => {
          e.preventDefault();
          if (limpio !== '') alGuardar(limpio);
        }}
      >
        <h2 className={styles.subtitulo}>¿En qué equipo jugás?</h2>
        <p>
          En el concurso cada equipo de trabajo (por cliente) presenta hasta 3 representantes y un comodín. Elegí tu equipo para que la app
          pueda recomendar la mejor formación.
        </p>
        <input
          className={styles.input}
          list="trivia-equipos"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          placeholder="Nombre del cliente / equipo"
          aria-label="Equipo"
          autoFocus
        />
        <datalist id="trivia-equipos">
          {conocidos.map((e) => (
            <option key={e} value={e} />
          ))}
        </datalist>
        {conocidos.length > 0 ? (
          <div className={styles.sugerencias}>
            {conocidos.map((e) => (
              <button key={e} type="button" className={styles.chipSugerencia} onClick={() => setValor(e)}>
                {e}
              </button>
            ))}
          </div>
        ) : null}
        <div className={styles.acciones}>
          <button type="submit" className={styles.botonPrincipal} disabled={limpio === ''}>
            Guardar
          </button>
          {alCancelar ? (
            <button type="button" className={styles.botonSecundario} onClick={alCancelar}>
              Cancelar
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
