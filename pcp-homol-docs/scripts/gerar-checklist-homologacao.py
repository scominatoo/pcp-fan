#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gera checklist de homologação PCP em formato Word (.docx)."""

from __future__ import annotations

from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.shared import Cm, Pt, RGBColor
from docx.oxml.ns import qn
from docx.oxml import OxmlElement


def set_cell_shading(cell, fill: str) -> None:
    """Aplica cor de fundo na célula (hex sem #)."""
    shading = OxmlElement('w:shd')
    shading.set(qn('w:fill'), fill)
    shading.set(qn('w:val'), 'clear')
    cell._tc.get_or_add_tcPr().append(shading)


def add_heading(doc: Document, text: str, level: int = 1) -> None:
    doc.add_heading(text, level=level)


def add_paragraph(doc: Document, text: str, bold: bool = False) -> None:
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.bold = bold
    run.font.size = Pt(11)


def add_info_table(doc: Document, rows: list[tuple[str, str]]) -> None:
    table = doc.add_table(rows=len(rows), cols=2)
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, (label, value) in enumerate(rows):
        table.rows[i].cells[0].text = label
        table.rows[i].cells[1].text = value
        set_cell_shading(table.rows[i].cells[0], 'E8ECF1')
        for cell in table.rows[i].cells:
            for p in cell.paragraphs:
                for r in p.runs:
                    r.font.size = Pt(10)


def add_checklist_table(
    doc: Document,
    headers: list[str],
    rows: list[list[str]],
    col_widths_cm: list[float] | None = None,
) -> None:
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    hdr = table.rows[0].cells
    for i, h in enumerate(headers):
        hdr[i].text = h
        set_cell_shading(hdr[i], '0F3460')
        for p in hdr[i].paragraphs:
            for r in p.runs:
                r.font.color.rgb = RGBColor(255, 255, 255)
                r.bold = True
                r.font.size = Pt(9)

    for ri, row in enumerate(rows, start=1):
        for ci, val in enumerate(row):
            table.rows[ri].cells[ci].text = val
            for p in table.rows[ri].cells[ci].paragraphs:
                for r in p.runs:
                    r.font.size = Pt(9)

    if col_widths_cm:
        for row in table.rows:
            for i, w in enumerate(col_widths_cm):
                row.cells[i].width = Cm(w)


def add_result_line(doc: Document, label: str) -> None:
    p = doc.add_paragraph()
    p.add_run(f'{label}: ').bold = True
    p.add_run('☐ Aprovado    ☐ Aprovado com ressalvas    ☐ Reprovado    ☐ Pendente')
    p.paragraph_format.space_after = Pt(6)


def add_signature_block(doc: Document) -> None:
    doc.add_page_break()
    add_heading(doc, 'Aceite formal', level=1)
    add_paragraph(
        doc,
        'Declaro que participei da homologação descrita neste documento e que os '
        'resultados registrados refletem a validação realizada no ambiente de testes '
        '(pcp-homol), comparando com o sistema legado COBOL quando aplicável.',
    )
    doc.add_paragraph()

    sig_rows = [
        ('Nome do responsável FANANDRI', '_' * 50),
        ('Cargo / função', '_' * 50),
        ('Data', '_' * 20),
        ('Assinatura', '_' * 50),
        ('Nome do líder do projeto', '_' * 50),
        ('Assinatura', '_' * 50),
    ]
    add_info_table(doc, sig_rows)

    doc.add_paragraph()
    add_paragraph(
        doc,
        'Observação: o aceite pode ser formalizado por assinatura física, digital ou '
        'e-mail corporativo com cópia deste documento preenchido.',
        bold=False,
    )


W7 = [1, 4.6, 3.6, 0.8, 0.8, 0.8, 3.4]
H7 = ['#', 'Item de validação', 'Como testar no sistema novo', 'OK', 'NOK', 'Pend.', 'Observações']


def fase(doc: Document, titulo: str, intro: str, rows: list[list[str]], resultado: str | None = None) -> None:
    add_heading(doc, titulo, level=1)
    add_paragraph(doc, intro)
    add_checklist_table(doc, H7, [r + ['☐', '☐', '☐', ''] for r in rows], W7)
    if resultado:
        add_result_line(doc, resultado)


