import { ICONOS } from './iconos.js';
ICONOS.correo = { v: 24, d: 'M20,4H4C2.9,4 2.01,4.9 2.01,6L2,18c0,1.1 0.9,2 2,2h16c1.1,0 2,-0.9 2,-2V6C22,4.9 21.1,4 20,4zM20,8l-8,5l-8,-5V6l8,5l8,-5V8z' };
const COMMONS = 'https://commons.wikimedia.org/wiki/File:';
const foto = (clave, nombre, archivo, autor = 'Canaan', licencia = 'CC BY-SA 4.0', modificada = false) => ({
  nombre, ruta: `modelos/${clave}.webp`, mini: `modelos/${clave}-mini.webp`, autor, licencia, modificada, origen: COMMONS + archivo,
});
const fotoPropia = (clave, nombre) => ({ ...foto(clave, nombre, '', 'Fuentes Barcelona', ''), origen: '' });
const VILA_OLIMPICA = foto('vila-olimpica', 'Vila Olímpica', 'Font_Vila_Ol%C3%ADmpica.jpg');
const SARASTRO = foto('sarastro', 'Sarastro', 'Font_Sarastro.jpg');
const ROVIRA_I_TRIAS = foto('rovira-i-trias', 'Rovira i Trias', 'Font_BCN1.JPG');
const BADALONA = foto('badalona', 'Badalona', 'Font_BCN_22-1-12.jpg');
const CAUDAL = foto('caudal', 'Caudal', 'Font_BCN6.JPG');
const LAMA = foto('lama', 'Lama', 'Font_Lama.jpg');
const ATLANTIDA = foto('atlantida', 'Atlàntida', 'Font_Atl%C3%A0ntida.JPG');
const GEORGINA = foto('georgina', 'Georgina', 'Font_Georgina.jpg');
const CARMEL = fotoPropia('carmel', 'Carmel');
const URBANA = foto('urbana', 'Urbana', 'Font_Urbana.JPG');
export const MODELOS = [
  { clave: 'barcelona', tipo: /de columna d'una aixeta$|^Barcelona d'una aixeta$/, fotos: [
    foto('barcelona', 'Barcelona', 'Font_BCN4.JPG'),
  ] },
  { clave: 'capella', tipo: /de capella$/, fotos: [
    foto('capella-1', 1, 'Font_BCN3.JPG'),
    foto('capella-2', 2, 'Font_1861_-_20210126_163240.jpg', 'Pere prlpz'),
    foto('capella-3', 3, 'Font_a_la_zona_de_jocs_infantils_-_Pla%C3%A7a_Sagrada_Familia.jpg', 'Jordiferrer'),
  ] },
  { clave: 'serie', tipo: /disseny en sèrie$/, fotos: [
    ATLANTIDA,
    GEORGINA,
    LAMA,
    CAUDAL,
    VILA_OLIMPICA,
    CARMEL,
    SARASTRO,
    ROVIRA_I_TRIAS,
    BADALONA,
  ] },
  { clave: 'taza', tipo: /de tassa$/, fotos: [SARASTRO, VILA_OLIMPICA, CARMEL] },
  { clave: 'rovira', tipo: /^Rovira i Trias$/, fotos: [ROVIRA_I_TRIAS] },
  { clave: 'badalona', tipo: /^Badalona$/, fotos: [BADALONA] },
  { clave: 'sarastro', tipo: /^Sarastro$/, fotos: [SARASTRO] },
  { clave: 'vila', tipo: /^Vila Olímpica$/, fotos: [VILA_OLIMPICA] },
  { clave: 'caudal', tipo: /^Caudal$/, fotos: [CAUDAL] },
  { clave: 'lama', tipo: /^Lama$/, fotos: [LAMA] },
  { clave: 'atlantida', tipo: /^Atlàntida$/, fotos: [ATLANTIDA] },
  { clave: 'georgina', tipo: /^Georgina$/, fotos: [GEORGINA] },
  { clave: 'carmel', tipo: /^Carmel$/, fotos: [CARMEL] },
  { clave: 'urbana', tipo: /^Urbana$/, fotos: [URBANA] },
  { clave: 'barcelona2', tipo: /^Barcelona de dues aixetes$/, fotos: [
    foto('barcelona-2', 'Barcelona', 'Public_water_fountain_%2818357933289%29.jpg', 'Eric Fischer', 'CC BY 2.0', true),
  ] },
  { clave: 'barcelona3', tipo: /^Barcelona de tres aixetes$/, fotos: [
    foto('barcelona-3', 'Barcelona', '001_Festa_Major_de_Gr%C3%A0cia_2023_%28Barcelona%29%2C_pla%C3%A7a_del_Raspall_%28festes_alternatives%29.jpg', 'KRLS', 'CC BY-SA 4.0', true),
  ] },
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
      barcelona: 'Modelo Barcelona de un grifo', barcelona2: 'Modelo Barcelona de dos grifos', barcelona3: 'Modelo Barcelona de tres grifos',
      capella: 'Modelo Capella', serie: 'Diseño en serie', taza: 'Fuente de taza',
      rovira: 'Modelo Rovira i Trias', badalona: 'Modelo Badalona', sarastro: 'Modelo Sarastro', vila: 'Modelo Vila Olímpica',
      caudal: 'Modelo Caudal', lama: 'Modelo Lama', atlantida: 'Modelo Atlàntida', georgina: 'Modelo Georgina', carmel: 'Modelo Carmel', urbana: 'Modelo Urbana',
    },
    texto: {
      barcelona: (n) => `De columna. Hay ${n} en la ciudad.`,
      barcelona2: (n) => `De columna, con un grifo a cada lado. Hay al menos ${n} en la ciudad.`,
      barcelona3: (n) => `De columna, con una pila para cada grifo. En el mapa, ${n} por ahora.`,
      capella: (n) => `Hay ${n} en la ciudad y no todas son iguales: esta puede ser una variante del modelo.`,
      serie: (n) => `Hay ${n} sin identificar en la ciudad, de varios modelos. Esta puede ser una de estas.`,
      taza: (n) => `Quedan ${n} por identificar en la ciudad. Esta puede ser una de estas o de otro modelo.`,
      rovira: (n) => `Del arquitecto Antoni Rovira i Trias, con dos grifos y una concha entre caballitos de mar. Hay al menos ${n} en la ciudad.`,
      badalona: (n) => `Del arquitecto Francesc Rogent para la ciudad de Badalona, casi siempre con cuatro grifos. Hay al menos ${n} en Barcelona.`,
      sarastro: (n) => `De los arquitectos Andreu Arriola y Carme Fiol. El disco de acero es un reloj de sol, y el caño hace de aguja. Hay al menos ${n} en la ciudad.`,
      vila: (n) => `Un tubo de acero de un metro de alto, con el borde recortado y el grifo dentro. Hay al menos ${n} en la ciudad.`,
      caudal: (n) => `De los diseñadores Pau Roviras y Carlos Torrente, que la pensaron para usarla también desde una silla de ruedas. Hay al menos ${n} en la ciudad.`,
      lama: (n) => `De los arquitectos Elías Torres y José Antonio Martínez Lapeña, para la explanada del Fòrum de 2004. Hay al menos ${n} en la ciudad.`,
      atlantida: (n) => `De los arquitectos Enric Batlle y Joan Roig, de 1991: la fuente tradicional, reducida a un bloque de hierro y un grifo. Hay al menos ${n} en la ciudad.`,
      georgina: (n) => `Del diseñador Antoni Roselló, para el Ajuntament: una columna de metal, lisa y ovalada. Algunas llevan grifo de latón. Hay al menos ${n} en la ciudad.`,
      carmel: (n) => `Del arquitecto Enric Pericas, de 2000. El caño lleva dos aletas para que nadie lo toque con la boca. Hay al menos ${n} en la ciudad.`,
      urbana: (n) => `Una variante de la Barcelona, con la cúpula más redonda y sin la fila de bolas del borde. Hay al menos ${n} en la ciudad.`,
    },
    numero: (n) => `Modelo ${n}`,
    cual: '¿Sabes cuál es? Escríbenos',
    es_esta: 'Es esta',
    otra_igual: 'Foto de ejemplo.',
    otra: 'La foto es un ejemplo.',
    modificada: 'modificada',
    asunto: (f) => `Modelo de una fuente: ${f}`,
    pregunta: '¿De qué modelo es esta fuente? Si puedes, adjunta una foto.',
    como_esta: (nombre) => `Esta fuente es como la de la foto «${nombre}».`,
  },
  ca: {
    titulo: {
      barcelona: "Model Barcelona d'una aixeta", barcelona2: 'Model Barcelona de dues aixetes', barcelona3: 'Model Barcelona de tres aixetes',
      capella: 'Model Capella', serie: 'Disseny en sèrie', taza: 'Font de tassa',
      rovira: 'Model Rovira i Trias', badalona: 'Model Badalona', sarastro: 'Model Sarastro', vila: 'Model Vila Olímpica',
      caudal: 'Model Caudal', lama: 'Model Lama', atlantida: 'Model Atlàntida', georgina: 'Model Georgina', carmel: 'Model Carmel', urbana: 'Model Urbana',
    },
    texto: {
      barcelona: (n) => `De columna. N'hi ha ${n} a la ciutat.`,
      barcelona2: (n) => `De columna, amb una aixeta a cada banda. N'hi ha almenys ${n} a la ciutat.`,
      barcelona3: (n) => `De columna, amb una pica per a cada aixeta. Al mapa, ${n} de moment.`,
      capella: (n) => `N'hi ha ${n} a la ciutat i no totes són iguals: aquesta pot ser una variant del model.`,
      serie: (n) => `N'hi ha ${n} sense identificar a la ciutat, de diversos models. Pot ser que sigui una d'aquestes.`,
      taza: (n) => `En queden ${n} per identificar a la ciutat. Pot ser que sigui una d'aquestes o d'un altre model.`,
      rovira: (n) => `De l'arquitecte Antoni Rovira i Trias, amb dues aixetes i una petxina entre cavallets de mar. N'hi ha almenys ${n} a la ciutat.`,
      badalona: (n) => `De l'arquitecte Francesc Rogent per a la ciutat de Badalona, gairebé sempre amb quatre aixetes. N'hi ha almenys ${n} a Barcelona.`,
      sarastro: (n) => `Dels arquitectes Andreu Arriola i Carme Fiol. El disc d'acer és un rellotge de sol, i el broc fa d'agulla. N'hi ha almenys ${n} a la ciutat.`,
      vila: (n) => `Un tub d'acer d'un metre d'alt, amb la vora retallada i l'aixeta a dins. N'hi ha almenys ${n} a la ciutat.`,
      caudal: (n) => `Dels dissenyadors Pau Roviras i Carlos Torrente, que la van pensar per fer-la servir també des d'una cadira de rodes. N'hi ha almenys ${n} a la ciutat.`,
      lama: (n) => `Dels arquitectes Elies Torres i José Antonio Martínez Lapeña, per a l'esplanada del Fòrum del 2004. N'hi ha almenys ${n} a la ciutat.`,
      atlantida: (n) => `Dels arquitectes Enric Batlle i Joan Roig, del 1991: la font tradicional, reduïda a un bloc de ferro i una aixeta. N'hi ha almenys ${n} a la ciutat.`,
      georgina: (n) => `Del dissenyador Antoni Roselló, per a l'Ajuntament: una columna de metall, llisa i ovalada. Algunes porten aixeta de llautó. N'hi ha almenys ${n} a la ciutat.`,
      carmel: (n) => `De l'arquitecte Enric Pericas, del 2000. El broc porta dues aletes perquè ningú no el toqui amb la boca. N'hi ha almenys ${n} a la ciutat.`,
      urbana: (n) => `Una variant de la Barcelona, amb la cúpula més rodona i sense la filera de boles de la vora. N'hi ha almenys ${n} a la ciutat.`,
    },
    numero: (n) => `Model ${n}`,
    cual: 'Saps quina és? Escriu-nos',
    es_esta: 'És aquesta',
    otra_igual: "Foto d'exemple.",
    otra: 'La foto és un exemple.',
    modificada: 'modificada',
    asunto: (f) => `Model d'una font: ${f}`,
    pregunta: 'De quin model és aquesta font? Si pots, adjunta-hi una foto.',
    como_esta: (nombre) => `Aquesta font és com la de la foto «${nombre}».`,
  },
  en: {
    titulo: {
      barcelona: 'Barcelona model with one tap', barcelona2: 'Barcelona model with two taps', barcelona3: 'Barcelona model with three taps',
      capella: 'Capella (chapel) model', serie: 'Mass-produced design', taza: 'Bowl fountain',
      rovira: 'Rovira i Trias model', badalona: 'Badalona model', sarastro: 'Sarastro model', vila: 'Vila Olímpica model',
      caudal: 'Caudal model', lama: 'Lama model', atlantida: 'Atlàntida model', georgina: 'Georgina model', carmel: 'Carmel model', urbana: 'Urbana model',
    },
    texto: {
      barcelona: (n) => `A column fountain. There are ${n} in the city.`,
      barcelona2: (n) => `A column with a tap on each side. There are at least ${n} in the city.`,
      barcelona3: (n) => `A column with a basin for each tap. On the map, ${n} so far.`,
      capella: (n) => `There are ${n} in the city and they are not all alike: this one may be a variant of the model.`,
      serie: (n) => `There are ${n} not yet identified in the city, in several models. This one may be one of these.`,
      taza: (n) => `There are ${n} left to identify in the city. This one may be one of these or another model.`,
      rovira: (n) => `By the architect Antoni Rovira i Trias, with two taps and a shell between seahorses. There are at least ${n} in the city.`,
      badalona: (n) => `By the architect Francesc Rogent for the nearby city of Badalona, nearly always with four taps. There are at least ${n} in Barcelona.`,
      sarastro: (n) => `By the architects Andreu Arriola and Carme Fiol. The steel disc is a sundial, with the spout as its pointer. There are at least ${n} in the city.`,
      vila: (n) => `A steel tube one metre tall, with a notched rim and the tap inside. There are at least ${n} in the city.`,
      caudal: (n) => `By the designers Pau Roviras and Carlos Torrente, who planned it for wheelchair users too. There are at least ${n} in the city.`,
      lama: (n) => `By the architects Elías Torres and José Antonio Martínez Lapeña, for the esplanade of the 2004 Forum of Cultures. There are at least ${n} in the city.`,
      atlantida: (n) => `By the architects Enric Batlle and Joan Roig, from 1991: the traditional fountain, pared down to an iron block and a tap. There are at least ${n} in the city.`,
      georgina: (n) => `By the designer Antoni Roselló, for the city council: a smooth, oval metal column. Some have a brass tap. There are at least ${n} in the city.`,
      carmel: (n) => `By the architect Enric Pericas, from 2000. Two fins on the spout keep mouths off it. There are at least ${n} in the city.`,
      urbana: (n) => `A variant of the Barcelona, with a rounder dome and no row of beads around its rim. There are at least ${n} in the city.`,
    },
    numero: (n) => `Model ${n}`,
    cual: 'Do you know which one it is? Write to us',
    es_esta: "It's this one",
    otra_igual: 'Example photo.',
    otra: 'The photo is an example.',
    modificada: 'modified',
    asunto: (f) => `Model of a fountain: ${f}`,
    pregunta: 'Which model is this fountain? If you can, please attach a photo.',
    como_esta: (nombre) => `This fountain is like the one in the photo “${nombre}”.`,
  },
};
