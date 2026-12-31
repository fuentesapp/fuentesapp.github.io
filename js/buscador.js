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
const NO_POTABLE = 'nopotable';
const FRASE_NO_POTABLE =
  /\b(?:(?:agua|aigua|water) )?(?:no|non|not) (?:potables?|drinkable|drinking)(?: (?:agua|aigua|water))?\b/g;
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
grupo('cascada', 'cascadas', 'cascades', 'cascade', 'waterfall', 'waterfalls');
grupo('llac', 'llacs', 'lago', 'lagos', 'lake', 'lakes');
grupo('estany', 'estanys', 'estanque', 'estanques', 'pond', 'ponds');
grupo('reial', 'royal');
grupo('desconsol', 'desconsuelo', 'desolation');
grupo(NO_POTABLE, 'undrinkable');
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
const POBLE_NOU = /\bpoble nou\b/;
const palabrasDeConsulta = (consulta) =>
  palabras(normalizar(consulta).replace(FRASE_NO_POTABLE, NO_POTABLE).replace(POBLE_NOU, 'poblenou'));
const OTRA_FORMA = new Map([
  ['juan', 'joan'], ['antonio', 'antoni'], ['martin', 'marti'], ['felipe', 'felip'],
  ['aigua', 'aigues'], ['ninos', 'nino'], ['nens', 'nen'],
]);
const FONT = 'font';
const FORMAS_DE_FONT = [FONT, ...[...SINONIMOS].filter(([, forma]) => forma === FONT).map(([variante]) => variante)];
const MINIMO_A_MEDIAS = 3;
const esFontAMedias = (escrito) =>
  escrito.length >= MINIMO_A_MEDIAS && FORMAS_DE_FONT.some((forma) => forma.startsWith(escrito));
