import * as React from 'react';
import type { EstadoPartida } from '../../../domain/partida';
import { resumir } from '../../../domain/puntaje';
import { rankingPuntaje, rankingSupervivencia } from '../../../domain/ranking';
import { aciertosPorCategoria, actualizarRegistro, type Actualizacion, type Jugador } from '../../../domain/registro';
import type { Categoria, ModoJuego, Pregunta, RegistroJugador, RespuestaRegistrada, ResultadoPartida } from '../../../domain/types';
import { agregarVistas, leerVistas, reiniciarVistas } from '../../../infra/almacen-local';
import type { AlcanceReinicio } from '../../../domain/reinicio';
import type { RankingRepositorio } from '../../../infra/ranking-repo';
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
  /** Muestra el botón para reiniciar el ranking (solo administradores configurados). */
  esAdmin?: boolean;
}

type Pantalla =
  | { tipo: 'inicio' }
  | { tipo: 'juego'; modo: ModoJuego; clave: number }
  | { tipo: 'resultado'; modo: ModoJuego; respuestas: readonly RespuestaRegistrada[] };

const mismo = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

/** Reemplaza (o agrega) el registro de la persona en la lista local. */
function conRegistro(registros: readonly RegistroJugador[], r: RegistroJugador): RegistroJugador[] {
  return [...registros.filter((x) => !mismo(x.login, r.login)), r];
}

export default function TriviaApp(props: TriviaAppProps): JSX.Element {
  const { repo, usuario, categorias, preguntas, aviso, esAdmin } = props;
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
    const jugador: Jugador = { login: usuario.login, nombre: usuario.nombre };
    const resultado: ResultadoPartida = {
      modo: estado.modo,
      puntaje: r.puntaje,
      racha: r.racha,
      fecha: new Date().toISOString(),
      porCategoria: aciertosPorCategoria(estado.respuestas),
    };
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

  const reiniciar = async (alcance: AlcanceReinicio): Promise<void> => {
    await repo.reiniciar(alcance);
    await cargar();
  };

  const posicion = (modo: ModoJuego): number | null => {
    const filas = modo === 'Supervivencia' ? rankingSupervivencia(registros) : rankingPuntaje(registros);
    const i = filas.findIndex((f) => mismo(f.login, usuario.login));
    return i >= 0 ? i + 1 : null;
  };

  // La partida de 20 permite escribir: las definiciones largas quedan solo para supervivencia.
  const preguntasEscribibles = React.useMemo(() => preguntas.filter((p) => !p.soloOpciones), [preguntas]);

  let contenido: JSX.Element;
  if (pantalla.tipo === 'juego') {
    contenido = (
      <Juego
        key={pantalla.clave}
        modo={pantalla.modo}
        categorias={categorias}
        preguntas={pantalla.modo === 'Partida20' ? preguntasEscribibles : preguntas}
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
        registros={registros}
        categorias={categorias}
        cargando={cargando}
        error={error}
        totalPreguntas={preguntas.length}
        alJugar={jugar}
        alReiniciar={esAdmin ? reiniciar : undefined}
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
