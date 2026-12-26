const caja = document.getElementById('descubre');
const boton = document.getElementById('boton-descubre');
const texto = document.getElementById('descubre-texto');
const hayHoja = !!(caja && boton && texto);
const sinAnimaciones = matchMedia('(prefers-reduced-motion: reduce)');
const tarjeta = matchMedia('(min-width: 760px)');
let abierta = false;
let tapados = [];
let volviendo = false;
let puesto = 'es';
let pedido = 'es';
const enCastellano = hayHoja ? texto.innerHTML : '';
const recorrido = () => caja.firstElementChild.offsetHeight;
const apuntada = () => !!(history.state && history.state.descubre);
function mover(abrir) {
  if (tarjeta.matches) poner(abrir);
  else caja.scrollTo({ top: abrir ? recorrido() : 0, behavior: sinAnimaciones.matches ? 'instant' : 'smooth' });
}
export function conectarDescubre(botones) {
  if (!hayHoja) return;
  tapados = botones;
  caja.addEventListener('scroll', mirar, { passive: true });
  boton.addEventListener('click', () => mover(!abierta));
  boton.addEventListener('wheel', (e) => {
    if (tarjeta.matches || abierta || e.deltaY <= 0) return;
    e.preventDefault();
    mover(true);
  }, { passive: false });
  texto.addEventListener('click', (e) => {
    if (abierta && e.target.closest('a')) history.replaceState({ descubre: Math.max(1, Math.round(caja.scrollTop)) }, '');
  });
  tarjeta.addEventListener('change', () => {
    caja.scrollTop = !tarjeta.matches && abierta ? recorrido() : 0;
    taparBotones();
  });
}
function mirar() {
  if (!tarjeta.matches) poner(caja.scrollTop > recorrido() / 2);
}
function poner(abrir) {
  if (abrir === abierta) return;
  abierta = abrir;
  document.body.classList.toggle('descubre-abierta', abierta);
  boton.setAttribute('aria-expanded', String(abierta));
  taparBotones();
  if (abierta) ensenarFotosDescubre();
  apuntar();
}
function taparBotones() {
  for (const cual of tapados) cual.inert = abierta && !tarjeta.matches;
}
function apuntar() {
  if (abierta && !apuntada()) {
    history.pushState({ descubre: 1 }, '');
  } else if (!abierta && apuntada() && !volviendo) {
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
  if (apuntada() !== abierta) requestAnimationFrame(() => mover(apuntada()));
}
export function cerrarDescubre() {
  if (!abierta) return false;
  mover(false);
  return true;
}
export function apartarDescubre({ porFicha = false } = {}) {
  if (!hayHoja || !abierta) return;
  if (porFicha && apuntada()) history.replaceState(null, '');
  poner(false);
  caja.scrollTop = 0;
}
export function asomaDescubre() {
  if (!hayHoja || abierta || tarjeta.matches || !caja.offsetHeight) return 0;
  return caja.offsetHeight - recorrido();
}
export function ensenarFotosDescubre() {
  if (hayHoja) caja.classList.add('con-fotos');
}
export async function idiomaDescubre(idioma, rotulo) {
  if (!hayHoja) return;
  if (rotulo) boton.querySelector('span').textContent = rotulo;
  pedido = idioma;
  const html = idioma === 'es' ? enCastellano : await leer(idioma);
  if (html && pedido === idioma && puesto !== idioma) {
    texto.innerHTML = html;
    texto.lang = idioma;
    puesto = idioma;
  }
  if (apuntada() && !abierta && !volviendo) {
    const sitio = history.state.descubre;
    if (tarjeta.matches) poner(true);
    caja.scrollTo({ top: tarjeta.matches ? sitio : Math.max(sitio, recorrido()), behavior: 'instant' });
  }
}
async function leer(idioma) {
  try {
    const respuesta = await fetch(`textos/descubre-${idioma}.html`);
    return respuesta.ok ? await respuesta.text() : null;
  } catch {
    return null;
  }
}
