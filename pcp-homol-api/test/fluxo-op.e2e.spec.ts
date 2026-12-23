/**
 * Fluxos que gravam dados: login, permissões, OP (criar → emitir → baixar
 * operação → baixar MP → encerrar).
 *
 * Precisa de um banco de TESTE vazio com as migrations aplicadas:
 *   DATABASE_URL=postgresql://.../pcp_test npx prisma migrate deploy
 *   DATABASE_URL=postgresql://.../pcp_test npm test
 * O teste APAGA os dados das tabelas — nunca aponte para o banco real.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';

const DB = process.env.DATABASE_URL ?? '';
if (!/test/i.test(DB)) {
  throw new Error('DATABASE_URL precisa apontar para um banco de teste (nome com "test").');
}

process.env.JWT_SECRET ??= 'segredo-de-teste-com-mais-de-32-caracteres';
process.env.ADMIN_USERNAME = 'admin';
process.env.ADMIN_PASSWORD = 'Admin#Teste1';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { AppModule } = require('../src/app.module');

const prisma = new PrismaClient();
let app: INestApplication;
let http: ReturnType<typeof request>;
let tokenAdmin: string;

async function limparBanco() {
  const tabelas: Array<{ tablename: string }> = await prisma.$queryRaw`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  const lista = tabelas.map((t) => `"public"."${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE ${lista} RESTART IDENTITY CASCADE`);
}

async function login(username: string, password: string) {
  return http.post('/api/auth/login').send({ username, password });
}

beforeAll(async () => {
  await limparBanco();

  // Roteiro mínimo: desenho TESTE-001 com 2 operações
  await prisma.processoProdutivo.create({
    data: {
      produtoCodigo: 'TESTE-001',
      operacoes: { create: [{ numeroOperacao: 1 }, { numeroOperacao: 2 }] },
    },
  });
  await prisma.materiaPrima.create({
    data: { classeLetra: 'A', classeNumero: 1, itemCodigo: 1, descricao: 'CHAPA TESTE', quantidade: 100 },
  });
  // PC1028 só abre OP de desenho com amostra aprovada (D-AMOSTRA)
  await prisma.desenhoCliente.createMany({
    data: [
      { desenhoCliente: 'TESTE-001', amostra: 'PPAP' },
      { desenhoCliente: 'TESTE-002', amostra: 'PPAP' },
    ],
  });

  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = mod.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();
  http = request(app.getHttpServer());

  const res = await login('admin', 'Admin#Teste1');
  expect(res.status).toBe(201);
  tokenAdmin = res.body.accessToken;
});

afterAll(async () => {
  await app?.close();
  await prisma.$disconnect();
});

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

/** O login tem limite de 5 por minuto (throttler): reaproveita o token do leitor. */
let tokenLeitor: string | undefined;
async function loginLeitor() {
  tokenLeitor ??= (await login('leitor', 'Leitor#Teste1')).body.accessToken;
  return tokenLeitor!;
}

describe('autenticação', () => {
  it('rota protegida sem token → 401', async () => {
    expect((await http.get('/api/ordens-producao')).status).toBe(401);
  });

  it('health é público', async () => {
    const res = await http.get('/api/health');
    expect(res.body.database).toBe('ok');
  });

  it('senha errada → 401 e, depois de 5 tentativas, 429', async () => {
    const codigos: number[] = [];
    for (let i = 0; i < 6; i++) codigos.push((await login('bloqueio', 'SenhaErrada1')).status);
    expect(codigos.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(codigos[5]).toBe(429);
  });

  it('usuário sem permissão de criar OP recebe 403', async () => {
    await prisma.usuario.create({
      data: {
        username: 'leitor',
        nome: 'Só leitura',
        senhaHash: await bcrypt.hash('Leitor#Teste1', 4),
        permissoes: ['ordens_producao.ver'],
      },
    });
    const { body } = await login('leitor', 'Leitor#Teste1');
    const t = body.accessToken;
    expect((await http.get('/api/ordens-producao').set(auth(t))).status).toBe(200);
    const res = await http
      .post('/api/ordens-producao')
      .set(auth(t))
      .send({ produtoCodigo: 'TESTE-001', quantidade: 10 });
    expect(res.status).toBe(403);
  });
});

describe('ordem de produção', () => {
  let opId: number;
  let mpId: number;

  it('cria OP a partir do roteiro', async () => {
    const res = await http
      .post('/api/ordens-producao')
      .set(auth(tokenAdmin))
      .send({ produtoCodigo: 'TESTE-001', quantidade: 500 });
    expect(res.status).toBe(201);
    expect(res.body.operacoes).toHaveLength(2);
    opId = res.body.id;
  });

  it('recusa desenho sem roteiro', async () => {
    const res = await http
      .post('/api/ordens-producao')
      .set(auth(tokenAdmin))
      .send({ produtoCodigo: 'NAO-EXISTE', quantidade: 1 });
    expect(res.status).toBe(400);
  });

  it('emite (dados de impressão)', async () => {
    const res = await http.get(`/api/ordens-producao/${opId}/emissao`).set(auth(tokenAdmin));
    expect(res.status).toBe(200);
  });

  it('baixa uma operação', async () => {
    const res = await http
      .post(`/api/ordens-producao/${opId}/baixas/operacao`)
      .set(auth(tokenAdmin))
      .send({ numeroOperacao: 1, qtdeSaida: 480 });
    expect(res.status).toBe(201);
  });

  it('recusa baixa de operação inexistente', async () => {
    const res = await http
      .post(`/api/ordens-producao/${opId}/baixas/operacao`)
      .set(auth(tokenAdmin))
      .send({ numeroOperacao: 9, qtdeSaida: 1 });
    expect(res.status).toBe(400);
  });

  it('baixa matéria-prima e desconta do estoque', async () => {
    mpId = (await prisma.materiaPrima.findFirstOrThrow()).id;
    const res = await http
      .post(`/api/ordens-producao/${opId}/baixas-mp`)
      .set(auth(tokenAdmin))
      .send({ materiaPrimaId: mpId, quantidade: 30 });
    expect(res.status).toBe(201);
    const mp = await prisma.materiaPrima.findUniqueOrThrow({ where: { id: mpId } });
    expect(Number(mp.quantidade)).toBe(70);
  });

  it('recusa baixa de MP acima do estoque', async () => {
    const res = await http
      .post(`/api/ordens-producao/${opId}/baixas-mp`)
      .set(auth(tokenAdmin))
      .send({ materiaPrimaId: mpId, quantidade: 71 });
    expect(res.status).toBe(400);
  });

  it('baixas de MP simultâneas nunca deixam o estoque negativo', async () => {
    // 70 em estoque; 5 pedidos de 20 ao mesmo tempo → no máximo 3 passam
    const res = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        http
          .post(`/api/ordens-producao/${opId}/baixas-mp`)
          .set(auth(tokenAdmin))
          // horários distintos para não colidir na chave do movimento
          .send({ materiaPrimaId: mpId, quantidade: 20, dataBaixa: new Date(Date.now() + i * 1000).toISOString() }),
      ),
    );
    const status = res.map((r) => r.status).sort();
    expect(status).toEqual([201, 201, 201, 400, 400]);
    const mp = await prisma.materiaPrima.findUniqueOrThrow({ where: { id: mpId } });
    expect(Number(mp.quantidade)).toBe(10);
  });

  it('encerra a OP e bloqueia novas baixas', async () => {
    const res = await http
      .post(`/api/ordens-producao/${opId}/encerrar`)
      .set(auth(tokenAdmin))
      .send({ pecasProduzidas: 480 });
    expect(res.status).toBe(201);

    const depois = await http
      .post(`/api/ordens-producao/${opId}/baixas/operacao`)
      .set(auth(tokenAdmin))
      .send({ numeroOperacao: 2, qtdeSaida: 1 });
    expect(depois.status).toBe(400);
    expect((await http.get(`/api/ordens-producao/${opId}/emissao`).set(auth(tokenAdmin))).status).toBe(400);
  });
});

