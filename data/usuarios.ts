import { randomInt } from 'crypto';

/** Nombre único por ejecución, p. ej. auto261201112530. */
export function nombreUsuarioUnico(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  return `auto${dos(d.getFullYear() % 100)}${dos(d.getMonth() + 1)}${dos(d.getDate())}${dos(d.getHours())}${dos(d.getMinutes())}${dos(d.getSeconds())}`;
}

/**
 * Contraseña desechable que cumple las reglas del portal (8 a 15 caracteres, mayúscula, minúscula,
 * número y un especial de $%&/*). Se genera en cada ejecución y no se guarda en ningún archivo.
 */
export function claveAleatoria(): string {
  return `Qa$${randomInt(10_000_000, 99_999_999)}x`;
}
