// =============================================================================
// WertBot Signals Service — Request & Response DTOs
// =============================================================================

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { AssetClass, Candle } from '@wertbot/shared-types';

export class BacktestRequestDto {
  @ApiProperty({ example: 'BTC/USD', description: 'Symbol identifier' })
  @IsString()
  symbol!: string;

  @ApiPropertyOptional({ enum: AssetClass, default: AssetClass.CRYPTO })
  @IsEnum(AssetClass)
  @IsOptional()
  assetClass?: AssetClass;

  @ApiProperty({ description: 'Array of historical candle data' })
  @IsArray()
  candles!: Candle[];

  @ApiPropertyOptional({ example: 0.7, description: 'In-sample training split ratio (0.5 to 0.9)' })
  @IsNumber()
  @IsOptional()
  trainRatio?: number;
}

export class SymbolQueryDto {
  @ApiPropertyOptional({ example: 'BTC/USD', description: 'Filter by symbol' })
  @IsString()
  @IsOptional()
  symbol?: string;

  @ApiPropertyOptional({ enum: AssetClass, description: 'Filter by asset class' })
  @IsEnum(AssetClass)
  @IsOptional()
  assetClass?: AssetClass;
}
