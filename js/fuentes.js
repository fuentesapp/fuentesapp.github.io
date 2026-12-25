export const TIPOS = ['beber', 'beber_singular', 'ornamental', 'coreografia', 'juegos_agua'];
export const COLORES = {
  beber: '#1976d2',
  beber_singular: '#7b1fa2',
  ornamental: '#ef6c00',
  coreografia: '#c2185b',
  juegos_agua: '#2e7d32',
};
export const COLOR_PROPIA = '#00796b';
export const ICONO_TIPO = {
  beber: 'gota',
  beber_singular: 'gota_estrella',
  ornamental: 'fuente',
  coreografia: 'destellos',
  juegos_agua: 'piscina',
};
export const colorDe = (fuente) => (fuente.propia ? COLOR_PROPIA : COLORES[fuente.tipo]);
export const iconoDe = (fuente) => (fuente.propia ? 'chincheta' : ICONO_TIPO[fuente.tipo]);
export const aguaNoPotable = (fuente) => !fuente.propia && (fuente.tipo === 'ornamental' || fuente.tipo === 'coreografia');
export const aguaPotable = (fuente) => !fuente.propia && (fuente.tipo === 'beber' || fuente.tipo === 'beber_singular');
const ID_CON_CODIGO = /^([bo])-(\d{2})-(\d{3})$/;
function codigoDe(id) {
  const partes = ID_CON_CODIGO.exec(id);
  return partes ? `F${partes[1].toUpperCase()} ${partes[2]}-${partes[3]}` : '';
}
export function leerFuentes(json) {
  const modelos = json.modelos || [];
  const fuentes = [];
  for (const f of json.fuentes || []) {
    if (!TIPOS.includes(f.tipo)) continue;
    fuentes.push({
      id: f.id,
      tipo: f.tipo,
      nombre: f.nombre || '',
      nombreEs: f.nombre_es || '',
      oficial: f.oficial || '',
      tambien: f.tambien || '',
      tambienEs: f.tambien_es || '',
      direccion: f.direccion || '',
      barrio: f.barrio || '',
      distrito: f.distrito || '',
      lat: f.lat,
      lon: f.lon,
      modelo: Number.isInteger(f.modelo) ? modelos[f.modelo] || null : null,
      fotos: (f.fotos || []).map((foto) => (typeof foto === 'string' ? { archivo: foto } : foto)),
      codigo: codigoDe(f.id),
      notas: '',
      propia: false,
    });
  }
  return fuentes;
}
function nombreEn(fuente, idioma) {
  return idioma === 'es' && fuente.nombreEs ? fuente.nombreEs : fuente.nombre;
}
const sePresentaPorDireccion = (fuente) => fuente.tipo === 'beber' && !fuente.propia;
export function titulo(fuente, idioma) {
  return sePresentaPorDireccion(fuente)
    ? fuente.direccion || fuente.nombre
    : nombreEn(fuente, idioma) || fuente.direccion;
}
export function detalle(fuente, idioma) {
  const texto = sePresentaPorDireccion(fuente) ? fuente.nombre : fuente.direccion;
  return texto !== titulo(fuente, idioma) ? texto : '';
}
export const otroNombre = (fuente, idioma) => (idioma === 'es' && fuente.tambienEs) || fuente.tambien || '';
export function segundaLinea(fuente, idioma, categoria) {
  return [otroNombre(fuente, idioma), detalle(fuente, idioma), fuente.barrio]
    .filter((texto) => texto && texto.trim()).join(' · ') || categoria;
}
const RADIO_TIERRA_METROS = 6371000;
const METROS_POR_MINUTO_A_PIE = 80;
export function distanciaMetros(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * RADIO_TIERRA_METROS * Math.asin(Math.sqrt(a));
}
export const metrosHasta = (posicion, fuente) => distanciaMetros(posicion.lat, posicion.lon, fuente.lat, fuente.lon);
export const lejos = (metros) => Math.round(metros / 100) >= 200;
const formatosKm = new Map();
function formatoKm(idioma, decimales) {
  const clave = `${idioma}/${decimales}`;
  if (!formatosKm.has(clave)) {
    formatosKm.set(clave, new Intl.NumberFormat(idioma, { minimumFractionDigits: decimales, maximumFractionDigits: decimales }));
  }
  return formatosKm.get(clave);
}
export function formatearDistancia(metros, idioma) {
  const redondeados = Math.round(metros);
  if (redondeados < 1000) return `${redondeados} m`;
  if (lejos(metros)) return `${formatoKm(idioma, 0).format(Math.round(metros / 1000))} km`;
  return `${formatoKm(idioma, 1).format(metros / 1000)} km`;
}
export const minutosAPie = (metros) => Math.max(1, Math.round(metros / METROS_POR_MINUTO_A_PIE));
