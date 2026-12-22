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