describe('alterar e excluir OP (PC1028)', () => {
  const criarOp = async (quantidade = 100) => {
    const res = await http
      .post('/api/ordens-producao')
      .set(auth(tokenAdmin))
      .send({ produtoCodigo: 'TESTE-001', quantidade });
    expect(res.status).toBe(201);
    return res.body.id as number;
  };

  beforeAll(async () => {
    // 2º roteiro, sem Produto cadastrado (comum no legado): 3 operações
    await prisma.processoProdutivo.create({
      data: {
        produtoCodigo: 'TESTE-002',
        operacoes: { create: [{ numeroOperacao: 1 }, { numeroOperacao: 2 }, { numeroOperacao: 3 }] },
      },
    });
  });

  it('altera quantidade, tipo e cliente', async () => {
    const id = await criarOp();
    const res = await http
      .patch(`/api/ordens-producao/${id}`)
      .set(auth(tokenAdmin))
      .send({ quantidade: 250, tipo: 'PIL', clienteNome: 'CLIENTE NOVO' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ quantidade: 250, tipo: 'PIL', clienteNome: 'CLIENTE NOVO' });
  });

  it('troca o desenho: usa o roteiro do novo desenho e descarta as requisições já numeradas', async () => {
    const id = await criarOp();
    await prisma.requisicaoMaterial.create({
      data: { numero: 90001, ano: 26, itemOrdem: 1, ordemProducaoId: id, classeLetra: 'A', classeNumero: 1, itemCodigo: 1 },
    });
    const res = await http
      .patch(`/api/ordens-producao/${id}`)
      .set(auth(tokenAdmin))
      .send({ produtoCodigo: 'TESTE-002' });
    expect(res.status).toBe(200);
    expect(res.body.produtoCodigo).toBe('TESTE-002');
    expect(res.body.operacoes.map((o: { numeroOperacao: number }) => o.numeroOperacao)).toEqual([1, 2, 3]);
    expect(await prisma.requisicaoMaterial.count({ where: { ordemProducaoId: id } })).toBe(0);
  });

  it('recusa troca para desenho sem roteiro', async () => {
    const id = await criarOp();
    const res = await http
      .patch(`/api/ordens-producao/${id}`)
      .set(auth(tokenAdmin))
      .send({ produtoCodigo: 'NAO-EXISTE' });
    expect(res.status).toBe(400);
  });

  it('OP com baixa não pode trocar de desenho nem ser excluída', async () => {
    const id = await criarOp();
    const baixa = await http
      .post(`/api/ordens-producao/${id}/baixas/operacao`)
      .set(auth(tokenAdmin))
      .send({ numeroOperacao: 1, qtdeSaida: 10 });
    expect(baixa.status).toBe(201);

    const troca = await http
      .patch(`/api/ordens-producao/${id}`)
      .set(auth(tokenAdmin))
      .send({ produtoCodigo: 'TESTE-002' });
    expect(troca.status).toBe(400);
    expect((await http.delete(`/api/ordens-producao/${id}`).set(auth(tokenAdmin))).status).toBe(400);
    expect(await prisma.ordemProducao.count({ where: { id } })).toBe(1);
  });

  it('OP com baixa de MP não pode ser excluída (o estoque já foi debitado)', async () => {
    const id = await criarOp();
    const mp = await prisma.materiaPrima.findFirstOrThrow();
    await prisma.materiaPrima.update({ where: { id: mp.id }, data: { quantidade: 50 } });
    const baixa = await http
      .post(`/api/ordens-producao/${id}/baixas-mp`)
      .set(auth(tokenAdmin))
      .send({ materiaPrimaId: mp.id, quantidade: 5 });
    expect(baixa.status).toBe(201);
    expect((await http.delete(`/api/ordens-producao/${id}`).set(auth(tokenAdmin))).status).toBe(400);
  });

  it('exclui OP sem baixas', async () => {
    const id = await criarOp();
    const res = await http.delete(`/api/ordens-producao/${id}`).set(auth(tokenAdmin));
    expect(res.status).toBe(200);
    expect(await prisma.ordemProducao.count({ where: { id } })).toBe(0);
  });

  it('sem permissão de editar/excluir → 403', async () => {
    const id = await criarOp();
    const { body } = await login('leitor', 'Leitor#Teste1');
    const t = body.accessToken;
    expect((await http.patch(`/api/ordens-producao/${id}`).set(auth(t)).send({ quantidade: 1 })).status).toBe(403);
    expect((await http.delete(`/api/ordens-producao/${id}`).set(auth(t))).status).toBe(403);
  });
});

describe('excluir produto e matéria-prima em uso', () => {
  beforeAll(async () => {
    await prisma.produtoGrupo.create({ data: { codigo: 901, descricao: 'GRUPO TESTE' } });
    await prisma.produtoClassificacao.create({ data: { codigo: 91, descricao: 'CLASSE TESTE' } });
  });

  const criarProduto = (itemCodigo: number, desenhoCliente: string) =>
    prisma.produto.create({
      data: { grupoCodigo: 901, classificacaoCodigo: 91, itemCodigo, descricao: 'PECA TESTE', desenhoCliente },
    });

  it('recusa excluir produto usado por OP e mantém o vínculo', async () => {
    const produto = await criarProduto(1, 'TESTE-001');
    const op = await http
      .post('/api/ordens-producao')
      .set(auth(tokenAdmin))
      .send({ produtoCodigo: 'TESTE-001', quantidade: 10 });
    expect(op.status).toBe(201);
    const res = await http.delete(`/api/produtos/${produto.id}`).set(auth(tokenAdmin));
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/ordens de produção/);
    expect((await prisma.ordemProducao.findUniqueOrThrow({ where: { id: op.body.id } })).produtoId).toBe(produto.id);
  });

  it('exclui produto sem uso', async () => {
    const produto = await criarProduto(2, 'SEM-USO');
    expect((await http.delete(`/api/produtos/${produto.id}`).set(auth(tokenAdmin))).status).toBe(200);
  });

  it('recusa excluir MP com baixa e exclui MP sem uso', async () => {
    const usada = await prisma.materiaPrima.findFirstOrThrow({ where: { itemCodigo: 1 } });
    const res = await http.delete(`/api/materia-prima/${usada.id}`).set(auth(tokenAdmin));
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/baixas/);

    const livre = await prisma.materiaPrima.create({
      data: { classeLetra: 'Z', classeNumero: 9, itemCodigo: 9, descricao: 'SEM USO' },
    });
    expect((await http.delete(`/api/materia-prima/${livre.id}`).set(auth(tokenAdmin))).status).toBe(200);
  });
});

describe('consultas do sistema antigo (compras e histórico)', () => {
  let pedidoId: number;

  beforeAll(async () => {
    const pedido = await prisma.pedidoCompra.create({
      data: {
        codigo: 777,
        dataPedido: new Date('2025-08-28'),
        ordemProducaoCodigo: 79333,
        mensagens: ['ENTREGAR NA PORTARIA'],
        itens: [{ classeLetra: 'P', classeNumero: 45, itemCodigo: 160, quantidade: '33.600' }],
      },
    });
    pedidoId = pedido.id;
    await prisma.legadoRegistro.createMany({
      data: [
        {
          arquivo: 'PCPA41I.DAT',
          programa: 'PC1041',
          chave: '777|',
          situacao: 'ATIVO',
          posicao: 2000,
          dados: { pdCodPedido: '777', pdOp: '79333' },
        },
        {
          arquivo: 'PCPA41I.DAT',
          programa: 'PC1041',
          chave: '777|',
          situacao: 'SOBRESCRITO',
          posicao: 130,
          dados: {
            pdCodPedido: '777',
            pdOp: '31389',
            anoPedido: '2005',
            mesPedido: '7',
            diaPedido: '29',
            pdTabComplemetar: [{ pdGrupoL: 'P', pdGrupoN: '45', pdItem: '34', pdQuantid: '16.240' }],
          },
        },
      ],
    });
  });

  it('sem permissão de compras/histórico → 403', async () => {
    const { body } = await login('leitor', 'Leitor#Teste1');
    const t = body.accessToken;
    expect((await http.get('/api/compras/pedidos').set(auth(t))).status).toBe(403);
    expect((await http.get('/api/legado/arquivos').set(auth(t))).status).toBe(403);
  });

  it('pedido traz as versões sobrescritas do mesmo número', async () => {
    const lista = await http.get('/api/compras/pedidos?search=79333').set(auth(tokenAdmin));
    expect(lista.body.data.map((p: { id: number }) => p.id)).toEqual([pedidoId]);

    const res = await http.get(`/api/compras/pedidos/${pedidoId}`).set(auth(tokenAdmin));
    expect(res.status).toBe(200);
    expect(res.body.mensagens).toEqual(['ENTREGAR NA PORTARIA']);
    expect(res.body.versoesAnteriores).toHaveLength(1);
    expect(res.body.versoesAnteriores[0]).toMatchObject({
      dataPedido: '2005-07-29',
      ordemProducaoCodigo: 31389,
      itens: [{ materiaPrima: 'P4500034', quantidade: '16.240' }],
    });
  });

  it('histórico: conta por situação e busca dentro do registro', async () => {
    const arquivos = await http.get('/api/legado/arquivos').set(auth(tokenAdmin));
    expect(arquivos.body.find((a: { arquivo: string }) => a.arquivo === 'PCPA41I.DAT')).toMatchObject({
      ativos: 1,
      sobrescritos: 1,
    });

    const busca = await http
      .get('/api/legado/registros?arquivo=PCPA41I.DAT&search=31389')
      .set(auth(tokenAdmin));
    expect(busca.body.meta.total).toBe(1);
    expect(busca.body.data[0].situacao).toBe('SOBRESCRITO');

    // "%" é literal na busca, não curinga
    const curinga = await http
      .get('/api/legado/registros?arquivo=PCPA41I.DAT&search=%25')
      .set(auth(tokenAdmin));
    expect(curinga.body.meta.total).toBe(0);

    expect(
      (await http.get('/api/legado/registros?arquivo=NAOEXISTE.DAT').set(auth(tokenAdmin))).status,
    ).toBe(404);
  });
});

describe('consultas de apoio (requisições, entradas de MP, desenhos)', () => {
  beforeAll(async () => {
    await prisma.fornecedor.create({ data: { codigo: 200, empresa: 'METALURGICA TESTE' } });
    await prisma.entradaMpPedido.create({
      data: {
        codPedido: 21,
        anoPedido: 2016,
        mesPedido: 1,
        diaPedido: 20,
        codFor: 200,
        nome: 'AURELIANO',
        mensagem1: 'COM CERTIFICADO',
        tabComplemetar: [
          { pdGrupoL: 'S', pdGrupoN: '1', pdItem: '300', pdQuantid: '87.000', pdPreco: '4.150000' },
          { pdGrupoL: '9', pdGrupoN: '99', pdItem: '99999' },
        ],
      },
    });
    await prisma.requisicaoCompra.create({
      data: { codPedido: 3, anoPedido: 2010, mesPedido: 1, diaPedido: 20, nome: 'EDSON', mensagem1: 'URGENTE' },
    });
    await prisma.requisicaoCompraMensagem.create({ data: { codPedidoM: 3, mensagem7: 'LIGAR ANTES' } });
    await prisma.desenhoCliente.create({ data: { desenhoCliente: '1112.C', descricao: 'PRESILHA', amostra: '070/10' } });
  });

  it('entrada de MP traz o fornecedor e ignora o marcador de fim de tabela', async () => {
    const res = await http.get('/api/compras/entradas-mp?search=200').set(auth(tokenAdmin));
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({
      dataPedido: '2016-01-20',
      fornecedor: 'METALURGICA TESTE',
      mensagens: ['COM CERTIFICADO'],
      itens: [{ materiaPrima: 'S0100300', quantidade: '87.000', preco: '4.150000' }],
    });
  });

  it('requisição junta as mensagens do PCPA34M', async () => {
    const res = await http.get('/api/compras/requisicoes').set(auth(tokenAdmin));
    expect(res.body[0]).toMatchObject({ codigo: 3, mensagens: ['URGENTE', 'LIGAR ANTES'] });
  });

  it('desenhos do cliente: busca pela amostra', async () => {
    const res = await http.get('/api/desenhos-cliente?search=070/10').set(auth(tokenAdmin));
    expect(res.body.data.map((d: { desenhoCliente: string }) => d.desenhoCliente)).toEqual(['1112.C']);
  });
});

