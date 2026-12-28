import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';
import type { AiChatMessage, AiChatRequest } from '@matchmind/shared-types';

export class AiChatMessageDto implements AiChatMessage {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @ApiProperty({ minLength: 1, maxLength: 4000 })
  @IsString()
  @Length(1, 4000)
  content!: string;
}

export class AiChatRequestDto implements AiChatRequest {
  @ApiProperty({ type: [AiChatMessageDto], minItems: 1, maxItems: 20 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => AiChatMessageDto)
  messages!: AiChatMessageDto[];
}

export class AiChatResponseDto {
  @ApiProperty()
  reply!: string;

  @ApiProperty()
  model!: string;

  @ApiProperty()
  durationMs!: number;

  @ApiProperty({ type: [String] })
  warnings!: string[];
}
