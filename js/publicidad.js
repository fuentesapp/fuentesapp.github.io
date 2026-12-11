export const CLIENTE = 'ca-pub-4511734722878254';
export const BLOQUE_FICHA = '2118797108';
let anuncio = null;
let pedido = false;
export function anuncioFicha(etiqueta) {
  if (!BLOQUE_FICHA) return null;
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
export function hayAvisoDeConsentimiento() {
  return typeof window.googlefc === 'object' && window.googlefc !== null;
}
export function cambiarConsentimiento() {
  const googlefc = (window.googlefc = window.googlefc || {});
  googlefc.callbackQueue = googlefc.callbackQueue || [];
  googlefc.callbackQueue.push({ CONSENT_DATA_READY: () => googlefc.showRevocationMessage() });
}