describe('cadastro de processo (PC1070)', () => {
  let processoId: number;
  const ferramenta = { fabrica: 'F', numero: 'FT-1', matricula: 1 };
  const base = () => ({
    desenho: 'PROC-T1',
    materiasPrimas: [{ classeLetra: 'A', classeNumero: 1, itemCodigo: 1, peso: 0.0125 }],
    operacoes: [
      { descricao: 'Estampar', observacao1: 'Conferir rebarba', ferramenta, equipamentos: [11, 12] },
      { descricao: 'Embalar', equipamentos: [] },
    ],
  });
  const criar = (body: object) => http.post('/api/processos').set(auth(tokenAdmin)).send(body);

  beforeAll(async () => {
    await prisma.desenhoCliente.createMany({
      data: [{ desenhoCliente: 'PROC-T1', amostra: 'OK' }, { desenhoCliente: 'PROC-T2' }, { desenhoCliente: 'PROC-T3' }],
    });
    await prisma.produto.create({
      data: { grupoCodigo: 901, classificacaoCodigo: 91, itemCodigo: 50, descricao: 'PECA PROC', desenhoCliente: 'PROC-T1' },
    });
    await prisma.materiaPrima.create({ data: { classeLetra: 'B', classeNumero: 2, itemCodigo: 2, descricao: 'ARAME' } });
    await prisma.equipamentoGrupo.createMany({
      data: [11, 12, 13].map((c) => ({ eqptoCodigo: c, eqptoDescricao: `GRUPO ${c}` })),
    });
    await prisma.secao.createMany({
      data: [
        { codigo: 50, descricao: 'ESTAMPARIA', maquinas: [{ grupoMaq: '11' }, { grupoMaq: '12' }] },
        { codigo: 60, descricao: 'MONTAGEM', maquinas: [{ grupoMaq: '13' }] },
      ],
    });
    await prisma.ferramenta.create({
      data: { ...ferramenta, descricao: 'ESTAMPO', relacionamentos: [{ equipamentoGrupo: 11 }, { equipamentoGrupo: 13 }] },
    });
  });

  it('cria processo: seção vem dos equipamentos e a relação peça × MP é gravada', async () => {
    const res = await criar(base());
    expect(res.status).toBe(201);
    processoId = res.body.id;
    expect(res.body.qtdeOp).toBe(2);
    expect(res.body.produto?.desenhoCliente).toBe('PROC-T1');
    const [op1, op2] = res.body.operacoes;
    expect(op1.secaoCodigo).toBe(50);
    expect(op1.ferramenta).toMatchObject({ ...ferramenta, descricao: 'ESTAMPO' });
    expect(op1.equipamentos.map((e: { codigo: number }) => e.codigo)).toEqual([11, 12]);
    expect(op1.equipamentosTab).toHaveLength(15);
    expect(op2.secaoCodigo).toBeNull();
    expect(res.body.itensMp).toEqual([
      expect.objectContaining({ classeLetra: 'A', itemCodigo: 1, peso: 0.0125, descricao: 'CHAPA TESTE' }),
    ]);
    expect(await prisma.materiaPrimaPeca.count({ where: { produtoCodigo: 'PROC-T1' } })).toBe(1);
  });

  it.each([
    ['desenho não cadastrado', { desenho: 'NAO-EXISTE' }, 400, /não cadastrado/],
    ['processo já existe', { desenho: 'PROC-T1' }, 409, /Já existe/],
    ['MP inexistente', { desenho: 'PROC-T2', materiasPrimas: [{ classeLetra: 'Q', classeNumero: 9, itemCodigo: 9 }] }, 400, /MP Q0900009/],
    [
      'ferramenta inexistente',
      { desenho: 'PROC-T2', operacoes: [{ descricao: 'X', ferramenta: { ...ferramenta, matricula: 9 }, equipamentos: [11] }] },
      400,
      /ferramenta F FT-1 9 não cadastrada/,
    ],
    [
      '1º equipamento fora da ferramenta',
      { desenho: 'PROC-T2', operacoes: [{ descricao: 'X', ferramenta, equipamentos: [12] }] },
      400,
      /grupo 12 não está entre os equipamentos da ferramenta/,
    ],
    [
      'equipamentos de seções diferentes',
      { desenho: 'PROC-T2', operacoes: [{ descricao: 'X', ferramenta, equipamentos: [11, 13] }] },
      400,
      /grupo 13 não pertence à seção 50/,
    ],
    [
      'equipamento sem ferramenta',
      { desenho: 'PROC-T2', operacoes: [{ descricao: 'X', equipamentos: [11] }] },
      400,
      /informe a ferramenta/,
    ],
  ])('recusa: %s', async (_nome, override, status, msg) => {
    const res = await criar({ ...base(), ...override });
    expect(res.status).toBe(status);
    expect(String(res.body.message)).toMatch(msg);
  });

  it('altera: insere operação no meio, renumera e preserva o equipamento padrão de quem não mudou', async () => {
    const atual = await prisma.processoOperacao.findMany({ where: { processoId }, orderBy: { numeroOperacao: 'asc' } });
    await prisma.processoOperacao.update({ where: { id: atual[0].id }, data: { equipamentoEscolhido: 2 } });

    const res = await http
      .patch(`/api/processos/${processoId}`)
      .set(auth(tokenAdmin))
      .send({
        materiasPrimas: [...base().materiasPrimas, { classeLetra: 'B', classeNumero: 2, itemCodigo: 2, peso: 0.5 }],
        operacoes: [
          { id: atual[0].id, ...base().operacoes[0] },
          { descricao: 'Rebarbar', ferramenta, equipamentos: [13] },
          { id: atual[1].id, ...base().operacoes[1] },
        ],
      });
    expect(res.status).toBe(200);
    expect(res.body.qtdeOp).toBe(3);
    expect(res.body.operacoes.map((o: { numeroOperacao: number; descricao: string }) => [o.numeroOperacao, o.descricao])).toEqual([
      [1, 'Estampar'],
      [2, 'Rebarbar'],
      [3, 'Embalar'],
    ]);
    expect(res.body.operacoes[0].equipamentoEscolhido).toBe(2);
    expect(res.body.operacoes[1].secaoCodigo).toBe(60);
    expect(await prisma.materiaPrimaPeca.count({ where: { produtoCodigo: 'PROC-T1' } })).toBe(2);
  });

  it('operação migrada fora das regras pode ser mantida, mas não alterada sem corrigir', async () => {
    const legado = await prisma.processoProdutivo.create({
      data: {
        produtoCodigo: 'PROC-T3',
        operacoes: {
          create: [
            {
              numeroOperacao: 1,
              descricao: 'Legado',
              secaoCodigo: 77,
              equipamentosTab: [{ equipamentoGrupo: 99, equipamentoCodigo: 0, ferramentaFabrica: 'X', ferramentaNumero: 'SUMIU', ferramentaMatricula: null }],
            },
          ],
        },
      },
      include: { operacoes: true },
    });
    const opId = legado.operacoes[0].id;
    const igual = { id: opId, descricao: 'Legado', ferramenta: { fabrica: 'X', numero: 'SUMIU', matricula: 0 }, equipamentos: [99] };
    const ok = await http
      .patch(`/api/processos/${legado.id}`)
      .set(auth(tokenAdmin))
      .send({ materiasPrimas: [], operacoes: [igual, { descricao: 'Nova', equipamentos: [] }] });
    expect(ok.status).toBe(200);
    expect(ok.body.operacoes[0].secaoCodigo).toBe(77);

    const mudou = await http
      .patch(`/api/processos/${legado.id}`)
      .set(auth(tokenAdmin))
      .send({ materiasPrimas: [], operacoes: [{ ...igual, descricao: 'Legado alterado' }] });
    expect(mudou.status).toBe(400);
  });

  it('OP já aberta mantém o roteiro copiado quando o processo muda', async () => {
    const op = await http.post('/api/ordens-producao').set(auth(tokenAdmin)).send({ produtoCodigo: 'PROC-T1', quantidade: 5 });
    expect(op.status).toBe(201);
    const res = await http
      .patch(`/api/processos/${processoId}`)
      .set(auth(tokenAdmin))
      .send({ materiasPrimas: [], operacoes: [{ descricao: 'Única', equipamentos: [] }] });
    expect(res.status).toBe(200);
    expect(await prisma.ordemProducaoOperacao.count({ where: { ordemProducaoId: op.body.id } })).toBe(3);
  });

  it('exclui o processo inteiro; leitor não cria, altera nem exclui', async () => {
    const t = await loginLeitor();
    expect((await http.post('/api/processos').set(auth(t)).send(base())).status).toBe(403);
    expect((await http.patch(`/api/processos/${processoId}`).set(auth(t)).send(base())).status).toBe(403);
    expect((await http.delete(`/api/processos/${processoId}`).set(auth(t))).status).toBe(403);

    expect((await http.delete(`/api/processos/${processoId}`).set(auth(tokenAdmin))).status).toBe(200);
    expect(await prisma.processoOperacao.count({ where: { processoId } })).toBe(0);
    expect((await http.get(`/api/processos/${processoId}`).set(auth(tokenAdmin))).status).toBe(404);
  });
});

