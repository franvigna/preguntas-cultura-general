import type { AciertosPorCategoria } from '../domain/types';

/** Lee el JSON de una columna de categorias; cualquier cosa rara cuenta como vacio. */
export function leerCategorias(texto: string | null | undefined): AciertosPorCategoria {
  if (!texto) return {};
  try {
    const crudo: unknown = JSON.parse(texto);
    if (typeof crudo !== 'object' || crudo === null) return {};
    const r: Record<string, { bien: number; total: number }> = {};
    const objeto = crudo as Record<string, unknown>;
    for (const cat of Object.keys(objeto)) {
      const x = objeto[cat] as { bien?: unknown; total?: unknown } | null;
      const bien = Number(x?.bien);
      const total = Number(x?.total);
      if (Number.isFinite(bien) && Number.isFinite(total) && total > 0) r[cat] = { bien: Math.min(bien, total), total };
    }
    return r;
  } catch {
    return {};
  }
}
