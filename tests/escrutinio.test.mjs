import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { comprobarPagina, extraerCombinacion, extraerEscrutinio } from "../tools/escrutinio.mjs";

const fila = (n, acertantes, premio) =>
  `<span class="aciertos__qty">${n}</span>Aciertos</td><td class="acertantes"> ${acertantes} </td><td class="premio"> ${premio} €</td>`;
const pagina = (filas, combinacion = "") => `
  <link rel="canonical" href="https://www.eduardolosilla.es/quiniela/ayudas/escrutinio/jornada_7">
  <h2>JORNADA 7 - 26/27</h2>${combinacion}${filas}`;
const SIGNOS = "1 2 2 1 2 1 1 1 1 2 2 2 2 2";

test("lee los premios, también el de 10 aciertos, con puntos y comas", () => {
  const e = extraerEscrutinio(pagina(fila(14, "1", "177.368,29") + fila(11, "3.901", "25,44") + fila(10, "18.900", "6,30")));
  assert.deepEqual(e, {
    14: { acertantes: 1, premio: 177368.29 },
    11: { acertantes: 3901, premio: 25.44 },
    10: { acertantes: 18900, premio: 6.3 },
  });
});

test("si la categoría de 10 está a cero, todavía no hay escrutinio", () => {
  assert.equal(extraerEscrutinio(pagina(fila(14, "0", "0,00") + fila(10, "0", "0,00"))), null);
});

test("lee la combinación con y sin Pleno al 15", () => {
  const signos = SIGNOS.replaceAll(" ", ",");
  assert.deepEqual(extraerCombinacion(`Combinación ganadora: <b>${SIGNOS}</b>. Pleno al 15: 1-M.`), { signos, pleno: "1-M" });
  assert.deepEqual(extraerCombinacion(`Combinación ganadora: ${SIGNOS}.`), { signos, pleno: "" });
});

test("una combinación a medias no se da por buena", () => {
  assert.equal(extraerCombinacion("Combinación ganadora: 1 2 2 1 2."), null);
});

test("rechaza la página de otra jornada o de otra temporada", () => {
  assert.doesNotThrow(() => comprobarPagina(pagina(""), 7, "2026-2027"));
  assert.throws(() => comprobarPagina(pagina(""), 8, "2026-2027"), /jornada 8/);
  assert.throws(() => comprobarPagina(pagina(""), 7, "2027-2028"), /temporada 2026-2027/);
});

test("el automatismo publica todos los archivos que escribe el recolector", () => {
  const leer = (r) => readFileSync(new URL(r, import.meta.url), "utf8");
  const archivos = [...leer("../tools/actualizar-jornada.mjs").matchAll(/new URL\("\.\.\/(\w+\.json)"/g)].map((m) => m[1]);
  const flujo = leer("../.github/workflows/jornada.yml");
  assert.equal(archivos.length, 4);
  for (const a of archivos) {
    assert.match(flujo, new RegExp(`git diff --quiet .*${a}`), a);
    assert.match(flujo, new RegExp(`git add .*${a}`), a);
  }
});
