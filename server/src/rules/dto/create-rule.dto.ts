import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** 添加 IP / 应用 / 域名规则的请求体。 */
export class CreateRuleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  value: string;
}
