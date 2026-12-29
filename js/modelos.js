import { ICONOS } from './iconos.js';
ICONOS.correo = { v: 24, d: 'M20,4H4C2.9,4 2.01,4.9 2.01,6L2,18c0,1.1 0.9,2 2,2h16c1.1,0 2,-0.9 2,-2V6C22,4.9 21.1,4 20,4zM20,8l-8,5l-8,-5V6l8,5l8,-5V8z' };
const COMMONS = 'https://commons.wikimedia.org/wiki/File:';
const foto = (clave, nombre, archivo, autor = 'Canaan', licencia = 'CC BY-SA 4.0') => ({
  nombre, ruta: `modelos/${clave}.webp`, mini: `modelos/${clave}-mini.webp`, autor, licencia, origen: COMMONS + archivo,
});
const VILA_OLIMPICA = foto('vila-olimpica', 'Vila Olímpica', 'Font_Vila_Ol%C3%ADmpica.jpg');
const SARASTRO = foto('sarastro', 'Sarastro', 'Font_Sarastro.jpg');
const ROVIRA_I_TRIAS = foto('rovira-i-trias', 'Rovira i Trias', 'Font_BCN1.JPG');
const BADALONA = foto('badalona', 'Badalona', 'Font_BCN_22-1-12.jpg');
export const MODELOS = [
  { clave: 'barcelona', tipo: /de columna d'una aixeta$|^Barcelona$/, fotos: [
    foto('barcelona', 'Barcelona', 'Font_BCN4.JPG'),
  ] },
  { clave: 'capella', tipo: /de capella$/, fotos: [
    foto('capella-1', 1, 'Font_BCN3.JPG'),
    foto('capella-2', 2, 'Font_1861_-_20210126_163240.jpg', 'Pere prlpz'),
    foto('capella-3', 3, 'Font_a_la_zona_de_jocs_infantils_-_Pla%C3%A7a_Sagrada_Familia.jpg', 'Jordiferrer'),
  ] },
  { clave: 'serie', tipo: /disseny en sèrie$/, fotos: [
    foto('atlantida', 'Atlàntida', 'Font_Atl%C3%A0ntida.JPG'),
    foto('georgina', 'Georgina', 'Font_Georgina.jpg'),
    foto('lama', 'Lama', 'Font_Lama.jpg'),
    foto('caudal', 'Caudal', 'Font_BCN6.JPG'),
    VILA_OLIMPICA,
    SARASTRO,
    ROVIRA_I_TRIAS,
    BADALONA,
  ] },
  { clave: 'taza', tipo: /de tassa$/, fotos: [SARASTRO, VILA_OLIMPICA] },
  { clave: 'rovira', tipo: /^Rovira i Trias$/, fotos: [ROVIRA_I_TRIAS] },
  { clave: 'badalona', tipo: /^Badalona$/, fotos: [BADALONA] },
];
export function modeloDe(fuente) {
  if (fuente.tipo !== 'beber' || !fuente.modelo) return null;
  return MODELOS.find((modelo) => modelo.tipo.test(fuente.modelo.ca)) || null;
}
export const cuantasDe = (modelo, fuentes) => fuentes.filter((fuente) => modeloDe(fuente) === modelo).length;
export function nombreDeModelo(modelo, foto, idioma) {
  const textos = TEXTOS_MODELOS[idioma];
  if (modelo.fotos.length === 1) return textos.titulo[modelo.clave];
  return typeof foto.nombre === 'number' ? textos.numero(foto.nombre) : foto.nombre;
}
export const TEXTOS_MODELOS = {
  es: {
    titulo: {
      barcelona: 'Modelo Barcelona', capella: 'Modelo Capella', serie: 'Diseño en serie', taza: 'Fuente de taza',
      rovira: 'Modelo Rovira i Trias', badalona: 'Modelo Badalona',
    },
    texto: {
      barcelona: (n) => `De columna, con un grifo. Hay ${n} en la ciudad.`,
      capella: (n) => `Hay ${n} en la ciudad y no todas son iguales: esta puede ser una variante del modelo.`,
      serie: (n) => `Hay ${n} en la ciudad, de varios modelos. Esta puede ser una de estas.`,
      taza: (n) => `Hay ${n} en la ciudad, de varios modelos. Esta puede ser una de estas.`,
      rovira: (n) => `Del arquitecto Antoni Rovira i Trias, con dos grifos y una concha entre caballitos de mar. Hay al menos ${n} en la ciudad.`,
      badalona: (n) => `Del arquitecto Francesc Rogent para la ciudad de Badalona, casi siempre con cuatro grifos. Hay al menos ${n} en Barcelona.`,
    },
    numero: (n) => `Modelo ${n}`,
    cual: '¿Sabes cuál es? Escríbenos',
    es_esta: 'Es esta',
    otra_igual: 'Foto de ejemplo.',
    otra: 'La foto es un ejemplo.',
    asunto: (f) => `Modelo de una fuente: ${f}`,
    pregunta: '¿De qué modelo es esta fuente? Si puedes, adjunta una foto.',
    como_esta: (nombre) => `Esta fuente es como la de la foto «${nombre}».`,
  },
  ca: {
    titulo: {
      barcelona: 'Model Barcelona', capella: 'Model Capella', serie: 'Disseny en sèrie', taza: 'Font de tassa',
      rovira: 'Model Rovira i Trias', badalona: 'Model Badalona',
    },
    texto: {
      barcelona: (n) => `De columna, amb una aixeta. N'hi ha ${n} a la ciutat.`,
      capella: (n) => `N'hi ha ${n} a la ciutat i no totes són iguals: aquesta pot ser una variant del model.`,
      serie: (n) => `N'hi ha ${n} a la ciutat, de diversos models. Pot ser que sigui una d'aquestes.`,
      taza: (n) => `N'hi ha ${n} a la ciutat, de diversos models. Pot ser que sigui una d'aquestes.`,
      rovira: (n) => `De l'arquitecte Antoni Rovira i Trias, amb dues aixetes i una petxina entre cavallets de mar. N'hi ha almenys ${n} a la ciutat.`,
      badalona: (n) => `De l'arquitecte Francesc Rogent per a la ciutat de Badalona, gairebé sempre amb quatre aixetes. N'hi ha almenys ${n} a Barcelona.`,
    },
    numero: (n) => `Model ${n}`,
    cual: 'Saps quina és? Escriu-nos',
    es_esta: 'És aquesta',
    otra_igual: "Foto d'exemple.",
    otra: 'La foto és un exemple.',
    asunto: (f) => `Model d'una font: ${f}`,
    pregunta: 'De quin model és aquesta font? Si pots, adjunta-hi una foto.',
    como_esta: (nombre) => `Aquesta font és com la de la foto «${nombre}».`,
  },
  en: {
    titulo: {
      barcelona: 'Barcelona model', capella: 'Capella (chapel) model', serie: 'Mass-produced design', taza: 'Bowl fountain',
      rovira: 'Rovira i Trias model', badalona: 'Badalona model',
    },
    texto: {
      barcelona: (n) => `A column with one tap. There are ${n} in the city.`,
      capella: (n) => `There are ${n} in the city and they are not all alike: this one may be a variant of the model.`,
      serie: (n) => `There are ${n} in the city, in several models. This one may be one of these.`,
      taza: (n) => `There are ${n} in the city, in several models. This one may be one of these.`,
      rovira: (n) => `By the architect Antoni Rovira i Trias, with two taps and a shell between seahorses. There are at least ${n} in the city.`,
      badalona: (n) => `By the architect Francesc Rogent for the nearby city of Badalona, nearly always with four taps. There are at least ${n} in Barcelona.`,
    },
    numero: (n) => `Model ${n}`,
    cual: 'Do you know which one it is? Write to us',
    es_esta: "It's this one",
    otra_igual: 'Example photo.',
    otra: 'The photo is an example.',
    asunto: (f) => `Model of a fountain: ${f}`,
    pregunta: 'Which model is this fountain? If you can, please attach a photo.',
    como_esta: (nombre) => `This fountain is like the one in the photo “${nombre}”.`,
  },
};
