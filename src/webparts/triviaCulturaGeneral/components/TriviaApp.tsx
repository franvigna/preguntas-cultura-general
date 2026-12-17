import * as React from 'react';
import type { EstadoPartida } from '../../../domain/partida';
import { resumir } from '../../../domain/puntaje';
import { equiposConocidos, rankingPuntaje, rankingSupervivencia } from '../../../domain/ranking';
import { actualizarRegistro, type Actualizacion, type Jugador } from '../../../domain/registro';
import type { Categoria, ModoJuego, Pregunta, RegistroJugador, RespuestaRegistrada, ResultadoPartida } from '../../../domain/types';
import { agregarVistas, guardarEquipo, leerEquipo, leerVistas, reiniciarVistas } from '../../../infra/almacen-local';
import type { RankingRepositorio } from '../../../infra/ranking-repo';
import { ElegirEquipo } from './ElegirEquipo';
import { Inicio } from './Inicio';
import { Juego } from './Juego';
import { Resultado, type EstadoGuardado } from './Resultado';
import styles from './Trivia.module.scss';

export interface TriviaAppProps {
  repo: RankingRepositorio;
  usuario: { login: string; nombre: string };
  categorias: readonly Categoria[];
  preguntas: readonly Pregunta[];
  /** Mensaje si no se puede guardar en SharePoint. */
  aviso?: string;
}

type Pantalla =
  | { tipo: 'inicio' }
  | { tipo: 'elegirEquipo' }
  | { tipo: 'juego'; modo: ModoJuego; clave: number }
  | { tipo: 'resultado'; modo: ModoJuego; respuestas: readonly RespuestaRegistrada[] };

const mismo = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

/** Reemplaza (o agrega) el registro de la persona en la lista local. */
function conRegistro(registros: readonly RegistroJugador[], r: RegistroJugador): RegistroJugador[] {
  return [...registros.filter((x) => !mismo(x.login, r.login)), r];
}

export default function TriviaApp(props: TriviaAppProps): JSX.Element {
  const { repo, usuario, categorias, preguntas, aviso } = props;
  const [equipo, setEquipo] = React.useState(() => leerEquipo(usuario.login));
  const [pantalla, setPantalla] = React.useState<Pantalla>({ tipo: 'inicio' });
  const [registros, setRegistros] = React.useState<RegistroJugador[]>([]);
  const [cargando, setCargando] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [guardado, setGuardado] = React.useState<EstadoGuardado>('ok');
  const [actualizacion, setActualizacion] = React.useState<Actualizacion | null>(null);

  const cargar = React.useCallback(async (): Promise<void> => {
    setCargando(true);
    setError(null);
    try {
      setRegistros(await repo.listar());
    } catch (e) {
      setError(`No pudimos actualizar el ranking. Probá de nuevo en un momento. (${e instanceof Error ? e.message : String(e)})`);
    } finally {
      setCargando(false);
    }
  }, [repo]);

  React.useEffect(() => {
    cargar().catch(() => undefined);
  }, [cargar]);

  const jugar = (modo: ModoJuego): void => setPantalla({ tipo: 'juego', modo, clave: Date.now() });

  const terminar = (estado: EstadoPartida): void => {
    const r = resumir(estado.respuestas);
    const jugador: Jugador = { login: usuario.login, nombre: usuario.nombre, equipo };
    const resultado: ResultadoPartida = { modo: estado.modo, puntaje: r.puntaje, racha: r.racha, fecha: new Date().toISOString() };
    // Recordar las vistas; si ya vio casi todo el banco, se reinicia.
    agregarVistas(usuario.login, estado.usadas);
    if (leerVistas(usuario.login).size >= preguntas.length - 20) reiniciarVistas(usuario.login);
    // Vista optimista con lo que se sabe localmente; se confirma con lo que devuelva SharePoint.
    const previo = registros.find((x) => mismo(x.login, usuario.login)) ?? null;
    const local = actualizarRegistro(previo, jugador, resultado);
    setRegistros((prev) => conRegistro(prev, local.registro));
    setActualizacion(local);
    setPantalla({ tipo: 'resultado', modo: estado.modo, respuestas: estado.respuestas });
    setGuardado('guardando');
    repo
      .registrarResultado(jugador, resultado)
      .then((act) => {
        setRegistros((prev) => conRegistro(prev, act.registro));
        setActualizacion(act);
        setGuardado('ok');
      })
      .catch(() => setGuardado('error'));
  };

  const posicion = (modo: ModoJuego): number | null => {
    const filas = modo === 'Supervivencia' ? rankingSupervivencia(registros) : rankingPuntaje(registros);
    const i = filas.findIndex((f) => mismo(f.login, usuario.login));
    return i >= 0 ? i + 1 : null;
  };

  let contenido: JSX.Element;
  if (!equipo || pantalla.tipo === 'elegirEquipo') {
    contenido = (
      <ElegirEquipo
        actual={equipo}
        conocidos={equiposConocidos(registros)}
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
        modo={pantalla.modo}
        respuestas={pantalla.respuestas}
        actualizacion={actualizacion}
        categorias={categorias}
        guardado={guardado}
        posicion={posicion(pantalla.modo)}
        alJugarDeNuevo={() => jugar(pantalla.modo)}
        alInicio={() => setPantalla({ tipo: 'inicio' })}
      />
    );
  } else {
    contenido = (
      <Inicio
        usuario={usuario}
        equipo={equipo}
        registros={registros}
        cargando={cargando}
        error={error}
        totalPreguntas={preguntas.length}
        alJugar={jugar}
        alCambiarEquipo={() => setPantalla({ tipo: 'elegirEquipo' })}
        alRecargar={() => {
          cargar().catch(() => undefined);
        }}
      />
    );
  }

  return (
    <div className={styles.trivia}>
      {aviso ? (
        <p className={`${styles.notice} ${styles.avisoGlobal}`} role="alert">
          <span className={styles.noticeText}>{aviso}</span>
        </p>
      ) : null}
      {contenido}
    </div>
  );
}
