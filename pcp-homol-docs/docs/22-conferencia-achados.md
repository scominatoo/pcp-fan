# 22 — Conferência legado × novo: achados e correções (22/12/2026)

Motivo: o cliente relatou informações faltando (ex.: matéria-prima sem códigos/descrições).
Números linha a linha: [21-conferencia-migracao.md](21-conferencia-migracao.md) (gerado por `npm run conferir` em `pcp-homol-migracao`).

## Causas encontradas

| # | Causa | Efeito para o cliente |
|---|-------|-----------------------|
| 1 | A migração da MP só gravava descrição, unidade, qualidade e dureza | Espessura, largura, comprimento, estoque, tolerâncias, rolo etc. **vazios** em 100% das MPs |
| 2 | Vários campos do legado não tinham coluna no banco | Datas de entrada/saída, fornecedores, peças, IPI, tolerâncias e rolo não existiam no sistema novo |
| 3 | A API/tela não exibia nem o que já tinha sido migrado | Descrições complementares, preço de compra, desenho do cliente e embalagens invisíveis |
| 4 | Busca da MP não procurava por código ("P4500160" trazia todas as MPs "P") | Parecia que o código "não existia" |
| 5 | Arquivos lidos como Latin-1, mas o DOS grava **CP850** | ~1.900 textos com acento corrompido só nos cadastros ("Peça nº" → "Pe?a n§"), inclusive em chaves |
| 6 | Leitura por "passo fixo" ignora o cabeçalho Micro Focus | Importou registros **excluídos** (ex.: 33 classificações e 4 grupos apagados no legado) e **perdeu o alinhamento** em arquivos com registros de sistema intercalados |
| 7 | Campos `S9...` com sinal embutido (overpunch) | Estoques negativos do legado (ex.: −2.004,00) seriam lidos errado |

## O que foi corrigido (banco local de homologação)

- `micro-focus.ts`: leitura estrutural (tipo/tamanho de cada registro); `lerRegistrosIndexados` agora só devolve registros **ativos** — vale para todos os scripts.
- `parse-dat.ts` e `migrar-pacote-d.ts`: decodificação CP850.
- `decimalCobol()`: casas implícitas + sinal embutido.
- Schema `MateriaPrima`: +18 colunas (migration `20261222135453_mp_campos_legado`, só `ADD COLUMN`).
- Migração de MP (PCPA22I/22II) grava todos os campos; produtos (PCPA18I) passam a gravar preço de custo/venda, peso, estoques.
- `corrigir-chaves-acento.ts`: renomeou 71 códigos com "ç" corrompido (desenhos, ferramentas, OPs, operações, MP×peça).
- API de MP: serializer completo, DTO com os novos campos, busca por código (`P4500160`, `P45`, `p-45-160`).
- Tela de MP: listagem com dimensões e estoque; formulário com seções e bloco "dados do legado".

Resultado nos cadastros: **0 códigos faltando**, MP com **0 de 25** campos não migrados (antes 21), **0** textos com acento corrompido.

## 2ª rodada — decisões do cliente e correções

Decisões: corrigir NRMP e pedidos; apagar o lixo de processos; **todas as informações do PCP antigo no novo**
(banco agora, telas depois); pedidos sobrescritos e peças de OPs apagadas guardados **como histórico**.
O cliente não usa mais o sistema antigo, então a cópia de `FANANDRI` é a definitiva.

| # | Achado | Correção |
|---|--------|----------|
| 8 | Arquivos Micro Focus guardam **cópias antigas** de registros que o `.IDX` já não referencia (PCPA41I: 24.046 ativos + 61.536 cópias) | `micro-focus.ts` valida cada registro contra o `.IDX`; só o registro referenciado é "ativo" |
| 9 | Pedidos de compra: o legado **reaproveitava o número do pedido** e sobrescrevia o antigo | Migração fica com o pedido vigente (24.034, de 2003 a 28/08/2025); os 61.536 antigos ficam no histórico (`LegadoRegistro`, `SOBRESCRITO`). O buraco 2008–2013 é de pedidos sobrescritos |
| 10 | NRMP: só a primeira versão de cada chave era gravada | Fica a última versão: 4.276 (antes 3.054) |
| 11 | 55 processos reais rejeitados por código fora do padrão (`CLIP 001`, `1/26386/21`) | Regra relaxada: 1.853/1.853 processos, 12.527 operações |
| 12 | 666 `ProcessoProdutivo` lixo (código binário, sem produto, sem OP) | Apagados (`limpar-processos-lixo.ts`, lista em `conferencia/processos-lixo-removidos.csv`) |
| 13 | Campos de cadastro sem coluna (cliente, desenho, equipamento, seção, produto, saldo, pedido) | +63 colunas (migration `…_cadastros_campos_legado`, só `ADD COLUMN`), preenchidas por `completar-cadastros-legado.ts` |
| 14 | 49 arquivos com dados sem migração (requisições, fornecedores, entradas de MP, almoxarifado de ferramentas… e o módulo financeiro/fiscal: duplicatas, cobrança Itaú/Bradesco até 2015) | Uma tabela tipada por arquivo, gerada do FD COBOL (`gerar-modelos-legado.ts`, migrations `…_legado_arquivo_completo` e `…_legado_financeiro_fiscal`) |
| 15 | Complementos/baixas de OPs que não existem mais no PCPA28I (28II 7.817, 28E 300, 132I 50.604, 71I 2) | Guardados no histórico (`LegadoRegistro`, `ORFAO`) |
| 16 | FD do PCPA18I repete nomes (data de saída usa os nomes da de entrada) | O JSON do histórico aninha os dois grupos; sem isso a data de saída sumia |

