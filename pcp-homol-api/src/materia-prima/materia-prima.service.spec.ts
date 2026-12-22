import { parseCodigoMateriaPrima } from './materia-prima.service';

describe('parseCodigoMateriaPrima', () => {
  it('código completo', () => {
    expect(parseCodigoMateriaPrima('P4500160')).toEqual({
      classeLetra: 'P',
      classeNumero: 45,
      itemCodigo: 160,
    });
  });

  it('aceita minúscula e separadores', () => {
    expect(parseCodigoMateriaPrima('p-45-160')).toEqual({
      classeLetra: 'P',
      classeNumero: 45,
      itemCodigo: 160,
    });
    expect(parseCodigoMateriaPrima('J 13 130')).toEqual({
      classeLetra: 'J',
      classeNumero: 13,
      itemCodigo: 130,
    });
  });

  it('só letra / letra + classe', () => {
    expect(parseCodigoMateriaPrima('S')).toEqual({ classeLetra: 'S' });
    expect(parseCodigoMateriaPrima('P45')).toEqual({ classeLetra: 'P', classeNumero: 45 });
  });

  it('item parcial vira faixa', () => {
    expect(parseCodigoMateriaPrima('P45001')).toEqual({
      classeLetra: 'P',
      classeNumero: 45,
      itemCodigo: { gte: 100, lte: 199 },
    });
  });

  it('texto comum não é código', () => {
    expect(parseCodigoMateriaPrima('ABNT 1070')).toBeNull();
    expect(parseCodigoMateriaPrima('ROLO')).toBeNull();
  });
});
