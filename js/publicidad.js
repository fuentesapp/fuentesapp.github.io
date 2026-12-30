export const HAY_ANUNCIOS = false;
export const CLIENTE = 'ca-pub-4511734722878254';
export const BLOQUE_FICHA = '2118797108';
const SCRIPT = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENTE}`;
let anuncio = null;
let pedido = false;
let cargada = false;
export function cargarPublicidad() {
  if (cargada || !HAY_ANUNCIOS) return;
  cargada = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = SCRIPT;
  script.crossOrigin = 'anonymous';
  document.head.append(script);
  colocarEscudo();
}
export function anuncioFicha(etiqueta) {
  if (!HAY_ANUNCIOS || !BLOQUE_FICHA) return null;
  if (!anuncio) {
    anuncio = document.createElement('aside');
    anuncio.className = 'anuncio';
    const rotulo = document.createElement('p');
    rotulo.className = 'rotulo-anuncio';
    const bloque = document.createElement('ins');
    bloque.className = 'adsbygoogle';
    bloque.dataset.adClient = CLIENTE;
    bloque.dataset.adSlot = BLOQUE_FICHA;
    anuncio.append(rotulo, bloque);
  }
  anuncio.querySelector('.rotulo-anuncio').textContent = etiqueta;
  return anuncio;
}
export function pedirAnuncioFicha() {
  if (!anuncio || pedido || !anuncio.isConnected || anuncio.offsetWidth === 0) return;
  pedido = true;
  try {
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  } catch (error) {
    console.warn('AdSense:', error);
  }
}
export const BLOQUE_TEXTO = '9021518311';
const PRUEBA = location.hash === '#anuncio';
export function anuncioTexto(etiqueta) {
  if (!HAY_ANUNCIOS || !BLOQUE_TEXTO) return null;
  const anuncio = document.createElement('aside');
  anuncio.className = 'anuncio anuncio-texto';
  if (PRUEBA) anuncio.classList.add('prueba');
  const rotulo = document.createElement('p');
  rotulo.className = 'rotulo-anuncio';
  rotulo.textContent = etiqueta;
  anuncio.append(rotulo);
  return anuncio;
}
export function pedirAnunciosTexto(dentro) {
  for (const anuncio of dentro.querySelectorAll('.anuncio-texto:not([data-pedido])')) {
    if (!anuncio.isConnected || anuncio.offsetWidth === 0) continue;
    anuncio.dataset.pedido = '';
    if (PRUEBA) {
      const hueco = document.createElement('div');
      hueco.className = 'hueco-anuncio';
      anuncio.append(hueco);
      continue;
    }
    const bloque = document.createElement('ins');
    bloque.className = 'adsbygoogle';
    bloque.dataset.adClient = CLIENTE;
    bloque.dataset.adSlot = BLOQUE_TEXTO;
    anuncio.append(bloque);
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (error) {
      console.warn('AdSense:', error);
    }
  }
}
export function hayAvisoDeConsentimiento() {
  return typeof window.googlefc === 'object' && window.googlefc !== null;
}
export function cambiarConsentimiento() {
  const googlefc = (window.googlefc = window.googlefc || {});
  googlefc.callbackQueue = googlefc.callbackQueue || [];
  googlefc.callbackQueue.push({ CONSENT_DATA_READY: () => googlefc.showRevocationMessage() });
}
function colocarEscudo() {
  const estilo = '.ft-container { left: 10px !important; bottom: var(--escudo-abajo, 104px) !important;' +
    ' visibility: var(--escudo-visibilidad, visible) !important; }';
  let anfitrion = null;
  const colocar = () => {
    let colocado = false;
    for (const elemento of document.body.children) {
      const sombra = elemento.shadowRoot;
      if (!sombra || !sombra.querySelector('.ft-container')) continue;
      if (!sombra.querySelector('style[data-fuentes]')) {
        const hoja = document.createElement('style');
        hoja.dataset.fuentes = '';
        hoja.textContent = estilo;
        sombra.append(hoja);
      }
      anfitrion = elemento;
      colocado = true;
    }
    return colocado;
  };
  let reloj = null;
  let intentos = 0;
  const vigilar = () => {
    if (anfitrion && anfitrion.isConnected) return;
    intentos = 0;
    if (reloj !== null) return;
    reloj = setInterval(() => {
      if (colocar() || ++intentos > 60) {
        clearInterval(reloj);
        reloj = null;
      }
    }, 1000);
  };
  new MutationObserver(vigilar).observe(document.body, { childList: true });
  if (!colocar()) vigilar();
}