### Histórico completo (`LegadoRegistro`)

Todos os registros de **todos os 77 arquivos** do PCP com dados, decodificados pelo FD COBOL, em JSON
(`arquivo`, `chave`, `situacao` = `ATIVO` | `SOBRESCRITO` | `ORFAO`, `dados`). Serve de garantia: mesmo campo
sem coluna própria está lá. Registros que o usuário **excluiu** no sistema antigo não entram.

### Prova de completude (docs/21, seções 4–6)

- Seção 4: contagem por arquivo `.DAT` × `LegadoRegistro`: **77 de 77 iguais**.
- Seção 5: 49 tabelas novas, linhas e preenchimento **campo a campo** iguais ao legado.
- Seção 6: todo `.DAT` citado nos programas `PC1*.COB`: 77 carregados; os outros estão vazios (só cabeçalho ou só registros excluídos), são temporários do sistema ou não existem na cópia. **0 com dados sem carga.**

### Diferenças que sobram (lixo do legado, conferidas uma a uma)

- PCPA18I `CI-DT-ULT-PRECO`: 2 datas inválidas (`19200000`, `00000002`). PCPA22I `MP-PESO-BRUTO`: 1 valor inválido (`3w00000`). Os valores originais estão no histórico.
- PCPA22II `I/99/9`: complemento de uma MP que não existe no PCPA22I (está no histórico).
- PCPA19I `5`, `34` e PCPA20I `11`: excluídos no legado, mas usados por produtos; mantidos.
- PCPA68I: 1 saldo sem ano (no histórico).

## Telas (3ª rodada)

Feito (somente consulta, exceto o produto):

| Tela | Rota | Permissão | O que mostra |
|---|---|---|---|
| Produto (edição) | `/produtos/:id` | `produtos.editar` | Preços, estoque mín./máx., peso, embalagem, fiscal (IPI, cód. fiscal/tributário, ABC), almoxarifado, equipamento, ferramenta; bloco só leitura com estoque, estoque em processo, valor e datas |
| Produtos (lista) | `/produtos` | `produtos.ver` | + desenho do cliente e estoque |
| Cliente (detalhe) | `/clientes/:id` | `clientes.ver` | + telefones 3–5, contato 3, 2º endereço, seção "Comercial" (última compra, faturamento, acumulado, comissão, pagamento, transportadora) |
| Pedidos de compra | `/compras/pedidos` | `compras.ver` | Busca por nº do pedido, OP ou local; detalhe com cabeçalho, itens, mensagens/NF e **versões anteriores do mesmo número** (pedidos sobrescritos no legado) |
| Fornecedores | `/compras/fornecedores` | `compras.ver` | Lista e detalhe |
| Transportadoras | `/compras/transportadoras` | `compras.ver` | Lista |
| Histórico do sistema antigo | `/legado` | `legado.ver` | Os 77 arquivos com contagens; registros de cada um (vigentes, sobrescritos, órfãos) com busca em qualquer campo |

Observações dos dados: o legado **não gravava o fornecedor no pedido de compra** (campo vazio em 100% dos 85 mil
registros), nem cancelamento/liberação; por isso a lista de pedidos não tem essas colunas.

Rodada seguinte (somente consulta):

| Tela | Rota | Permissão | O que mostra |
|---|---|---|---|
| Desenhos do cliente | `/desenhos-cliente` | `clientes.ver` | Estoque, mín./máx., últ. entrada/saída, amostra e sufixo; busca por desenho, descrição, sufixo ou amostra |
| Equipamentos | `/equipamentos` | `equipamentos.ver` | Grupo (com descrição do PCPA65I), ano, capacidade, qtde., custo/hora e horário de trabalho resumido (ex.: "Seg–Qui 07:00–11:30 / 12:30–17:00 · Sex …") |
| Seções | `/secoes` | `secoes.ver` | Responsáveis e máquinas por grupo |
| Requisições de compra | `/compras/requisicoes` | `compras.ver` | Itens e observações (PCPA34I + mensagens do PCPA34M) |
| Entradas de MP | `/compras/entradas-mp` | `compras.ver` | Fornecedor, requisitante, itens com preço e observações (PCPA53I, 2010–2016) |

Só no `/legado` (sem tela própria): módulo financeiro/fiscal (duplicatas, cobrança Itaú/Bradesco) e os arquivos pequenos de apoio.

## Rotinas em uso (4ª rodada)

Levantamento de quais programas do legado o cliente ainda usava no fim (12 meses até a última OP, 06/07/2026)
e comparação programa por programa com o sistema novo: [23-rotinas-em-uso.md](23-rotinas-em-uso.md)
(`npm run rotinas`). Achado de dados: a partir de ~09/2025 o relógio do micro do legado estava em 01/01/2007,
então parte das OPs e quase todas as requisições de MP do fim estão com ano 2007.

## Pendências da 1ª rodada (resolvidas)

Itens 1–4 e 6 viraram os achados 8–12 e 15; item 5 virou o 13; item 7 foi respondido pelo cliente (não usa mais o sistema antigo).

## Como repetir

```bash
cd pcp-homol-migracao
# ordem completa: migrar:cadastros, pacote-c, apoio-op, pacote-b, processo, ops, baixas, baixas-mp,
# programacao, prima-peca, pacote-d e por último:
npm run migrar:legado       # tabelas novas + LegadoRegistro + complemento dos cadastros
npm run conferir            # só leitura — regenera docs/21 e conferencia/*.csv
```
