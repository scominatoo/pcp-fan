/**
 * Completa os cadastros já migrados com os campos do PCP antigo que os scripts
 * originais deixavam de fora (Cliente, Desenho, Equipamento, Seção, Produto,
 * Saldo de planejamento e Pedido de compra).
 *
 * Lê do LegadoRegistro (situação ATIVO), que já tem o registro inteiro decodificado
 * pelo FD COBOL — por isso roda DEPOIS da carga do arquivo completo (migrar-legado.ts).
 * Só faz UPDATE nas linhas existentes; nada é criado nem apagado.
 */

import { Prisma, PrismaClient } from '@prisma/client';
import { dataCobol, sanitizarTexto } from './migracao-utils';

type Dados = Record<string, unknown>;

const txt = (v: unknown) => {
  if (v == null) return null;
  const s = sanitizarTexto(String(v)).trim();
  return s || null;
};
const int = (v: unknown) => {
  if (v == null || v === '') return null;
  const n = Number(String(v).trim());
  return Number.isInteger(n) && n !== 0 && Math.abs(n) <= 2_147_483_647 ? n : null;
};
/** Decimal já vem com ponto do decodificador do FD ("15.00"); zero/lixo → null */
const dec = (v: unknown, inteiros: number) => {
  if (v == null) return null;
  const s = String(v).trim();
  if (!/^-?\d+(\.\d+)?$/.test(s) || Number(s) === 0) return null;
  const [i] = s.replace('-', '').split('.');
  return i.replace(/^0+/, '').length > inteiros ? null : s;
};
/** Algumas datas antigas foram gravadas com ano de 2 dígitos ("98") */
const data = (ano: unknown, mes: unknown, dia: unknown) => {
  let a = Number(ano) || 0;
  if (a > 0 && a < 100) a += a >= 50 ? 1900 : 2000;
  return dataCobol(a, Number(mes) || 0, Number(dia) || 0);
};
const cep = (a: unknown, b: unknown) => {
  const s = `${String(a ?? '').padStart(5, '0')}${String(b ?? '').padStart(3, '0')}`;
  return /^0+$/.test(s) ? null : s;
};
/** Remove ocorrências nulas/vazias de tabelas OCCURS para guardar em Json */
const tabela = (v: unknown) => {
  if (!Array.isArray(v)) return Prisma.DbNull;
  const itens = v.map((x, i) => (x ? { ocorrencia: i + 1, ...(x as object) } : null)).filter(Boolean);
  return itens.length ? (itens as Prisma.InputJsonValue) : Prisma.DbNull;
};

type Alvo = {
  arquivo: string;
  rotulo: string;
  /** Monta o update e o where (ou null se a chave do legado for inválida) */
  montar: (d: Dados) => { where: string; data: Record<string, unknown> } | null;
  atualizar: (prisma: PrismaClient, where: string, data: Record<string, unknown>) => Prisma.PrismaPromise<Prisma.BatchPayload>;
};

