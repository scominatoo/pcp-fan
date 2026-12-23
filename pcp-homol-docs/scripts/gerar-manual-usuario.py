#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gera manual do usuário PCP Homologação em Word (.docx)."""

from __future__ import annotations

from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Cm, Pt, RGBColor
from docx.oxml.ns import qn
from docx.oxml import OxmlElement


def set_cell_shading(cell, fill: str) -> None:
    shading = OxmlElement('w:shd')
    shading.set(qn('w:fill'), fill)
    shading.set(qn('w:val'), 'clear')
    cell._tc.get_or_add_tcPr().append(shading)


def add_title(doc: Document, text: str, size: int = 20) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(size)
    run.font.color.rgb = RGBColor(15, 52, 96)


def add_heading(doc: Document, text: str, level: int = 1) -> None:
    doc.add_heading(text, level=level)


def add_text(doc: Document, text: str, bold: bool = False) -> None:
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.bold = bold
    run.font.size = Pt(11)


def add_bullets(doc: Document, items: list[str]) -> None:
    for item in items:
        doc.add_paragraph(item, style='List Bullet')


def add_numbered(doc: Document, items: list[str]) -> None:
    for item in items:
        doc.add_paragraph(item, style='List Number')


def add_note(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    run = p.add_run('Importante: ')
    run.bold = True
    run.font.color.rgb = RGBColor(180, 80, 0)
    p.add_run(text).font.size = Pt(10)


def add_table_2col(doc: Document, rows: list[tuple[str, str]]) -> None:
    table = doc.add_table(rows=len(rows), cols=2)
    table.style = 'Table Grid'
    for i, (a, b) in enumerate(rows):
        table.rows[i].cells[0].text = a
        table.rows[i].cells[1].text = b
        set_cell_shading(table.rows[i].cells[0], 'E8ECF1')
        for cell in table.rows[i].cells:
            for p in cell.paragraphs:
                for r in p.runs:
                    r.font.size = Pt(10)


def secao(doc: Document, titulo: str, legado: str | None, passos: list[str], nota: str | None = None) -> None:
    add_heading(doc, titulo, level=2)
    if legado:
        add_text(doc, f'No legado: {legado}.')
    add_numbered(doc, passos)
    if nota:
        add_note(doc, nota)


def main() -> None:
    out_file = (
        Path(__file__).resolve().parent.parent
        / 'docs'
        / '18-manual-usuario-pcp-homol.docx'
    )

    doc = Document()
    for section in doc.sections:
        section.top_margin = Cm(2)
        section.bottom_margin = Cm(2)
        section.left_margin = Cm(2.5)
        section.right_margin = Cm(2)

    # Capa
    add_title(doc, 'MANUAL DO USUÁRIO')
    add_title(doc, 'PCP — Sistema Web', size=14)
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run('Indústria Metalúrgica FANANDRI Ltda.\n')
    r.font.size = Pt(12)
    r2 = p.add_run(f'Atualizado em {date.today().strftime("%d/%m/%Y")}')
    r2.italic = True
    r2.font.size = Pt(11)

    doc.add_page_break()

    # 1. Introdução
    add_heading(doc, '1. O que é este sistema', level=1)
    add_text(
        doc,
        'É a versão web do PCP (Planejamento e Controle da Produção) da FANANDRI. Substitui as rotinas do '
        'sistema antigo em COBOL que eram usadas no dia a dia. Todos os dados do sistema antigo foram migrados.',
    )
    add_text(doc, 'Com ele você pode:', bold=True)
    add_bullets(
        doc,
        [
            'Manter os cadastros: produtos, matéria-prima, desenhos do cliente, processos, ferramentas, '
            'equipamentos e seções',
            'Abrir, alterar, emitir e encerrar ordens de produção (OP), com a requisição de material',
            'Baixar operações e matéria-prima da OP',
            'Controlar os lotes de matéria-prima (NRMP): entrada, baixa, retorno e ficha',
            'Controlar a programação de entregas',
            'Gerar os relatórios que o sistema antigo imprimia',
            'Consultar qualquer arquivo do sistema antigo (Histórico do sistema antigo)',
        ],
    )
    add_note(
        doc,
        'O sistema antigo parou em 06/07/2026 e a cópia dele fica guardada só para consulta. '
        'Todo lançamento novo é feito aqui.',
    )

    # 2. Acesso
    add_heading(doc, '2. Entrar no sistema', level=1)
    add_numbered(
        doc,
        [
            'Abra o navegador (Chrome, Edge ou Safari) no endereço informado pela TI.',
            'Digite seu usuário e senha e clique em Entrar.',
            'No primeiro acesso, troque a senha: menu lateral → Trocar senha.',
            'Para sair, use o botão Sair no menu lateral.',
        ],
    )
    add_text(
        doc,
        'Cada usuário vê só as telas e botões liberados no perfil dele. Se faltar um menu ou um botão '
        '(Alterar, Excluir, Baixar…), peça a liberação ao administrador (Administração → Usuários).',
    )

    # 3. Menu
    add_heading(doc, '3. Menu', level=1)
    add_table_2col(
        doc,
        [
            ('Visão geral', 'Painel'),
            ('Cadastros', 'Produtos, Processos, Ferramentas, Matéria-prima, Clientes, Desenhos do cliente, '
                          'Equipamentos, Seções'),
            ('Compras', 'Pedidos de compra, Requisições, Entradas de MP, Lotes de MP (NRMP), Fornecedores, '
                        'Transportadoras'),
            ('Produção', 'Ordens de produção, Programação'),
            ('Análise', 'Relatórios'),
            ('Administração', 'Usuários, Histórico do sistema antigo'),
        ],
    )
    add_text(
        doc,
        'Em todas as listas: digite na busca e tecle Enter; use Anterior / Próxima para trocar de página; '
        'clique na linha para abrir a ficha. Ao excluir, o sistema pede confirmação e recusa o que estiver em uso.',
    )

    doc.add_page_break()

    # 4. Cadastros
    add_heading(doc, '4. Cadastros', level=1)
    secao(doc, '4.1 Produtos', 'PC1018', [
        'Cadastros → Produtos. Busque por código, descrição ou desenho.',
        'Clique no produto para alterar; use Excluir para apagar.',
        'Produto usado em OP, processo ou programação não pode ser excluído.',
    ])
    secao(doc, '4.2 Matéria-prima', 'PC1022', [
        'Cadastros → Matéria-prima. Busque pela descrição ou pelo código.',
        'Na ficha: saldo, estoque mínimo/máximo e a seção "Usada nas peças".',
        'O saldo muda sozinho com as baixas de MP na OP e as baixas/retornos de lote.',
    ])
    secao(doc, '4.3 Desenhos do cliente', 'PC1106 e PC1103', [
        'Cadastros → Desenhos do cliente → Novo desenho (ou clique num desenho para alterar).',
        'Preencha estoque, datas e amostra. Sem amostra preenchida não se abre OP do desenho.',
        'Na ficha, "Matérias-primas da peça" mostra as MPs da peça; inclua ou remova ali.',
        'Desenho com processo ou OP não pode ser excluído.',
    ])
    secao(doc, '4.4 Zerar estoque dos desenhos', 'PC1055 (ESTOQUE 090)', [
        'Desenhos do cliente → Zerar estoque (só aparece para quem tem a permissão).',
        'Confira a prévia com os desenhos afetados.',
        'Passo 1: baixe a planilha com os valores atuais (obrigatório).',
        'Passo 2: digite ZERAR e confirme.',
    ], 'Zera o estoque e as datas de última entrada e saída de TODOS os desenhos. Não tem volta: guarde a planilha.')
    secao(doc, '4.5 Processos', 'PC1070', [
        'Cadastros → Processos → Novo processo.',
        'Informe o desenho, as matérias-primas e as operações (equipamento, ferramenta, tempos).',
        'Para alterar: abra o processo → Alterar. Dá para incluir uma operação no meio, mover e remover; '
        'o sistema renumera.',
        'O sistema confere: desenho, MP, ferramenta e equipamento cadastrados; o 1º equipamento tem de '
        'constar na ferramenta; equipamentos da mesma seção.',
    ], 'Mudar o processo não altera as OPs já abertas.')
    secao(doc, '4.6 Ferramentas e status', 'PC1128 → PC1129, PC1130, PC1131 e PC1102', [
        'Cadastros → Ferramentas → Nova ferramenta. Até 10 MPs e 8 grupos de equipamento.',
        'A ficha mostra as peças que usam a ferramenta.',
        'Status: na ficha, seção Status → Lançar status (PM pronto montado, PP pronto prateleira, '
        'M manutenção). Peças só com OP informada. O status atual passa a ser o do último lançamento.',
        'Relatório: Ferramentas → Status de ferramentas (por fábrica e período).',
    ])
    secao(doc, '4.7 Equipamentos e seções', 'PC1064, PC1065 e PC1069', [
        'Cadastros → Equipamentos → Novo equipamento. O custo por minuto e por segundo é calculado.',
        'Equipamentos → Grupos de equipamento para manter os grupos.',
        'Cadastros → Seções: até 14 máquinas por seção.',
    ])
    add_heading(doc, '4.8 Só consulta', level=2)
    add_text(
        doc,
        'Clientes, fornecedores, transportadoras, pedidos de compra, requisições e entradas de MP: dados '
        'migrados, só para consulta.',
    )

    doc.add_page_break()

    # 5. OP
    add_heading(doc, '5. Ordens de produção (OP)', level=1)
    secao(doc, '5.1 Consultar', None, [
        'Produção → Ordens de produção.',
        'Filtre abertas ou baixadas e busque pelo código, produto ou cliente.',
        'Clique na OP para ver operações, baixas e matérias-primas.',
    ])
    secao(doc, '5.2 Abrir uma OP', 'PC1028', [
        'Ordens de produção → Nova OP. O código vem sugerido.',
        'Digite o desenho do cliente e clique em Buscar roteiro.',
        'Informe quantidade, tipo (PRD, PRO, PIL, TRY) e cliente.',
        'Confira o quadro de estoque de matéria-prima (recalcula com a quantidade; é só aviso).',
        'Troque o equipamento de alguma operação, se precisar.',
        'Clique em Criar OP.',
    ], 'A OP só abre se o desenho tiver processo e amostra preenchida em Desenhos do cliente.')
    secao(doc, '5.3 Alterar ou excluir', 'PC1028', [
        'No detalhe da OP aberta: Alterar. Trocar o desenho refaz o roteiro.',
        'OP com baixa não pode trocar de desenho nem ser excluída.',
    ])
    secao(doc, '5.4 Emitir a OP e a requisição de material', 'PC1041', [
        'No detalhe: Emitir OP.',
        'Confira roteiro e matérias-primas; a requisição de material sai junto, numerada por MP.',
        'Clique em Imprimir. Reemitir mantém os mesmos números de requisição.',
        'OP baixada não pode ser emitida.',
    ])
    secao(doc, '5.5 Baixar operação', 'PC1132', [
        'No detalhe da OP aberta: Baixar operação.',
        'Escolha a operação e informe a quantidade produzida.',
        'Clique em Baixar operação. Repita para cada operação concluída.',
    ])
    secao(doc, '5.6 Baixar matéria-prima', 'PC1109', [
        'No detalhe: Baixa de matéria-prima.',
        'Escolha a MP do roteiro, informe quantidade e rolos e clique em Baixar MP.',
        'O estoque da MP é debitado.',
    ])
    secao(doc, '5.7 Encerrar a OP', 'baixa final do PC1028', [
        'No detalhe: Encerrar OP.',
        'Informe peças produzidas, MP consumida e rolos; marque "MP baixada" se já baixou.',
        'Clique em Encerrar OP. Depois disso a OP não aceita novas baixas.',
    ])

    doc.add_page_break()

    # 6. Lotes NRMP
    add_heading(doc, '6. Lotes de matéria-prima (NRMP)', level=1)
    secao(doc, '6.1 Cadastrar o lote', 'PC1073', [
        'Compras → Lotes de MP (NRMP) → Novo lote.',
        'Letra + número (deixe o número em branco para pegar o próximo livre da letra) + letra 2.',
        'Informe fornecedor, nota, corrida, MP e quantidade. Fornecedor e MP têm de existir.',
        'A chave do lote não muda depois de gravada.',
    ])
    secao(doc, '6.2 Baixa e retorno', 'PC1076', [
        'Abra o lote → Baixa e retorno.',
        'Escolha Baixa (saída) ou Retorno, informe data, quantidade e documento.',
        'Baixa tira do estoque da MP e retorno devolve. Saldo do lote = entrada − baixado + retornado.',
        'Lote com baixa ou retorno não pode ser excluído.',
    ])
    secao(doc, '6.3 Consultas e ficha', 'PC1085 e PC1077', [
        'Consulta por MP: lotes da MP que ainda têm saldo, ou as baixas da MP por lote.',
        'Saídas e retornos: movimentos no período.',
        'Emitir fichas: imprime a ficha NRMP de um intervalo de lotes da mesma letra (até 200).',
    ])

    # 7. Programação
    add_heading(doc, '7. Programação de entregas', level=1)
    secao(doc, '7.1 Consultar', 'PC1066 e PC1097', [
        'Produção → Programação. No topo: programado, entregue, a produzir e saldo pendente.',
        'Filtre por data; a aba Atrasos mostra o que venceu sem entrega.',
    ])
    secao(doc, '7.2 Incluir', None, [
        'Nova programação: data, produto/desenho, quantidade, plano, flag e pedido.',
    ])
    secao(doc, '7.3 Entregar, alterar ou excluir', None, [
        'Clique em Detalhe na linha.',
        'Registrar entrega: informe a quantidade; entregue e a produzir são recalculados.',
        'Alterar programação: data, plano, quantidade (não abaixo do já entregue) e pedido (só sem entrega).',
        'Para trocar produto ou flag, exclua e inclua de novo. Programação com entrega não pode ser excluída.',
    ])

    doc.add_page_break()

    # 8. Relatórios
    add_heading(doc, '8. Relatórios', level=1)
    add_numbered(
        doc,
        [
            'Análise → Relatórios e escolha o relatório.',
            'Preencha os filtros (o período inclui o dia final inteiro) e clique em Gerar.',
            'Confira totais e tabela; clique em Imprimir para o papel.',
        ],
    )
    add_table_2col(
        doc,
        [
            ('OP em aberto (PC1078)', 'OPs não baixadas'),
            ('OP baixadas (PC1071)', 'OPs encerradas, com a produção'),
            ('Produção por setor (PC1135)', 'Quantidade por seção'),
            ('Estoque MP crítico (PC1059)', 'MP abaixo do mínimo ou acima do máximo'),
            ('Programação sintética (PC1067)', 'Totais por mês'),
            ('Compras de MP pela programação (PC1105)', 'MP necessária para a programação do período'),
            ('Relatório da posição da OP (PC1171)', 'OPs abertas e a MP que precisam'),
            ('Consulta da OP por desenho (PC1146)', 'OPs de um desenho'),
            ('Relatório de MP para compras (PC1079)', 'MPs abaixo do mínimo para comprar'),
            ('Posição do estoque mín./máx. (PC1056)', 'Desenhos fora do mínimo/máximo'),
            ('Posição do estoque (PC1081)', 'Estoque dos desenhos'),
            ('Etiquetas de caçambas GM (PC1096)', 'Gera o arquivo para a impressora Zebra'),
            ('Histórico de compras e estoque', 'PC1123, PC1134, PC1039, PC1121, PC1037, PC1088, PC1083, PC1084'),
        ],
    )
    add_note(
        doc,
        'Os relatórios de histórico de compras e estoque mostram os dados antigos (ninguém mais grava esses '
        'arquivos) e avisam a data do último registro.',
    )

    # 9. Histórico
    add_heading(doc, '9. Histórico do sistema antigo', level=1)
    add_text(
        doc,
        'Administração → Histórico do sistema antigo: abre qualquer arquivo do COBOL como foi migrado, para '
        'consulta. Use quando precisar de um dado que não tem tela própria.',
    )

    # 10. Dia a dia
    add_heading(doc, '10. Fluxo do dia a dia', level=1)
    add_numbered(
        doc,
        [
            'Consultar a programação do período.',
            'Abrir a OP do desenho e emitir (OP + requisição de material).',
            'Dar baixa nos lotes de MP que saírem para a produção.',
            'Baixar as operações à medida que terminam e a MP consumida.',
            'Encerrar a OP no fim da produção.',
            'Registrar a entrega na programação.',
            'Conferir nos relatórios (OP em aberto, produção por setor, estoque).',
        ],
    )

    # 11. Problemas
    add_heading(doc, '11. Problemas comuns', level=1)
    add_table_2col(
        doc,
        [
            ('Menu ou botão não aparece', 'Seu perfil não tem a permissão; peça ao administrador'),
            ('Nova OP recusa o desenho', 'Desenho sem processo ou sem amostra em Desenhos do cliente'),
            ('Não consigo emitir a OP', 'OP baixada: só OP aberta emite'),
            ('Não consigo trocar o desenho da OP', 'A OP já tem baixa'),
            ('Exclusão recusada', 'O registro está em uso (OP, processo, programação, movimento)'),
            ('Saldo da MP não mudou', 'Atualize a página e confira se a baixa foi gravada'),
            ('Tela de erro ou sem conexão', 'Avise a TI'),
        ],
    )

    add_heading(doc, '12. Homologação', level=1)
    add_text(
        doc,
        'Para o aceite, use o "17-checklist-homologacao-cliente.docx": ele segue a mesma ordem deste manual. '
        'Anote as divergências no final do checklist.',
    )

    doc.save(out_file)
    print(f'Documento gerado: {out_file}')


if __name__ == '__main__':
    main()
