import { Controller, Get, Query } from '@nestjs/common';
import { RequirePermission } from '../auth/require-permission.decorator';
import {
  RelatorioMpEstoqueQueryDto,
  RelatorioPeriodoQueryDto,
  RelatorioProgramacaoQueryDto,
  RelatorioSetorQueryDto,
} from './dto/relatorio-query.dto';
import {
  RelatorioComprasHistoricoQueryDto,
  RelatorioComprasProgramacaoQueryDto,
  RelatorioCotacaoQueryDto,
  RelatorioEstoqueHistoricoQueryDto,
  RelatorioUltimaCompraQueryDto,
  RelatorioDesenhosEstoqueQueryDto,
  RelatorioDesenhosMinMaxQueryDto,
  RelatorioMpComprasQueryDto,
  RelatorioOpNecessidadeMpQueryDto,
  RelatorioOpPorDesenhoQueryDto,
} from './dto/relatorio-tabela.dto';
import { RelatoriosTabelaService } from './relatorios-tabela.service';
import { RelatoriosService } from './relatorios.service';

@Controller('relatorios')
export class RelatoriosController {
  constructor(
    private readonly service: RelatoriosService,
    private readonly tabela: RelatoriosTabelaService,
  ) {}

  @RequirePermission('relatorios.op_abertas')
  @Get('op-abertas')
  opAbertas(@Query() query: RelatorioPeriodoQueryDto) {
    return this.service.opAbertas(query);
  }

  @RequirePermission('relatorios.op_baixadas')
  @Get('op-baixadas')
  opBaixadas(@Query() query: RelatorioPeriodoQueryDto) {
    return this.service.opBaixadas(query);
  }

  @RequirePermission('relatorios.producao_setor')
  @Get('producao-setor')
  producaoSetor(@Query() query: RelatorioSetorQueryDto) {
    return this.service.producaoSetor(query);
  }

  @RequirePermission('relatorios.mp_estoque_critico')
  @Get('mp-estoque-critico')
  mpEstoqueCritico(@Query() query: RelatorioMpEstoqueQueryDto) {
    return this.service.mpEstoqueCritico(query);
  }

  @RequirePermission('relatorios.programacao_sintetico')
  @Get('programacao-sintetico')
  programacaoSintetico(@Query() query: RelatorioProgramacaoQueryDto) {
    return this.service.programacaoSintetico(query);
  }

  @RequirePermission('relatorios.mp_compras')
  @Get('mp-compras')
  mpCompras(@Query() query: RelatorioMpComprasQueryDto) {
    return this.tabela.mpCompras(query);
  }

  @RequirePermission('relatorios.desenhos_min_max')
  @Get('desenhos-min-max')
  desenhosMinMax(@Query() query: RelatorioDesenhosMinMaxQueryDto) {
    return this.tabela.desenhosMinMax(query);
  }

  @RequirePermission('relatorios.desenhos_estoque')
  @Get('desenhos-estoque')
  desenhosEstoque(@Query() query: RelatorioDesenhosEstoqueQueryDto) {
    return this.tabela.desenhosEstoque(query);
  }

  @RequirePermission('relatorios.op_por_desenho')
  @Get('op-por-desenho')
  opPorDesenho(@Query() query: RelatorioOpPorDesenhoQueryDto) {
    return this.tabela.opPorDesenho(query);
  }

  @RequirePermission('relatorios.op_necessidade_mp')
  @Get('op-necessidade-mp')
  opNecessidadeMp(@Query() query: RelatorioOpNecessidadeMpQueryDto) {
    return this.tabela.opNecessidadeMp(query);
  }

  @RequirePermission('relatorios.compras_mp_programacao')
  @Get('compras-mp-programacao')
  comprasMpProgramacao(@Query() query: RelatorioComprasProgramacaoQueryDto) {
    return this.tabela.comprasMpProgramacao(query);
  }

  @RequirePermission('relatorios.entradas_mp')
  @Get('entradas-mp')
  entradasMp(@Query() query: RelatorioComprasHistoricoQueryDto) {
    return this.tabela.entradasMp(query);
  }

  @RequirePermission('relatorios.mapa_compras')
  @Get('mapa-compras')
  mapaCompras(@Query() query: RelatorioComprasHistoricoQueryDto) {
    return this.tabela.mapaCompras(query);
  }

  @RequirePermission('relatorios.mp_ultima_compra')
  @Get('mp-ultima-compra')
  mpUltimaCompra(@Query() query: RelatorioUltimaCompraQueryDto) {
    return this.tabela.mpUltimaCompra(query);
  }

  @RequirePermission('relatorios.posicao_compras')
  @Get('posicao-compras')
  posicaoCompras(@Query() query: RelatorioComprasHistoricoQueryDto) {
    return this.tabela.posicaoCompras(query);
  }

  @RequirePermission('relatorios.cotacao_compra')
  @Get('cotacao-compra')
  cotacaoCompra(@Query() query: RelatorioCotacaoQueryDto) {
    return this.tabela.cotacaoCompra(query);
  }

  @RequirePermission('relatorios.requisicao_estoque')
  @Get('requisicao-estoque')
  requisicaoEstoque(@Query() query: RelatorioCotacaoQueryDto) {
    return this.tabela.requisicaoEstoque(query);
  }

  @RequirePermission('relatorios.entradas_estoque')
  @Get('entradas-estoque')
  entradasEstoque(@Query() query: RelatorioEstoqueHistoricoQueryDto) {
    return this.tabela.movimentoEstoque('entradas', query);
  }

  @RequirePermission('relatorios.saidas_estoque')
  @Get('saidas-estoque')
  saidasEstoque(@Query() query: RelatorioEstoqueHistoricoQueryDto) {
    return this.tabela.movimentoEstoque('saidas', query);
  }
}