const TERMINOS_DE_CATEGORIA = {
  beber: 'beber beure drinking aigua bebedero',
  beber_singular: 'beber beure drinking aigua singular singulares singulars historica historic',
  ornamental: `ornamental ornamentales ornamentals decorativa ${NO_POTABLE}`,
  coreografia: `ornamental ornamentales ornamentals coreografia coreografias coreografies choreography musical luces llums lights ${NO_POTABLE}`,
  juegos_agua: 'juegos jocs aigua refresco refresc ninos nens kids splash refugio refugi climatico climatic',
};
const CONSULTA_CODIGO = /^(?:f?([bo]) ?)?(\d[\d ]*)$/;
const LARGO_CODIGO = 5;
const FIN_DEL_NOMBRE = / - | \(/;
const ENTRE_NOMBRES = /, |\. (?=\p{L}{2})/u;
const MINIMO_PRINCIPIO = 3;
const PESO_NOMBRE = 30;
const PESO_DIRECCION = 20;
const PESO_ZONA = 15;
const PESO_RESTO = 10;
const PESO_MODELO = 5;
const PARECIDO_IGUAL = 100;
const PARECIDO_PRINCIPIO = 90;
const PARECIDO_DENTRO = 60;
const PARECIDO_CON_ERRORES = 75;
const MENOS_POR_ERROR = 15;
export class Buscador {
  constructor(fuentes, deLasPaginas = {}) {
    const dePaginas = textosDePaginas(deLasPaginas);
    this.entradas = fuentes.map((fuente) => indexar(fuente, dePaginas.get(fuente.id) || []));
    this.entradaDe = new Map(this.entradas.map((entrada) => [entrada.fuente, entrada]));
    this.vaciasEnAlgunNombre = new Set(this.entradas.flatMap((entrada) => [...entrada.vaciasDelNombre.keys()]));
  }
  buscar(consulta, origen = null, limite = 50) {
    const todas = [...this.buscarPorCodigo(consulta), ...this.buscarPorTexto(consulta, origen)];
    return [...new Set(todas)].slice(0, limite);
  }
  salenSiempre(consulta, suyas, otras) {
    const codigo = codigoEscrito(consulta);
    const buscadas = palabrasDeConsulta(consulta).filter((p) => !PALABRAS_VACIAS.has(p));
    const soloSeParecen = buscadas.length > 0
      && !suyas.some((fuente) => lasLleva(this.entradaDe.get(fuente).palabras, buscadas));
    return otras.filter((fuente) => {
      const entrada = this.entradaDe.get(fuente);
      return (codigo && codigo.cifras.has(entrada.cifras))
        || entrada.nombres.some((nombre) => sonLasMismas(nombre, buscadas))
        || (soloSeParecen && lasLleva(entrada.delNombre, buscadas));
    });
  }
  buscarPorCodigo(consulta) {
    const codigo = codigoEscrito(consulta);
    if (!codigo) return [];
    const { serie, cifras } = codigo;
    return this.entradas
      .filter((e) => e.serie && (!serie || e.serie === serie))
      .filter((e) => [...cifras].some((c) => e.cifras.startsWith(c)))
      .sort((a, b) =>
        Number(cifras.has(b.cifras)) - Number(cifras.has(a.cifras)) ||
        comparar(a.cifras, b.cifras) ||
        comparar(a.serie, b.serie))
      .map((e) => e.fuente);
  }
  buscarPorTexto(consulta, origen) {
    const todas = palabrasDeConsulta(consulta);
    const buscadas = todas.filter((p) => !PALABRAS_VACIAS.has(p));
    if (!buscadas.length) return this.buscarPorNombre([...new Set(todas)], origen);
    const encontradas = [];
    for (const entrada of this.entradas) {
      let total = 0;
      let parecidoTotal = 0;
      let todasTalCual = true;
      for (const buscada of buscadas) {
        let mejor = 0;
        let parecidoDeLaMejor = 0;
        let talCual = false;
        const otraForma = OTRA_FORMA.get(buscada);
        for (let i = 0; i < entrada.palabras.length; i++) {
          const cuanto = parecido(buscada, entrada.palabras[i]);
          if (cuanto >= PARECIDO_PRINCIPIO || entrada.palabras[i] === otraForma) talCual = true;
          const puntos = cuanto * entrada.pesos[i];
          if (puntos > mejor || (puntos === mejor && cuanto > parecidoDeLaMejor)) {
            mejor = puntos;
            parecidoDeLaMejor = cuanto;
          }
        }
        if (esFontAMedias(buscada)) {
          const puntos = PARECIDO_PRINCIPIO * (entrada.vaciasDelNombre.get(FONT) || 0);
          if (puntos > 0) talCual = true;
          if (puntos > mejor || (puntos === mejor && PARECIDO_PRINCIPIO > parecidoDeLaMejor)) {
            mejor = puntos;
            parecidoDeLaMejor = PARECIDO_PRINCIPIO;
          }
        }
        if (mejor === 0) {
          total = 0;
          break;
        }
        total += mejor;
        parecidoTotal += parecidoDeLaMejor;
        if (!talCual) todasTalCual = false;
      }
      if (total > 0) encontradas.push({ entrada, talCual: todasTalCual, total, parecido: parecidoTotal });
    }
    return ordenar(encontradas, origen);
  }
  buscarPorNombre(todas, origen) {
    const buscadas = todas.filter((p) => this.vaciasEnAlgunNombre.has(p));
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
      if (total > 0) encontradas.push({ entrada, talCual: true, total, parecido: 0 });
    }
    return ordenar(encontradas, origen);
  }
}
function codigoEscrito(consulta) {
  const partesCodigo = CONSULTA_CODIGO.exec(normalizar(consulta));
  if (!partesCodigo) return null;
  const serie = partesCodigo[1] || '';
  const partes = partesCodigo[2].split(' ').filter((p) => p);
  let cifras;
  if (partes.length === 2 && partes[0].length <= 2 && partes[1].length <= 3) {
    const distrito = partes[0].padStart(2, '0');
    cifras = new Set([distrito + partes[1], distrito + partes[1].padStart(3, '0')]);
  } else {
    const seguido = partes.join('');
    cifras = new Set(seguido.length === LARGO_CODIGO - 1 ? [seguido, '0' + seguido] : [seguido]);
  }
  const minimo = serie ? 2 : partes.length === 2 ? 3 : 4;
  return [...cifras].some((c) => c.length >= minimo && c.length <= LARGO_CODIGO) ? { serie, cifras } : null;
}
const lasLleva = (palabras, buscadas) => buscadas.every((buscada) => palabras.some((palabra) =>
  palabra === buscada || (buscada.length >= MINIMO_PRINCIPIO && palabra.startsWith(buscada))));
const sonLasMismas = (unas, otras) => unas.length > 0
  && unas.every((palabra) => otras.includes(palabra)) && otras.every((palabra) => unas.includes(palabra));
