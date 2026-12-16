// Stub de CSS modules para los tests: cada clase devuelve su propio nombre.
const estilos: Record<string, string> = new Proxy({}, { get: (_t, k) => String(k) });
export default estilos;
