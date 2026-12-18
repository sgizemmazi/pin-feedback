import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsString, IsUrl, Matches, MaxLength, MinLength } from 'class-validator';

/** Boş yazı "alan boş" demektir: veritabanına null olarak gider. */
const emptyToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

const GITHUB_REPO = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;
const JIRA_KEY = /^[A-Z][A-Z0-9]{1,9}$/;

export class CreateProjectDto {
  @IsString()
  @MinLength(2, { message: 'Proje adı en az 2 karakter olmalı.' })
  @MaxLength(80)
  name: string;

  /** Eklenti sadece bu sitede çalışır. Örn: https://atolye.com.tr */
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] }, { message: 'Site adresi http:// ya da https:// ile başlamalı.' })
  siteUrl: string;

  /** Örn: "sgizemmazi/pin-feedback". Boşsa onaylanan değişiklikler task olur. */
  @IsOptional()
  @Transform(emptyToNull)
  @Matches(GITHUB_REPO, { message: 'GitHub reposu "kullanıcı/repo" biçiminde olmalı.' })
  githubRepo?: string | null;

  /** Örn: "ATL". Boşsa task'lar Jira'ya gitmez. */
  @IsOptional()
  @Transform(emptyToNull)
  @Matches(JIRA_KEY, { message: 'Jira proje anahtarı büyük harflerle olmalı. Örn: ATL' })
  jiraProjectKey?: string | null;
}

/** Düzenlemede her alan isteğe bağlı: sadece gönderilen alan değişir. */
export class UpdateProjectDto {
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Proje adı en az 2 karakter olmalı.' })
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] }, { message: 'Site adresi http:// ya da https:// ile başlamalı.' })
  siteUrl?: string;

  @IsOptional()
  @Transform(emptyToNull)
  @Matches(GITHUB_REPO, { message: 'GitHub reposu "kullanıcı/repo" biçiminde olmalı.' })
  githubRepo?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @Matches(JIRA_KEY, { message: 'Jira proje anahtarı büyük harflerle olmalı. Örn: ATL' })
  jiraProjectKey?: string | null;
}

/** Projenin üyeleri (developer ve müşteri). Liste olduğu gibi kaydedilir. */
export class SetMembersDto {
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  userIds: string[];
}
