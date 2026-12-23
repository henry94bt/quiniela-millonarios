/**
 * Lee la página de escrutinio de eduardolosilla.es: combinación ganadora y
 * premios. Sin red ni archivos, para poder probarlo (tests/escrutinio.test.mjs).
 */

// Los 10 aciertos también cobran. El 15 son los 14 signos más el Pleno.
const CATEGORIAS_PREMIO = ["15", "14", "13", "12", "11", "10"];

const euros = (txt) => Number(String(txt).trim().replace(/\./g, "").replace(",", "."));

/** Falla si la página no es de esa jornada y temporada. */
export function comprobarPagina(html, jornada, temporada) {
  // El selector de la página lista TODAS las jornadas, así que no sirve para
  // saber cuál se ha servido. El canonical sí es único.
  if (!html.includes(`rel="canonical" href="https://www.eduardolosilla.es/quiniela/ayudas/escrutinio/jornada_${jornada}"`)) {
    throw new Error(`la página no confirma ser la jornada ${jornada}`);
  }
  // La URL no lleva temporada y los números se repiten cada año, así que se
  // comprueba en el título ("JORNADA 5 - 26/27").
  const cap = html.match(/JORNADA\s+\d+\s*-\s*(\d{2})\/(\d{2})/);
  if (!cap) throw new Error("no encontré la temporada en la página");
  const pagina = `20${cap[1]}-20${cap[2]}`;
  if (pagina !== temporada) throw new Error(`la página es de la temporada ${pagina}, no ${temporada}`);
}

/** Los 14 signos y el Pleno al 15, o null si aún no están completos. */
export function extraerCombinacion(html) {
  const m = html
    .replace(/<[^>]+>/g, " ")
    .match(/Combinación ganadora:\s*((?:[1X2]\s+){13}[1X2])\s*\.?\s*(?:Pleno al 15:\s*([012M]\s*-\s*[012M]))?/);
  if (!m) return null;
  return { signos: m[1].trim().split(/\s+/).join(","), pleno: (m[2] || "").replace(/\s/g, "") };
}

/** Acertantes y premio por categoría, o null si SELAE aún no lo ha publicado.
 *  Mientras tanto salen todas a cero, también la de 10 aciertos, que con miles
 *  de apostantes nunca es cero de verdad. */
export function extraerEscrutinio(html) {
  const leidas = {};
  for (const m of html.matchAll(
    /aciertos__qty">(\d+)<\/span>Aciertos[\s\S]*?acertantes">\s*([\d.]+)\s*<[\s\S]*?premio">\s*([\d.,]+)\s*€/g
  )) {
    leidas[m[1]] = { acertantes: Number(m[2].replace(/\./g, "")), premio: euros(m[3]) };
  }
  if (!leidas["10"] || leidas["10"].acertantes === 0) return null;
  return Object.fromEntries(CATEGORIAS_PREMIO.filter((c) => leidas[c]).map((c) => [c, leidas[c]]));
}
