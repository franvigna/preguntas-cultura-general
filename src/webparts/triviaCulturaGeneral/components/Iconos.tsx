import * as React from 'react';
import styles from './Trivia.module.scss';

/** Íconos lineales del diseño (viewBox 24x24, trazo con currentColor). */
const TRAZOS = {
  olas: 'M3 8c2 0 2-1.5 4.5-1.5S10 8 12 8s2.5-1.5 4.5-1.5S19 8 21 8M3 13c2 0 2-1.5 4.5-1.5S10 13 12 13s2.5-1.5 4.5-1.5S19 13 21 13M3 18c2 0 2-1.5 4.5-1.5S10 18 12 18s2.5-1.5 4.5-1.5S19 18 21 18',
  diana: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10zM12 11a1 1 0 1 0 0 2a1 1 0 0 0 0-2z',
  flecha: 'M5 12h14M13 6l6 6-6 6',
  refrescar: 'M20 11a8 8 0 0 0-14.5-4M4 5v4h4M4 13a8 8 0 0 0 14.5 4M20 19v-4h-4',
  trofeo: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  cruz: 'M6 6l12 12M18 6L6 18',
  lapiz: 'M4 20l1-4 11-11 3 3L8 19zM14 7l3 3',
  lista: 'M9 6h11M9 12h11M9 18h11M4 6h2M4 12h2M4 18h2',
  alerta: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  estrella: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z',
  historia: 'M3 21h18M6 10v11M10 10v11M14 10v11M18 10v11M3 10l9-6 9 6z',
  geografia: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  ciencia: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9',
  arte: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.4.3-2.8 1.8-2.8H17a4 4 0 0 0 4-4c0-5-4-9-9-9zM8 11h.01M11 7.5h.01M15.5 8.5h.01',
  deportes: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 8l3.8 2.8-1.4 4.4H9.6l-1.4-4.4zM12 3v5M15.8 10.8L20 9.5M14.4 15.2l2.6 3.8M9.6 15.2L7 19M8.2 10.8L4 9.5',
  entretenimiento: 'M3 6h18v12H3zM10 9.5v5l4.5-2.5z',
  argentina: 'M6 9h12l-1.2 9a3 3 0 0 1-3 2.5h-3.6a3 3 0 0 1-3-2.5zM6 9a6 2 0 0 1 12 0M12 9l4.5-6',
  tecnologia: 'M5 5h14v10H5zM3 19h18',
  actualidad: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 16h4',
} as const;

export type NombreIcono = keyof typeof TRAZOS;

const POR_CATEGORIA: Record<string, NombreIcono> = {
  deportes: 'deportes',
  entretenimiento: 'entretenimiento',
  historia: 'historia',
  geografia: 'geografia',
  'ciencia-y-tecnologia': 'ciencia',
  actualidad: 'actualidad',
};

export function trazoCategoria(id: string): string {
  return TRAZOS[POR_CATEGORIA[id] ?? 'lista'];
}

export function Icono(props: { nombre: NombreIcono; tam?: 'sm' | 'lg'; className?: string }): JSX.Element {
  const { nombre, tam, className } = props;
  const clases = [styles.icon, tam === 'sm' ? styles.iconSm : tam === 'lg' ? styles.iconLg : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <svg className={clases} viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}

export function IconoCategoria(props: { id: string; tam?: 'sm' | 'lg' }): JSX.Element {
  const clases = [styles.icon, props.tam === 'sm' ? styles.iconSm : props.tam === 'lg' ? styles.iconLg : ''].filter(Boolean).join(' ');
  return (
    <svg className={clases} viewBox="0 0 24 24" aria-hidden="true">
      <path d={trazoCategoria(props.id)} />
    </svg>
  );
}

export function Estrellas(props: { valor: number; maximo?: number }): JSX.Element {
  const maximo = props.maximo ?? 3;
  const items: JSX.Element[] = [];
  for (let i = 0; i < maximo; i++) {
    items.push(
      <svg key={i} className={`${styles.star} ${i < props.valor ? styles.starOn : styles.starOff}`} viewBox="0 0 24 24" aria-hidden="true">
        <path d={TRAZOS.estrella} />
      </svg>,
    );
  }
  return (
    <span className={styles.stars} role="img" aria-label={`Dificultad ${props.valor} de ${maximo}`}>
      {items}
    </span>
  );
}
