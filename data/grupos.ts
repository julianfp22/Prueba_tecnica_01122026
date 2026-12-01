/** Placas de la cuenta de pruebas repartidas en dos grupos de 7, sin repetir ninguna. */
export const PLACAS_GRUPO_1 = ['PRUEBAING7', 'RNDC001', 'RNDC002', 'RNDC003', 'RNDC004', 'RNDC005', 'RNDC006'] as const;
export const PLACAS_GRUPO_2 = ['RNDC007', 'RNDC008', 'RNDC009', 'RNDC010', 'RNDC011', 'RNDC012', 'RNDC013'] as const;

/** Nombre único por ejecución, p. ej. AUTO-G1-20261201-105630, para que la prueba se pueda repetir. */
export function nombreGrupoUnico(prefijo: string): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  const sello = `${d.getFullYear()}${dos(d.getMonth() + 1)}${dos(d.getDate())}-${dos(d.getHours())}${dos(d.getMinutes())}${dos(d.getSeconds())}`;
  return `AUTO-${prefijo}-${sello}`;
}
