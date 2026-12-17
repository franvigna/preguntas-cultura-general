import * as React from 'react';
import { anchoSegmento, pathSegmento, rotacionEn, segmentoBajoPuntero, type PlanGiro } from '../../../domain/ruleta-math';
import type { Categoria } from '../../../domain/types';
import { trazoCategoria } from './Iconos';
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

/** Tonos de la escala verde de Circo, alternados para que dos porciones vecinas nunca coincidan. */
const TONOS = ['#EAF4D3', '#C0DD78', '#A8CF45', '#D6EAA8'];
const TINTA = '#33410F';
const TINTA_AGOTADA = '#565E6C';
const RADIO_TEXTO = 144;
const RADIO_ICONO = 99;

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
  const A = anchoSegmento(n);
  const { ref, tics } = useGiro(giro, n, alTerminar);

  const nombres = categorias.map((c, i) => (disponibles.has(i) ? c.corto : `${c.corto} (agotada)`)).join(', ');

  return (
    <div className={styles.wheelWrap}>
      <svg key={tics} className={`${styles.pointer} ${tics > 0 ? styles.tic : ''}`} viewBox="0 0 34 36" aria-hidden="true">
        <polygon points="2,2 32,2 17,34" fill={TINTA} stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <svg className={styles.wheel} viewBox="-10 -10 420 420" role="img" aria-label={`Ruleta de categorías: ${nombres}`}>
        <defs>
          <pattern id="trivia-rayado" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="#E2E5EA" strokeWidth="2.5" />
          </pattern>
        </defs>
        <circle cx="200" cy="200" r="198" fill="#fff" stroke="#E5E7EB" strokeWidth="2" />
        <g ref={ref} transform={`rotate(${rot} 200 200)`}>
          {categorias.map((c, i) => {
            const libre = disponibles.has(i);
            const tinta = libre ? TINTA : TINTA_AGOTADA;
            const d = pathSegmento(i, n);
            return (
              <g key={c.id}>
                <path d={d} fill={libre ? TONOS[i % TONOS.length] : '#F1F3F5'} stroke="#fff" strokeWidth="2" />
                {libre ? null : <path d={d} fill="url(#trivia-rayado)" />}
                <g transform={`rotate(${i * A + A / 2} 200 200)`}>
                  <g
                    transform={`translate(${200 - 13.2} ${200 - RADIO_ICONO - 13.2}) scale(1.1)`}
                    fill="none"
                    stroke={tinta}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={trazoCategoria(c.id)} />
                  </g>
                  <text className={styles.wheelLabel} x="200" y={200 - RADIO_TEXTO} dy=".35em" textAnchor="middle" fill={tinta}>
                    {c.corto}
                  </text>
                </g>
              </g>
            );
          })}
          {ganador !== null && ganador >= 0 && ganador < n ? (
            <path d={pathSegmento(ganador, n)} fill="none" stroke="#50661B" strokeWidth="3" strokeLinejoin="round" />
          ) : null}
        </g>
        <circle cx="200" cy="200" r="56" fill="#fff" stroke="#E5E7EB" strokeWidth="2" />
      </svg>
      <button
        type="button"
        className={styles.spinButton}
        aria-label="Girar la ruleta"
        disabled={girando}
        onClick={alGirar}
        onKeyDown={(e) => {
          // El botón ya gira con Enter/espacio: que no lo repita el atajo global del juego.
          if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
        }}
      >
        {girando ? '…' : 'GIRAR'}
      </button>
    </div>
  );
}