const ALVOS: Alvo[] = [
  {
    arquivo: 'PCPA04I.DAT',
    rotulo: 'Cliente',
    montar: (d) => {
      const codigo = int(d.cliCodigo);
      if (!codigo) return null;
      return {
        where: String(codigo),
        data: {
          telefone3: txt(d.cliFone3),
          telefone4: txt(d.cliFone4),
          telefone5: txt(d.cliFone5),
          contato3: txt(d.cliContato3),
          ddi: int(d.cliDdi),
          telex: txt(d.cliTelex),
          codigoSparta: int(d.cliSparta),
          comissao: dec(d.cliComissao, 2),
          faturamento: dec(d.cliFatura, 12),
          dataUltimaCompra: data(d.cliAnoUltCompra, d.cliMesUltCompra, d.cliDiaUltCompra),
          acumulado: dec(d.cliAcumulo, 12),
          condicaoPagamento: int(d.cliPgto),
          transportadoraCodigo: int(d.cliTransportadora),
          cidade2: txt(d.cliCidade2),
          estado2: txt(d.cliEstado2),
          cep2: cep(d.cliCep22, d.cliCep221),
        },
      };
    },
    atualizar: (p, w, data) =>
      p.cliente.updateMany({ where: { codigo: Number(w) }, data }),
  },
  {
    arquivo: 'PCPA106I.DAT',
    rotulo: 'DesenhoCliente',
    montar: (d) => {
      const desenho = txt(d.dDesenhoCliente);
      if (!desenho) return null;
      return {
        where: desenho,
        data: {
          qtdeMinEstoque: dec(d.dQtdeMinEstoque, 6),
          qtdeMaxEstoque: dec(d.dQtdeMaxEstoque, 6),
          dataUltimaEntrada: data(d.dDtUltEntAno, d.dDtUltEntMes, d.dDtUltEntDia),
          dataUltimaSaida: data(d.dDtUltSaiAno, d.dDtUltSaiMes, d.dDtUltSaiDia),
          amostra: txt(d.dAmostra),
          dataAmostra: data(d.dAnoAmostra, d.dMesAmostra, d.dDiaAmostra),
          sufixo: txt(d.dSufixo),
        },
      };
    },
    atualizar: (p, w, data) =>
      p.desenhoCliente.updateMany({ where: { desenhoCliente: w }, data }),
  },
  {
    arquivo: 'PCPA64I.DAT',
    rotulo: 'Equipamento',
    montar: (d) => {
      const grupo = Number(d.eqptoGrupo) || 0;
      const codigo = Number(d.eqptoCodigo) || 0;
      if (!codigo) return null;
      return {
        where: `${grupo}|${codigo}`,
        data: {
          ano: int(d.eqptoAno),
          capacidade: txt(d.eqptoCapacidade),
          quantidade: int(d.eqptoQtde),
          custoHora: dec(d.eqptoCustoH, 6),
          custoM: dec(d.eqptoCustoM, 6),
          custoS: dec(d.eqptoCustoS, 6),
          horarioTrabalho: tabela(d.tabDia),
        },
      };
    },
    atualizar: (p, w, data) => {
      const [grupoCodigo, codigo] = w.split('|').map(Number);
      return p.equipamento.updateMany({ where: { grupoCodigo, codigo }, data });
    },
  },
  {
    arquivo: 'PCPA69I.DAT',
    rotulo: 'Secao',
    montar: (d) => {
      const codigo = int(d.codigo);
      if (!codigo) return null;
      return { where: String(codigo), data: { maquinas: tabela(d.maquina) } };
    },
    atualizar: (p, w, data) =>
      p.secao.updateMany({ where: { codigo: Number(w) }, data }),
  },
  {
    arquivo: 'PCPA18I.DAT',
    rotulo: 'Produto',
    montar: (d) => {
      const g = Number(d.ciGrupo) || 0;
      const c = Number(d.ciClassif) || 0;
      const i = Number(d.ciItem) || 0;
      if (!g && !c && !i) return null;
      // CI-DATA-ULT-SAI reaproveita os nomes de CI-DATA-ULT-ENT → as duas vêm aninhadas
      const ent = (d.ciDataUltEnt ?? {}) as Dados;
      const sai = (d.ciDataUltSai ?? {}) as Dados;
      return {
        where: `${g}|${c}|${i}`,
        data: {
          estoqueProcesso: dec(d.ciEstoqueProcesso, 6),
          codigoFiscal: txt(d.ciCodigoFiscal),
          codigoTributario: txt(d.ciCodigoTribut),
          classifAbc: txt(d.ciClassifAbc),
          classifAbc2: txt(d.ciClassifAbc2),
          percentualIpi: dec(d.ciProcentIpi, 3),
          dataUltimaEntrada: data(ent.ciAnoUltEnt, ent.ciMesUltEnt, ent.ciDiaUltEnt),
          dataUltimaSaida: data(sai.ciAnoUltEnt, sai.ciMesUltEnt, sai.ciDiaUltEnt),
          valorEstoque: dec(d.ciValor, 12),
          qtdeEmbalagemInterna: int(d.ciQtdeEmbInt),
          descarga: txt(d.ciDescarga),
          dataUltimoPreco: data(d.ciAnoUltPrco, d.ciMesUltPrco, d.ciDiaUltPrco),
          almoxarifado: txt(d.ciAlmox),
          delivery: txt(d.ciDelivery),
          usingLegado: txt(d.ciUsing),
          embalagem: int(d.ciEmbalagem),
          equipamento: txt(d.ciEqpto),
          ferramenta: txt(d.ciFerramenta),
        },
      };
    },
    atualizar: (p, w, data) => {
      const [grupoCodigo, classificacaoCodigo, itemCodigo] = w.split('|').map(Number);
      return p.produto
        .updateMany({ where: { grupoCodigo, classificacaoCodigo, itemCodigo }, data })
        ;
    },
  },
  {
    arquivo: 'PCPA68I.DAT',
    rotulo: 'SaldoPlanejamento',
    montar: (d) => {
      const chave = [d.anoPaiFam, d.mesPaiFam, d.gruPaiFam, d.clasPaiFam, d.itemPaiFam].map(
        (x) => Number(x) || 0,
      );
      if (!chave[0] || !chave[1]) return null;
      return {
        where: chave.join('|'),
        data: {
          produtoGrupoCodigo: int(d.gruProd),
          produtoClassificacaoCodigo: int(d.clasProd),
          produtoItemCodigo: int(d.itemProd),
        },
      };
    },
    atualizar: (p, w, data) => {
      const [ano, mes, grupoCodigo, classificacaoCodigo, itemCodigo] = w.split('|').map(Number);
      return p.saldoPlanejamento
        .updateMany({ where: { ano, mes, grupoCodigo, classificacaoCodigo, itemCodigo }, data })
        ;
    },
  },
  {
    arquivo: 'PCPA41I.DAT',
    rotulo: 'PedidoCompra',
    montar: (d) => {
      const codigo = int(d.pdCodPedido);
      if (!codigo) return null;
      const mensagens = [1, 2, 3, 4, 5, 6].map((n) => txt(d[`pdMensagem${n}`]) ?? '');
      while (mensagens.length && !mensagens[mensagens.length - 1]) mensagens.pop();
      return {
        where: String(codigo),
        data: {
          ipi: dec(d.pdIpi, 2),
          despesasFinanceiras: dec(d.pdDespfin, 2),
          frete: dec(d.pdFrete, 6),
          desconto: dec(d.pdDesconto, 2),
          transportadoraCodigo: int(d.pdCodTransp),
          condicoes1: int(d.pdCondicoes1),
          condicoes2: int(d.pdCondicoes2),
          condicoes3: int(d.pdCondicoes3),
          mensagemFlag: txt(d.pdMensagem),
          mensagens,
          notasFiscais: tabela(d.pdTabNfFornec),
        },
      };
    },
    atualizar: (p, w, data) =>
      p.pedidoCompra.updateMany({ where: { codigo: Number(w) }, data }),
  },
];

