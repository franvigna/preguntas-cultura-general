import { describe, expect, it } from 'vitest';
import { esAdministrador, reiniciarRegistro } from '../src/domain/reinicio';
import type { RegistroJugador } from '../src/domain/types';
import { RankingEnMemoria } from '../src/infra/ranking-repo';

const reg = (extra: Partial<RegistroJugador> = {}): RegistroJugador => ({
  login: 'ana', nombre: 'Ana',
  mejorPuntaje: 40, intentosPartida: 3, fechaMejorPuntaje: '2026-12-16T10:00:00Z',
  mejorRacha: 7, intentosSupervivencia: 2, fechaMejorRacha: '2026-12-16T11:00:00Z',
  categoriasPartida: { historia: { bien: 3, total: 4 } }, categoriasSupervivencia: { deportes: { bien: 5, total: 6 } }, ...extra,
});

describe('reinicio del ranking', () => {
  it('reiniciar la partida conserva la supervivencia', () => {
    expect(reiniciarRegistro(reg(), 'partida')).toMatchObject({ mejorPuntaje: 0, intentosPartida: 0, fechaMejorPuntaje: null, mejorRacha: 7, intentosSupervivencia: 2 });
  });

  it('reiniciar un modo borra sus aciertos por categoria y conserva los del otro', () => {
    expect(reiniciarRegistro(reg(), 'partida')).toMatchObject({ categoriasPartida: {}, categoriasSupervivencia: { deportes: { bien: 5, total: 6 } } });
    expect(reiniciarRegistro(reg(), 'supervivencia')).toMatchObject({ categoriasSupervivencia: {}, categoriasPartida: { historia: { bien: 3, total: 4 } } });
  });

  it('reiniciar supervivencia conserva la partida', () => {
    expect(reiniciarRegistro(reg(), 'supervivencia')).toMatchObject({ mejorRacha: 0, intentosSupervivencia: 0, fechaMejorRacha: null, mejorPuntaje: 40, intentosPartida: 3 });
  });

  it('borra la fila si queda sin datos o si se reinicia todo', () => {
    expect(reiniciarRegistro(reg({ intentosSupervivencia: 0 }), 'partida')).toBeNull();
    expect(reiniciarRegistro(reg({ intentosPartida: 0 }), 'supervivencia')).toBeNull();
    expect(reiniciarRegistro(reg(), 'todo')).toBeNull();
  });

  it('el repositorio en memoria aplica el reinicio a todas las personas', async () => {
    const repo = new RankingEnMemoria();
    await repo.registrarResultado({ login: 'a', nombre: 'A' }, { modo: 'Partida20', puntaje: 20, racha: 0, fecha: '2026-12-16T10:00:00Z' });
    await repo.registrarResultado({ login: 'b', nombre: 'B' }, { modo: 'Supervivencia', puntaje: 5, racha: 5, fecha: '2026-12-16T10:00:00Z' });
    await repo.reiniciar('partida');
    expect((await repo.listar()).map((r) => r.login)).toEqual(['b']);
    await repo.reiniciar('todo');
    expect(await repo.listar()).toEqual([]);
  });
});

describe('administradores', () => {
  it('reconoce el email o el loginName de SharePoint, sin importar mayúsculas', () => {
    expect(esAdministrador(['Admin@Empresa.com'], 'otra@empresa.com, admin@empresa.com')).toBe(true);
    expect(esAdministrador([undefined, 'i:0#.f|membership|admin@empresa.com'], 'admin@empresa.com')).toBe(true);
  });

  it('nadie es administrador sin configuración o si no figura', () => {
    expect(esAdministrador(['admin@empresa.com'], '')).toBe(false);
    expect(esAdministrador(['admin@empresa.com'], undefined)).toBe(false);
    expect(esAdministrador(['otro@empresa.com'], 'admin@empresa.com')).toBe(false);
    expect(esAdministrador(['i:0#.f|membership|xadmin@empresa.com'], 'admin@empresa.com')).toBe(false);
  });
});
