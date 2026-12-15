import { APP_EN_PLAY, ENLACE_PLAY } from './invitacion.js';
export const ENLACE_WEB = new URL('../', import.meta.url).href;
export function destino(agente, appEnPlay, forzarPlay = false) {
  const android = /Android/i.test(agente);
  return android && (appEnPlay || forzarPlay) ? 'play' : 'web';
}
const TEXTOS = {
  es: { abriendo: 'Abriendo…', web: 'Ver el mapa' },
  ca: { abriendo: 'Obrint…', web: 'Veure el mapa' },
  en: { abriendo: 'Opening…', web: 'See the map' },
};
function idiomaDelNavegador() {
  for (const idioma of navigator.languages || [navigator.language]) {
    const corto = String(idioma).slice(0, 2).toLowerCase();
    if (TEXTOS[corto]) return corto;
  }
  return 'es';
}
if (typeof document !== 'undefined' && document.documentElement.dataset.pagina === 'app') {
  const idioma = idiomaDelNavegador();
  const textos = TEXTOS[idioma];
  document.documentElement.lang = idioma;
  const forzar = new URLSearchParams(location.search).has('play');
  const aPlay = destino(navigator.userAgent, APP_EN_PLAY, forzar) === 'play';
  document.getElementById('texto').textContent = textos.abriendo;
  const enlaceWeb = document.getElementById('enlace-web');
  enlaceWeb.textContent = textos.web;
  enlaceWeb.href = ENLACE_WEB;
  const enlacePlay = document.getElementById('enlace-play');
  enlacePlay.href = ENLACE_PLAY;
  enlacePlay.hidden = !aPlay;
  location.replace(aPlay ? ENLACE_PLAY : ENLACE_WEB);
}