describe('desenho do cliente (PC1106) e amostra aprovada na OP', () => {
  const criar = (body: object, token = tokenAdmin) =>
    http.post('/api/desenhos-cliente').set(auth(token)).send(body);
  let desenhoId: number;

  beforeAll(async () => {
    await prisma.processoProdutivo.create({
      data: { produtoCodigo: 'DES-T1', operacoes: { create: [{ numeroOperacao: 1, descricao: 'Única' }] } },
    });
  });

  it('cria desenho com estoque, datas e amostra; recusa duplicado', async () => {
    const res = await criar({
      desenhoCliente: ' DES-T1 ',
      descricao: 'SUPORTE',
      unidade: 'pc',
      qtdeEstoque: -12.5,
      qtdeMinEstoque: 10,
      dataUltimaEntrada: '2026-03-17',
    });
    expect(res.status).toBe(201);
    desenhoId = res.body.id;
    expect(res.body).toMatchObject({ desenhoCliente: 'DES-T1', unidade: 'PC', qtdeEstoque: '-12.5', amostra: null });
    expect(res.body.dataUltimaEntrada).toMatch(/^2026-03-17/);
    expect(res.body.processoId).toEqual(expect.any(Number));
    expect((await criar({ desenhoCliente: 'des-t1' })).status).toBe(409);
  });

  it('sem amostra aprovada não abre OP; depois de aprovar, abre', async () => {
    const semAmostra = await http.post('/api/ordens-producao').set(auth(tokenAdmin)).send({ produtoCodigo: 'DES-T1', quantidade: 1 });
    expect(semAmostra.status).toBe(400);
    expect(semAmostra.body.message).toMatch(/Amostra não aprovada/);
    expect((await http.get('/api/ordens-producao/preparar-criacao?produtoCodigo=DES-T1').set(auth(tokenAdmin))).status).toBe(400);

    const alt = await http
      .patch(`/api/desenhos-cliente/${desenhoId}`)
      .set(auth(tokenAdmin))
      .send({ amostra: 'PPAP', dataAmostra: '2026-12-01' });
    expect(alt.status).toBe(200);
    expect(alt.body.descricao).toBe('SUPORTE');
    const op = await http.post('/api/ordens-producao').set(auth(tokenAdmin)).send({ produtoCodigo: 'DES-T1', quantidade: 1 });
    expect(op.status).toBe(201);
  });

  it('desenho sem cadastro não abre OP', async () => {
    await prisma.processoProdutivo.create({
      data: { produtoCodigo: 'DES-SEM', operacoes: { create: [{ numeroOperacao: 1 }] } },
    });
    const res = await http.post('/api/ordens-producao').set(auth(tokenAdmin)).send({ produtoCodigo: 'DES-SEM', quantidade: 1 });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/não cadastrado em Desenhos do cliente/);
  });

  it('recusa excluir desenho com processo/OP e exclui desenho sem uso; leitor não altera', async () => {
    const res = await http.delete(`/api/desenhos-cliente/${desenhoId}`).set(auth(tokenAdmin));
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/processo produtivo, 1 ordens de produção/);

    const livre = await criar({ desenhoCliente: 'DES-LIVRE' });
    expect((await http.patch(`/api/desenhos-cliente/${livre.body.id}`).set(auth(await loginLeitor())).send({ amostra: 'X' })).status).toBe(403);
    expect((await http.delete(`/api/desenhos-cliente/${livre.body.id}`).set(auth(tokenAdmin))).status).toBe(200);
  });
});

describe('ferramentas (PC1129 / PC1130)', () => {
  let id: number;
  const criar = (body: object) => http.post('/api/ferramentas').set(auth(tokenAdmin)).send(body);

  it('cria ferramenta com MPs e equipamentos cadastrados; recusa chave repetida', async () => {
    const res = await criar({
      fabrica: 'd',
      numero: ' DISP-9 ',
      matricula: 3,
      cavidade: 2,
      descricao: 'DISPOSITIVO',
      limiteAfiacao: 50000,
      materiasPrimas: [{ classeLetra: 'b', classeNumero: 2, itemCodigo: 2 }],
      equipamentos: [11, 12],
    });
    expect(res.status).toBe(201);
    id = res.body.id;
    expect(res.body).toMatchObject({ fabrica: 'D', numero: 'DISP-9', matricula: 3, cavidade: 2, gruposEquipamento: [11, 12] });
    expect(res.body.materiasPrimas).toEqual([expect.objectContaining({ codigo: 'B0200002', descricao: 'ARAME' })]);
    expect(res.body.equipamentos[0]).toEqual({ codigo: 11, descricao: 'GRUPO 11' });
    expect((await criar({ fabrica: 'D', numero: 'DISP-9', matricula: 3 })).status).toBe(409);
  });

  it.each([
    ['MP inexistente', { materiasPrimas: [{ classeLetra: 'Q', classeNumero: 9, itemCodigo: 9 }] }, /MP Q0900009 não cadastrada/],
    ['MP repetida', { materiasPrimas: [{ classeLetra: 'B', classeNumero: 2, itemCodigo: 2 }, { classeLetra: 'B', classeNumero: 2, itemCodigo: 2 }] }, /repetida/],
    ['grupo inexistente', { equipamentos: [11, 77] }, /grupo de equipamento 77 não cadastrado/i],
    ['grupo repetido', { equipamentos: [11, 11] }, /repetido/],
  ])('recusa: %s', async (_n, body, msg) => {
    const res = await http.patch(`/api/ferramentas/${id}`).set(auth(tokenAdmin)).send(body);
    expect(res.status).toBe(400);
    expect(String(res.body.message)).toMatch(msg);
  });

  it('altera dados e equipamentos; a lista filtra por fábrica', async () => {
    const res = await http
      .patch(`/api/ferramentas/${id}`)
      .set(auth(tokenAdmin))
      .send({ descricao: 'DISPOSITIVO NOVO', equipamentos: [13], materiasPrimas: [] });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ descricao: 'DISPOSITIVO NOVO', gruposEquipamento: [13], materiasPrimas: [], limiteAfiacao: 50000 });

    const lista = await http.get('/api/ferramentas?fabrica=D').set(auth(tokenAdmin));
    expect(lista.status).toBe(200);
    expect(lista.body.data.map((f: { numero: string }) => f.numero)).toEqual(['DISP-9']);
    expect(lista.body.fabricas).toEqual(expect.arrayContaining([{ fabrica: 'D', total: 1 }, { fabrica: 'F', total: 1 }]));
  });

  it('recusa excluir ferramenta usada em processo; exclui a sem uso; leitor não cria', async () => {
    await prisma.processoProdutivo.create({
      data: {
        produtoCodigo: 'FER-T1',
        operacoes: {
          create: [{ numeroOperacao: 1, equipamentosTab: [{ equipamentoGrupo: 13, ferramentaFabrica: 'D', ferramentaNumero: 'DISP-9', ferramentaMatricula: 3 }] }],
        },
      },
    });
    const usada = await http.delete(`/api/ferramentas/${id}`).set(auth(tokenAdmin));
    expect(usada.status).toBe(400);
    expect(usada.body.message).toMatch(/1 processos/);
    const det = await http.get(`/api/ferramentas/${id}`).set(auth(tokenAdmin));
    expect(det.body.processos).toEqual([expect.objectContaining({ produtoCodigo: 'FER-T1', numeroOperacao: 1 })]);

    const livre = await criar({ fabrica: 'S', numero: 'LIVRE', matricula: 0 });
    expect((await http.delete(`/api/ferramentas/${livre.body.id}`).set(auth(tokenAdmin))).status).toBe(200);

    expect((await http.post('/api/ferramentas').set(auth(await loginLeitor())).send({ fabrica: 'S', numero: 'X', matricula: 0 })).status).toBe(403);
  });
});

describe('peças × MP (PC1103)', () => {
  it('inclui, consulta (pelo desenho e pela MP) e exclui vínculo; recusa MP inexistente', async () => {
    const desenho = await prisma.desenhoCliente.create({ data: { desenhoCliente: 'PECA-T1', amostra: 'OK' } });
    const url = `/api/desenhos-cliente/${desenho.id}/materias-primas`;
    const inc = await http.post(url).set(auth(tokenAdmin)).send({ classeLetra: 'b', classeNumero: 2, itemCodigo: 2 });
    expect(inc.status).toBe(201);
    expect(inc.body).toEqual([expect.objectContaining({ codigo: 'B0200002', descricao: 'ARAME' })]);
    // repetir não duplica
    expect((await http.post(url).set(auth(tokenAdmin)).send({ classeLetra: 'B', classeNumero: 2, itemCodigo: 2 })).body).toHaveLength(1);

    const ruim = await http.post(url).set(auth(tokenAdmin)).send({ classeLetra: 'Q', classeNumero: 9, itemCodigo: 9 });
    expect(ruim.status).toBe(400);

    const mp = await prisma.materiaPrima.findFirstOrThrow({ where: { classeLetra: 'B', itemCodigo: 2 } });
    const reverso = await http.get(`/api/materia-prima/${mp.id}/pecas`).set(auth(tokenAdmin));
    expect(reverso.body).toEqual(expect.arrayContaining([{ desenho: 'PECA-T1', desenhoId: desenho.id, descricao: null }]));

    expect((await http.post(url).set(auth(await loginLeitor())).send({ classeLetra: 'A', classeNumero: 1, itemCodigo: 1 })).status).toBe(403);

    const del = await http.delete(`${url}/${inc.body[0].id}`).set(auth(tokenAdmin));
    expect(del.status).toBe(200);
    expect(del.body).toEqual([]);
    expect((await http.delete(`${url}/${inc.body[0].id}`).set(auth(tokenAdmin))).status).toBe(404);
  });
});

