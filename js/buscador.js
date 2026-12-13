import { metrosHasta } from './fuentes.js';
export function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}+/gu, '')
    .replace(/·/g, '')
    .replace(/\bmª/g, 'maria')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
const SINONIMOS = new Map();
function grupo(forma, ...variantes) {
  for (const variante of variantes) SINONIMOS.set(variante, forma);
}
grupo('font', 'fuente', 'fuentes', 'fonts', 'fountain', 'fountains');
grupo('carrer', 'calle', 'street', 'c');
grupo('placa', 'plaza', 'square', 'pl', 'pza', 'pca');
grupo('passeig', 'paseo', 'pg', 'pso');
grupo('avinguda', 'avenida', 'avenue', 'av', 'avda', 'avgda');
grupo('jardins', 'jardines', 'jardin', 'jardi', 'gardens', 'garden', 'jard');
grupo('parc', 'parque', 'park');
grupo('rambla', 'rbla');
grupo('carretera', 'ctra', 'road');
grupo('passatge', 'pasaje', 'ptge');
grupo('travessera', 'travesera', 'tvra');
grupo('sant', 'san', 'saint');
grupo('aigua', 'agua', 'water');
grupo('jocs', 'juegos', 'games', 'play');
grupo('beure', 'beber', 'drinking', 'drink', 'potable');
const PALABRAS_VACIAS = new Set([
  'de', 'del', 'dels', 'd', 'la', 'el', 'l', 'les', 'els', 'los', 'las', 'lo', 'the', 'of',
  'i', 'y', 'and', 'a', 'al', 'als', 'en', 'amb', 'con', 'with', 'un', 'una', 's',
  'font',
]);
export function palabras(texto) {
  return normalizar(texto)
    .split(' ')
    .filter((p) => p)
    .map((p) => SINONIMOS.get(p) || p);
}
const FONT = 'font';
const FORMAS_DE_FONT = [FONT, ...[...SINONIMOS].filter(([, forma]) => forma === FONT).map(([variante]) => variante)];
const MINIMO_A_MEDIAS = 3;
const esFontAMedias = (escrito) =>
  escrito.length >= MINIMO_A_MEDIAS && FORMAS_DE_FONT.some((forma) => forma.startsWith(escrito));
