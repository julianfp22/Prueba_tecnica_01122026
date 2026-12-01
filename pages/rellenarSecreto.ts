import { expect, type Locator } from '@playwright/test';

/**
 * Escribe un dato sensible sin que quede en el reporte. `fill()` anota el texto en el nombre del paso;
 * aquí el valor se asigna dentro de la página y se avisa al formulario con sus eventos normales.
 */
export async function rellenarSecreto(campo: Locator, valor: string) {
  await expect(campo).toBeEditable();
  await campo.evaluate((elemento, texto) => {
    const input = elemento as HTMLInputElement;
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, texto);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.blur();
  }, valor);
}