describe('equipamentos, grupos e seções (PC1064 / PC1065 / PC1069)', () => {
  it('grupo: cria, recusa repetido, altera descrição; recusa excluir em uso', async () => {
    const criar = await http.post('/api/equipamentos/grupos').set(auth(tokenAdmin)).send({ codigo: 21, descricao: ' PRENSAS ' });
    expect(criar.status).toBe(201);
    expect(criar.body).toEqual({ eqptoCodigo: 21, eqptoDescricao: 'PRENSAS' });
    expect((await http.post('/api/equipamentos/grupos').set(auth(tokenAdmin)).send({ codigo: 21 })).status).toBe(409);
    const alt = await http.patch('/api/equipamentos/grupos/21').set(auth(tokenAdmin)).send({ descricao: 'PRENSAS EXC.' });
    expect(alt.body.eqptoDescricao).toBe('PRENSAS EXC.');
    // grupo 11 é usado por seção, ferramenta e processo nos testes anteriores
    const emUso = await http.delete('/api/equipamentos/grupos/11').set(auth(tokenAdmin));
    expect(emUso.status).toBe(400);
    expect(emUso.body.message).toMatch(/seção/);
    expect((await http.delete('/api/equipamentos/grupos/77').set(auth(tokenAdmin))).status).toBe(404);
  });

  it('equipamento: exige grupo, calcula custo/min e /s, grava horário no formato do legado', async () => {
    const semGrupo = await http.post('/api/equipamentos').set(auth(tokenAdmin)).send({ grupoCodigo: 88, codigo: 1 });
    expect(semGrupo.status).toBe(400);
    const res = await http
      .post('/api/equipamentos')
      .set(auth(tokenAdmin))
      .send({
        grupoCodigo: 21,
        codigo: 5,
        descricao: 'PRENSA 60T',
        ano: 98,
        quantidade: 1,
        custoHora: 120,
        horarioTrabalho: [
          { dia: 1, entrada: '07:00', saida: '11:30', entrada1: '12:30', saida1: '17:00' },
          { dia: 6 },
        ],
      });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ custoHora: '120', custoM: '2', custoS: '0.03' });
    expect(res.body.horarioTrabalho).toEqual([
      { ocorrencia: 1, hrEnt: '7', hrSai: '11', mnSai: '30', hrEnt1: '12', mnEnt1: '30', hrSai1: '17' },
    ]);
    expect((await http.post('/api/equipamentos').set(auth(tokenAdmin)).send({ grupoCodigo: 21, codigo: 5 })).status).toBe(409);
    const ruim = await http.patch(`/api/equipamentos/${res.body.id}`).set(auth(tokenAdmin)).send({ horarioTrabalho: [{ dia: 1, entrada: '25:00' }] });
    expect(ruim.status).toBe(400);

    const alt = await http.patch(`/api/equipamentos/${res.body.id}`).set(auth(tokenAdmin)).send({ marca: 'SCHULER', custoHora: null });
    expect(alt.body).toMatchObject({ marca: 'SCHULER', descricao: 'PRENSA 60T', custoHora: null, custoM: null, custoS: null });
    expect(alt.body.horarioTrabalho).toHaveLength(1);

    // grupo com equipamento não pode ser excluído
    expect((await http.delete('/api/equipamentos/grupos/21').set(auth(tokenAdmin))).body.message).toMatch(/1 equipamento/);
    expect((await http.post('/api/equipamentos').set(auth(await loginLeitor())).send({ grupoCodigo: 21, codigo: 6 })).status).toBe(403);
    expect((await http.delete(`/api/equipamentos/${res.body.id}`).set(auth(tokenAdmin))).status).toBe(200);
    expect((await http.delete('/api/equipamentos/grupos/21').set(auth(tokenAdmin))).status).toBe(200);
  });

  it('seção: valida grupos das máquinas, não muda código, recusa excluir seção com processo', async () => {
    const ruim = await http.post('/api/secoes').set(auth(tokenAdmin)).send({ codigo: 70, maquinas: [{ grupo: 66, quantidade: 1 }] });
    expect(ruim.status).toBe(400);
    expect(ruim.body.message).toMatch(/66 não cadastrado/);
    const res = await http
      .post('/api/secoes')
      .set(auth(tokenAdmin))
      .send({ codigo: 70, descricao: 'SOLDA', maquinas: [{ grupo: 12, quantidade: 2 }, { grupo: 13, quantidade: 1 }] });
    expect(res.status).toBe(201);
    expect(res.body.maquinas).toEqual([
      { ocorrencia: 1, grupoMaq: '12', qtdeMaq: '2' },
      { ocorrencia: 2, grupoMaq: '13', qtdeMaq: '1' },
    ]);
    expect((await http.post('/api/secoes').set(auth(tokenAdmin)).send({ codigo: 70 })).status).toBe(409);
    // codigo é ignorado no PATCH (whitelist): os processos guardam a seção pelo código
    const alt2 = await http.patch(`/api/secoes/${res.body.id}`).set(auth(tokenAdmin)).send({ codigo: 71, responsavel1: 'JOAO', maquinas: [] });
    expect(alt2.body).toMatchObject({ codigo: 70, responsavel1: 'JOAO', maquinas: null, descricao: 'SOLDA' });
    expect((await http.delete(`/api/secoes/${res.body.id}`).set(auth(tokenAdmin))).status).toBe(200);

    const estamparia = await prisma.secao.findUniqueOrThrow({ where: { codigo: 50 } });
    await prisma.processoProdutivo.create({
      data: { produtoCodigo: 'SEC-T1', operacoes: { create: [{ numeroOperacao: 1, secaoCodigo: 50 }] } },
    });
    const emUso = await http.delete(`/api/secoes/${estamparia.id}`).set(auth(tokenAdmin));
    expect(emUso.status).toBe(400);
    expect(emUso.body.message).toMatch(/processo/);
  });
});

describe('alerta de estoque de MP (PC1028 MOSTRA-PROCESSO)', () => {
  it('preparar-criacao e baixas-mp trazem as MPs do processo (70I + 70C) com peso e estoque', async () => {
    await prisma.desenhoCliente.create({ data: { desenhoCliente: 'ALERTA-T1', amostra: 'OK' } });
    await prisma.materiaPrima.create({ data: { classeLetra: 'C', classeNumero: 3, itemCodigo: 3, descricao: 'BOBINA', unidade: 'KG', quantidade: 12.5 } });
    await prisma.processoProdutivo.create({
      data: {
        produtoCodigo: 'ALERTA-T1',
        materiasPrimas: [{ classeLetra: 'A', classeNumero: 1, itemCodigo: 1, peso: 0.25 }],
        materiasPrimasComplemento: [
          { classeLetra: 'C', classeNumero: 3, itemCodigo: 3, peso: '00050000000' }, // texto cru: 0,5
          { classeLetra: 'Z', classeNumero: 9, itemCodigo: 9 }, // não cadastrada, sem peso
        ],
        operacoes: { create: [{ numeroOperacao: 1 }] },
      },
    });
    const prep = await http.get('/api/ordens-producao/preparar-criacao?produtoCodigo=ALERTA-T1').set(auth(tokenAdmin));
    expect(prep.status).toBe(200);
    expect(prep.body.estoqueMp).toEqual([
      expect.objectContaining({ codigo: 'A0100001', descricao: 'CHAPA TESTE', peso: 0.25, estoque: expect.any(Number) }),
      expect.objectContaining({ codigo: 'C0300003', unidade: 'KG', peso: 0.5, estoque: 12.5 }),
      expect.objectContaining({ codigo: 'Z0900009', materiaPrimaId: null, peso: null, estoque: null }),
    ]);

    const op = await http.post('/api/ordens-producao').set(auth(tokenAdmin)).send({ produtoCodigo: 'ALERTA-T1', quantidade: 40 });
    expect(op.status).toBe(201);
    const mp = await http.get(`/api/ordens-producao/${op.body.id}/baixas-mp`).set(auth(tokenAdmin));
    expect(mp.body.estoqueMp.map((m: { codigo: string }) => m.codigo)).toEqual(['A0100001', 'C0300003', 'Z0900009']);
  });
});

