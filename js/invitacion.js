export const APP_EN_PLAY = false;
const PAQUETE = 'com.fuentesbarcelona.app';
export const ENLACE_PLAY = `https://play.google.com/store/apps/details?id=${PAQUETE}`;
const CLAVE_CERRADA = 'invitacion_cerrada';
const abiertaComoApp = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export async function invitacionPara(plataforma) {
  const prueba = invitacionDePrueba();
  if (prueba) return prueba;
  if (!plataforma || abiertaComoApp()) return null;
  if (cerrada()) return null;
  if (plataforma === 'android') {
    if (!APP_EN_PLAY) return null;
    if (await appInstalada()) return null;
  }
  return plataforma;
}
function cerrada() {
  try {
    return !!localStorage.getItem(CLAVE_CERRADA);
  } catch {
    return false;
  }
}
export function cerrarInvitacion() {
  try {
    localStorage.setItem(CLAVE_CERRADA, '1');
  } catch {
  }
}
async function appInstalada() {
  if (!navigator.getInstalledRelatedApps) return false;
  try {
    const apps = await navigator.getInstalledRelatedApps();
    return apps.some((app) => app.id === PAQUETE);
  } catch {
    return false;
  }
}
const PRUEBA = (() => {
  const valor = new URLSearchParams(location.hash.slice(1)).get('invitacion');
  return valor === 'ios' || valor === 'android' ? valor : null;
})();
const invitacionDePrueba = () => PRUEBA;
