import { IsInt, IsUUID, Min } from "class-validator";

export class BetPreviewDto {
  @IsInt()
  @Min(1)
  amountCents!: number;
}
