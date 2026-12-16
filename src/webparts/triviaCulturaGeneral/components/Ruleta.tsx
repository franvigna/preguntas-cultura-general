import * as React from 'react';
import { etiquetaSegmento, pathSegmento, rotacionEn, segmentoBajoPuntero, type PlanGiro } from '../../../domain/ruleta-math';
import type { Categoria } from '../../../domain/types';
import styles from './Trivia.module.scss';

export interface RuletaProps {
  categorias: readonly Categoria[];
  disponibles: ReadonlySet<number>;
  rot: number;
  giro: PlanGiro | null;
  ganador: number | null;
  girando: boolean;
  alGirar(): void;
  alTerminar(rotFinal: number): void;
}

/** Corre el giro escribiendo el transform directo en el <g>, sin re-render por cuadro. */
function useGiro(giro: PlanGiro | null, n: number, alTerminar: (rot: number) => void): {
  ref: React.RefObject<SVGGElement>;
  tics: number;
} {
  const ref = React.useRef<SVGGElement>(null);
  const [tics, setTics] = React.useState(0);
  const refFin = React.useRef(alTerminar);
  refFin.current = alTerminar;

  React.useEffect(() => {
    if (!giro) return undefined;
    const t0 = performance.now();
    let ultimo = segmentoBajoPuntero(giro.desde, n);
    let id = 0;
    const paso = (ahora: number): void => {
      const { rot, terminado } = rotacionEn(giro, ahora - t0);
      ref.current?.setAttribute('transform', `rotate(${rot} 200 200)`);
      const bajo = segmentoBajoPuntero(rot, n);
      if (bajo !== ultimo) {
        ultimo = bajo;
        if (giro.conTic) setTics((t) => t + 1);
      }
      if (terminado) refFin.current(giro.desde + giro.delta);
      else id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [giro, n]);

  return { ref, tics };
}

export function Ruleta(props: RuletaProps): JSX.Element {
  const { categorias, disponibles, rot, giro, ganador, girando, alGirar, alTerminar } = props;
  const n = categorias.length;
  const { ref, tics } = useGiro(giro, n, alTerminar);

  const alTeclear = (e: React.KeyboardEvent<SVGGElement>): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      if (!girando) alGirar();
    }
  };

  // El ganador se dibuja al final para quedar encima.
  const orden = categorias.map((_, i) => i).filter((i) => i !== ganador);
  if (ganador !== null && ganador >= 0 && ganador < n) orden.push(ganador);

  return (
    <div className={styles.ruedaBox}>
      <svg key={tics} className={`${styles.puntero} ${tics > 0 ? styles.tic : ''}`} viewBox="0 0 34 44" aria-hidden="true">
        <path d="M17 42 L3 8 Q17 -2 31 8 Z" fill="#111" stroke="#fff" strokeWidth="2" />
        <circle cx="17" cy="11" r="4" fill="#C6F432" />
      </svg>
      <svg className={styles.rueda} viewBox="-10 -10 420 420" role="img" aria-label="Ruleta de categorías">
        <circle cx="200" cy="200" r="199" fill="#111" />
        <g ref={ref} transform={`rotate(${rot} 200 200)`}>
          {orden.map((i) => {
            const c = categorias[i];
            const et = etiquetaSegmento(i, n);
            const clases = [styles.seg, disponibles.has(i) ? '' : styles.completo, i === ganador ? styles.gana : '']
              .filter(Boolean)
              .join(' ');
            return (
              <g key={c.id} className={clases}>
                <path d={pathSegmento(i, n)} style={{ fill: c.color }} />
                <text transform={et.transform} x={et.x} y={et.y} textAnchor={et.anchor}>
                  {c.corto}
                </text>
              </g>
            );
          })}
        </g>
        <g className={styles.centro} role="button" tabIndex={0} aria-label="Girar la ruleta" onClick={girando ? undefined : alGirar} onKeyDown={alTeclear}>
          <circle cx="200" cy="200" r="40" fill="#111" stroke="#C6F432" strokeWidth="4" />
          <text x="200" y="206" textAnchor="middle">
            {girando ? '…' : 'GIRAR'}
          </text>
        </g>
      </svg>
    </div>
  );
}