describe('programação: alterar e excluir (PC1066 MENU-ALTERA)', () => {
  it('altera data/plano/qtde/pedido; após entrega a qtde não fica abaixo do entregue e o pedido não muda; exclui sem entrega', async () => {
    const criar = (body: object) => http.post('/api/programacao').set(auth(tokenAdmin)).send(body);
    const a = await criar({ dataProgramacao: '2027-01-10', desenhoCliente: 'PRG-T1', quantidade: 100, pedidoRef: 'PED-1' });
    expect(a.status).toBe(201);
    const id = a.body.id;

    const alt = await http
      .patch(`/api/programacao/${id}`)
      .set(auth(tokenAdmin))
      .send({ dataProgramacao: '2027-01-15', plano: 'A', quantidade: 120, pedidoRef: 'PED-2', pedidoRef2: '' });
    expect(alt.status).toBe(200);
    expect(alt.body).toMatchObject({ plano: 'A', quantidade: 120, qtdeAProduzir: 120, pedidoRef: 'PED-2', pedidoRef2: null });
    expect(alt.body.dataProgramacao.slice(0, 10)).toBe('2027-01-15');

    // chave repetida (mesma data/produto/plano/flag)
    const b = await criar({ dataProgramacao: '2027-01-20', desenhoCliente: 'PRG-T1', quantidade: 5, plano: 'A' });
    const dup = await http.patch(`/api/programacao/${b.body.id}`).set(auth(tokenAdmin)).send({ dataProgramacao: '2027-01-15' });
    expect(dup.status).toBe(400);
    expect(dup.body.message).toMatch(/Já existe programação/);

    await http.post(`/api/programacao/${id}/entrega`).set(auth(tokenAdmin)).send({ quantidade: 50 });
    const abaixo = await http.patch(`/api/programacao/${id}`).set(auth(tokenAdmin)).send({ quantidade: 40 });
    expect(abaixo.status).toBe(400);
    expect(abaixo.body.message).toMatch(/entregue \(50\) é maior/);
    const ok = await http.patch(`/api/programacao/${id}`).set(auth(tokenAdmin)).send({ quantidade: 80, pedidoRef: 'PED-2' });
    expect(ok.body).toMatchObject({ quantidade: 80, qtdeEntregue: 50, qtdeAProduzir: 30 });
    const ped = await http.patch(`/api/programacao/${id}`).set(auth(tokenAdmin)).send({ pedidoRef: 'PED-3' });
    expect(ped.status).toBe(400);

    expect((await http.delete(`/api/programacao/${id}`).set(auth(tokenAdmin))).status).toBe(400);
    expect((await http.patch(`/api/programacao/${b.body.id}`).set(auth(await loginLeitor())).send({ quantidade: 1 })).status).toBe(403);
    expect((await http.delete(`/api/programacao/${b.body.id}`).set(auth(tokenAdmin))).status).toBe(200);
  });
});

describe('zeramento de estoque dos desenhos (PC1055)', () => {
  it('prévia lista os afetados; exige confirmação "ZERAR" e permissão própria; zera estoque e datas', async () => {
    await prisma.desenhoCliente.createMany({
      data: [
        { desenhoCliente: 'ZERA-T1', qtdeEstoque: 15.5, dataUltimaEntrada: new Date('2026-03-01') },
        { desenhoCliente: 'ZERA-T2', qtdeEstoque: -2, dataUltimaSaida: new Date('2026-03-02') },
      ],
    });
    const previa = await http.get('/api/desenhos-cliente/zerar-estoque').set(auth(tokenAdmin));
    expect(previa.status).toBe(200);
    const codigos = previa.body.itens.map((i: { desenhoCliente: string }) => i.desenhoCliente);
    expect(codigos).toEqual(expect.arrayContaining(['ZERA-T1', 'ZERA-T2']));
    expect(previa.body.afetados).toBe(codigos.length);

    expect((await http.post('/api/desenhos-cliente/zerar-estoque').set(auth(tokenAdmin)).send({ confirmacao: 'sim' })).status).toBe(400);
    expect((await http.post('/api/desenhos-cliente/zerar-estoque').set(auth(await loginLeitor())).send({ confirmacao: 'ZERAR' })).status).toBe(403);

    const zera = await http.post('/api/desenhos-cliente/zerar-estoque').set(auth(tokenAdmin)).send({ confirmacao: 'ZERAR' });
    expect(zera.status).toBe(201);
    expect(zera.body.alterados).toBe(codigos.length);
    const t1 = await prisma.desenhoCliente.findUniqueOrThrow({ where: { desenhoCliente: 'ZERA-T1' } });
    expect(Number(t1.qtdeEstoque)).toBe(0);
    expect(t1.dataUltimaEntrada).toBeNull();
    expect((await http.get('/api/desenhos-cliente/zerar-estoque').set(auth(tokenAdmin))).body.afetados).toBe(0);
  });
});

describe('status de ferramentas (PC1131)', () => {
  it('inclui com nº de ordem do contador geral, valida OP/peças/status, altera e atualiza o status atual; relatório por período', async () => {
    const fer = await prisma.ferramenta.create({ data: { fabrica: 'F', numero: 'STAT-1', matricula: 2, descricao: 'ESTAMPO STATUS' } });
    // contador do legado (registro de controle) e um lançamento antigo de outra ferramenta
    await prisma.statusFerramenta.createMany({
      data: [{ pecas: 9 }, { fabr: 'F', num: 'OUTRA', matr: 1, seq: 6, status: 'PP', ano: 1998, mes: 10, dia: 30 }],
    });
    const op = await prisma.ordemProducao.create({ data: { codigo: 88001, produtoCodigo: 'TESTE-001', quantidade: 10 } });
    const url = `/api/ferramentas/${fer.id}/status`;
    const base = { status: 'M', data: '2026-12-20', hora: '08:30' };

    expect((await http.post(url).set(auth(tokenAdmin)).send({ ...base, status: 'X' })).status).toBe(400);
    expect((await http.post(url).set(auth(tokenAdmin)).send({ ...base, data: '2026-02-30' })).status).toBe(400);
    expect((await http.post(url).set(auth(tokenAdmin)).send({ ...base, pecas: 10 })).body.message).toMatch(/Informe a OP/);
    expect((await http.post(url).set(auth(tokenAdmin)).send({ ...base, op: 99999 })).body.message).toMatch(/OP 99999/);

    const inc = await http.post(url).set(auth(tokenAdmin)).send({ ...base, observacao: 'AFIAR', op: 88001, pecas: 500 });
    expect(inc.status).toBe(201);
    expect(inc.body.atual).toEqual({ status: 'M', statusRotulo: 'Manutenção' });
    expect(inc.body.lancamentos).toEqual([
      expect.objectContaining({ ordem: 10, status: 'M', data: '2026-12-20', hora: '08:30:00', observacao: 'AFIAR', op: 88001, opId: op.id, desenho: 'TESTE-001', pecas: 500 }),
    ]);

    const seg = await http.post(url).set(auth(tokenAdmin)).send({ status: 'PP', data: '2026-12-22', hora: '10:00:15' });
    expect(seg.body.lancamentos.map((l: { ordem: number }) => l.ordem)).toEqual([11, 10]);
    expect(seg.body.atual.status).toBe('PP');

    // alterar o 1º lançamento: o status atual passa a ser o do lançamento salvo (ATUALIZA-STATUS)
    const alt = await http.patch(`${url}/${inc.body.lancamentos[0].id}`).set(auth(tokenAdmin)).send({ ...base, status: 'PM' });
    expect(alt.status).toBe(200);
    expect(alt.body.atual.status).toBe('PM');
    expect(alt.body.lancamentos[1]).toMatchObject({ status: 'PM', op: null, pecas: null });

    const periodo = await http.get(`${url}?inicio=2026-12-21&fim=2026-12-31`).set(auth(tokenAdmin));
    expect(periodo.body.lancamentos.map((l: { ordem: number }) => l.ordem)).toEqual([11]);

    const rel = await http.get('/api/ferramentas/status?fabrica=F&inicio=2026-01-01&fim=2026-12-31').set(auth(tokenAdmin));
    expect(rel.body.map((l: { ordem: number }) => l.ordem)).toEqual([10, 11]);
    expect(rel.body[0].ferramenta).toMatchObject({ numero: 'STAT-1', matricula: 2, id: fer.id, descricao: 'ESTAMPO STATUS' });

    expect((await http.post(url).set(auth(await loginLeitor())).send(base)).status).toBe(403);
  });
});

describe('lotes de MP — NRMP (PC1073 / PC1076)', () => {
  it('cadastra lote (próximo número, fornecedor e MP obrigatórios), baixa e retorno mexem no estoque e no saldo; exclusão recusa lote com movimento', async () => {
    await prisma.fornecedor.create({ data: { codigo: 501, empresa: 'ACOS TESTE' } });
    const mp = await prisma.materiaPrima.create({ data: { classeLetra: 'L', classeNumero: 1, itemCodigo: 7, descricao: 'BOBINA LOTE', unidade: 'KG', quantidade: 10 } });
    await prisma.nrmp.create({ data: { letra: 'T ', numero: 41, letra2: '' } }); // como no PCPA73I migrado
    const base = { letra: 't', fornecedorCodigo: 501, nota: 12345, dataEntrada: '2026-12-01', classeLetra: 'L', classeNumero: 1, itemCodigo: 7, quantidade: 1000, corrida: 'C-9' };

    expect((await http.get('/api/lotes-mp/proximo-numero?letra=T').set(auth(tokenAdmin))).body).toEqual({ letra: 'T', numero: 42 });
    expect((await http.post('/api/lotes-mp').set(auth(tokenAdmin)).send({ ...base, fornecedorCodigo: 999 })).body.message).toMatch(/Fornecedor 999/);
    expect((await http.post('/api/lotes-mp').set(auth(tokenAdmin)).send({ ...base, itemCodigo: 8 })).body.message).toMatch(/MP L0100008/);

    const lote = await http.post('/api/lotes-mp').set(auth(tokenAdmin)).send(base);
    expect(lote.status).toBe(201);
    expect(lote.body).toMatchObject({ codigo: 'T-000042', fornecedorNome: 'ACOS TESTE', materiaPrimaId: mp.id, quantidade: 1000, saldo: 1000 });
    expect((await http.post('/api/lotes-mp').set(auth(tokenAdmin)).send({ ...base, numero: 42 })).status).toBe(409);

    const url = `/api/lotes-mp/${lote.body.id}/movimentos`;
    // baixa maior que o estoque é aceita (estoque da MP pode ficar negativo, como no legado)
    const b = await http.post(url).set(auth(tokenAdmin)).send({ tipo: 'B', data: '2026-12-10', quantidade: 300, documento: 8801 });
    expect(b.status).toBe(201);
    const r = await http.post(url).set(auth(tokenAdmin)).send({ tipo: 'R', data: '2026-12-11', quantidade: 50 });
    expect(r.body).toMatchObject({ baixado: 300, retornado: 50, saldo: 750 });
    expect(r.body.movimentos.map((m: { indice: number; tipo: string }) => `${m.indice}${m.tipo}`)).toEqual(['1B', '2R']);
    const mpDepois = await prisma.materiaPrima.findUniqueOrThrow({ where: { id: mp.id } });
    expect(Number(mpDepois.quantidade)).toBe(-240);
    expect(mpDepois.dataUltimaSaida?.toISOString().slice(0, 10)).toBe('2026-12-10');
    expect(mpDepois.dataUltimaEntrada?.toISOString().slice(0, 10)).toBe('2026-12-11');

    const rel = await http.get('/api/lotes-mp/movimentos?tipo=B&inicio=2026-12-01&fim=2026-12-31').set(auth(tokenAdmin));
    expect(rel.body).toMatchObject({ total: 1, quantidadeTotal: 300 });
    expect(rel.body.itens[0]).toMatchObject({ lote: 'T-000042', loteId: lote.body.id, documento: 8801, materiaPrimaCodigo: 'L0100007' });

    const busca = await http.get('/api/lotes-mp?search=T-42').set(auth(tokenAdmin));
    expect(busca.body.data.map((x: { codigo: string }) => x.codigo)).toContain('T-000042');

    const alt = await http.patch(`/api/lotes-mp/${lote.body.id}`).set(auth(tokenAdmin)).send({ corrida: 'C-10', quantidade: 900 });
    expect(alt.body).toMatchObject({ corrida: 'C-10', quantidade: 900, saldo: 650 });

    expect((await http.delete(`/api/lotes-mp/${lote.body.id}`).set(auth(tokenAdmin))).status).toBe(400);
    expect((await http.post(url).set(auth(await loginLeitor())).send({ tipo: 'B', data: '2026-12-10', quantidade: 1 })).status).toBe(403);
    const vazio = await http.post('/api/lotes-mp').set(auth(tokenAdmin)).send({ ...base, letra: 'ZZ' });
    expect(vazio.body.codigo).toBe('ZZ-000001');
    expect((await http.delete(`/api/lotes-mp/${vazio.body.id}`).set(auth(tokenAdmin))).status).toBe(200);
  });
});

