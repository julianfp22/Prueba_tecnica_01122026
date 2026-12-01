import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import fs from 'fs';

/** Escribe en la página de la ejecución de GitHub Actions una tabla con el resultado de cada caso. */
export default class ResumenGitHub implements Reporter {
  private readonly filas: string[] = [];

  onTestEnd(test: TestCase, result: TestResult) {
    const caso = test.parent.title;
    const estado = result.status === 'passed' ? '✅ Pasó' : result.status === 'skipped' ? '⏭️ Omitido' : '❌ Falló';
    this.filas.push(`| ${caso} | ${test.title} | ${estado} | ${(result.duration / 1000).toFixed(0)} s |`);
  }

  onEnd() {
    const destino = process.env.GITHUB_STEP_SUMMARY;
    if (!destino) return;
    const tabla = ['## Resultado de las pruebas', '', '| Caso | Qué valida | Resultado | Duración |', '|---|---|---|---|', ...this.filas.sort()];
    tabla.push('', 'El reporte completo está abajo, en **Artifacts › reporte-pruebas**.', '');
    fs.appendFileSync(destino, tabla.join('\n'));
  }
}