def main() -> None:
    out_dir = Path(__file__).resolve().parent.parent / 'docs'
    out_file = out_dir / '17-checklist-homologacao-cliente.docx'

    doc = Document()

    for section in doc.sections:
        section.top_margin = Cm(2)
        section.bottom_margin = Cm(2)
        section.left_margin = Cm(2.5)
        section.right_margin = Cm(2)

    # Capa
    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title.add_run('CHECKLIST DE HOMOLOGAÇÃO\n')
    run.bold = True
    run.font.size = Pt(20)
    run.font.color.rgb = RGBColor(15, 52, 96)

    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r2 = sub.add_run('Módulo PCP — Sistema Web\n')
    r2.font.size = Pt(14)
    r2.bold = True

    sub2 = doc.add_paragraph()
    sub2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r3 = sub2.add_run('Cliente: Indústria Metalúrgica FANANDRI Ltda.\n')
    r3.font.size = Pt(12)

    sub3 = doc.add_paragraph()
    sub3.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r4 = sub3.add_run(f'Versão do documento: {date.today().strftime("%d/%m/%Y")}')
    r4.font.size = Pt(11)
    r4.italic = True

    doc.add_paragraph()

    add_heading(doc, '1. Identificação da sessão', level=1)
    add_info_table(
        doc,
        [
            ('Data da homologação', ''),
            ('Local / ambiente', '☐ Presencial   ☐ Remoto'),
            ('Endereço do sistema novo', ''),
            ('Sistema legado (referência)', 'COBOL/DOS — FANANDRI (parado desde 06/07/2026; cópia só para leitura)'),
            ('Responsável FANANDRI (usuário-chave)', ''),
            ('Responsável técnico / líder do projeto', ''),
        ],
    )

    add_heading(doc, '2. Como usar este checklist', level=1)
    bullets = [
        'Marque OK, NOK ou Pend. em cada item conforme o teste.',
        'O legado parou em 06/07/2026 e o sistema novo já está em uso. Os testes são feitos no sistema novo; '
        'para comparar com o passado, use os dados migrados (tela Histórico do sistema antigo).',
        'A conferência técnica dos dados (contagem e amostra campo a campo, legado × novo) já foi feita e '
        'aceita (docs 21, 22 e 25). Aqui o foco é a operação: o usuário consegue fazer o trabalho do dia a dia?',
        'Ao testar inclusões e baixas, use registros de teste e exclua-os depois (ou anote para exclusão).',
        'Registre divergências com detalhes (tela, código, valor esperado × valor mostrado) na tabela do final.',
        'Ao final de cada fase, marque: Aprovado / Ressalvas / Reprovado / Pendente.',
    ]
    for b in bullets:
        doc.add_paragraph(b, style='List Bullet')

    add_heading(doc, '3. Critérios gerais de aceite', level=1)
    add_checklist_table(
        doc,
        ['#', 'Critério', 'Como verificar', 'OK', 'NOK', 'Pend.', 'Observações'],
        [
            ['G1', 'Dados migrados completos', 'Totais da Fase 0 (conferidos no doc 21)', '☐', '☐', '☐', ''],
            ['G2', 'Rotinas do dia a dia', 'Cada rotina usada no legado tem tela no novo (doc 23)', '☐', '☐', '☐', ''],
            ['G3', 'Regras do legado', 'Bloqueios e cálculos iguais aos do COBOL', '☐', '☐', '☐', ''],
            ['G4', 'Relatórios', 'Totais e colunas equivalentes aos impressos do COBOL', '☐', '☐', '☐', ''],
            ['G5', 'Acesso por usuário', 'Cada usuário só vê o que a permissão dele libera', '☐', '☐', '☐', ''],
        ],
        [1, 3.5, 4.5, 0.8, 0.8, 0.8, 3.5],
    )

    # FASE 0
    doc.add_page_break()
    fase(doc, 'Fase 0 — Acesso e dados migrados',
         'Objetivo: entrar no sistema e confirmar que os dados do legado estão lá.',
         [
             ['0.1', 'Entrar com usuário e senha; trocar a senha', 'Tela de login; Trocar senha no menu'],
             ['0.2', 'Menu mostra só as áreas liberadas ao usuário', 'Entrar com 2 usuários de perfis diferentes'],
             ['0.3', 'Produtos: 1.834', 'Cadastros → Produtos (total da lista)'],
             ['0.4', 'Matérias-primas: 3.298', 'Cadastros → Matéria-prima'],
             ['0.5', 'Clientes: 813 · Desenhos do cliente: 2.763', 'Cadastros → Clientes / Desenhos do cliente'],
             ['0.6', 'Processos: 1.859 · Ferramentas: 2.052', 'Cadastros → Processos / Ferramentas'],
             ['0.7', 'Equipamentos: 191 · Seções: 22', 'Cadastros → Equipamentos / Seções'],
             ['0.8', 'OPs migradas: 72.000 (mais as abertas depois de 06/07/2026)', 'Produção → Ordens de produção'],
             ['0.9', 'Programação de entregas: 1.383', 'Produção → Programação'],
             ['0.10', 'Histórico do sistema antigo abre os arquivos do legado', 'Administração → Histórico do sistema antigo'],
         ], 'Resultado Fase 0')

    # FASE 1
    doc.add_page_break()
    fase(doc, 'Fase 1 — Cadastros',
         'Programas COBOL: PC1018 produto, PC1022 MP, PC1106 desenho do cliente, PC1103 peças × MP, PC1070 processo, '
         'PC1128/1129/1130/1131 ferramentas, PC1064/1065 equipamentos, PC1069 seções, PC1055 zerar estoque.',
         [
             ['1.1', 'Produto: buscar, incluir, alterar, excluir (recusa produto em uso)', 'Cadastros → Produtos'],
             ['1.2', 'MP: buscar, incluir, alterar, excluir (recusa MP em uso)', 'Cadastros → Matéria-prima'],
             ['1.3', 'MP: ver as peças que usam a MP', 'Ficha da MP → Usada nas peças'],
             ['1.4', 'Desenho do cliente: incluir, alterar estoque/datas/amostra, excluir', 'Cadastros → Desenhos do cliente'],
             ['1.5', 'Desenho com processo ou OP não pode ser excluído', 'Tentar excluir um desenho em uso'],
             ['1.6', 'Peças × MP: incluir e remover MP da peça', 'Ficha do desenho → Matérias-primas da peça'],
             ['1.7', 'Zerar estoque: prévia, planilha antes, confirmar com ZERAR', 'Desenhos do cliente → Zerar estoque (só com permissão)'],
             ['1.8', 'Processo: incluir com MPs e roteiro', 'Cadastros → Processos → Novo processo'],
             ['1.9', 'Processo: incluir operação no meio, mover, remover (renumera)', 'Processo → Alterar'],
             ['1.10', 'Processo: recusa MP/ferramenta/equipamento não cadastrado', 'Informar código inexistente'],
             ['1.11', 'Processo: 1º equipamento tem de constar na ferramenta', 'Equipamento fora da ferramenta'],
             ['1.12', 'Ferramenta: incluir, alterar, excluir (até 10 MPs e 8 grupos)', 'Cadastros → Ferramentas'],
             ['1.13', 'Ferramenta: peças que usam a ferramenta (PC1102)', 'Ficha da ferramenta'],
             ['1.14', 'Status de ferramenta: lançar (PM/PP/M), status atual atualiza', 'Ficha da ferramenta → Status; Ferramentas → Status de ferramentas'],
             ['1.15', 'Equipamento: incluir/alterar (custo por minuto calculado)', 'Cadastros → Equipamentos'],
             ['1.16', 'Grupos de equipamento', 'Equipamentos → Grupos de equipamento'],
             ['1.17', 'Seção: incluir/alterar (até 14 máquinas)', 'Cadastros → Seções'],
             ['1.18', 'Clientes, fornecedores e transportadoras: consulta', 'Cadastros → Clientes; Compras → Fornecedores'],
         ], 'Resultado Fase 1')

    # FASE 2
    doc.add_page_break()
    fase(doc, 'Fase 2 — Ordens de produção',
         'Programas COBOL: PC1028 (cadastro da OP) e PC1041 (emissão e requisição de material).',
         [
             ['2.1', 'Listar OPs, filtrar abertas/baixadas, buscar por código/desenho', 'Produção → Ordens de produção'],
             ['2.2', 'Abrir OP migrada: operações, baixas, cliente', 'Ex.: OP 79814'],
             ['2.3', 'Nova OP: código sugerido, roteiro carregado pelo desenho', 'Nova OP → Buscar roteiro'],
             ['2.4', 'OP só abre se o desenho tiver amostra preenchida', 'Desenho sem amostra → mensagem de bloqueio'],
             ['2.5', 'Quadro de estoque de MP muda com a quantidade', 'Digitar a quantidade na nova OP'],
             ['2.6', 'Trocar equipamento de uma operação', 'Roteiro — equipamentos por operação'],
             ['2.7', 'Alterar OP; trocar o desenho refaz o roteiro', 'Detalhe → Alterar'],
             ['2.8', 'OP com baixa: desenho não pode ser trocado', 'Alterar OP que já tem baixa'],
             ['2.9', 'Excluir OP (recusa OP com baixa)', 'Detalhe → Excluir'],
             ['2.10', 'Emitir OP com requisição de material numerada', 'Detalhe → Emitir OP; conferir a requisição'],
             ['2.11', 'Reemitir mantém os números da requisição', 'Emitir a mesma OP de novo'],
             ['2.12', 'OP baixada não emite', 'Tentar emitir OP baixada'],
             ['2.13', 'Impressão da OP aprovada (layout já validado em 0.6)', 'Imprimir'],
         ], 'Resultado Fase 2')

    # FASE 3
    doc.add_page_break()
    add_heading(doc, 'Fase 3 — Baixas e lotes de MP', level=1)
    add_paragraph(
        doc,
        'Programas COBOL: PC1132 (baixa de operação), PC1028 (encerramento), PC1109 (baixa de MP na OP), '
        'PC1073/PC1076/PC1077/PC1085 (lote de MP — NRMP). As três rotinas de baixa estavam paradas no legado; '
        'o cliente decidiu voltar a usá-las (doc 02, Decisão 11).',
    )
    add_heading(doc, '3a — Baixa de operações e encerramento da OP', level=2)
    add_checklist_table(doc, H7, [r + ['☐', '☐', '☐', ''] for r in [
        ['3.1', 'Ver baixas migradas', 'Detalhe de OP baixada → Baixas'],
        ['3.2', 'Baixar operação em OP aberta', 'Detalhe → Baixar operação (PC1132)'],
        ['3.3', 'Encerrar OP (peças, MP consumida, rolos)', 'Detalhe → Encerrar OP (PC1028)'],
        ['3.4', 'OP encerrada não aceita nova baixa', 'Tentar baixar de novo'],
    ]], W7)
    add_heading(doc, '3b — Baixa de matéria-prima na OP', level=2)
    add_checklist_table(doc, H7, [r + ['☐', '☐', '☐', ''] for r in [
        ['3.5', 'MPs do roteiro aparecem na baixa', 'Detalhe → Baixa de matéria-prima'],
        ['3.6', 'Baixar MP debita o estoque da MP', 'Baixar MP (PC1109); conferir a ficha da MP'],
        ['3.7', 'OP marcada com MP baixada', 'Detalhe da OP'],
    ]], W7)
    add_heading(doc, '3c — Lotes de MP (NRMP)', level=2)
    add_checklist_table(doc, H7, [r + ['☐', '☐', '☐', ''] for r in [
        ['3.8', 'Incluir lote (número em branco = próximo livre da letra)', 'Compras → Lotes de MP (NRMP) → Novo lote'],
        ['3.9', 'Lote recusa fornecedor ou MP inexistente', 'Informar código inexistente'],
        ['3.10', 'Baixa e retorno no lote; saldo e estoque da MP atualizam', 'Ficha do lote → Baixa e retorno (PC1076)'],
        ['3.11', 'Lote com movimento não pode ser excluído', 'Tentar excluir'],
        ['3.12', 'Relatório de baixas/retornos no período', 'Lotes de MP → Saídas e retornos'],
        ['3.13', 'Consulta de MP por lote (com saldo)', 'Lotes de MP → Consulta por MP (PC1085)'],
        ['3.14', 'Emissão da ficha NRMP (até 200, mesma letra)', 'Lotes de MP → Emitir fichas (PC1077)'],
    ]], W7)
    add_result_line(doc, 'Resultado Fase 3')

    # FASE 4
    doc.add_page_break()
    fase(doc, 'Fase 4 — Programação de entregas',
         'Programas COBOL: PC1066 (programação e entrega), PC1097 (saldo). Estava parada no legado desde 2000; '
         'o cliente decidiu voltar a usar.',
         [
             ['4.1', 'Listar com filtro de data; resumo programado/entregue/a produzir', 'Produção → Programação'],
             ['4.2', 'Consultar atrasos', 'Aba Atrasos'],
             ['4.3', 'Incluir programação', 'Programação → Nova programação'],
             ['4.4', 'Registrar entrega parcial e total; saldo recalcula', 'Detalhe → Registrar entrega'],
             ['4.5', 'Alterar data/plano/quantidade (não abaixo do entregue)', 'Detalhe → Alterar programação'],
             ['4.6', 'Excluir (recusa programação com entrega)', 'Detalhe → Excluir'],
         ], 'Resultado Fase 4')

    # FASE 5
    add_heading(doc, 'Fase 5 — Relatórios', level=1)
    add_paragraph(
        doc,
        'Menu Análise → Relatórios. Para cada um: gerar com filtros, conferir colunas e totais, imprimir. '
        'Os relatórios marcados "histórico" usam dados antigos que ninguém mais grava (pedido do cliente) e mostram '
        'a data do último registro.',
    )
    rel = [
        ('OP em aberto', 'PC1078'), ('OP baixadas', 'PC1071'), ('Produção por setor', 'PC1135'),
        ('Estoque MP crítico', 'PC1059'), ('Programação sintética', 'PC1067'),
        ('Compras de MP pela programação', 'PC1105'), ('Relatório da posição da OP', 'PC1171'),
        ('Consulta da OP por desenho do cliente', 'PC1146'), ('Relatório de MP para compras', 'PC1079'),
        ('Posição do estoque mín./máx.', 'PC1056'), ('Posição do estoque', 'PC1081'),
        ('Etiquetas de caçambas GM (arquivo para a Zebra)', 'PC1096'),
        ('Posição de compras (histórico)', 'PC1123'), ('Última compra de MP (histórico)', 'PC1134'),
        ('Relatório de entradas de MP (histórico)', 'PC1039'), ('Mapa de compras (histórico)', 'PC1121'),
        ('Cotação para compra (histórico)', 'PC1037'), ('Requisição de estoque de MP (histórico)', 'PC1088'),
        ('Relatório de entradas de estoque (histórico)', 'PC1083'), ('Relatório de saídas de estoque (histórico)', 'PC1084'),
        ('Status de ferramentas (Ferramentas → Status)', 'PC1131'),
    ]
    rows = [[f'5.{i}', t, p, '☐', '☐', '☐', ''] for i, (t, p) in enumerate(rel, 1)]
    n = len(rel)
    rows += [
        [f'5.{n + 1}', 'Filtro de período inclui o dia final inteiro', 'Data início/fim', '☐', '☐', '☐', ''],
        [f'5.{n + 2}', 'Impressão (botão Imprimir) legível', 'Imprimir', '☐', '☐', '☐', ''],
    ]
    add_checklist_table(doc, ['#', 'Relatório', 'Programa COBOL', 'OK', 'NOK', 'Pend.', 'Observações'], rows,
                        [1, 5, 2, 0.8, 0.8, 0.8, 3.8])
    add_result_line(doc, 'Resultado Fase 5')

    # FASE 6 + divergências
    doc.add_page_break()
    add_heading(doc, 'Fase 6 — Aceite final', level=1)
    add_checklist_table(
        doc,
        ['#', 'Item', 'OK', 'NOK', 'Pend.', 'Observações'],
        [
            ['6.1', 'Todas as fases anteriores aprovadas ou com plano de correção', '☐', '☐', '☐', ''],
            ['6.2', 'Divergências críticas corrigidas', '☐', '☐', '☐', ''],
            ['6.3', 'Usuários cadastrados com as permissões certas', '☐', '☐', '☐', ''],
            ['6.4', 'Usuário-chave opera o dia a dia sem apoio técnico', '☐', '☐', '☐', ''],
            ['6.5', 'Manual do usuário entregue (doc 18)', '☐', '☐', '☐', ''],
            ['6.6', 'Aceite formal assinado', '☐', '☐', '☐', ''],
        ],
        [1, 8, 0.8, 0.8, 0.8, 5],
    )
    add_result_line(doc, 'Resultado Fase 6 — ACEITE FINAL DO PCP')

    add_heading(doc, 'Registro de divergências', level=1)
    add_paragraph(doc, 'Use esta tabela para anotar problemas encontrados durante a homologação.')
    div_headers = ['#', 'Fase', 'Descrição da divergência', 'Gravidade', 'Status', 'Responsável', 'Prazo']
    div_rows = [[str(i), '', '', '☐ Alta ☐ Média ☐ Baixa', '☐ Aberta ☐ Corrigida', '', ''] for i in range(1, 11)]
    add_checklist_table(doc, div_headers, div_rows, [0.8, 1, 5, 2.5, 2, 2, 1.5])

    add_signature_block(doc)

    doc.save(out_file)
    print(f'Documento gerado: {out_file}')


if __name__ == '__main__':
    main()
