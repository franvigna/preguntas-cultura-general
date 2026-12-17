import { describe, expect, it } from 'vitest';
import { distancia, esCorrecta, normalizar } from '../src/domain/corregir';

const bolivar = { respuesta: 'Simón Bolívar', aceptadas: ['Simón Bolívar', 'Bolívar'], distractores: ['San Martín', 'Sucre', 'Miranda'] };
const brasilia = { respuesta: 'Brasilia', aceptadas: ['Brasilia'], distractores: ['Río de Janeiro', 'São Paulo', 'Salvador'] };
const anio = { respuesta: '1492', aceptadas: ['1492'], distractores: ['1942', '1500', '1488'] };

describe('normalizar', () => {
  it('quita tildes, mayusculas, puntuacion y articulo inicial', () => {
    expect(normalizar('  La Gioconda!! ')).toBe('gioconda');
    expect(normalizar('Ñandú')).toBe('nandu');
    expect(normalizar('El')).toBe('el');
  });
});

describe('distancia', () => {
  it('cuenta transposiciones como 1', () => {
    expect(distancia('bolivar', 'bolviar')).toBe(1);
    expect(distancia('abc', 'abc')).toBe(0);
    expect(distancia('', 'abc')).toBe(3);
  });
});

describe('esCorrecta', () => {
  it('acepta variantes sin tildes ni mayusculas', () => {
    expect(esCorrecta('simon bolivar', bolivar)).toBe(true);
    expect(esCorrecta('BOLIVAR', bolivar)).toBe(true);
  });
  it('tolera errores de tipeo chicos', () => {
    expect(esCorrecta('Bolibar', bolivar)).toBe(true);
    expect(esCorrecta('Simon Bolibar', bolivar)).toBe(true);
  });
  it('no confunde palabras parecidas pero distintas', () => {
    expect(esCorrecta('Brasil', brasilia)).toBe(false);
    expect(esCorrecta('Brasilia', brasilia)).toBe(true);
    expect(esCorrecta('Sucre', bolivar)).toBe(false);
  });
  it('los numeros tienen que coincidir exacto', () => {
    expect(esCorrecta('1492', anio)).toBe(true);
    expect(esCorrecta('1942', anio)).toBe(false);
    expect(esCorrecta('1493', anio)).toBe(false);
  });
  it('acepta la respuesta contenida en una frase', () => {
    expect(esCorrecta('fue Simón Bolívar', bolivar)).toBe(true);
  });
  it('rechaza la respuesta vacia', () => {
    expect(esCorrecta('   ', bolivar)).toBe(false);
  });
});

describe('falsos negativos reportados', () => {
  const ohmio = { respuesta: 'El ohmio', aceptadas: ['El ohmio', 'Ohm', 'Ohmio'], distractores: ['El pascal', 'El amperio', 'El voltio'] };
  const sanMartin = {
    respuesta: 'José de San Martín',
    aceptadas: ['José de San Martín'],
    distractores: ['Manuel Belgrano', 'Bernardo O’Higgins', 'Juan Manuel de Rosas'],
  };
  it('acepta el plural de la unidad', () => {
    expect(esCorrecta('ohms', ohmio)).toBe(true);
    expect(esCorrecta('ohmios', ohmio)).toBe(true);
    expect(esCorrecta('voltios', ohmio)).toBe(false);
  });
  it('acepta el apellido, el final del nombre y el nombre sin "de"', () => {
    expect(esCorrecta('San Martín', sanMartin)).toBe(true);
    expect(esCorrecta('martin', sanMartin)).toBe(true);
    expect(esCorrecta('José San Martín', sanMartin)).toBe(true);
    expect(esCorrecta('Jose de San Martin', sanMartin)).toBe(true);
    expect(esCorrecta('Belgrano', sanMartin)).toBe(false);
  });
  it('si la variante es ambigua con un distractor, no la acepta', () => {
    const q = { respuesta: 'Nueva Zelanda', aceptadas: ['Nueva Zelanda'], distractores: ['Nueva York', 'Nueva Guinea', 'Nueva Caledonia'] };
    expect(esCorrecta('Nueva', q)).toBe(false);
    expect(esCorrecta('Zelanda', q)).toBe(true);
  });
});