describe('relatórios da Etapa 3 (PC1079 / PC1056 / PC1081 / PC1146 / PC1171 / PC1105 / PC1102 / PC1085 / PC1077)', () => {
  const rel = (slug: string, q = '') => http.get(`/api/relatorios/${slug}${q}`).set(auth(tokenAdmin));
  const linha = (body: { itens: Array<Record<string, unknown>> }, campo: string, valor: unknown) =>
    body.itens.filter((i) => i[campo] === valor);

  beforeAll(async () => {
    await prisma.materiaPrima.createMany({
      data: [
        { classeLetra: 'R', classeNumero: 1, itemCodigo: 1, descricao: 'BOBINA REL', unidade: 'KG', quantidade: 100, estoqueMax: 250 },
        { classeLetra: 'R', classeNumero: 1, itemCodigo: 2, descricao: 'CHAPA REL', unidade: 'KG', quantidade: 300, estoqueMax: 250 },
      ],
    });
    await prisma.desenhoCliente.createMany({
      data: [
        { desenhoCliente: 'REL-D1', descricao: 'PECA REL 1', amostra: 'OK', qtdeEstoque: 40, qtdeMinEstoque: 100, qtdeMaxEstoque: 500 },
        { desenhoCliente: 'REL-D2', descricao: 'PECA REL 2', amostra: 'OK', qtdeEstoque: 900, qtdeMinEstoque: 100, qtdeMaxEstoque: 500 },
      ],
    });
    await prisma.processoProdutivo.create({
      data: {
        produtoCodigo: 'REL-D1',
        materiasPrimas: [
          { classeLetra: 'R', classeNumero: 1, itemCodigo: 1, peso: 0.5 },
          { classeLetra: 'R', classeNumero: 1, itemCodigo: 2 }, // sem peso
        ],
        operacoes: {
          create: [{ numeroOperacao: 1, equipamentosTab: [{ equipamentoGrupo: 2, equipamentoCodigo: 0, ferramentaFabrica: 'F', ferramentaNumero: 'REL-F1', ferramentaMatricula: 1 }] }],
        },
      },
    });
  });

  it('PC1079: MP abaixo do máximo com a quantidade a comprar', async () => {
    const r = await rel('mp-compras', '?classeLetra=R&classeNumero=1');
    expect(r.status).toBe(200);
    expect(r.body.itens).toEqual([expect.objectContaining({ codigo: 'R0100001', estoque: 100, maximo: 250, comprar: 150 })]);
    expect(r.body.totais).toEqual({ comprar: 150 });
  });

  it('PC1056 e PC1081: estoque dos desenhos (mínimo / máximo / posição)', async () => {
    const mn = await rel('desenhos-min-max', '?tipo=MN');
    expect(linha(mn.body, 'desenho', 'REL-D1')).toEqual([expect.objectContaining({ estoque: 40, limite: 100, falta: 60 })]);
    expect(linha(mn.body, 'desenho', 'REL-D2')).toEqual([]);
    const mx = await rel('desenhos-min-max', '?tipo=MX');
    expect(linha(mx.body, 'desenho', 'REL-D1')).toEqual([expect.objectContaining({ limite: 500, falta: 460 })]);
    expect((await rel('desenhos-min-max', '?tipo=XX')).status).toBe(400);
    const pos = await rel('desenhos-estoque', '?somenteComEstoque=true');
    expect(linha(pos.body, 'desenho', 'REL-D2')).toEqual([expect.objectContaining({ estoque: 900, descricao: 'PECA REL 2' })]);
  });

  it('PC1146 e PC1171: OP por desenho no período e MP necessária por OP', async () => {
    const op = await http.post('/api/ordens-producao').set(auth(tokenAdmin)).send({ produtoCodigo: 'REL-D1', quantidade: 200 });
    expect(op.status).toBe(201);
    const hoje = new Date().toISOString().slice(0, 10);
    expect((await rel('op-por-desenho')).status).toBe(400); // período obrigatório
    const porDesenho = await rel('op-por-desenho', `?dataInicio=2020-01-01&dataFim=${hoje}&desenho=REL-D1`);
    expect(porDesenho.body.itens).toEqual([expect.objectContaining({ op: op.body.codigo, desenho: 'REL-D1', descricao: 'PECA REL 1', quantidade: 200, situacao: 'Aberta' })]);

    const nec = await rel('op-necessidade-mp', `?opInicio=${op.body.codigo}&opFim=${op.body.codigo}`);
    expect(nec.body.itens).toEqual([
      expect.objectContaining({ op: op.body.codigo, desenho: 'REL-D1', quantidade: 200, mp: 'R0100001', qtdeMp: 100 }),
      expect.objectContaining({ op: op.body.codigo, mp: 'R0100002', qtdeMp: null }),
    ]);
    expect(nec.body.itens[1].desenho).toBeUndefined(); // dados da OP só na 1ª linha
    expect((await rel('op-necessidade-mp', '?opInicio=10&opFim=5000')).status).toBe(400);
  });

  it('PC1105: compras de MP pela programação (a produzir × peso − estoque), com ou sem atrasos', async () => {
    const prod = await prisma.produto.create({
      data: { grupoCodigo: 901, classificacaoCodigo: 91, itemCodigo: 77, descricao: 'PECA REL 1', desenhoCliente: 'REL-D1' },
    });
    const chave = { produtoId: prod.id, grupoCodigo: 901, classificacaoCodigo: 91, itemCodigo: 77, desenhoCliente: 'REL-D1', flag: 'P' };
    await prisma.programacaoEntrega.createMany({
      data: [
        { ...chave, dataProgramacao: new Date('2031-03-10'), quantidade: 1000, qtdeEntregue: 200, qtdeAProduzir: 800 },
        { ...chave, dataProgramacao: new Date('2031-01-10'), quantidade: 100, qtdeEntregue: 0, qtdeAProduzir: 100 },
      ],
    });
    const r = await rel('compras-mp-programacao', '?dataInicio=2031-03-01&dataFim=2031-03-31');
    expect(r.status).toBe(200);
    expect(linha(r.body, 'mp', 'R0100001')).toEqual([
      expect.objectContaining({ desenho: 'REL-D1', aProduzir: 800, pesoBruto: 0.5, estoque: 100, necessidade: 400, comprar: 300 }),
    ]);
    const atraso = await rel('compras-mp-programacao', '?dataInicio=2031-03-01&dataFim=2031-03-31&incluirAtrasos=true');
    expect(linha(atraso.body, 'mp', 'R0100001')[0]).toMatchObject({ aProduzir: 900, necessidade: 450, comprar: 350 });
  });

  it('PC1102: a ficha da ferramenta lista as peças que a usam (processo + cadastro antigo)', async () => {
    const f = await prisma.ferramenta.create({ data: { fabrica: 'F', numero: 'REL-F1', matricula: 1 } });
    await prisma.ferramentaPeca.create({ data: { frFabr: 'F', frNum: 'REL-F1', frMatr: 1, produto: 'REL-D2' } });
    const r = await http.get(`/api/ferramentas/${f.id}`).set(auth(tokenAdmin));
    expect(r.body.pecas).toEqual([
      expect.objectContaining({ desenho: 'REL-D1', descricao: 'PECA REL 1', operacoes: [1], noCadastroAntigo: false }),
      expect.objectContaining({ desenho: 'REL-D2', processoId: null, operacoes: [], noCadastroAntigo: true }),
    ]);
  });

  it('PC1085 e PC1077: lotes da MP com saldo, baixas da MP e emissão das fichas por faixa', async () => {
    await prisma.fornecedor.create({ data: { codigo: 502, empresa: 'FORN REL' } });
    const base = { letra: 'Q', fornecedorCodigo: 502, nota: 1, dataEntrada: '2026-12-01', classeLetra: 'R', classeNumero: 1, itemCodigo: 2, quantidade: 100 };
    const l1 = await http.post('/api/lotes-mp').set(auth(tokenAdmin)).send({ ...base, numero: 1 });
    const l2 = await http.post('/api/lotes-mp').set(auth(tokenAdmin)).send({ ...base, numero: 2 });
    await http.post(`/api/lotes-mp/${l2.body.id}/movimentos`).set(auth(tokenAdmin)).send({ tipo: 'B', data: '2026-12-05', quantidade: 100 });

    const todos = await http.get('/api/lotes-mp?mp=R0100002').set(auth(tokenAdmin));
    expect(todos.body.meta.total).toBe(2);
    const abertos = await http.get('/api/lotes-mp?mp=R0100002&comSaldo=true').set(auth(tokenAdmin));
    expect(abertos.body.data.map((x: { id: number }) => x.id)).toEqual([l1.body.id]);
    expect(abertos.body.saldoTotal).toBe(100);
    expect((await http.get('/api/lotes-mp?mp=XYZ').set(auth(tokenAdmin))).status).toBe(400);

    const baixas = await http.get('/api/lotes-mp/movimentos?mp=R0100002&tipo=B').set(auth(tokenAdmin));
    expect(baixas.body.itens).toEqual([expect.objectContaining({ lote: 'Q-000002', loteId: l2.body.id, quantidade: 100 })]);

    const fichas = await http.get('/api/lotes-mp/emissao?de=Q-1&ate=Q-000002').set(auth(tokenAdmin));
    expect(fichas.body.map((x: { codigo: string }) => x.codigo)).toEqual(['Q-000001', 'Q-000002']);
    expect(fichas.body[0]).toMatchObject({ fornecedorNome: 'FORN REL', materiaPrimaDescricao: 'CHAPA REL' });
    expect((await http.get('/api/lotes-mp/emissao?de=Q-1&ate=S-2').set(auth(tokenAdmin))).status).toBe(400);
  });

  it('cada relatório tem permissão própria', async () => {
    expect((await http.get('/api/relatorios/mp-compras').set(auth(await loginLeitor()))).status).toBe(403);
  });
});

