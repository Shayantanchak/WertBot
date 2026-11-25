// =============================================================================
// WertBot Signals Service — REST Controller
// Exposes AI Signals, Symbol Indicators, Backtest Engine & Summaries
// =============================================================================

import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AISignal, BacktestResult, SignalsSummary } from '@wertbot/shared-types';
import { SignalsService } from './signals.service';
import { BacktestRequestDto, SymbolQueryDto } from './dto/signals.dto';

@ApiTags('AI Signals & Backtesting')
@Controller('api/v1/signals')
export class SignalsController {
  constructor(private readonly signalsService: SignalsService) {}

  @Get()
  @ApiOperation({
    summary: 'List active AI trading signals',
    description: 'Retrieves current directional signals for symbols that pass walk-forward validation.',
  })
  @ApiResponse({ status: 200, description: 'Active AI signals list' })
  async getSignals(@Query() query: SymbolQueryDto): Promise<AISignal[]> {
    return this.signalsService.getSignals(query.symbol, query.assetClass);
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Get signals intelligence summary',
    description: 'Returns active signal count, average win-rate, and model confidence metrics.',
  })
  @ApiResponse({ status: 200, description: 'Signals summary overview' })
  async getSignalsSummary(): Promise<SignalsSummary> {
    return this.signalsService.getSignalsSummary();
  }

  @Get('symbols/qualified')
  @ApiOperation({
    summary: 'List symbols that passed backtest hurdles',
    description: 'Returns all symbols that satisfied baseline statistical hurdles.',
  })
  @ApiResponse({ status: 200, description: 'Qualified backtest results' })
  async getQualifiedSymbols(): Promise<BacktestResult[]> {
    return this.signalsService.getQualifiedSymbols();
  }

  @Get(':symbol')
  @ApiOperation({
    summary: 'Get deep technical signals and indicator snapshot for a symbol',
    description: 'Returns RSI, MACD, Bollinger Bands, ATR, momentum, and conviction rationale.',
  })
  @ApiResponse({ status: 200, description: 'Single symbol AI signal' })
  @ApiResponse({ status: 404, description: 'Symbol not found in monitored registry' })
  async getSignalForSymbol(@Param('symbol') symbol: string): Promise<AISignal> {
    return this.signalsService.getSignalForSymbol(symbol);
  }

  @Post('backtest')
  @ApiOperation({
    summary: 'Run walk-forward backtest on candle series',
    description: 'Evaluates in-sample training and out-of-sample forward test performance against hurdles.',
  })
  @ApiResponse({ status: 201, description: 'Walk-forward backtest metrics and qualification outcome' })
  async runBacktest(@Body() dto: BacktestRequestDto): Promise<BacktestResult> {
    return this.signalsService.runBacktest(dto);
  }
}
