import {
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';

const publishTargets = ['commit', 'issue_comment', 'discussion', 'wiki', 'telegram'] as const;
export type PublishTarget = (typeof publishTargets)[number];

export class PublishDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentIds?: string[];

  @IsIn(publishTargets)
  target!: PublishTarget;

  @IsOptional()
  @IsString()
  integrationId?: string;

  @IsOptional()
  @IsString()
  repoFullName?: string;

  @IsOptional()
  @IsString()
  branch?: string;

  @IsOptional()
  @IsString()
  path?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  issueNumber?: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-zA-Z0-9_.\-\/]+$/)
  discussionCategory?: string;
}