describe('relatórios do histórico de compras e estoque (PC1039 / PC1121 / PC1134 / PC1123 / PC1037 / PC1088 / PC1083 / PC1084)', () => {
  const rel = (slug: string, q = '') => http.get(`/api/relatorios/${slug}${q}`).set(auth(tokenAdmin));
  const item = (l: string, n: number, i: number, q: number, preco?: number) => ({
    pdGrupoL: l, pdGrupoN: String(n), pdItem: String(i), pdQuantid: q.toFixed(3), pdStatus: 'A', ...(preco != null ? { pdPreco: preco.toFixed(6) } : {}),
  });
  const fim = { pdGrupoL: '9', pdGrupoN: '99', pdItem: '99999' };

  beforeAll(async () => {
    await prisma.fornecedor.create({ data: { codigo: 503, empresa: 'FORNECEDOR HIST LTDA', sufixo: 'HIST' } });
    await prisma.materiaPrima.create({ data: { classeLetra: 'H', classeNumero: 1, itemCodigo: 1, descricao: 'CHAPA HIST', unidade: 'KG', espessura: 1.5 } });
    await prisma.entradaMpPedido.createMany({
      data: [
        { codPedido: 901, codFor: 503, anoPedido: 2015, mesPedido: 3, diaPedido: 10, dataEntrega: '05 DIAS', tabComplemetar: [item('H', 1, 1, 100, 2.5), fim] },
        { codPedido: 902, codFor: 503, anoPedido: 2016, mesPedido: 1, diaPedido: 5, tabComplemetar: [item('H', 1, 1, 40, 3), fim] },
      ],
    });
    await prisma.requisicaoCompra.createMany({
      data: [
        { codPedido: 801, nome: 'COMPRADOR', anoPedido: 2010, mesPedido: 2, diaPedido: 1, tabComplemetar: [item('H', 1, 1, 25)] },
        { codPedido: 802, cancela: 'CAN', anoPedido: 2010, mesPedido: 3, diaPedido: 1, tabComplemetar: [item('H', 1, 1, 5)] },
      ],
    });
    await prisma.entradaEstoque.create({ data: { anoMovimento: 1998, mesMovimento: 5, diaMovimento: 13, codigo: 'REL-D2', quantidade: 70, qtdeEmEstoque: 970 } });
    await prisma.saidaEstoque.create({ data: { anoMovimento: 1998, mesMovimento: 12, diaMovimento: 9, produto: 'REL-D2', quantidade: 20, qtdeEmEstoque: 950 } });
  });

  it('PC1039 e PC1121: entradas e mapa de compras pelos pedidos de entrada (PCPA53I), com aviso de histórico', async () => {
    const e = await rel('entradas-mp', '?dataInicio=2015-01-01&dataFim=2015-12-31&mp=H0100001');
    expect(e.body.itens).toEqual([expect.objectContaining({ pedido: 901, fornecedor: 'HIST', mp: 'H0100001', quantidade: 100, preco: 2.5, valor: 250 })]);
    expect(e.body.totais).toEqual({ valor: 250 });
    expect(e.body.aviso).toMatch(/PCPA53I.*último registro em \d{2}\/\d{2}\/20\d{2}/);
    const m = await rel('mapa-compras', '?mp=H0100001');
    expect(m.body.itens.map((x: { pedido: number }) => x.pedido)).toEqual([901, 902]);
    expect(m.body.itens[0]).toMatchObject({ entrega: '05 DIAS', situacao: 'Aberto' });
  });

  it('PC1134: última compra da MP primeiro', async () => {
    const r = await rel('mp-ultima-compra', '?mp=H0100001');
    expect(r.body.itens).toEqual([
      expect.objectContaining({ ultima: 'última', pedido: 902, preco: 3 }),
      expect.objectContaining({ ultima: null, pedido: 901 }),
    ]);
    expect((await rel('mp-ultima-compra')).status).toBe(400);
  });

  it('PC1123 e PC1037: posição das requisições de compra (cancelada marcada) e cotação (pula cancelada)', async () => {
    const pos = await rel('posicao-compras', '?mp=H0100001');
    expect(pos.body.itens).toEqual([
      expect.objectContaining({ requisicao: 801, requisitante: 'COMPRADOR', quantidade: 25, situacao: 'Aberto' }),
      expect.objectContaining({ requisicao: 802, situacao: 'Cancelada' }),
    ]);
    const cot = await rel('cotacao-compra');
    expect(cot.body.itens.map((x: { requisicao: number }) => x.requisicao)).toEqual([801]);
    expect(cot.body.itens[0]).toMatchObject({ mp: 'H0100001', unidade: 'KG', espessura: 1.5, quantidade: 25 });
    expect((await rel('cotacao-compra', '?requisicao=802')).body.itens).toEqual([]);
  });

  it('PC1088, PC1083 e PC1084: requisição de estoque e entradas/saídas de estoque (histórico)', async () => {
    const req = await rel('requisicao-estoque');
    expect(req.status).toBe(200);
    expect(req.body.itens).toEqual([]);
    const ent = await rel('entradas-estoque', '?dataInicio=1998-01-01&dataFim=1998-12-31');
    expect(ent.body.itens).toEqual([expect.objectContaining({ desenho: 'REL-D2', descricao: 'PECA REL 2', quantidade: 70, saldo: 970 })]);
    const sai = await rel('saidas-estoque');
    expect(sai.body.itens).toEqual([expect.objectContaining({ desenho: 'REL-D2', quantidade: 20, saldo: 950 })]);
    expect(sai.body.aviso).toMatch(/PCPA80I.*09\/12\/1998/);
    expect((await http.get('/api/relatorios/saidas-estoque').set(auth(await loginLeitor()))).status).toBe(403);
  });
});

describe('requisição de material na emissão da OP (PC1041)', () => {
  it('numera uma requisição por MP do processo (qtde = OP × peso), reemissão mantém os números e a OP seguinte continua a sequência', async () => {
    const criar = () => http.post('/api/ordens-producao').set(auth(tokenAdmin)).send({ produtoCodigo: 'REL-D1', quantidade: 300 });
    const op1 = await criar();
    const op2 = await criar();
    const emitir = async (id: number) => (await http.get(`/api/ordens-producao/${id}/emissao`).set(auth(tokenAdmin))).body.requisicoes;

    const r1 = await emitir(op1.body.id);
    expect(r1).toEqual([
      expect.objectContaining({ itemOrdem: 1, codigo: 'R0100001', quantidade: 150 }),
      expect.objectContaining({ itemOrdem: 2, codigo: 'R0100002', quantidade: null }), // MP sem peso no processo
    ]);
    const numero = (x: { numeroFormatado: string }) => Number(x.numeroFormatado.split('/')[0]);
    expect(numero(r1[1])).toBe(numero(r1[0]) + 1);
    expect(r1[0].numeroFormatado).toMatch(/^\d{5}\/\d{2}$/);

    expect((await emitir(op1.body.id)).map((x: { numeroFormatado: string }) => x.numeroFormatado)).toEqual(
      r1.map((x: { numeroFormatado: string }) => x.numeroFormatado),
    );
    const r2 = await emitir(op2.body.id);
    expect(numero(r2[0])).toBe(numero(r1[1]) + 1);
    expect(await prisma.requisicaoMaterial.count({ where: { ordemProducaoId: op1.body.id } })).toBe(2);
  });
});
