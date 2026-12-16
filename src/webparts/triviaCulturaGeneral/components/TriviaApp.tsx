import * as React from 'react';
import type { ConfigEquipo } from '../../../domain/equipo';
import type { EstadoPartida } from '../../../domain/partida';
import { resumir } from '../../../domain/puntaje';
import { equiposConocidos, rankingPuntaje, rankingSupervivencia } from '../../../domain/ranking';
import type { Categoria, Intento, ModoJuego, Pregunta } from '../../../domain/types';
import { agregarVistas, guardarEquipo, leerEquipo, leerVistas, reiniciarVistas } from '../../../infra/almacen-local';
import type { IntentosRepositorio } from '../../../infra/intentos-repo';
import { ArmarEquipo } from './ArmarEquipo';
import { ElegirEquipo } from './ElegirEquipo';
import { Inicio } from './Inicio';
import { Juego } from './Juego';
import { Resultado, type EstadoGuardado } from './Resultado';
import styles from './Trivia.module.scss';

export interface TriviaAppProps {
  repo: IntentosRepositorio;
  usuario: { login: string; nombre: string };
  categorias: readonly Categoria[];
  preguntas: readonly Pregunta[];
  config: ConfigEquipo;
  /** Mensaje si se esta usando almacenamiento en memoria (workbench local). */
  aviso?: string;
}

type Pantalla =
  | { tipo: 'inicio' }
  | { tipo: 'equipo' }
  | { tipo: 'elegirEquipo' }
  | { tipo: 'juego'; modo: ModoJuego; clave: number }
  | { tipo: 'resultado'; intento: Intento };

export default function TriviaApp(props: TriviaAppProps): JSX.Element {
  const { repo, usuario, categorias, preguntas, config, aviso } = props;
  const [equipo, setEquipo] = React.useState(() => leerEquipo(usuario.login));
  const [pantalla, setPantalla] = React.useState<Pantalla>({ tipo: 'inicio' });
  const [intentos, setIntentos] = React.useState<Intento[]>([]);
  const [cargando, setCargando] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [guardado, setGuardado] = React.useState<EstadoGuardado>('ok');

  const cargar = React.useCallback(async (): Promise<void> => {
    setCargando(true);
    setError(null);
    try {
      setIntentos(await repo.listarTodos());
    } catch (e) {
      setError(`No se pudo leer el ranking de SharePoint (${e instanceof Error ? e.message : String(e)}). ¿Está instalada la app en el sitio?`);
    } finally {
      setCargando(false);
    }
  }, [repo]);

  React.useEffect(() => {
    cargar().catch(() => undefined);
  }, [cargar]);

  const jugar = (modo: ModoJuego): void => setPantalla({ tipo: 'juego', modo, clave: Date.now() });

  const terminar = (estado: EstadoPartida, duracionSeg: number): void => {
    const r = resumir(estado.respuestas);
    const intento: Intento = {
      jugadorLogin: usuario.login,
      jugadorNombre: usuario.nombre,
      equipo,
      modo: estado.modo,
      puntaje: r.puntaje,
      racha: r.racha,
      aciertosEscritos: r.aciertosEscritos,
      aciertosOpciones: r.aciertosOpciones,
      errores: r.errores,
      duracionSeg,
      detalle: estado.respuestas,
      fecha: new Date().toISOString(),
    };
    // Recordar las vistas; si ya vio casi todo el banco, se reinicia.
    agregarVistas(usuario.login, estado.usadas);
    if (leerVistas(usuario.login).size >= preguntas.length - 20) reiniciarVistas(usuario.login);
    setIntentos((prev) => [...prev, intento]);
    setPantalla({ tipo: 'resultado', intento });
    setGuardado('guardando');
    repo
      .guardar(intento)
      .then(() => setGuardado('ok'))
      .catch(() => setGuardado('error'));
  };

  const posicion = (intento: Intento): number | null => {
    const filas = intento.modo === 'Supervivencia' ? rankingSupervivencia(intentos) : rankingPuntaje(intentos);
    const i = filas.findIndex((f) => f.login.toLowerCase() === usuario.login.toLowerCase());
    return i >= 0 ? i + 1 : null;
  };

  let contenido: JSX.Element;
  if (!equipo || pantalla.tipo === 'elegirEquipo') {
    contenido = (
      <ElegirEquipo
        actual={equipo}
        conocidos={equiposConocidos(intentos)}
        alGuardar={(e) => {
          guardarEquipo(usuario.login, e);
          setEquipo(e);
          setPantalla({ tipo: 'inicio' });
        }}
        alCancelar={equipo ? () => setPantalla({ tipo: 'inicio' }) : undefined}
      />
    );
  } else if (pantalla.tipo === 'juego') {
    contenido = (
      <Juego
        key={pantalla.clave}
        modo={pantalla.modo}
        categorias={categorias}
        preguntas={preguntas}
        vistas={leerVistas(usuario.login)}
        alTerminar={terminar}
        alSalir={() => setPantalla({ tipo: 'inicio' })}
      />
    );
  } else if (pantalla.tipo === 'resultado') {
    contenido = (
      <Resultado
        intento={pantalla.intento}
        categorias={categorias}
        guardado={guardado}
        posicion={posicion(pantalla.intento)}
        alJugarDeNuevo={() => jugar(pantalla.intento.modo)}
        alInicio={() => setPantalla({ tipo: 'inicio' })}
      />
    );
  } else if (pantalla.tipo === 'equipo') {
    contenido = (
      <ArmarEquipo intentos={intentos} categorias={categorias} equipoInicial={equipo} config={config} alVolver={() => setPantalla({ tipo: 'inicio' })} />
    );
  } else {
    contenido = (
      <Inicio
        usuario={usuario}
        equipo={equipo}
        intentos={intentos}
        cargando={cargando}
        error={error}
        totalPreguntas={preguntas.length}
        alJugar={jugar}
        alCambiarEquipo={() => setPantalla({ tipo: 'elegirEquipo' })}
        alVerEquipo={() => setPantalla({ tipo: 'equipo' })}
        alRecargar={() => {
          cargar().catch(() => undefined);
        }}
      />
    );
  }

  return (
    <div className={styles.trivia}>
      {aviso ? <p className={styles.aviso}>{aviso}</p> : null}
      {contenido}
    </div>
  );
}
