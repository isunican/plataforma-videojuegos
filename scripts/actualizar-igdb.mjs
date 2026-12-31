#!/usr/bin/env node
/**
 * Obtiene datos reales de videojuegos desde IGDB y genera
 * src/datos/juegosIgdb.json, que se empaqueta en la demo estática.
 *
 * Variables de entorno necesarias:
 *   IGDB_CLIENT_ID / IGDB_CLIENT_SECRET  (credenciales de una app de Twitch)
 *
 * Uso:
 *   IGDB_CLIENT_ID=... IGDB_CLIENT_SECRET=... npm run igdb
 *
 * Los precios de venta/alquiler y los descuentos no existen en IGDB: son
 * valores de demostración asignados de forma determinista.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SALIDA = path.resolve(__dirname, '../src/datos/juegosIgdb.json');

const CLIENT_ID = process.env.IGDB_CLIENT_ID ?? process.env.TWITCH_CLIENT_ID;
const CLIENT_SECRET = process.env.IGDB_CLIENT_SECRET ?? process.env.TWITCH_CLIENT_SECRET;
const TOKEN_URL = process.env.IGDB_TOKEN_URL ?? 'https://id.twitch.tv/oauth2/token';
const API_URL = process.env.IGDB_API_URL ?? 'https://api.igdb.com/v4/games';
const IMAGE_BASE =
  process.env.IGDB_IMAGE_BASE ?? 'https://images.igdb.com/igdb/image/upload';

const MAX_JUEGOS = 12;
const GENEROS_IGDB = {
  Action: 'Accion',
  Adventure: 'Rol',
  Arcade: 'Accion',
  'Hack and slash/Beat \'em up': 'Accion',
  Shooter: 'Accion',
  Platform: 'Accion',
  'Role-playing (RPG)': 'Rol',
  'Visual Novel': 'Rol',
  Strategy: 'Estrategia',
  'Turn-based strategy (TBS)': 'Estrategia',
  'Real Time Strategy (RTS)': 'Estrategia',
  Tactical: 'Estrategia',
  MOBA: 'Estrategia',
  Simulator: 'Estrategia',
  Sport: 'Deportivo',
  Sports: 'Deportivo',
  Racing: 'Deportivo',
  Fighting: 'Lucha',
};

const CONSULTA = `
fields name, slug, summary, first_release_date, total_rating, rating,
       genres.name, platforms.name, cover.image_id,
       screenshots.image_id, videos.video_id;
where version_parent = null & game_type = 0 & cover != null
      & summary != null & total_rating_count >= 20;
sort total_rating_count desc;
limit 100;
`;

function fallar(mensaje) {
  console.error(`\n[IGDB] ${mensaje}\n`);
  process.exit(1);
}

function imagenUrl(imageId, tamano) {
  return `${IMAGE_BASE}/${tamano}/${imageId}.jpg`;
}

function mapearGeneros(generos = []) {
  const resultado = new Set();
  for (const genero of generos) {
    const mapped = GENEROS_IGDB[genero.name];
    if (mapped) resultado.add(mapped);
  }
  return [...resultado];
}

function mapearPlataformas(plataformas = []) {
  const resultado = new Set();
  for (const plataforma of plataformas) {
    const nombre = plataforma.name ?? '';
    if (nombre.includes('Windows')) resultado.add('windows');
    else if (nombre === 'Linux' || nombre.includes('Linux')) resultado.add('linux');
    else if (nombre === 'Mac' || nombre.includes('Mac')) resultado.add('osx');
  }
  const orden = ['windows', 'linux', 'osx'];
  return orden.filter((p) => resultado.has(p));
}

function normalizarTexto(texto) {
  return texto.replace(/\s+/g, ' ').trim();
}

function transformarJuego(juego) {
  const generos = mapearGeneros(juego.genres);
  const plataformas = mapearPlataformas(juego.platforms);
  if (generos.length === 0 || plataformas.length === 0) return null;
  if (!juego.name || !juego.summary || !juego.cover?.image_id) return null;

  const capturasUrls = (juego.screenshots ?? [])
    .filter((captura) => captura.image_id)
    .slice(0, 4)
    .map((captura) => imagenUrl(captura.image_id, 't_screenshot_big'));

  const portadaUrl =
    capturasUrls[0] ?? imagenUrl(juego.cover.image_id, 't_cover_big');

  const lanzamiento = juego.first_release_date
    ? new Date(juego.first_release_date * 1000).toISOString().slice(0, 10)
    : undefined;

  const puntuacionBruta = juego.total_rating ?? juego.rating;
  const puntuacion =
    typeof puntuacionBruta === 'number' ? Math.round(puntuacionBruta) : undefined;

  return {
    igdbId: juego.id,
    igdbUrl: `https://www.igdb.com/games/${juego.slug ?? juego.id}`,
    nombre: juego.name,
    descripcion: normalizarTexto(juego.summary),
    generos,
    plataformas,
    portadaUrl,
    capturas: capturasUrls.map((url, indice) => ({
      id: `cap-${indice + 1}`,
      url,
    })),
    videos: (juego.videos ?? [])
      .filter((video) => video.video_id)
      .slice(0, 2)
      .map((video, indice) => ({
        id: `vid-${indice + 1}`,
        videoId: video.video_id,
      })),
    lanzamiento,
    puntuacion,
  };
}

async function obtenerToken() {
  const url = new URL(TOKEN_URL);
  url.searchParams.set('client_id', CLIENT_ID);
  url.searchParams.set('client_secret', CLIENT_SECRET);
  url.searchParams.set('grant_type', 'client_credentials');

  const respuesta = await fetch(url, { method: 'POST' });
  if (!respuesta.ok) {
    const texto = await respuesta.text().catch(() => '');
    throw new Error(
      `No se pudo obtener el token de Twitch (HTTP ${respuesta.status}): ${texto}`,
    );
  }
  const datos = await respuesta.json();
  if (!datos.access_token) {
    throw new Error('La respuesta de Twitch no incluye access_token.');
  }
  return datos.access_token;
}

async function consultarJuegos(token) {
  const respuesta = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Client-ID': CLIENT_ID,
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'text/plain',
    },
    body: CONSULTA,
  });
  if (!respuesta.ok) {
    const texto = await respuesta.text().catch(() => '');
    throw new Error(`IGDB respondió HTTP ${respuesta.status}: ${texto}`);
  }
  const datos = await respuesta.json();
  if (!Array.isArray(datos)) {
    throw new Error('La respuesta de IGDB no es una lista de juegos.');
  }
  return datos;
}

async function main() {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    fallar(
      'Faltan las credenciales de IGDB. Define IGDB_CLIENT_ID e IGDB_CLIENT_SECRET ' +
        '(o TWITCH_CLIENT_ID y TWITCH_CLIENT_SECRET) en el entorno.',
    );
  }

  console.log('[IGDB] Solicitando token de Twitch…');
  const token = await obtenerToken();

  console.log('[IGDB] Consultando juegos mejor valorados…');
  const juegosBrutos = await consultarJuegos(token);

  const juegos = [];
  for (const bruto of juegosBrutos) {
    const transformado = transformarJuego(bruto);
    if (!transformado) continue;
    juegos.push(transformado);
    if (juegos.length >= MAX_JUEGOS) break;
  }

  if (juegos.length < 5) {
    throw new Error(
      `Solo se han obtenido ${juegos.length} juegos válidos; se necesitan al menos 5.`,
    );
  }

  await mkdir(path.dirname(SALIDA), { recursive: true });
  await writeFile(SALIDA, `${JSON.stringify(juegos, null, 2)}\n`, 'utf8');

  console.log(`[IGDB] Guardados ${juegos.length} juegos en ${SALIDA}`);
  for (const juego of juegos) {
    console.log(`  - ${juego.nombre} (IGDB ${juego.igdbId})`);
  }
}

main().catch((error) => {
  fallar(error instanceof Error ? error.message : String(error));
});