export async function completarCadastros(prisma: PrismaClient) {
  for (const alvo of ALVOS) {
    const linhas = await prisma.legadoRegistro.findMany({
      where: { arquivo: alvo.arquivo, situacao: 'ATIVO' },
      select: { dados: true },
      orderBy: { posicao: 'asc' },
    });
    if (!linhas.length) {
      console.warn(`  ! ${alvo.arquivo}: LegadoRegistro vazio — rode antes migrar:legado --so-arquivo`);
      continue;
    }
    // Por chave fica o último registro (mesma regra das demais migrações)
    const porChave = new Map<string, Record<string, unknown>>();
    let invalidos = 0;
    for (const l of linhas) {
      const m = alvo.montar(l.dados as Dados);
      if (!m) invalidos++;
      else porChave.set(m.where, m.data);
    }
    let atualizados = 0;
    const semLinha: string[] = [];
    const entradas = [...porChave];
    for (let i = 0; i < entradas.length; i += 200) {
      const lote = entradas.slice(i, i + 200);
      const contagens = await prisma.$transaction(
        lote.map(([w, data]) => alvo.atualizar(prisma, w, data)),
      );
      contagens.forEach(({ count: n }, k) => (n ? (atualizados += n) : semLinha.push(lote[k][0])));
    }
    const msg =
      `${alvo.rotulo}: ${atualizados} atualizados de ${porChave.size} chaves do legado` +
      (invalidos ? `, ${invalidos} com chave inválida` : '') +
      (semLinha.length ? `, ${semLinha.length} sem linha no banco (ex.: ${semLinha.slice(0, 5).join(', ')})` : '');
    console.log(`  ${alvo.arquivo} → ${msg}`);
    await prisma.migracaoLog.create({
      data: {
        arquivoOrigem: alvo.arquivo,
        registrosLidos: linhas.length,
        registrosOk: atualizados,
        registrosErro: semLinha.length,
        mensagem: `Complemento de campos do legado — ${msg}`.slice(0, 5000),
      },
    });
  }
}
