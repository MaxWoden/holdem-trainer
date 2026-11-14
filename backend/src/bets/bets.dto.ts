import { IsInt, IsUUID, Min } from "class-validator";

export class BetPreviewDto {
  @IsUUID()
  userId!: string;

  @IsInt()
  @Min(1)
  amountCents!: number;
}