function ordenar(encontradas, origen) {
  const desempate = origen
    ? (a, b) => metrosHasta(origen, a.entrada.fuente) - metrosHasta(origen, b.entrada.fuente)
    : (a, b) => comparar(a.entrada.fuente.nombre, b.entrada.fuente.nombre);
  return encontradas
    .sort((a, b) => Number(b.talCual) - Number(a.talCual)
      || b.total - a.total || b.parecido - a.parecido || desempate(a, b))
    .map((e) => e.entrada.fuente);
}
const comparar = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
function textosDePaginas({ nombres = {}, paginas = [] }) {
  const porFuente = new Map();
  const apuntar = (id, texto, peso) => {
    if (!porFuente.has(id)) porFuente.set(id, []);
    porFuente.get(id).push([texto, peso]);
  };
  for (const [id, nombre] of Object.entries(nombres)) apuntar(id, nombre, PESO_DIRECCION);
  for (const pagina of paginas) {
    const peso = pagina.fuentes.length === 1 ? PESO_DIRECCION : PESO_ZONA;
    for (const id of pagina.fuentes) {
      for (const titulo of pagina.titulos) apuntar(id, titulo, peso);
    }
  }
  return porFuente;
}
function indexar(fuente, dePaginas) {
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
  anadir(fuente.oficial || '', tieneNombrePropio ? PESO_NOMBRE : PESO_DIRECCION);
  anadir(fuente.tambien || '', PESO_NOMBRE);
  anadir(fuente.tambienEs || '', PESO_NOMBRE);
  anadir(fuente.direccion, PESO_DIRECCION);
  anadir(fuente.barrio, PESO_ZONA);
  anadir(fuente.distrito, PESO_ZONA);
  anadir(fuente.notas, PESO_RESTO);
  anadir(TERMINOS_DE_CATEGORIA[fuente.tipo], PESO_RESTO);
  if (fuente.modelo) anadir(`${fuente.modelo.ca} ${fuente.modelo.es} ${fuente.modelo.en}`, PESO_MODELO);
  for (const [texto, peso] of dePaginas) anadir(texto, peso);
  const vacias = new Map();
  const delNombre = [];
  function nombrar(texto, peso) {
    for (const palabra of palabras(texto)) {
      if (!PALABRAS_VACIAS.has(palabra)) delNombre.push(palabra);
      else if (peso > (vacias.get(palabra) || 0)) vacias.set(palabra, peso);
    }
  }
  nombrar(fuente.nombre, tieneNombrePropio ? PESO_NOMBRE : PESO_DIRECCION);
  nombrar(fuente.nombreEs, PESO_NOMBRE);
  nombrar(fuente.tambien || '', PESO_NOMBRE);
  nombrar(fuente.tambienEs || '', PESO_NOMBRE);
  if (!tieneNombrePropio) nombrar(fuente.direccion, PESO_DIRECCION);
  const suyos = tieneNombrePropio
    ? [fuente.nombre, fuente.nombreEs, fuente.tambien || '', fuente.tambienEs || '']
      .flatMap((nombre) => [nombre, ...nombre.split(FIN_DEL_NOMBRE)[0].split(ENTRE_NOMBRES)])
    : [fuente.direccion];
  return {
    fuente,
    palabras: [...pesos.keys()],
    pesos: [...pesos.values()],
    vaciasDelNombre: vacias,
    delNombre,
    nombres: suyos.map((nombre) => palabras(nombre).filter((palabra) => !PALABRAS_VACIAS.has(palabra))),
    serie: (fuente.codigo[1] || '').toLowerCase(),
    cifras: fuente.codigo.replace(/\D/g, ''),
  };
}
export function parecido(buscada, palabra) {
  if (palabra === buscada) return PARECIDO_IGUAL;
  if (palabra.startsWith(buscada)) return PARECIDO_PRINCIPIO;
  if (buscada.length >= 3 && palabra.includes(buscada)) return PARECIDO_DENTRO;
  if (buscada.length < 4) return 0;
  const margen = buscada.length < 8 ? 1 : 2;
  let errores = distanciaDeEdicion(buscada, palabra, margen);
  if (palabra.length > buscada.length) {
    errores = Math.min(errores, distanciaDeEdicion(buscada, palabra.slice(0, buscada.length), margen));
  }
  return errores <= margen ? PARECIDO_CON_ERRORES - MENOS_POR_ERROR * errores : 0;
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
