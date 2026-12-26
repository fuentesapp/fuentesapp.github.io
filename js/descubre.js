const caja = document.getElementById('descubre');
const boton = document.getElementById('boton-descubre');
const texto = document.getElementById('descubre-texto');
const hayHoja = !!(caja && boton && texto);
const sinAnimaciones = matchMedia('(prefers-reduced-motion: reduce)');
let abierta = false;
let deDebajo = [];
let volviendo = false;
let rotulos = { abrir: '', cerrar: '' };
let puesto = 'es';
let pedido = 'es';
const enCastellano = hayHoja ? texto.innerHTML : '';
const recorrido = () => caja.firstElementChild.offsetHeight;
function mover(subir, { saltar = false } = {}) {
  caja.scrollTo({ top: subir ? recorrido() : 0, behavior: saltar || sinAnimaciones.matches ? 'instant' : 'smooth' });
}
export function conectarDescubre(debajo) {
  if (!hayHoja) return;
  deDebajo = debajo.filter(Boolean);
  caja.addEventListener('scroll', mirar, { passive: true });
  boton.addEventListener('click', () => mover(!abierta));
  boton.addEventListener('wheel', (e) => {
    if (abierta || e.deltaY <= 0) return;
    e.preventDefault();
    mover(true);
  }, { passive: false });
  texto.addEventListener('click', (e) => {
    if (abierta && e.target.closest('a')) history.replaceState({ descubre: Math.round(caja.scrollTop) }, '');
  });
}
function mirar() {
  const ahora = caja.scrollTop > recorrido() / 2;
  if (ahora === abierta) return;
  abierta = ahora;
  document.body.classList.toggle('descubre-abierta', abierta);
  for (const elemento of deDebajo) elemento.inert = abierta;
  if (abierta) ensenarFotosDescubre();
  rotular();
  apuntar();
}
function apuntar() {
  const apuntada = !!(history.state && history.state.descubre);
  if (abierta && !apuntada) {
    history.pushState({ descubre: 1 }, '');
  } else if (!abierta && apuntada && !volviendo) {
    volviendo = true;
    history.back();
  }
}
export function descubreSegunHistorial() {
  if (!hayHoja) return;
  if (volviendo) {
    volviendo = false;
    if (abierta) apuntar();
    return;
  }
  const apuntada = !!(history.state && history.state.descubre);
  if (apuntada !== abierta) mover(apuntada);
}
export function cerrarDescubre() {
  if (!abierta) return false;
  mover(false);
  return true;
}
export function asomaDescubre() {
  if (!hayHoja || abierta || !caja.offsetHeight) return 0;
  return caja.offsetHeight - recorrido();
}
export function ensenarFotosDescubre() {
  if (hayHoja) caja.classList.add('con-fotos');
}
export async function idiomaDescubre(idioma, abrir, cerrar) {
  if (!hayHoja) return;
  if (abrir && cerrar) rotulos = { abrir, cerrar };
  rotular();
  pedido = idioma;
  const html = idioma === 'es' ? enCastellano : await leer(idioma);
  if (html && pedido === idioma && puesto !== idioma) {
    texto.innerHTML = html;
    texto.lang = idioma;
    puesto = idioma;
  }
  const sitio = history.state && history.state.descubre;
  if (sitio && !abierta && !volviendo) caja.scrollTo({ top: Math.max(sitio, recorrido()), behavior: 'instant' });
}
async function leer(idioma) {
  try {
    const respuesta = await fetch(`textos/descubre-${idioma}.html`);
    return respuesta.ok ? await respuesta.text() : null;
  } catch {
    return null;
  }
}
function rotular() {
  const dice = abierta ? rotulos.cerrar : rotulos.abrir;
  if (dice) boton.querySelector('span').textContent = dice;
  boton.setAttribute('aria-expanded', String(abierta));
}
