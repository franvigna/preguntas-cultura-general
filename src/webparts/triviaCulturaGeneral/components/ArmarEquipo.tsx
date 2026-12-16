import * as React from 'react';
import { perfiles, recomendarEquipo, type ConfigEquipo, type PerfilJugador, type PropuestaEquipo } from '../../../domain/equipo';
import { equiposConocidos } from '../../../domain/ranking';
import type { Categoria, Intento } from '../../../domain/types';
import styles from './Trivia.module.scss';

export interface ArmarEquipoProps {
  intentos: readonly Intento[];
  categorias: readonly Categoria[];
  equipoInicial: string;
  config: ConfigEquipo;
  alVolver(): void;
}

const pct = (x: number): string => `${Math.round(x * 100)}%`;

/** Del rojo (0) al verde (1) para las celdas de precision. */
function colorPrecision(x: number): string {
  const h = Math.round(Math.max(0, Math.min(1, x)) * 120);
  return `hsl(${h} 70% 42%)`;
}

function TarjetaJugador(props: { j: PerfilJugador; rol: string; destacado?: boolean; config: ConfigEquipo }): JSX.Element {
  const { j, rol, destacado, config } = props;
  return (
    <div className={destacado ? styles.jugadorComodin : styles.jugador}>
      <span className={styles.rol}>{rol}</span>
      <span className={styles.nombre}>{j.nombre}</span>
      <span className={styles.statJugador}>
        Acierta ~{pct(j.p)} · sobrevive {config.rondas} rondas: {pct(Math.pow(j.p, config.rondas))}
      </span>
      <span className={styles.statJugador}>{j.respondidas} preguntas respondidas</span>
    </div>
  );
}

function Propuesta(props: { pr: PropuestaEquipo; categorias: readonly Categoria[]; config: ConfigEquipo }): JSX.Element {
  const { pr, categorias, config } = props;
  const miembros = pr.comodin ? [...pr.representantes, pr.comodin] : pr.representantes;
  return (
    <>
      <div className={styles.formacion}>
        {pr.representantes.map((j, i) => (
          <TarjetaJugador key={j.login} j={j} rol={`Representante ${i + 1}`} config={config} />
        ))}
        {pr.comodin ? (
          <TarjetaJugador j={pr.comodin} rol="🃏 Comodín (no juega)" destacado config={config} />
        ) : (
          <div className={styles.jugador}>
            <span className={styles.rol}>🃏 Comodín</span>
            <span className={styles.statJugador}>Falta alguien más del equipo con datos para sugerir comodín.</span>
          </div>
        )}
      </div>
      <p className={styles.probabilidad}>
        Probabilidad estimada de que al menos uno llegue al final: <b>{pct(pr.probabilidad)}</b>
        {pr.usaComodin && pr.comodin ? (
          <>
            {' '}
            · El comodín rinde más si lo usa <b>{pr.usaComodin.nombre}</b>
          </>
        ) : null}
      </p>
      <div className={styles.tablaScroll}>
        <table className={styles.tabla}>
          <thead>
            <tr>
              <th>Categoría</th>
              {miembros.map((j) => (
                <th key={j.login} className={styles.num}>
                  {j === pr.comodin ? `🃏 ${j.nombre}` : j.nombre}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categorias.map((c) => {
              const cob = pr.cobertura.find((x) => x.categoria === c.id);
              return (
                <tr key={c.id}>
                  <td>
                    {c.icono} {c.nombre}
                    {cob?.comodinAporta ? <span className={styles.aporte}>comodín suma</span> : null}
                  </td>
                  {miembros.map((j) => {
                    const v = j.precision[c.id] ?? 0;
                    const esMejor = cob && j !== pr.comodin && j.nombre === cob.mejor;
                    return (
                      <td key={j.login} className={styles.num}>
                        <span className={styles.celdaPrecision} style={{ background: colorPrecision(v) }}>
                          {esMejor ? '★ ' : ''}
                          {pct(v)}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function ArmarEquipo(props: ArmarEquipoProps): JSX.Element {
  const { intentos, categorias, equipoInicial, config, alVolver } = props;
  const equipos = React.useMemo(() => {
    const e = equiposConocidos(intentos);
    return equipoInicial && !e.some((x) => x.toLowerCase() === equipoInicial.toLowerCase()) ? [equipoInicial, ...e] : e;
  }, [intentos, equipoInicial]);
  const [equipo, setEquipo] = React.useState(equipoInicial);
  const ids = React.useMemo(() => categorias.map((c) => c.id), [categorias]);
  const todos = React.useMemo(() => perfiles(intentos, ids, config), [intentos, ids, config]);
  const resultado = React.useMemo(() => recomendarEquipo(equipo, todos, ids, config, 3), [equipo, todos, ids, config]);
  const [mejor, ...alternativas] = resultado.propuestas;

  return (
    <div className={styles.inicio}>
      <section className={styles.panel}>
        <div className={styles.panelCabecera}>
          <h2 className={styles.subtitulo}>🧠 Armar el equipo para el concurso</h2>
          <button type="button" className={styles.botonLink} onClick={alVolver}>
            ← Volver
          </button>
        </div>
        <label className={styles.etiqueta}>
          Equipo / cliente{' '}
          <select className={styles.select} value={equipo} onChange={(e) => setEquipo(e.target.value)}>
            {equipos.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </label>

        {mejor ? (
          <>
            <h3 className={styles.subtituloChico}>Formación recomendada</h3>
            <Propuesta pr={mejor} categorias={categorias} config={config} />
          </>
        ) : (
          <p className={styles.vacio}>
            Todavía no hay suficientes datos en este equipo. Cada persona necesita responder al menos {config.minimoRespondidas} preguntas
            (en cualquier modo) para entrar en el cálculo.
          </p>
        )}

        {alternativas.length > 0 ? (
          <>
            <h3 className={styles.subtituloChico}>Alternativas</h3>
            <ul className={styles.alternativas}>
              {alternativas.map((a, i) => (
                <li key={i}>
                  {a.representantes.map((j) => j.nombre).join(', ')}
                  {a.comodin ? ` · comodín: ${a.comodin.nombre}` : ''} — <b>{pct(a.probabilidad)}</b>
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {resultado.faltanDatos.length > 0 ? (
          <p className={styles.nota}>
            Faltan datos de:{' '}
            {resultado.faltanDatos.map((j) => `${j.nombre} (${j.respondidas}/${config.minimoRespondidas})`).join(', ')}.
          </p>
        ) : null}

        <details className={styles.nota}>
          <summary>¿Cómo se calcula?</summary>
          <p>
            Para cada persona se estima la probabilidad de acertar en cada categoría a partir de todas sus partidas. Una respuesta escrita
            correcta vale 1 y una correcta con opciones vale {config.pesoOpciones}, porque en el concurso probablemente no haya opciones.
            Con pocos datos, la estimación se acerca al promedio de todos.
          </p>
          <p>
            Se prueban todas las combinaciones de {config.representantes} representantes + 1 comodín del mismo equipo. Para cada una se
            calcula la probabilidad de que al menos uno supere {config.rondas} rondas, sabiendo que el comodín puede salvar una vez a un
            representante. El comodín ideal es fuerte justo donde los representantes flojean.
          </p>
        </details>
      </section>
    </div>
  );
}
