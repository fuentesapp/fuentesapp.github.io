export const esDeLosTipos = (fuente, tipos) => !tipos.size || tipos.has(fuente.tipo)
  || (fuente.tipo === 'coreografia' && tipos.has('ornamental'))
  || (fuente.tipo === 'beber_singular' && tipos.has('beber'));
export function buscarEntre(buscador, consulta, origen, tipos, limite = 50) {
  const todas = buscador.buscar(consulta, origen, Infinity);
  const suyas = todas.filter((fuente) => esDeLosTipos(fuente, tipos));
  const otras = todas.filter((fuente) => !esDeLosTipos(fuente, tipos));
  const deOtrosTipos = suyas.length ? buscador.salenSiempre?.(consulta, suyas, otras) ?? [] : otras;
  return { fuentes: suyas.slice(0, limite), deOtrosTipos: deOtrosTipos.slice(0, limite) };
}