const TERMINOS_DE_CATEGORIA = {
  beber: 'beber beure drinking aigua bebedero',
  beber_singular: 'beber beure drinking aigua singular singulares singulars historica historic',
  ornamental: 'ornamental ornamentales ornamentals decorativa',
  coreografia: 'ornamental coreografia coreografias coreografies choreography musical luces llums lights',
  juegos_agua: 'juegos jocs aigua refresco refresc ninos nens kids splash refugio refugi climatico climatic',
};
const CONSULTA_CODIGO = /^(?:f?([bo]) ?)?(\d[\d ]*)$/;
const LARGO_CODIGO = 5;
const PESO_NOMBRE = 3;
const PESO_DIRECCION = 2;
const PESO_ZONA = 1.5;
const PESO_RESTO = 1;
const PESO_MODELO = 0.5;
const PARECIDO_PRINCIPIO = 0.9;
export class Buscador {
  constructor(fuentes) {
    this.entradas = fuentes.map(indexar);
  }
  buscar(consulta, origen = null, limite = 50) {
    const todas = [...this.buscarPorCodigo(consulta), ...this.buscarPorTexto(consulta, origen)];
    return [...new Set(todas)].slice(0, limite);
  }
  buscarPorCodigo(consulta) {
    const partesCodigo = CONSULTA_CODIGO.exec(normalizar(consulta));
    if (!partesCodigo) return [];
    const serie = partesCodigo[1] || '';
    const partes = partesCodigo[2].split(' ').filter((p) => p);
    let buscadas;
    if (partes.length === 2 && partes[0].length <= 2 && partes[1].length <= 3) {
      const distrito = partes[0].padStart(2, '0');
      buscadas = new Set([distrito + partes[1], distrito + partes[1].padStart(3, '0')]);
    } else {
      const seguido = partes.join('');
      buscadas = new Set(seguido.length === LARGO_CODIGO - 1 ? [seguido, '0' + seguido] : [seguido]);
    }
    const minimo = serie ? 2 : partes.length === 2 ? 3 : 4;
    if (![...buscadas].some((b) => b.length >= minimo && b.length <= LARGO_CODIGO)) return [];
    return this.entradas
      .filter((e) => e.serie && (!serie || e.serie === serie))
      .filter((e) => [...buscadas].some((b) => e.cifras.startsWith(b)))
      .sort((a, b) =>
        Number(buscadas.has(b.cifras)) - Number(buscadas.has(a.cifras)) ||
        comparar(a.cifras, b.cifras) ||
        comparar(a.serie, b.serie))
      .map((e) => e.fuente);
  }
  buscarPorTexto(consulta, origen) {
    const todas = palabras(consulta);
    const buscadas = todas.filter((p) => !PALABRAS_VACIAS.has(p));
    if (!buscadas.length) return this.buscarPorNombre([...new Set(todas)], origen);
    const encontradas = [];
    for (const entrada of this.entradas) {
      let total = 0;
      for (const buscada of buscadas) {
        let mejor = 0;
        for (let i = 0; i < entrada.palabras.length; i++) {
          const puntos = parecido(buscada, entrada.palabras[i]) * entrada.pesos[i];
          if (puntos > mejor) mejor = puntos;
        }
        if (esFontAMedias(buscada)) {
          const puntos = PARECIDO_PRINCIPIO * (entrada.vaciasDelNombre.get(FONT) || 0);
          if (puntos > mejor) mejor = puntos;
        }
        if (mejor === 0) {
          total = 0;
          break;
        }
        total += mejor;
      }
      if (total > 0) encontradas.push({ entrada, total });
    }
    return ordenar(encontradas, origen);
  }
  buscarPorNombre(buscadas, origen) {
    if (!buscadas.length) return [];
    const encontradas = [];
    for (const entrada of this.entradas) {
      let total = 0;
      for (const buscada of buscadas) {
        const peso = entrada.vaciasDelNombre.get(buscada);
        if (!peso) {
          total = 0;
          break;
        }
        total += peso;
      }
      if (total > 0) encontradas.push({ entrada, total });
    }
    return ordenar(encontradas, origen);
  }
}
function ordenar(encontradas, origen) {
  const desempate = origen
    ? (a, b) => metrosHasta(origen, a.entrada.fuente) - metrosHasta(origen, b.entrada.fuente)
    : (a, b) => comparar(a.entrada.fuente.nombre, b.entrada.fuente.nombre);
  return encontradas
    .sort((a, b) => b.total - a.total || desempate(a, b))
    .map((e) => e.entrada.fuente);
}
const comparar = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
function indexar(fuente) {
  const pesos = new Map();
  function anadir(texto, peso) {
    for (const palabra of palabras(texto)) {
      if (PALABRAS_VACIAS.has(palabra)) continue;
      if (peso > (pesos.get(palabra) || 0)) pesos.set(palabra, peso);
    }
  }
  const tieneNombrePropio = fuente.propia || fuente.tipo !== 'beber';
  anadir(fuente.nombre, tieneNombrePropio ? PESO_NOMBRE : PESO_DIRECCION);
  anadir(fuente.nombreEs, PESO_NOMBRE);
  anadir(fuente.direccion, PESO_DIRECCION);
  anadir(fuente.barrio, PESO_ZONA);
  anadir(fuente.distrito, PESO_ZONA);
  anadir(fuente.notas, PESO_RESTO);
  anadir(TERMINOS_DE_CATEGORIA[fuente.tipo], PESO_RESTO);
  if (fuente.modelo) anadir(`${fuente.modelo.ca} ${fuente.modelo.es} ${fuente.modelo.en}`, PESO_MODELO);
  const vacias = new Map();
  function nombrar(texto, peso) {
    for (const palabra of palabras(texto)) {
      if (PALABRAS_VACIAS.has(palabra) && peso > (vacias.get(palabra) || 0)) vacias.set(palabra, peso);
    }
  }
  nombrar(fuente.nombre, tieneNombrePropio ? PESO_NOMBRE : PESO_DIRECCION);
  nombrar(fuente.nombreEs, PESO_NOMBRE);
  if (!tieneNombrePropio) nombrar(fuente.direccion, PESO_DIRECCION);
  return {
    fuente,
    palabras: [...pesos.keys()],
    pesos: [...pesos.values()],
    vaciasDelNombre: vacias,
    serie: (fuente.codigo[1] || '').toLowerCase(),
    cifras: fuente.codigo.replace(/\D/g, ''),
  };
}
export function parecido(buscada, palabra) {
  if (palabra === buscada) return 1;
  if (palabra.startsWith(buscada)) return PARECIDO_PRINCIPIO;
  if (buscada.length >= 3 && palabra.includes(buscada)) return 0.6;
  if (buscada.length < 4) return 0;
  const margen = buscada.length < 8 ? 1 : 2;
  let errores = distanciaDeEdicion(buscada, palabra, margen);
  if (palabra.length > buscada.length) {
    errores = Math.min(errores, distanciaDeEdicion(buscada, palabra.slice(0, buscada.length), margen));
  }
  return errores <= margen ? 0.75 - 0.15 * errores : 0;
}
let filasDeLaCuenta = [new Int32Array(64), new Int32Array(64), new Int32Array(64)];
export function distanciaDeEdicion(a, b, maximo) {
  if (Math.abs(a.length - b.length) > maximo) return maximo + 1;
  if (filasDeLaCuenta[0].length < b.length + 1) {
    filasDeLaCuenta = filasDeLaCuenta.map(() => new Int32Array(2 * (b.length + 1)));
  }
  let [anteanterior, anterior, actual] = filasDeLaCuenta;
  for (let j = 0; j <= b.length; j++) anterior[j] = j;
  for (let i = 1; i <= a.length; i++) {
    actual[0] = i;
    let minimoDeLaFila = actual[0];
    for (let j = 1; j <= b.length; j++) {
      const coste = a[i - 1] === b[j - 1] ? 0 : 1;
      let valor = Math.min(anterior[j] + 1, actual[j - 1] + 1, anterior[j - 1] + coste);
      const intercambiadas = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      if (intercambiadas) valor = Math.min(valor, anteanterior[j - 2] + 1);
      actual[j] = valor;
      if (valor < minimoDeLaFila) minimoDeLaFila = valor;
    }
    if (minimoDeLaFila > maximo) return maximo + 1;
    const libre = anteanterior;
    anteanterior = anterior;
    anterior = actual;
    actual = libre;
  }
  return Math.min(anterior[b.length], maximo + 1);
}
