import { TEXTOS, IDIOMAS, NOMBRES_IDIOMA } from './textos.js';
import { Buscador, normalizar } from './buscador.js';
import { icono } from './iconos.js';
import { crearMarcadores, marcadorDe, ordenDe, ELEGIDO } from './marcadores.js';
import { anuncioFicha, pedirAnuncioFicha, anuncioTexto, pedirAnunciosTexto, hayAvisoDeConsentimiento, cambiarConsentimiento, cargarPublicidad } from './publicidad.js';
import * as publicidad from './publicidad.js';
import { invitacionPara, cerrarInvitacion, ENLACE_PLAY } from './invitacion.js';
import { CARPETA_PAGINAS, paginaDeLaRuta, pedidoDelEnlace, ultimo } from './direccion.js';
import { esDeLosTipos, buscarEntre } from './filtro.js';
import { modeloDe, cuantasDe, nombreDeModelo, TEXTOS_MODELOS } from './modelos.js';
import { conectarDescubre, idiomaDescubre, descubreSegunHistorial, cerrarDescubre, apartarDescubre, asomaDescubre, ensenarFotosDescubre } from './descubre.js';
import {
  TIPOS, COLORES, colorDe, iconoDe, leerFuentes, titulo as tituloEn, detalle as detalleEn, segundaLinea,
  metrosHasta, formatearDistancia, minutosAPie, lejos, aguaNoPotable, aguaPotable,
} from './fuentes.js';
const CENTRO_BARCELONA = [2.1686, 41.3874];
const ZOOM_INICIAL = 12;
const ZOOM_DETALLE = 16;
const ZOOM_MAXIMO_GRUPOS = 14;
const COLOR_GRUPOS = '#00639b';
const TIPOGRAFIA_MAPA = 'Noto Sans Bold';
const DISTANCIAS = [250, 500, 1000, 2000];
const CERCANAS_EN_BUSQUEDA = 8;
const CLAVE_IDIOMA = 'idioma';
const CLAVE_UBICACION = 'ubicacion';
const CAPAS_PROPIAS = new Set(['grupos', 'grupos-numero', 'puntos', 'compartida', 'yo-halo', 'yo', 'seleccion-onda', 'seleccion']);
const CAPAS_FUENTES = ['seleccion', 'compartida', 'puntos'];
const RAIZ = new URL('../', import.meta.url);
const CIUDADES = [{ nombre: 'Barcelona', ruta: '/' }, { nombre: 'Madrid', ruta: '/madrid/' }];
const CIUDAD = 'Barcelona';
const RUTA_INDICE = { es: 'historias/', ca: 'ca/histories/', en: 'en/stories/' };
const CLASES_DE_TEXTO = ['horarios', 'historia'];
const FRANJA_MAPA = 76;
const ALTO_FICHA = 0.62;
function milisegundos(duracionCss) {
  const valor = String(duracionCss).trim();
  const numero = parseFloat(valor) || 0;
  return valor.endsWith('ms') ? numero : numero * 1000;
}
const DURACION_AMPLIAR = milisegundos(getComputedStyle(document.documentElement).getPropertyValue('--duracion')) || 450;
const CORREO_CONTACTO = 'atrio.homelab.app@proton.me';
const MINIMO_PORTADA = window.portadaMinimo || 2000;
const ESPERA_MAPA_PORTADA = 2500;
const ATRIBUCION_ABIERTA = 5500;
const PORTADA_DE_PRUEBA = location.hash === '#portada';
const TAMANO_ELEGIDA = 1.5;
const OPACIDAD_DE_LAS_DEMAS = 0.4;
const LATIDOS_ONDA = 2;
const DURACION_LATIDO = 900;
const RADIO_ONDA = 46;
const MOVIMIENTO_MINIMO = 2;
document.head.prepend(Object.assign(document.createElement('base'), { href: RAIZ.href }));
const pantallaAncha = matchMedia('(min-width: 760px)');
const sinAnimaciones = matchMedia('(prefers-reduced-motion: reduce)');
const esAndroid = /Android/i.test(navigator.userAgent);
const esIos = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const $ = (id) => document.getElementById(id);
const estado = {
  idioma: 'es',
  fuentes: [],
  porId: new Map(),
  buscador: null,
  deLasPaginas: null,
  sinFuentes: false,
  distritos: [],
  compartida: null,
  filtros: filtrosVacios(),
  posicion: null,
  posicionPintada: null,
  vigilancia: null,
  centrarAlUbicar: false,
  encuadrado: false,
  vista: 'mapa',
  seleccion: null,
  ampliada: false,
  textos: {},
  invitacion: null,
};
let mapa = null;
let estiloListo = false;
let mapaPintado = Promise.resolve();
let enPortada = false;
async function iniciar() {
  const portada = $('portada');
  enPortada = !!portada && !portada.hidden;
  const pagina = paginaDeLaDireccion();
  aplicarIdioma(idiomaGuardado() || (pagina && pagina.idioma) || idiomaDelNavegador());
  crearMapa();
  conectarControles();
  if (mapa) aviso(t('cargando'), { fijo: true });
  const busqueda = leerJson('textos/busqueda.json').then((deLasPaginas) => {
    estado.deLasPaginas = deLasPaginas;
    if (estado.vista === 'busqueda') pintarBusqueda();
  });
  try {
    const abreFicha = !!pagina || new URLSearchParams(location.search).has('id');
    const [respuesta] = await Promise.all([fetch('fuentes.json'), abreFicha ? cargarTextos(estado.idioma) : null]);
    if (!respuesta.ok) throw new Error('fuentes.json: ' + respuesta.status);
    estado.fuentes = leerFuentes(await respuesta.json());
  } catch (error) {
    console.error(error);
    estado.sinFuentes = true;
    aviso(t('fallo_carga'), { fijo: true });
    quitarPortada({ esperar: false });
    return;
  }
  if (mapa) ocultarAviso();
  estado.porId = new Map(estado.fuentes.map((f) => [f.id, f]));
  estado.distritos = [...new Set(estado.fuentes.map((f) => f.distrito).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'ca'));
  actualizarMapa();
  pintarVista();
  atenderEnlace();
  busqueda.then(() => cuandoEsteLibre(crearBuscador));
  await quitarPortada();
  mapaPintado.then(() => setTimeout(cerrarAtribucion, ATRIBUCION_ABIERTA));
  Promise.race([mapaPintado, pausa(ESPERA_MAPA_PORTADA)]).then(() => {
    cargarPublicidad();
    ensenarFotosDescubre();
  });
  ubicarAlEntrar();
  estado.invitacion = await invitacionPara(esIos ? 'ios' : esAndroid ? 'android' : null);
  pintarInvitacion();
  if (estado.invitacion) recolocarFicha();
}
const pausa = (milisegundos) => new Promise((resolver) => setTimeout(resolver, Math.max(0, milisegundos)));
function cuandoEsteLibre(tarea, tope = 2000) {
  if ('requestIdleCallback' in window) requestIdleCallback(() => tarea(), { timeout: tope });
  else setTimeout(tarea, 200);
}
function crearBuscador() {
  if (!estado.buscador && estado.fuentes.length && estado.deLasPaginas) {
    estado.buscador = new Buscador(estado.fuentes, estado.deLasPaginas);
  }
  return estado.buscador;
}
function cuandoSeVioLaPortada() {
  if (typeof window.portadaVista === 'number') return Promise.resolve(window.portadaVista);
  return new Promise((resolver) => requestAnimationFrame(() => requestAnimationFrame(() => resolver(performance.now()))));
}
async function quitarPortada({ esperar = true } = {}) {
  const portada = $('portada');
  if (!portada || !enPortada) return;
  if (PORTADA_DE_PRUEBA) {
    portada.classList.add('fija');
    return;
  }
  if (esperar) {
    await Promise.race([mapaPintado, pausa(ESPERA_MAPA_PORTADA)]);
    const vista = await cuandoSeVioLaPortada();
    await pausa(MINIMO_PORTADA - (performance.now() - vista));
  }
  enPortada = false;
  portada.classList.add('fuera');
  const desvanecerse = Math.max(0, ...getComputedStyle(portada).transitionDuration.split(',').map(milisegundos));
  setTimeout(() => portada.remove(), desvanecerse + 50);
  if (avisoTrasPortada) {
    aviso(avisoTrasPortada);
    avisoTrasPortada = null;
  }
  pedirAnuncioFicha();
  if (estado.ampliada) pedirAnunciosTexto($('ficha'));
  latirOnda();
}
async function leerJson(ruta) {
  try {
    const respuesta = await fetch(ruta);
    return respuesta.ok ? await respuesta.json() : {};
  } catch {
    return {};
  }
}
const cargasDeTextos = new Map();
function cargarTextos(idioma) {
  if (!cargasDeTextos.has(idioma)) {
    cargasDeTextos.set(idioma, leerJson(`textos/${idioma}.json`).then((textos) => {
      estado.textos[idioma] = textos;
    }));
  }
  return cargasDeTextos.get(idioma);
}
function bloquesDe(fuente) {
  const textos = estado.textos[estado.idioma];
  if (fuente.propia || !textos) return [];
  const temporada = temporadaDe(fuente.id);
  return CLASES_DE_TEXTO
    .map((clase) => ({ clase, ...(textos[clase] || {})[fuente.id] }))
    .filter((bloque) => Array.isArray(bloque.texto) && bloque.texto.length)
    .map((bloque) => ({ ...bloque, texto: bloque.texto.map((parrafo) => parrafo.split('{temporada}').join(temporada).trim()) }));
}
function temporadaDe(id) {
  const suyas = ((estado.textos[estado.idioma] || {}).temporadas || {})[id];
  if (!suyas) return '';
  const hoy = new Date();
  const dia = [hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  const actual = (suyas.lista || []).find((temporada) => temporada.desde <= dia && dia <= temporada.hasta);
  return actual ? actual.texto : suyas.sinDatos || '';
}
function paginaComun(fuente) {
  const paginas = !fuente.propia && (estado.textos[estado.idioma] || {}).paginas;
  return (paginas && (paginas[fuente.id] || paginas[fuente.tipo])) || null;
}
const tienePagina = (fuente) => bloquesDe(fuente).length > 0 && !paginaComun(fuente);
const rutaPagina = (fuente) => `${RAIZ.pathname}${CARPETA_PAGINAS[estado.idioma]}${encodeURIComponent(fuente.id)}/`;
const rutaFicha = (fuente) => `${RAIZ.pathname}?id=${encodeURIComponent(fuente.id)}`;
function paginaDeLaDireccion() {
  if (!location.pathname.startsWith(RAIZ.pathname)) return null;
  return paginaDeLaRuta(location.pathname.slice(RAIZ.pathname.length));
}
function atenderEnlace() {
  const pagina = paginaDeLaDireccion();
  if (pagina) {
    const fuente = estado.porId.get(pagina.id);
    if (fuente) {
      abrirFicha(fuente, { acercar: true, saltar: true, ampliada: true });
    } else {
      cerrarFicha();
      aviso(t('enlace_no_valido'));
    }
    return;
  }
  const pedido = pedidoDelEnlace(location.search, (id) => estado.porId.has(id), location.href);
  if (!pedido) {
    const filtro = filtroDelEnlace(location.search, estado.distritos);
    if (filtro) verDistrito(filtro);
    return;
  }
  if (pedido.id) {
    abrirFicha(estado.porId.get(pedido.id), { acercar: true, saltar: true });
  } else if (pedido.compartida) {
    estado.compartida = pedido.compartida;
    actualizarCompartida();
    abrirFicha(pedido.compartida, { acercar: true, saltar: true });
  } else {
    aviso(t('enlace_no_valido'));
    cambiarHistorial('replace', null, RAIZ.pathname);
  }
}
const rutaDeDistrito = (nombre) => nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function filtroDelEnlace(busqueda, distritos) {
  const parametros = new URLSearchParams(busqueda);
  const ruta = (ultimo(parametros, 'distrito') || '').trim().toLowerCase();
  const tipo = ultimo(parametros, 'tipo');
  if (!ruta && tipo === 'juegos') return { distrito: null, tipos: ['juegos_agua'] };
  const distrito = ruta && distritos.find((nombre) => rutaDeDistrito(nombre) === ruta);
  if (!distrito) return null;
  return { distrito, tipos: tipo === 'beber' ? ['beber', 'beber_singular'] : [] };
}
const VIENDO_DISTRITO = {
  es: (distrito, n) => `Solo ${distrito}: ${n} fuentes. Para ver las demás, cámbialo en los filtros.`,
  ca: (distrito, n) => `Només ${distrito}: ${n} fonts. Per veure les altres, canvia-ho als filtres.`,
  en: (distrito, n) => `Only ${distrito}: ${n} fountains. To see the rest, change it in the filters.`,
};
const VIENDO_JUEGOS = {
  es: 'Solo los juegos de agua. Para ver las demás fuentes, cámbialo en los filtros.',
  ca: 'Només els jocs d’aigua. Per veure les altres fonts, canvia-ho als filtres.',
  en: 'Only the water play areas. To see the other fountains, change it in the filters.',
};
function verDistrito({ distrito, tipos }) {
  estado.filtros = { ...filtrosVacios(estado.filtros.orden), tipos: new Set(tipos), distritos: new Set(distrito ? [distrito] : []) };
  filtrosCambiados();
  const fuentes = fuentesVisibles();
  encuadrar(fuentes);
  aviso(distrito ? VIENDO_DISTRITO[estado.idioma](distrito, fuentes.length) : VIENDO_JUEGOS[estado.idioma]);
}
let pasoAmpliado = null;
function cambiarHistorial(modo, estadoNuevo, direccion) {
  if (!history.state || history.state.paso !== pasoAmpliado) pasoAmpliado = null;
  if (modo === 'push') {
    history.pushState(estadoNuevo, '', direccion);
  } else {
    history.replaceState(estadoNuevo, '', direccion);
    if (!estadoNuevo || estadoNuevo.paso !== pasoAmpliado) pasoAmpliado = null;
  }
}
function alCambiarDireccion() {
  if ($('visor').open) $('visor').close();
  descubreSegunHistorial();
  const pagina = paginaDeLaDireccion();
  const id = pagina ? pagina.id : ultimo(new URLSearchParams(location.search), 'id');
  const fuente = id ? fuentePorId(id) : null;
  if (!fuente) {
    if (estado.seleccion && !estado.seleccion.propia) cerrarFicha({ direccion: false });
    return;
  }
  const ampliada = !!pagina || !!(history.state && history.state.ampliada);
  if (estado.seleccion !== fuente) {
    abrirFicha(fuente, { acercar: false, ampliada, direccion: false });
  } else if (estado.ampliada !== ampliada) {
    ponerAmpliada(ampliada);
    ponerTitulo();
  }
}
function ponerDireccion({ nueva = false } = {}) {
  const fuente = estado.seleccion;
  ponerTitulo();
  const direccion = !fuente ? RAIZ.pathname
    : fuente.recibida ? fuente.enlace
    : estado.ampliada && tienePagina(fuente) ? rutaPagina(fuente) : rutaFicha(fuente);
  if (nueva) {
    const paso = Math.random();
    cambiarHistorial('push', { ampliada: true, paso }, direccion);
    pasoAmpliado = paso;
  } else {
    cambiarHistorial('replace', estado.ampliada ? history.state : null, direccion);
  }
}
function ponerTitulo() {
  document.title = estado.seleccion ? `${titulo(estado.seleccion)} · ${t('app')}` : (t('titulo_mapa') || t('app'));
}
function t(clave, ...argumentos) {
  const valor = TEXTOS[estado.idioma][clave] ?? '';
  return typeof valor === 'function' ? valor(...argumentos) : valor;
}
const titulo = (fuente) => tituloEn(fuente, estado.idioma);
const detalle = (fuente) => detalleEn(fuente, estado.idioma);
const otroNombre = (fuente) => (estado.idioma === 'es' && fuente.tambienEs) || fuente.tambien || '';
function idiomaGuardado() {
  try {
    const idioma = localStorage.getItem(CLAVE_IDIOMA);
    return IDIOMAS.includes(idioma) ? idioma : null;
  } catch {
    return null;
  }
}
function idiomaDelNavegador() {
  for (const etiqueta of navigator.languages || [navigator.language]) {
    const codigo = (etiqueta || '').slice(0, 2).toLowerCase();
    if (IDIOMAS.includes(codigo)) return codigo;
  }
  return 'es';
}
let idiomaElegido = null;
let guardadoAlSalir = null;
addEventListener('pagehide', () => { guardadoAlSalir = idiomaGuardado(); });
addEventListener('pageshow', (e) => {
  if (e.persisted && idiomaGuardado() !== guardadoAlSalir) ponerElegido(idiomaGuardado());
});
function elegirIdioma(idioma) {
  try {
    if (idioma) localStorage.setItem(CLAVE_IDIOMA, idioma);
    else localStorage.removeItem(CLAVE_IDIOMA);
  } catch {
  }
  ponerElegido(idioma);
}
function ponerElegido(idioma) {
  const nuevo = idioma || idiomaDelNavegador();
  idiomaElegido = nuevo;
  cargarTextos(nuevo).then(() => {
    if (idiomaElegido === nuevo) aplicarIdioma(nuevo);
  });
}
function aplicarIdioma(idioma) {
  estado.idioma = idioma;
  document.documentElement.lang = idioma;
  cargarTextos(idioma);
  if (estado.seleccion || !paginaDeLaDireccion()) ponerTitulo();
  const consulta = $('consulta');
  consulta.placeholder = t('buscar_sugerencia');
  consulta.setAttribute('aria-label', t('buscar_sugerencia'));
  $('borrar').setAttribute('aria-label', t('buscar_borrar'));
  if (!$('boton-historias').hidden) $('boton-historias').href = RUTA_INDICE[idioma];
  $('boton-historias').setAttribute('aria-label', t('historias'));
  $('boton-historias').title = t('historias');
  $('boton-filtros').title = t('filtros');
  $('boton-ajustes').setAttribute('aria-label', t('ajustes'));
  $('boton-ajustes').title = t('ajustes');
  $('boton-ubicacion').setAttribute('aria-label', t('mi_ubicacion'));
  $('boton-ubicacion').title = t('mi_ubicacion');
  rotularMapa();
  idiomaDescubre(idioma, t('descubre'));
  pintarBotonBuscar();
  repintar($('chips'), pintarChips);
  pintarCiudades();
  pintarBotonLista();
  pintarInvitacion();
  repintar($('panel'), pintarVista);
  if (estado.seleccion) pintarFicha();
  if (estado.seleccion && estado.ampliada) ponerDireccion();
  if ($('dialogo-filtros').open) repintar($('dialogo-filtros'), pintarFiltros);
  if ($('dialogo-ajustes').open) repintar($('dialogo-ajustes'), pintarAjustes);
  traducirEtiquetas();
}
function crearMapa() {
  if (typeof maplibregl === 'undefined') {
    aviso(t('sin_mapa'), { fijo: true });
    return;
  }
  try {
    mapa = new maplibregl.Map({
      container: 'mapa',
      style: 'mapa/claro.json',
      center: CENTRO_BARCELONA,
      zoom: ZOOM_INICIAL,
      maxZoom: 20,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
    });
  } catch (error) {
    console.error(error);
    mapa = null;
    aviso(t('sin_mapa'), { fijo: true });
    return;
  }
  mapa.touchZoomRotate.disableRotation();
  mapaPintado = new Promise((resolver) => mapa.once('load', resolver));
  ponerAtribucion();
  if (matchMedia('(pointer: fine)').matches) {
    mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  }
  rotularMapa();
  mapa.on('style.load', () => {
    estiloListo = true;
    prepararCapas();
  });
  mapa.on('click', alPulsarMapa);
  mapa.on('movestart', (e) => { if (e.originalEvent) cerrarAtribucion(); });
  mapa.on('wheel', cerrarAtribucion);
  mapa.on('click', cerrarAtribucion);
  for (const capa of [...CAPAS_FUENTES, 'grupos']) {
    mapa.on('mouseenter', capa, () => { mapa.getCanvas().style.cursor = 'pointer'; });
    mapa.on('mouseleave', capa, () => { mapa.getCanvas().style.cursor = ''; });
  }
}
function rotularMapa() {
  const controles = { 'ctrl-zoom-in': 'acercar', 'ctrl-zoom-out': 'alejar', 'ctrl-attrib-button': 'creditos_mapa' };
  for (const [clase, texto] of Object.entries(controles)) {
    const boton = $('mapa').querySelector(`.maplibregl-${clase}`);
    if (!boton || !t(texto)) continue;
    boton.title = t(texto);
    boton.setAttribute('aria-label', t(texto));
  }
  $('mapa').querySelector('canvas')?.setAttribute('aria-label', t('ver_mapa'));
}
function ponerAtribucion() {
  mapa.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
}
function burbujaCreditos() {
  return mapa?.getContainer().querySelector('.maplibregl-ctrl-attrib');
}
function cerrarAtribucion() {
  burbujaCreditos()?.classList.remove('maplibregl-compact-show');
}
const coleccion = (fuentes) => ({
  type: 'FeatureCollection',
  features: fuentes.map((f) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [f.lon, f.lat] },
    properties: { id: f.id, marcador: marcadorDe(f), orden: ordenDe(f), color: colorDe(f) },
  })),
});
const TAMANO_MARCADOR = ['interpolate', ['linear'], ['zoom'], 11, 0.6, 15, 0.8, 17, 1];
function prepararCapas() {
  crearMarcadores(mapa);
  mapa.addSource('fuentes', {
    type: 'geojson',
    data: coleccion(fuentesVisibles()),
    cluster: true,
    clusterMaxZoom: ZOOM_MAXIMO_GRUPOS,
    clusterRadius: 48,
  });
  mapa.addLayer({
    id: 'grupos',
    type: 'circle',
    source: 'fuentes',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': COLOR_GRUPOS,
      'circle-opacity': 0.92,
      'circle-radius': ['step', ['get', 'point_count'], 16, 25, 20, 100, 25],
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  });
  mapa.addLayer({
    id: 'grupos-numero',
    type: 'symbol',
    source: 'fuentes',
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['to-string', ['get', 'point_count']],
      'text-font': [TIPOGRAFIA_MAPA],
      'text-size': 13,
      'text-allow-overlap': true,
      'text-ignore-placement': true,
    },
    paint: { 'text-color': '#fff' },
  });
  mapa.addLayer({
    id: 'puntos',
    type: 'symbol',
    source: 'fuentes',
    filter: ['!', ['has', 'point_count']],
    layout: {
      'icon-image': ['get', 'marcador'],
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'symbol-sort-key': ['get', 'orden'],
      'icon-size': TAMANO_MARCADOR,
    },
  });
  mapa.addSource('compartida', { type: 'geojson', data: coleccion(estado.compartida ? [estado.compartida] : []) });
  mapa.addLayer({
    id: 'compartida',
    type: 'symbol',
    source: 'compartida',
    layout: {
      'icon-image': ['get', 'marcador'],
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'icon-size': TAMANO_MARCADOR,
    },
  });
  mapa.addSource('yo', { type: 'geojson', data: puntoDelUsuario() });
  mapa.addLayer({
    id: 'yo-halo',
    type: 'circle',
    source: 'yo',
    paint: { 'circle-radius': 18, 'circle-color': '#1a73e8', 'circle-opacity': 0.18 },
  });
  mapa.addLayer({
    id: 'yo',
    type: 'circle',
    source: 'yo',
    paint: { 'circle-radius': 7, 'circle-color': '#1a73e8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 },
  });
  mapa.addSource('seleccion', { type: 'geojson', data: coleccion(estado.seleccion ? [estado.seleccion] : []) });
  const sinTransicion = { duration: 0, delay: 0 };
  mapa.addLayer({
    id: 'seleccion-onda',
    type: 'circle',
    source: 'seleccion',
    paint: {
      'circle-radius': 0,
      'circle-color': ['get', 'color'],
      'circle-opacity': 0,
      'circle-stroke-color': ['get', 'color'],
      'circle-stroke-width': 2.5,
      'circle-stroke-opacity': 0,
      'circle-radius-transition': sinTransicion,
      'circle-opacity-transition': sinTransicion,
      'circle-stroke-opacity-transition': sinTransicion,
    },
  });
  mapa.addLayer({
    id: 'seleccion',
    type: 'symbol',
    source: 'seleccion',
    layout: {
      'icon-image': ['concat', ['get', 'marcador'], ELEGIDO],
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'icon-size': TAMANO_ELEGIDA,
    },
  });
  difuminarLasDemas();
  latirOnda();
  traducirEtiquetas();
}
function ponerDatos(origen, datos) {
  const fuente = mapa && estiloListo ? mapa.getSource(origen) : null;
  if (fuente) fuente.setData(datos);
}
const actualizarMapa = () => ponerDatos('fuentes', coleccion(fuentesVisibles()));
const actualizarCompartida = () => ponerDatos('compartida', coleccion(estado.compartida ? [estado.compartida] : []));
function actualizarSeleccion() {
  ponerDatos('seleccion', coleccion(estado.seleccion ? [estado.seleccion] : []));
  difuminarLasDemas();
  latirOnda();
}
function difuminarLasDemas() {
  if (!mapa || !estiloListo || !mapa.getLayer('puntos')) return;
  const apagar = !!estado.seleccion;
  mapa.setPaintProperty('puntos', 'icon-opacity', apagar ? OPACIDAD_DE_LAS_DEMAS : 1);
  mapa.setPaintProperty('grupos', 'circle-opacity', apagar ? OPACIDAD_DE_LAS_DEMAS : 0.92);
  mapa.setPaintProperty('grupos', 'circle-stroke-opacity', apagar ? OPACIDAD_DE_LAS_DEMAS : 1);
  mapa.setPaintProperty('grupos-numero', 'text-opacity', apagar ? 0.6 : 1);
}
let ondaEnMarcha = 0;
function latirOnda() {
  cancelAnimationFrame(ondaEnMarcha);
  if (!mapa || !estiloListo || !mapa.getLayer('seleccion-onda')) return;
  const pintar = (radio, relleno, borde) => {
    mapa.setPaintProperty('seleccion-onda', 'circle-radius', radio);
    mapa.setPaintProperty('seleccion-onda', 'circle-opacity', relleno);
    mapa.setPaintProperty('seleccion-onda', 'circle-stroke-opacity', borde);
  };
  pintar(0, 0, 0);
  if (!estado.seleccion || enPortada || sinAnimaciones.matches) return;
  const inicio = performance.now();
  const paso = (ahora) => {
    const latidos = (ahora - inicio) / DURACION_LATIDO;
    if (latidos >= LATIDOS_ONDA || !mapa.getLayer('seleccion-onda')) {
      pintar(0, 0, 0);
      return;
    }
    const fase = latidos % 1;
    const avance = 1 - (1 - fase) ** 3;
    pintar(6 + (RADIO_ONDA - 6) * avance, 0.3 * (1 - fase), 0.9 * (1 - fase));
    ondaEnMarcha = requestAnimationFrame(paso);
  };
  ondaEnMarcha = requestAnimationFrame(paso);
}
function puntoDelUsuario() {
  const p = estado.posicion;
  return {
    type: 'FeatureCollection',
    features: p ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: {} }] : [],
  };
}
const etiquetasOriginales = new Map();
function traducirEtiquetas() {
  if (!mapa || !estiloListo) return;
  const idioma = estado.idioma;
  const local = ['coalesce', ['get', 'name:latin'], ['get', 'name']];
  const traducido = ['coalesce', ['get', `name:${idioma}`], ['get', 'name:latin'], ['get', 'name']];
  const nombre = idioma === 'ca'
    ? traducido
    : ['match', ['get', 'class'], ['continent', 'country', 'state', 'ocean', 'sea'], traducido, local];
  for (const capa of mapa.getStyle().layers) {
    if (capa.type !== 'symbol' || CAPAS_PROPIAS.has(capa.id)) continue;
    if (!etiquetasOriginales.has(capa.id)) etiquetasOriginales.set(capa.id, mapa.getLayoutProperty(capa.id, 'text-field'));
    const original = etiquetasOriginales.get(capa.id);
    if (original == null || !JSON.stringify(original).includes('name')) continue;
    mapa.setLayoutProperty(capa.id, 'text-field', idioma === 'en' ? original : nombre);
  }
}
function alPulsarMapa(evento) {
  if (toqueCierraCiudades) return;
  const margen = 12;
  const { x, y } = evento.point;
  const zona = [[x - margen, y - margen], [x + margen, y + margen]];
  const capas = CAPAS_FUENTES.filter((id) => mapa.getLayer(id));
  const tocadas = mapa.queryRenderedFeatures(zona, { layers: capas })
    .map((rasgo) => fuentePorId(rasgo.properties.id))
    .filter(Boolean);
  if (tocadas.length) {
    const punto = { lat: evento.lngLat.lat, lon: evento.lngLat.lng };
    tocadas.sort((a, b) => metrosHasta(punto, a) - metrosHasta(punto, b));
    if (tocadas[0] === estado.seleccion) latirOnda();
    else abrirFicha(tocadas[0], { acercar: false });
    return;
  }
  const grupo = mapa.getLayer('grupos') ? mapa.queryRenderedFeatures(zona, { layers: ['grupos'] })[0] : null;
  if (grupo) {
    mapa.easeTo({ center: grupo.geometry.coordinates, zoom: mapa.getZoom() + 2, duration: 400 });
    return;
  }
  fichaEnEspera = null;
  if (estado.seleccion) cerrarFicha();
  else if (!pantallaAncha.matches) cerrarDescubre();
}
function fuentePorId(id) {
  if (estado.compartida && estado.compartida.id === id) return estado.compartida;
  return estado.porId.get(id) || null;
}
function centrarEn(fuente, { acercar = true, saltar = false, techoFicha = null, duracion = 700 } = {}) {
  estado.centrarAlUbicar = false;
  if (!mapa) return;
  let desplazamiento;
  if (pantallaAncha.matches) {
    desplazamiento = [$('columna').offsetWidth / 2, 0];
  } else {
    const arriba = finDeLaBarra();
    const abajo = techoFicha != null ? techoFicha
      : $('ficha').hidden ? window.innerHeight : $('ficha').getBoundingClientRect().top;
    desplazamiento = [0, Math.round((arriba + abajo) / 2 + 20 - window.innerHeight / 2)];
  }
  mapa.easeTo({
    center: [fuente.lon, fuente.lat],
    zoom: acercar ? Math.max(mapa.getZoom(), ZOOM_DETALLE) : mapa.getZoom(),
    offset: desplazamiento,
    duration: saltar || sinAnimaciones.matches ? 0 : duracion,
  });
}
function encuadrar(fuentes) {
  if (!mapa || !fuentes.length) return;
  estado.encuadrado = true;
  const limites = new maplibregl.LngLatBounds();
  for (const fuente of fuentes) limites.extend([fuente.lon, fuente.lat]);
  const padding = pantallaAncha.matches
    ? { top: 48, bottom: 48, left: $('columna').offsetWidth + 48, right: 48 }
    : { top: finDeLaBarra() + 28, bottom: 84 + asomaDescubre(), left: 28, right: 28 };
  mapa.fitBounds(limites, { padding, maxZoom: ZOOM_DETALLE, duration: 0 });
}
function finDeLaBarra() {
  const barra = $('columna').querySelector('.barra').getBoundingClientRect().bottom;
  const invitacion = $('invitacion');
  return invitacion.offsetHeight ? Math.max(barra, invitacion.getBoundingClientRect().bottom) : barra;
}
function filtrosVacios(orden = 'cercania') {
  return { tipos: new Set(), soloConFoto: false, distanciaMaxima: null, distritos: new Set(), orden };
}
function filtrosActivos() {
  const f = estado.filtros;
  return [f.tipos.size > 0, f.soloConFoto, f.distanciaMaxima != null, f.distritos.size > 0].filter(Boolean).length;
}
function admite(fuente) {
  const f = estado.filtros;
  if (!esDeLosTipos(fuente, f.tipos)) return false;
  if (f.soloConFoto && !fuente.fotos.length) return false;
  if (f.distritos.size && !f.distritos.has(fuente.distrito)) return false;
  if (f.distanciaMaxima != null && estado.posicion && metrosHasta(estado.posicion, fuente) > f.distanciaMaxima) return false;
  return true;
}
const fuentesVisibles = () => estado.fuentes.filter(admite);
function alternar(conjunto, valor) {
  if (conjunto.has(valor)) conjunto.delete(valor);
  else conjunto.add(valor);
}
function filtrosCambiados() {
  actualizarMapa();
  repintar($('chips'), pintarChips);
  if (estado.vista === 'lista') repintar($('panel'), pintarVista);
  if (estado.vista === 'busqueda') {
    repintar($('panel'), pintarBusqueda);
    $('panel').scrollTop = 0;
  }
  if ($('dialogo-filtros').open) repintar($('dialogo-filtros'), pintarFiltros);
}
function repintar(contenedor, pintar) {
  const activo = document.activeElement;
  const estaba = activo && activo !== contenedor && contenedor.contains(activo);
  const clave = estaba ? activo.dataset.clave : null;
  pintar();
  if (!estaba) return;
  const mismo = clave ? contenedor.querySelector(`[data-clave="${CSS.escape(clave)}"]`) : null;
  const destino = mismo && !mismo.disabled ? mismo : contenedor.querySelector('button:not(:disabled), a[href]');
  destino?.focus({ preventScroll: true });
}
function ordenar(fuentes) {
  const posicion = estado.posicion;
  const conDistancia = fuentes.map((fuente) => ({ fuente, metros: posicion ? metrosHasta(posicion, fuente) : null }));
  if (estado.filtros.orden === 'cercania' && posicion) {
    return conDistancia.sort((a, b) => a.metros - b.metros);
  }
  for (const x of conDistancia) x.nombre = normalizar(titulo(x.fuente));
  return conDistancia.sort((a, b) => (a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0));
}
function ubicar({ centrar = true, avisar = true, soloSiCerca = false } = {}) {
  if (!('geolocation' in navigator)) {
    if (avisar) aviso(t('sin_geolocalizacion'));
    return;
  }
  if (centrar) {
    if (estado.posicion) {
      if (!soloSiCerca || hayFuentesCerca()) centrarEnUsuario();
    } else {
      if (!estado.centrarAlUbicar || !soloSiCerca) centrarSoloSiCerca = soloSiCerca;
      estado.centrarAlUbicar = true;
    }
  }
  if (avisar) {
    avisarVigilancia = true;
    avisadoVigilancia = false;
  }
  if (estado.vigilancia != null) return;
  avisarVigilancia = avisar;
  avisadoVigilancia = false;
  estado.vigilancia = navigator.geolocation.watchPosition(
    (lectura) => {
      const nueva = { lat: lectura.coords.latitude, lon: lectura.coords.longitude };
      if (estado.posicion && !estado.centrarAlUbicar && metrosHasta(estado.posicion, nueva) < MOVIMIENTO_MINIMO) return;
      if (!estado.posicion) guardarRespuestaUbicacion('concedida');
      estado.posicion = nueva;
      $('boton-ubicacion').setAttribute('aria-pressed', 'true');
      ponerDatos('yo', puntoDelUsuario());
      if (estado.centrarAlUbicar) {
        estado.centrarAlUbicar = false;
        if (!centrarSoloSiCerca || hayFuentesCerca()) centrarEnUsuario();
      }
      posicionCambiada();
    },
    (error) => {
      console.warn(error);
      const sinPermiso = error.code === error.PERMISSION_DENIED;
      if (avisarVigilancia && !avisadoVigilancia && (sinPermiso || !estado.posicion)) {
        aviso(sinPermiso ? t('aviso_sin_permiso') : t('aviso_sin_ubicacion'));
        avisadoVigilancia = true;
      }
      estado.centrarAlUbicar = false;
      if (sinPermiso) {
        guardarRespuestaUbicacion('negada');
        navigator.geolocation.clearWatch(estado.vigilancia);
        estado.vigilancia = null;
        $('boton-ubicacion').setAttribute('aria-pressed', 'false');
      }
      if (!estado.posicion && estado.filtros.distanciaMaxima != null) {
        estado.filtros.distanciaMaxima = null;
        filtrosCambiados();
      }
    },
    { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 },
  );
}
let avisarVigilancia = false;
let avisadoVigilancia = false;
let centrarSoloSiCerca = false;
let vigilanciaEnPausa = false;
const hayFuentesCerca = () => estado.fuentes.some((f) => !lejos(metrosHasta(estado.posicion, f)));
function alCambiarVisibilidad() {
  if (document.hidden) {
    if (estado.vigilancia == null) return;
    navigator.geolocation.clearWatch(estado.vigilancia);
    estado.vigilancia = null;
    vigilanciaEnPausa = true;
  } else if (vigilanciaEnPausa) {
    vigilanciaEnPausa = false;
    ubicar({ centrar: false, avisar: avisarVigilancia });
  }
}
async function ubicarAlEntrar() {
  if (!('geolocation' in navigator)) return;
  let permiso = null;
  try {
    permiso = (await navigator.permissions?.query({ name: 'geolocation' }))?.state ?? null;
  } catch {
  }
  if (permiso === 'denied') return;
  if (permiso !== 'granted') {
    const anterior = respuestaUbicacion();
    if (anterior === 'pedida' || anterior === 'negada') return;
    if (!anterior) guardarRespuestaUbicacion('pedida');
  }
  ubicar({ centrar: !estado.seleccion && !estado.encuadrado, avisar: false, soloSiCerca: true });
}
function respuestaUbicacion() {
  try {
    return localStorage.getItem(CLAVE_UBICACION);
  } catch {
    return null;
  }
}
function guardarRespuestaUbicacion(respuesta) {
  try {
    localStorage.setItem(CLAVE_UBICACION, respuesta);
  } catch {
  }
}
function ubicarSiHaceFalta() {
  if (!estado.posicion) ubicar({ centrar: false });
}
function centrarEnUsuario() {
  if (!mapa || !estado.posicion) return;
  mapa.easeTo({ center: [estado.posicion.lon, estado.posicion.lat], zoom: Math.max(mapa.getZoom(), 15), duration: 700 });
}
function posicionCambiada() {
  const anterior = estado.posicionPintada;
  if (anterior && metrosHasta(anterior, estado.posicion) < 25) return;
  estado.posicionPintada = estado.posicion;
  if (estado.filtros.distanciaMaxima != null) actualizarMapa();
  repintar($('panel'), pintarVista);
  if (estado.seleccion) $('ficha').querySelector('.dato.distancia')?.replaceWith(datoDistancia(estado.seleccion));
  if ($('dialogo-filtros').open) repintar($('dialogo-filtros'), pintarFiltros);
}
function conectarControles() {
  $('borrar').append(icono('cerrar'));
  $('boton-historias').append(icono('historias'));
  $('boton-ajustes').append(icono('ajustes'));
  $('boton-ubicacion').append(icono('mi_ubicacion'));
  conectarDescubre([$('boton-ubicacion'), $('boton-lista')]);
  const consulta = $('consulta');
  consulta.addEventListener('focus', () => { if (estado.vista !== 'busqueda') abrirVista('busqueda'); });
  let busquedaPedida = 0;
  consulta.addEventListener('input', () => {
    $('borrar').hidden = !consulta.value;
    if (estado.vista !== 'busqueda') abrirVista('busqueda');
    else if (!busquedaPedida) {
      busquedaPedida = requestAnimationFrame(() => {
        busquedaPedida = 0;
        if (estado.vista !== 'busqueda') return;
        pintarVista();
        $('panel').scrollTop = 0;
      });
    }
  });
  consulta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') consulta.blur();
  });
  $('borrar').addEventListener('click', () => {
    consulta.value = '';
    $('borrar').hidden = true;
    consulta.focus();
    pintarVista();
    $('panel').scrollTop = 0;
  });
  $('boton-buscar').addEventListener('click', () => {
    if (estado.vista === 'busqueda') cerrarVista();
    else consulta.focus();
  });
  $('boton-filtros').addEventListener('click', abrirFiltros);
  $('boton-ajustes').addEventListener('click', abrirAjustes);
  $('boton-ubicacion').addEventListener('click', () => ubicar());
  $('boton-lista').addEventListener('click', () => {
    if (estado.vista === 'lista') cerrarVista();
    else abrirVista('lista');
  });
  for (const dialogo of [$('dialogo-filtros'), $('dialogo-ajustes'), $('dialogo-error')]) {
    dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  }
  const visor = $('visor');
  visor.addEventListener('close', alCerrarVisor);
  visor.addEventListener('keydown', (e) => {
    const pista = visor.querySelector('.visor-fotos');
    const sentido = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (pista && sentido) pista.scrollBy({ left: sentido * pista.clientWidth, behavior: 'smooth' });
  });
  document.addEventListener('pointerdown', (e) => {
    toqueCierraCiudades = !esDeCiudades(e.target) && cerrarCiudades();
  }, true);
  window.addEventListener('resize', cerrarCiudades);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (cerrarCiudades() || cerrarDescubre()) return;
    fichaEnEspera = null;
    if (estado.ampliada) encogerFicha();
    else if (estado.seleccion) cerrarFicha();
    else if (estado.vista !== 'mapa') cerrarVista();
  });
  window.addEventListener('popstate', alCambiarDireccion);
  document.addEventListener('visibilitychange', alCambiarVisibilidad);
}
function pintarBotonBuscar() {
  const boton = $('boton-buscar');
  const enBusqueda = estado.vista === 'busqueda';
  boton.replaceChildren(icono(enBusqueda ? 'atras' : 'buscar'));
  boton.setAttribute('aria-label', enBusqueda ? t('atras') : t('buscar'));
}
function pintarBotonLista() {
  const enLista = estado.vista === 'lista';
  $('boton-lista').replaceChildren(icono(enLista ? 'mapa' : 'lista'), el('span', { texto: enLista ? t('ver_mapa') : t('ver_lista') }));
}
function pintarChips() {
  $('chips').replaceChildren(...TIPOS.map((tipo) => chipTipo(tipo)));
  const activos = filtrosActivos();
  const boton = $('boton-filtros');
  boton.replaceChildren(icono('filtros'));
  if (activos) boton.append(el('span', { clase: 'insignia-filtros', texto: String(activos) }));
  boton.setAttribute('aria-label', activos ? `${t('filtros')} (${activos})` : t('filtros'));
}
function chipTipo(tipo) {
  const elegido = estado.filtros.tipos.has(tipo);
  const chip = el('button', {
    clase: 'chip',
    type: 'button',
    'aria-pressed': String(elegido),
    'data-clave': `tipo-${tipo}`,
    onclick: () => {
      alternar(estado.filtros.tipos, tipo);
      filtrosCambiados();
    },
  }, icono(iconoDeTipo(tipo)), el('span', { texto: t('categorias')[tipo] }));
  chip.style.setProperty('--color', COLORES[tipo]);
  return chip;
}
const iconoDeTipo = (tipo) => iconoDe({ tipo, propia: false });
function pintarCiudades() {
  const abierta = $('ciudades')?.hidden === false;
  $('boton-ciudad')?.remove();
  $('ciudades')?.remove();
  $('columna').append(
    el('button', {
      id: 'boton-ciudad',
      clase: 'chip',
      type: 'button',
      title: t('cambiar_ciudad'),
      'aria-label': `${CIUDAD}. ${t('cambiar_ciudad')}`,
      'aria-expanded': 'false',
      'aria-controls': 'ciudades',
      onclick: () => { if (!cerrarCiudades()) abrirCiudades(); },
      onfocusout: alSalirDeCiudades,
    }, icono('lugar'), el('span', { texto: CIUDAD }), icono('desplegar')),
    el('nav', {
      id: 'ciudades',
      clase: 'ciudades',
      'aria-label': t('ciudades'),
      hidden: true,
      onclick: cerrarCiudades,
      onfocusout: alSalirDeCiudades,
    }, filasCiudades()));
  if (abierta) abrirCiudades();
}
function filasCiudades() {
  return CIUDADES.map(({ nombre, ruta }) => (nombre === CIUDAD
    ? el('span', { 'aria-current': 'page', texto: nombre })
    : el('a', { href: new URL(ruta, RAIZ).href, 'data-clave': `ciudad-${nombre}`, texto: nombre })));
}
let toqueCierraCiudades = false;
const esDeCiudades = (elemento) => Boolean(elemento.closest('#ciudades, #boton-ciudad'));
function alSalirDeCiudades(e) {
  if (e.relatedTarget && !esDeCiudades(e.relatedTarget)) cerrarCiudades();
}
function abrirCiudades() {
  const boton = $('boton-ciudad');
  const lista = $('ciudades');
  lista.style.setProperty('--arriba', `${boton.getBoundingClientRect().bottom + 8}px`);
  lista.hidden = false;
  boton.setAttribute('aria-expanded', 'true');
  lista.querySelector('a')?.focus({ preventScroll: true });
}
function cerrarCiudades() {
  const lista = $('ciudades');
  if (!lista || lista.hidden) return false;
  const boton = $('boton-ciudad');
  if (lista.contains(document.activeElement)) boton.focus({ preventScroll: true });
  lista.hidden = true;
  boton.setAttribute('aria-expanded', 'false');
  return true;
}
function abrirVista(vista) {
  if (estado.seleccion) cerrarFicha();
  fichaEnEspera = null;
  apartarDescubre();
  estado.vista = vista;
  document.body.classList.add('con-panel');
  $('panel').hidden = false;
  pintarBotonBuscar();
  pintarBotonLista();
  pintarVista();
  $('panel').scrollTop = 0;
}
function cerrarVista() {
  estado.vista = 'mapa';
  document.body.classList.remove('con-panel');
  $('panel').hidden = true;
  $('consulta').blur();
  pintarBotonBuscar();
  pintarBotonLista();
}
function pintarVista() {
  if (estado.vista === 'lista') pintarLista();
  else if (estado.vista === 'busqueda') pintarBusqueda();
}
function pintarLista() {
  if (estado.sinFuentes) {
    $('panel').replaceChildren(el('p', { clase: 'consejo', texto: t('fallo_carga') }));
    return;
  }
  const lista = ordenar(fuentesVisibles());
  const cabecera = el('div', { clase: 'panel-cabecera' },
    el('div', { clase: 'linea' },
      el('h2', { texto: t('num_fuentes', lista.length) }),
      el('button', { clase: 'icono', type: 'button', 'aria-label': t('cerrar'), title: t('cerrar'), 'data-clave': 'cerrar', onclick: cerrarVista }, icono('cerrar'))),
    el('div', { clase: 'envoltura' },
      chipOrden('cercania', t('orden_cercania')),
      chipOrden('nombre', t('orden_nombre'))));
  const cuerpo = lista.length ? filas(lista) : el('p', { clase: 'consejo', texto: t('lista_vacia') });
  $('panel').replaceChildren(cabecera, cuerpo);
}
function chipOrden(orden, texto) {
  const efectivo = estado.filtros.orden === 'cercania' && estado.posicion ? 'cercania' : 'nombre';
  return el('button', {
    clase: 'chip pequeno',
    type: 'button',
    'aria-pressed': String(efectivo === orden),
    'data-clave': `orden-${orden}`,
    onclick: () => {
      estado.filtros.orden = orden;
      filtrosCambiados();
      if (orden === 'cercania') ubicarSiHaceFalta();
    },
  }, texto);
}
function pintarBusqueda() {
  const consulta = $('consulta').value.trim();
  const panel = $('panel');
  if (!crearBuscador()) {
    panel.replaceChildren(el('p', { clase: 'consejo', texto: t(estado.sinFuentes ? 'fallo_carga' : 'cargando') }));
    return;
  }
  const tipos = estado.filtros.tipos;
  const delTipo = (fuente) => esDeLosTipos(fuente, tipos);
  const categorias = t('categorias');
  const soloTipos = tipos.size
    ? el('p', { clase: 'solo-tipos', texto: t('buscar_solo_tipos', TIPOS.filter((tipo) => tipos.has(tipo)).map((tipo) => categorias[tipo]).join(', ')) })
    : null;
  if (!consulta) {
    const partes = [soloTipos, el('p', { clase: 'consejo', texto: t('buscar_consejo') })].filter(Boolean);
    if (estado.posicion && hayFuentesCerca()) {
      const cercanas = estado.fuentes
        .filter(delTipo)
        .map((fuente) => ({ fuente, metros: metrosHasta(estado.posicion, fuente) }))
        .sort((a, b) => a.metros - b.metros)
        .slice(0, CERCANAS_EN_BUSQUEDA);
      partes.push(el('h3', { clase: 'subtitulo', texto: t('buscar_cerca') }), filas(cercanas));
    }
    panel.replaceChildren(...partes);
    return;
  }
  const { fuentes, deOtrosTipos } = buscarEntre(estado.buscador, consulta, estado.posicion, tipos);
  const aviso = (clave) => el('p', { clase: 'consejo', texto: t(clave, consulta) });
  const conDistancia = (lista) => filas(lista.map((fuente) => (
    { fuente, metros: estado.posicion ? metrosHasta(estado.posicion, fuente) : null })));
  const partes = [];
  if (!fuentes.length) {
    partes.push(soloTipos, aviso(deOtrosTipos.length ? 'buscar_sin_resultados_tipo' : 'buscar_sin_resultados'));
    if (deOtrosTipos.length) partes.push(conDistancia(deOtrosTipos));
  } else {
    if (deOtrosTipos.length) partes.push(aviso('buscar_otros_tipos'), conDistancia(deOtrosTipos));
    partes.push(soloTipos, conDistancia(fuentes));
  }
  panel.replaceChildren(...partes.filter(Boolean));
}
function filas(lista) {
  return el('div', {
    clase: 'filas',
    onclick: (evento) => {
      const fila = evento.target.closest('.fila');
      const fuente = fila ? fuentePorId(fila.dataset.id) : null;
      if (fuente) abrirFicha(fuente, { acercar: true });
    },
  }, lista.map(({ fuente, metros }) => filaFuente(fuente, metros)));
}
function filaFuente(fuente, metros) {
  const sub = segundaLinea(fuente, estado.idioma, t('tipos')[fuente.tipo]);
  return el('button', { clase: 'fila', type: 'button', 'data-id': fuente.id, 'data-clave': `fila-${fuente.id}` },
    insignia(fuente),
    el('span', { clase: 'textos' },
      el('span', { clase: 'titulo', texto: titulo(fuente) }),
      el('span', { clase: 'detalle', texto: sub })),
    metros != null ? el('span', { clase: 'distancia', texto: formatearDistancia(metros, estado.idioma) }) : null);
}
function insignia(fuente, clase = '') {
  const elemento = el('span', { clase: `insignia ${clase}`.trim() }, icono(iconoDe(fuente)));
  elemento.style.setProperty('--color', colorDe(fuente));
  return elemento;
}
let fichaEnEspera = null;
function abrirFicha(fuente, opciones = {}) {
  if (!fuente.propia && !estado.textos[estado.idioma]) {
    const espera = (fichaEnEspera = fuente);
    cargarTextos(estado.idioma).then(() => {
      if (fichaEnEspera !== espera) return;
      fichaEnEspera = null;
      abrirFicha(fuente, opciones);
    });
    return;
  }
  fichaEnEspera = null;
  const { acercar = true, saltar = false, ampliada = false, direccion = true } = opciones;
  if (estado.vista !== 'mapa') cerrarVista();
  apartarDescubre({ porFicha: true });
  estado.seleccion = fuente;
  estado.ampliada = ampliada && bloquesDe(fuente).length > 0;
  const ficha = $('ficha');
  ponerTecho();
  pintarFicha();
  ficha.hidden = false;
  ficha.scrollTop = 0;
  document.body.classList.add('con-ficha');
  if (!enPortada) {
    pedirAnuncioFicha();
    if (estado.ampliada) pedirAnunciosTexto(ficha);
  }
  actualizarSeleccion();
  centrarEn(fuente, { acercar, saltar });
  if (direccion) ponerDireccion();
  else ponerTitulo();
}
function cerrarFicha({ direccion = true } = {}) {
  fichaEnEspera = null;
  estado.seleccion = null;
  estado.ampliada = false;
  const ficha = $('ficha');
  ficha.hidden = true;
  ficha.classList.remove('ampliada');
  vaciarFicha();
  document.body.classList.remove('con-ficha');
  actualizarSeleccion();
  if (direccion && (location.search || location.pathname !== RAIZ.pathname)) cambiarHistorial('replace', null, RAIZ.pathname);
  ponerTitulo();
}
function recolocarFicha() {
  if (!estado.seleccion || pantallaAncha.matches) return;
  const techo = ponerTecho();
  const maximo = estado.ampliada ? window.innerHeight - techo : window.innerHeight * ALTO_FICHA;
  centrarEn(estado.seleccion, { acercar: false, techoFicha: window.innerHeight - Math.min($('ficha').scrollHeight, maximo) });
}
function ponerTecho() {
  const techo = Math.round(finDeLaBarra() + FRANJA_MAPA);
  $('ficha').style.setProperty('--techo', `${techo}px`);
  return techo;
}
function ampliarFicha() {
  if (estado.ampliada || !estado.seleccion) return;
  ponerAmpliada(true);
  if (estado.ampliada) ponerDireccion({ nueva: true });
}
function encogerFicha() {
  if (!estado.ampliada) return;
  if (pasoAmpliado != null && history.state && history.state.paso === pasoAmpliado) {
    history.back();
  } else {
    ponerAmpliada(false);
    ponerDireccion();
  }
}
function ponerAmpliada(ampliada) {
  const ficha = $('ficha');
  const textos = [...ficha.querySelectorAll('.texto-cuerpo')];
  estado.ampliada = ampliada && textos.length > 0;
  const techo = ponerTecho();
  const altosAntes = textos.map((texto) => texto.getBoundingClientRect().height);
  const estaba = ficha.classList.contains('ampliada');
  ficha.classList.add('sin-transicion');
  for (const texto of textos) texto.style.maxHeight = '';
  ficha.classList.toggle('ampliada', estado.ampliada);
  const contenido = ficha.scrollHeight;
  const altosDespues = textos.map((texto) => texto.getBoundingClientRect().height);
  ficha.classList.toggle('ampliada', estaba);
  ficha.getBoundingClientRect();
  ficha.classList.remove('sin-transicion');
  ficha.classList.toggle('ampliada', estado.ampliada);
  pintarLeerMas();
  if (!textos.length) return;
  if (estado.ampliada && !enPortada) pedirAnunciosTexto(ficha);
  textos.forEach((texto, indice) => {
    texto.style.maxHeight = `${altosAntes[indice]}px`;
    texto.getBoundingClientRect();
    texto.style.maxHeight = estado.ampliada ? `${altosDespues[indice]}px` : '';
  });
  const espera = sinAnimaciones.matches ? 0 : DURACION_AMPLIAR + 30;
  clearTimeout(ponerAmpliada.temporizador);
  ponerAmpliada.temporizador = setTimeout(() => {
    for (const texto of textos) texto.style.maxHeight = '';
    if (!textos[0].isConnected) return;
    const suave = sinAnimaciones.matches ? 'auto' : 'smooth';
    if (estado.ampliada) textos[0].closest('.texto-ficha').scrollIntoView({ block: 'nearest', behavior: suave });
    else ficha.scrollTo({ top: 0, behavior: suave });
  }, espera);
  if (!pantallaAncha.matches && estado.seleccion) {
    const maximo = estado.ampliada ? window.innerHeight - techo : window.innerHeight * ALTO_FICHA;
    centrarEn(estado.seleccion, {
      acercar: false,
      techoFicha: window.innerHeight - Math.min(contenido, maximo),
      duracion: DURACION_AMPLIAR,
    });
  }
}
function pintarFicha() {
  const fuente = estado.seleccion;
  const partes = [
    el('button', { clase: 'icono cerrar-ficha', type: 'button', 'aria-label': t('cerrar'), title: t('cerrar'), onclick: cerrarFicha }, icono('cerrar')),
  ];
  if (fuente.recibida) {
    partes.push(el('div', { clase: 'recibida' }, icono('compartir'), el('span', { texto: t('compartida_titulo') })));
  }
  if (fuente.fotos.length) partes.push(carrusel(fuente));
  partes.push(el('div', { clase: 'cabecera' },
    insignia(fuente, 'grande'),
    el('div', {},
      el('h1', { texto: titulo(fuente) }),
      otroNombre(fuente) ? el('p', { clase: 'suave', texto: t('tambien', otroNombre(fuente)) }) : null,
      el('p', { clase: 'suave', texto: [t('tipos')[fuente.tipo], fuente.codigo].filter(Boolean).join(' · ') }))));
  const bloques = bloquesDe(fuente);
  if (bloques.length) {
    const aparte = paginaComun(fuente);
    const ultimo = bloques.length - 1;
    const conAnuncio = tienePagina(fuente);
    const despues = bloques.length > 1
      ? el('div', { clase: 'textos-despues' },
        el('div', {}, bloques.slice(1).map((bloque, indice) =>
          bloqueTexto(bloque, indice + 1 === ultimo ? aparte : null, conAnuncio && indice + 1 === ultimo))))
      : null;
    if (despues) despues.inert = !estado.ampliada;
    partes.push(el('div', { clase: 'textos' }, bloqueTexto(bloques[0], ultimo === 0 ? aparte : null, conAnuncio && ultimo === 0), despues));
  }
  const zona = [fuente.barrio, fuente.distrito].filter(Boolean).join(' · ');
  const lugar = [detalle(fuente), zona].filter(Boolean);
  if (lugar.length) partes.push(dato('lugar', lugar));
  partes.push(datoDistancia(fuente));
  const conocido = modeloDe(fuente);
  const modelo = !conocido && fuente.modelo && fuente.modelo[estado.idioma];
  if (modelo) partes.push(dato('info', [modelo], { etiqueta: t('modelo') }));
  if (aguaNoPotable(fuente)) partes.push(dato('no_potable', [t('no_potable')], { clase: 'no-potable' }));
  if (aguaPotable(fuente)) partes.push(dato('gota', [t('potable')], { clase: 'potable' }));
  if (fuente.notas) partes.push(dato('editar', [fuente.notas], { etiqueta: t('notas') }));
  partes.push(el('div', { clase: 'botones' },
    el('a', { clase: 'boton principal', href: enlaceComoLlegar(fuente), target: '_blank', rel: 'noopener' }, icono('como_llegar'), t('como_llegar')),
    el('button', { clase: 'boton tonal', type: 'button', onclick: () => compartir(fuente) }, icono('compartir'), t('compartir'))));
  const enlaces = [];
  if (esAndroid) enlaces.push(el('a', { clase: 'boton texto', href: enlaceApp(fuente) }, t('abrir_app')));
  if (!fuente.propia) {
    enlaces.push(el('button', { clase: 'boton texto comunicar', type: 'button', onclick: () => abrirError(fuente) },
      icono('bandera'), t('comunicar_error')));
  }
  const despues = conocido ? [fichaModelo(fuente, conocido)] : [];
  if (enlaces.length) (conocido ? despues : partes).push(el('div', { clase: 'enlaces-ficha' }, enlaces));
  const ficha = $('ficha');
  ficha.classList.toggle('con-fotos', fuente.fotos.length > 0);
  ficha.classList.toggle('ampliada', estado.ampliada && bloques.length > 0);
  vaciarFicha();
  ficha.prepend(...partes);
  const anuncio = anuncioFicha(t('anuncio'));
  if (anuncio && !anuncio.isConnected) ficha.append(anuncio);
  ficha.append(...despues);
}
function bloqueTexto({ clase, texto, referencias = {} }, comun = null, conAnuncio = false) {
  const origenes = Object.entries(referencias);
  const enlace = el('a', {
    clase: 'leer-mas',
    'aria-controls': `texto-${clase}`,
    onclick: (evento) => {
      if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.button) return;
      evento.preventDefault();
      evento.stopPropagation();
      if (estado.ampliada) encogerFicha();
      else ampliarFicha();
    },
  }, el('span'), icono('desplegar'));
  const bloque = el('section', {
    clase: `texto-ficha ${clase}`,
    onclick: (evento) => { if (!estado.ampliada && !evento.target.closest('a')) ampliarFicha(); },
  },
    el('div', { clase: 'texto-cabecera' }, el('h2', { texto: t(clase) }), enlace),
    el('div', { clase: 'texto-cuerpo', id: `texto-${clase}` },
      texto.map((parrafo) => el('p', { texto: parrafo })),
      comun ? el('p', { clase: 'mas' }, el('a', { href: comun.ruta, texto: comun.enlace }, icono('desplegar'))) : null,
      conAnuncio ? anuncioTexto(t('anuncio')) : null,
      origenes.length
        ? el('p', { clase: 'referencias' }, t('referencias'),
          origenes.flatMap(([nombre, direccion], indice) => [
            indice ? ' · ' : ' ',
            el('a', { href: direccion, target: '_blank', rel: 'noopener', texto: nombre }),
          ]))
        : null));
  pintarLeerMas(bloque);
  return bloque;
}
function pintarLeerMas(dentro = $('ficha')) {
  if (!estado.seleccion) return;
  const fuente = estado.seleccion;
  for (const enlace of dentro.querySelectorAll('.leer-mas')) {
    enlace.firstChild.textContent = estado.ampliada ? t('leer_menos') : t('leer_mas');
    enlace.href = !estado.ampliada && tienePagina(fuente) ? rutaPagina(fuente) : rutaFicha(fuente);
    enlace.setAttribute('aria-expanded', String(estado.ampliada));
  }
  for (const oculto of dentro.querySelectorAll('.referencias, .mas, .textos-despues')) oculto.inert = !estado.ampliada;
}
function vaciarFicha() {
  for (const hijo of [...$('ficha').children]) {
    if (!hijo.classList.contains('anuncio')) hijo.remove();
  }
}
function datoDistancia(fuente) {
  if (!estado.posicion) return el('div', { clase: 'dato distancia', hidden: true });
  const metros = metrosHasta(estado.posicion, fuente);
  const distancia = t('distancia_a', formatearDistancia(metros, estado.idioma));
  return dato('a_pie', [lejos(metros) ? distancia : `${distancia} · ${t('a_pie', minutosAPie(metros))}`], { clase: 'distancia' });
}
function dato(nombreIcono, lineas, { etiqueta = null, clase = '' } = {}) {
  return el('div', { clase: `dato ${clase}`.trim() },
    icono(nombreIcono),
    el('div', {},
      etiqueta ? el('p', { clase: 'etiqueta', texto: etiqueta }) : null,
      lineas.map((linea) => el('p', { texto: linea }))));
}
const rutaFoto = (foto) => foto.ruta || 'fotos/' + encodeURIComponent(foto.archivo);
function carrusel(fuente) {
  const fotos = fuente.fotos;
  const pista = el('div', { clase: 'fotos' }, fotos.map((foto, indice) =>
    el('div', { clase: 'foto' },
      el('img', {
        src: rutaFoto(foto),
        alt: t('foto_de', titulo(fuente)),
        loading: indice ? 'lazy' : null,
        fetchpriority: indice ? null : 'high',
        decoding: 'async',
        onclick: () => abrirVisor(fuente, indice),
      }))));
  const { pie, actual } = pieDeFotos(fotos, pista);
  const partes = [pista];
  if (fotos.length > 1) partes.push(...flechasDe(pista));
  partes.push(el('button', {
    clase: 'ampliar-foto',
    type: 'button',
    'aria-label': t('ver_foto'),
    title: t('ver_foto'),
    onclick: () => abrirVisor(fuente, actual()),
  }, icono('ampliar')));
  return el('div', { clase: 'carrusel' }, el('div', { clase: 'marco' }, partes), pie);
}
function pieDeFotos(fotos, pista, fuente = null, modelo = null) {
  const credito = el('div', { clase: 'credito' });
  const contador = el('span', { clase: 'contador-fotos' });
  const esEsta = modelo && fotos.length > 1
    ? el('a', { clase: 'boton tonal es-esta' }, icono('correo'), textosModelos().es_esta)
    : null;
  let mostrada = -1;
  const actual = () => (pista.clientWidth
    ? Math.min(fotos.length - 1, Math.max(0, Math.round(pista.scrollLeft / pista.clientWidth)))
    : Math.max(0, mostrada));
  function pintarCredito() {
    const indice = actual();
    if (indice === mostrada) return;
    mostrada = indice;
    const foto = fotos[indice];
    if (foto.autor) {
      const licencia = /^public domain$/i.test(foto.licencia || '') ? t('dominio_publico') : foto.licencia || '';
      const texto = (licencia ? t('atribucion_foto_libre', foto.autor, licencia) : t('atribucion_foto_autor', foto.autor))
        + (foto.modificada ? ` · ${textosModelos().modificada}` : '');
      credito.replaceChildren(foto.origen
        ? el('a', { href: foto.origen, target: '_blank', rel: 'noopener', title: t('ver_origen_foto'), texto })
        : el('span', { texto }));
    } else {
      credito.replaceChildren(el('span', { texto: t('atribucion_fotos') }));
    }
    if (modelo) {
      const textos = textosModelos();
      credito.prepend(el('p', { clase: 'pie-modelo' },
        el('strong', { texto: nombreDeModelo(modelo, foto, estado.idioma) }),
        el('span', { texto: fotos.length > 1 ? textos.otra : textos.otra_igual })));
      if (esEsta) esEsta.href = enlaceModelo(fuente, nombreDeModelo(modelo, foto, estado.idioma));
    }
    contador.textContent = fotos.length > 1 ? `${indice + 1} / ${fotos.length}` : '';
  }
  pista.addEventListener('scroll', () => requestAnimationFrame(pintarCredito), { passive: true });
  pintarCredito();
  return { pie: el('div', { clase: 'pie-foto' }, credito, contador, esEsta), actual };
}
function flechasDe(pista) {
  const pasar = (sentido) => pista.scrollBy({ left: sentido * pista.clientWidth, behavior: 'smooth' });
  return [
    el('button', { clase: 'flecha anterior', type: 'button', 'aria-label': t('foto_anterior'), onclick: () => pasar(-1) }, icono('atras')),
    el('button', { clase: 'flecha siguiente', type: 'button', 'aria-label': t('foto_siguiente'), onclick: () => pasar(1) }, icono('atras')),
  ];
}
const textosModelos = () => TEXTOS_MODELOS[estado.idioma];
function fichaModelo(fuente, modelo) {
  const textos = textosModelos();
  const varios = modelo.fotos.length > 1;
  const botones = modelo.fotos.map((foto, indice) => {
    const nombre = nombreDeModelo(modelo, foto, estado.idioma);
    return el('button', {
      clase: 'modelo',
      type: 'button',
      'aria-label': `${nombre}. ${t('ver_foto')}`,
      title: t('ver_foto'),
      onclick: () => abrirVisor(fuente, indice, modelo),
    },
    el('img', { src: foto.mini, alt: '', width: 124, height: 162, decoding: 'async' }),
    varios ? el('span', { texto: nombre }) : icono('ampliar'));
  });
  const nombre = el('h2', { texto: textos.titulo[modelo.clave] });
  const texto = textos.texto[modelo.clave](cuantasDe(modelo, estado.fuentes));
  if (!varios) {
    return el('section', { clase: 'modelo-ficha uno' }, botones, el('div', {},
      nombre, el('p', { texto }), el('p', { clase: 'menor', texto: textos.otra_igual })));
  }
  const pista = el('ul', { clase: 'modelos' }, botones.map((boton) => el('li', {}, boton)));
  const [anterior, siguiente] = flechasDe(pista);
  const mirarFlechas = () => {
    anterior.hidden = pista.scrollLeft < 8;
    siguiente.hidden = pista.scrollLeft + pista.clientWidth > pista.scrollWidth - 8;
  };
  pista.addEventListener('scroll', () => requestAnimationFrame(mirarFlechas), { passive: true });
  requestAnimationFrame(mirarFlechas);
  return el('section', { clase: 'modelo-ficha varios' },
    nombre,
    el('div', { clase: 'marco' }, pista, anterior, siguiente),
    el('p', {}, texto, ' ', el('a', { href: enlaceModelo(fuente), texto: textos.cual })));
}
function abrirVisor(fuente, indice = 0, modelo = null) {
  const visor = $('visor');
  const fotos = modelo ? modelo.fotos : fuente.fotos;
  const deQue = (foto) => t('foto_de', modelo ? nombreDeModelo(modelo, foto, estado.idioma) : titulo(fuente));
  if (!fotos.length || visor.open) return;
  const imagenes = fotos.map((foto) => el('img', { alt: deQue(foto), decoding: 'async' }));
  const pista = el('div', {
    clase: 'visor-fotos',
    onclick: (evento) => { if (evento.target.tagName !== 'IMG') visor.close(); },
  }, imagenes.map((imagen) => el('div', { clase: 'visor-foto' }, imagen)));
  const { pie, actual } = pieDeFotos(fotos, pista, fuente, modelo);
  const pedirFotos = () => {
    const vista = actual();
    imagenes.forEach((imagen, i) => {
      if (Math.abs(i - vista) < 2 && !imagen.hasAttribute('src')) imagen.src = rutaFoto(fotos[i]);
    });
  };
  pista.addEventListener('scroll', () => requestAnimationFrame(pedirFotos), { passive: true });
  visor.setAttribute('aria-label', modelo ? textosModelos().titulo[modelo.clave] : deQue());
  visor.replaceChildren(
    pista,
    el('button', { clase: 'icono visor-cerrar', type: 'button', 'aria-label': t('cerrar'), title: t('cerrar'), onclick: () => visor.close() }, icono('cerrar')),
    ...(fotos.length > 1 ? flechasDe(pista) : []),
    pie);
  visor.fotoActual = actual;
  visor.tira = modelo ? '.modelos' : '.fotos';
  visor.showModal();
  pista.scrollLeft = indice * pista.clientWidth;
  pedirFotos();
  cambiarHistorial('push', { ...(history.state || {}), visor: true }, location.href);
}
function alCerrarVisor() {
  const visor = $('visor');
  const pista = visor.fotoActual && $('ficha').querySelector(visor.tira);
  const vista = pista && pista.children[visor.fotoActual()];
  if (vista) pista.scrollTo({ left: vista.offsetLeft - pista.children[0].offsetLeft, behavior: 'instant' });
  visor.fotoActual = null;
  visor.replaceChildren();
  if (history.state && history.state.visor) history.back();
}
function abrirError(fuente) {
  const dialogo = $('dialogo-error');
  const referencia = referenciaDe(fuente);
  dialogo.replaceChildren(
    el('div', { clase: 'dialogo-cabecera' },
      el('h2', { id: 'titulo-error', texto: t('comunicar_error') }),
      el('button', { clase: 'icono', type: 'button', 'aria-label': t('cerrar'), title: t('cerrar'), onclick: () => dialogo.close() }, icono('cerrar'))),
    el('div', { clase: 'dialogo-cuerpo error-cuerpo' },
      el('p', { clase: 'cual', texto: [titulo(fuente), fuente.codigo].filter(Boolean).join(' · ') }),
      el('p', { texto: t('error_que') }),
      el('a', { clase: 'boton principal', href: enlaceError(fuente) }, icono('editar'), t('error_escribir')),
      el('p', { clase: 'menor' },
        t('error_sin_correo'), ' ', el('span', { clase: 'correo', texto: CORREO_CONTACTO }), ' ', t('error_di_cual', referencia)),
      el('p', { clase: 'menor', texto: t('error_averia') })));
  dialogo.showModal();
}
const referenciaDe = (fuente) => [titulo(fuente), fuente.codigo ? `(${fuente.codigo})` : ''].filter(Boolean).join(' ');
const enlaceError = (fuente) => enlaceCorreo(fuente, t('error_asunto', referenciaDe(fuente)), t('error_pregunta'));
function enlaceModelo(fuente, nombre = null) {
  const textos = textosModelos();
  return enlaceCorreo(fuente, textos.asunto(referenciaDe(fuente)), nombre ? textos.como_esta(nombre) : textos.pregunta);
}
function enlaceCorreo(fuente, asunto, pregunta) {
  const datos = [
    titulo(fuente),
    [t('tipos')[fuente.tipo], fuente.codigo].filter(Boolean).join(' · '),
    [detalle(fuente), fuente.barrio, fuente.distrito].filter(Boolean).join(' · '),
    `${fuente.lat.toFixed(5)}, ${fuente.lon.toFixed(5)}`,
    enlaceWeb(fuente),
  ].filter(Boolean);
  const cuerpo = [pregunta, '', '', '', '---', ...datos].join('\r\n');
  return `mailto:${CORREO_CONTACTO}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}
function enlaceComoLlegar(fuente) {
  const destino = `${fuente.lat},${fuente.lon}`;
  return esIos
    ? `https://maps.apple.com/?daddr=${destino}&dirflg=w`
    : `https://www.google.com/maps/dir/?api=1&destination=${destino}&travelmode=walking`;
}
function enlaceApp(fuente) {
  return fuente.recibida
    ? 'fuentesbcn://nueva' + new URL(fuente.enlace).search
    : 'fuentesbcn://fuente/' + encodeURIComponent(fuente.id);
}
function enlaceWeb(fuente) {
  if (fuente.recibida) return fuente.enlace;
  return new URL(`?id=${encodeURIComponent(fuente.id)}`, RAIZ).href;
}
function enlaceParaCompartir(fuente) {
  return !fuente.recibida && tienePagina(fuente) ? new URL(rutaPagina(fuente), RAIZ).href : enlaceWeb(fuente);
}
async function compartir(fuente) {
  const url = enlaceParaCompartir(fuente);
  const texto = [titulo(fuente), [t('tipos')[fuente.tipo], detalle(fuente)].filter(Boolean).join(' · ')];
  const datos = { title: titulo(fuente), text: texto.filter(Boolean).join('\n'), url };
  if (navigator.share) {
    try {
      await navigator.share(datos);
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    aviso(t('enlace_copiado'));
  } catch {
    aviso(url, { fijo: false });
  }
}
function pintarInvitacion() {
  const caja = $('invitacion');
  const plataforma = estado.invitacion;
  caja.hidden = !plataforma;
  if (!plataforma) {
    caja.replaceChildren();
    return;
  }
  const cerrar = () => {
    cerrarInvitacion();
    estado.invitacion = null;
    pintarInvitacion();
    recolocarFicha();
  };
  const partes = [el('img', { src: 'icono.png', alt: '', width: 40, height: 40 })];
  if (plataforma === 'android') {
    partes.push(
      el('div', { clase: 'invitacion-texto' },
        el('strong', { texto: t('invitar_android_titulo') }),
        el('span', { texto: t('invitar_android_texto') })),
      el('a', { clase: 'boton principal', href: ENLACE_PLAY, target: '_blank', rel: 'noopener', onclick: () => setTimeout(cerrar) },
        t('invitar_android_boton')));
  } else {
    partes.push(el('div', { clase: 'invitacion-texto' },
      el('strong', { texto: t('invitar_ios_titulo') }),
      el('span', {}, t('invitar_ios_antes'), ' ', icono('compartir_ios', 'icono en-linea'), ' ', t('invitar_ios_despues'))));
  }
  partes.push(el('button', { clase: 'icono', type: 'button', 'aria-label': t('cerrar'), title: t('cerrar'), onclick: cerrar }, icono('cerrar')));
  caja.replaceChildren(...partes);
}
function abrirFiltros() {
  pintarFiltros();
  $('dialogo-filtros').showModal();
}
function pintarFiltros() {
  const dialogo = $('dialogo-filtros');
  const desplazado = dialogo.querySelector('.dialogo-cuerpo')?.scrollTop || 0;
  const f = estado.filtros;
  const distancias = [null, ...DISTANCIAS].map((metros) => chipSimple(
    metros == null ? t('filtro_distancia_cualquiera') : formatearDistancia(metros, estado.idioma),
    f.distanciaMaxima === metros,
    () => {
      f.distanciaMaxima = metros;
      filtrosCambiados();
      if (metros != null) ubicarSiHaceFalta();
    },
    `distancia-${metros ?? 'cualquiera'}`,
  ));
  const cuerpo = el('div', { clase: 'dialogo-cuerpo' },
    seccion(t('filtro_tipo'), TIPOS.map(chipTipo)),
    seccion(t('filtro_mostrar'), [chipSimple(t('filtro_con_foto'), f.soloConFoto, () => { f.soloConFoto = !f.soloConFoto; filtrosCambiados(); }, 'foto')]),
    seccion(t('filtro_distancia'), distancias,
      estado.posicion ? null : el('button', { clase: 'enlace', type: 'button', 'data-clave': 'ubicar', onclick: ubicarSiHaceFalta, texto: t('filtro_distancia_sin_ubicacion') })),
    seccion(t('filtro_distrito'), estado.distritos.map((distrito) =>
      chipSimple(distrito, f.distritos.has(distrito), () => { alternar(f.distritos, distrito); filtrosCambiados(); }, `distrito-${distrito}`))),
    seccion(t('filtro_orden'), [chipOrden('cercania', t('orden_cercania')), chipOrden('nombre', t('orden_nombre'))]));
  dialogo.replaceChildren(
    el('div', { clase: 'dialogo-cabecera' },
      el('h2', { id: 'titulo-filtros', texto: t('filtros') }),
      el('button', {
        clase: 'boton texto',
        type: 'button',
        'data-clave': 'restablecer',
        disabled: filtrosActivos() === 0,
        onclick: () => { estado.filtros = filtrosVacios(estado.filtros.orden); filtrosCambiados(); },
      }, t('filtros_restablecer'))),
    cuerpo,
    el('div', { clase: 'dialogo-pie' },
      el('button', { clase: 'boton principal', type: 'button', 'data-clave': 'ver', onclick: () => dialogo.close() }, t('ver_fuentes', fuentesVisibles().length))));
  cuerpo.scrollTop = desplazado;
}
function seccion(tituloSeccion, chips, nota = null) {
  return el('section', { clase: 'seccion' },
    el('h3', { texto: tituloSeccion }),
    el('div', { clase: 'envoltura' }, chips),
    nota);
}
function chipSimple(texto, elegido, alPulsar, clave) {
  return el('button', { clase: 'chip', type: 'button', 'aria-pressed': String(elegido), 'data-clave': clave, onclick: alPulsar }, texto);
}
function abrirAjustes() {
  pintarAjustes();
  $('dialogo-ajustes').showModal();
}
function seccionCiudad(dialogo) {
  const abierto = dialogo.open && dialogo.querySelector('.ciudad-ajustes details')?.open;
  return el('section', { clase: 'seccion ciudad-ajustes' },
    el('h3', { texto: t('ciudad') }),
    el('details', { open: abierto },
      el('summary', { 'data-clave': 'ciudad', 'aria-label': `${CIUDAD}. ${t('cambiar_ciudad')}` },
        el('span', { texto: CIUDAD }), icono('desplegar')),
      el('nav', {
        'aria-label': t('ciudades'),
        onclick: (e) => { if (e.target.closest('a')) dialogo.close(); },
      }, filasCiudades())));
}
function pintarAjustes() {
  const dialogo = $('dialogo-ajustes');
  const guardado = idiomaGuardado();
  const opciones = [[null, t('idioma_navegador')], ...IDIOMAS.map((idioma) => [idioma, NOMBRES_IDIOMA[idioma]])];
  dialogo.replaceChildren(
    el('div', { clase: 'dialogo-cabecera' },
      el('h2', { id: 'titulo-ajustes', texto: t('ajustes') }),
      el('button', { clase: 'icono', type: 'button', 'aria-label': t('cerrar'), title: t('cerrar'), 'data-clave': 'cerrar', onclick: () => dialogo.close() }, icono('cerrar'))),
    el('div', { clase: 'dialogo-cuerpo' },
      seccionCiudad(dialogo),
      seccion(t('idioma'), opciones.map(([idioma, nombre]) =>
        chipSimple(nombre, guardado === idioma, () => { elegirIdioma(idioma); repintar(dialogo, pintarAjustes); }, `idioma-${idioma ?? 'navegador'}`))),
      el('section', { clase: 'seccion acerca' },
        el('h3', { texto: t('acerca_de') }),
        el('p', { texto: t('acerca_datos') }),
        el('p', { texto: t('acerca_mapa') }),
        el('p', { texto: t('acerca_fotos') }),
        publicidad.HAY_ANUNCIOS ? el('p', { texto: t('acerca_anuncios') }) : null,
        hayAvisoDeConsentimiento()
          ? el('p', {}, el('button', {
            clase: 'enlace',
            type: 'button',
            texto: t('privacidad_cookies'),
            onclick: () => { dialogo.close(); cambiarConsentimiento(); },
          }))
          : null,
        el('p', {}, el('a', { href: RUTA_INDICE[estado.idioma], texto: t('historias') })),
        el('p', {}, el('a', { href: `acerca/#${estado.idioma}`, texto: t('quienes_somos') })),
        el('p', {}, el('a', { href: `privacidad/#${estado.idioma}`, texto: t('politica_privacidad') })))));
}
function el(etiqueta, propiedades = {}, ...hijos) {
  const elemento = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(propiedades)) {
    if (valor == null || valor === false) continue;
    if (clave === 'clase') elemento.className = valor;
    else if (clave === 'texto') elemento.textContent = valor;
    else if (clave.startsWith('on')) elemento.addEventListener(clave.slice(2), valor);
    else elemento.setAttribute(clave, valor === true ? '' : valor);
  }
  for (const hijo of hijos.flat()) {
    if (hijo != null && hijo !== false) elemento.append(hijo);
  }
  return elemento;
}
let temporizadorAviso = null;
let avisoTrasPortada = null;
function aviso(texto, { fijo = false } = {}) {
  if (enPortada && !fijo) {
    avisoTrasPortada = texto;
    return;
  }
  const caja = $('aviso');
  caja.textContent = texto;
  caja.hidden = false;
  clearTimeout(temporizadorAviso);
  if (!fijo) temporizadorAviso = setTimeout(ocultarAviso, 4000);
}
function ocultarAviso() {
  clearTimeout(temporizadorAviso);
  if (estado.sinFuentes) {
    aviso(t('fallo_carga'), { fijo: true });
    return;
  }
  $('aviso').hidden = true;
}
iniciar();
