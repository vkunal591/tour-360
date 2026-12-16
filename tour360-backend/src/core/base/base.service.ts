import { NotFoundException } from '@nestjs/common';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../common/decorators/auth.decorators';
import { assertBranchScope as checkBranchScope } from '../common/utils/scope.util';
import { PrismaService } from '../database/prisma.service';
import { PrismaDelegate } from './base.model';
import { SafeParseable, parseWithSchema } from './base.schema';

export abstract class BaseService<
  TRecord = any,
  TCreate = Record<string, unknown>,
> {
  constructor(
    protected readonly prisma: PrismaService,
    private readonly defaultDelegate?: PrismaDelegate<TRecord>,
    protected readonly entityName = 'Record',
  ) {}

  private resolveDelegate(override?: PrismaDelegate<TRecord>): PrismaDelegate<TRecord> {
    const delegate = override ?? this.defaultDelegate;
    if (!delegate) {
      throw new Error(`${this.entityName} service has no Prisma delegate configured`);
    }
    return delegate;
  }

  protected async findByIdOrThrow(
    id: string,
    options?: {
      include?: unknown;
      select?: unknown;
      delegate?: PrismaDelegate<TRecord>;
      notFoundMessage?: string;
    },
  ): Promise<TRecord> {
    const delegate = this.resolveDelegate(options?.delegate);
    const record = await delegate.findUnique({
      where: { id },
      ...(options?.include ? { include: options.include } : {}),
      ...(options?.select ? { select: options.select } : {}),
    });
    if (!record) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: options?.notFoundMessage ?? `${this.entityName} not found`,
      });
    }
    return record;
  }

  protected async listRecords(args?: {
    where?: unknown;
    include?: unknown;
    select?: unknown;
    orderBy?: unknown;
    take?: number;
    skip?: number;
    delegate?: PrismaDelegate<TRecord>;
  }): Promise<TRecord[]> {
    const delegate = this.resolveDelegate(args?.delegate);
    return delegate.findMany({
      ...(args?.where !== undefined ? { where: args.where } : {}),
      ...(args?.include !== undefined ? { include: args.include } : {}),
      ...(args?.select !== undefined ? { select: args.select } : {}),
      ...(args?.orderBy !== undefined ? { orderBy: args.orderBy } : {}),
      ...(args?.take !== undefined ? { take: args.take } : {}),
      ...(args?.skip !== undefined ? { skip: args.skip } : {}),
    });
  }

  protected async createRecord(
    data: TCreate,
    options?: { include?: unknown; delegate?: PrismaDelegate<TRecord> },
  ): Promise<TRecord> {
    const delegate = this.resolveDelegate(options?.delegate);
    return delegate.create({
      data,
      ...(options?.include ? { include: options.include } : {}),
    });
  }

  protected parse<TSchema extends SafeParseable>(
    schema: TSchema,
    input: unknown,
    message = 'Validation failed',
  ): TSchema extends SafeParseable<infer TOut> ? TOut : any {
    return parseWithSchema(schema, input, message);
  }

  protected assertBranchScope(
    principal: AuthenticatedPrincipal,
    branchId: string,
    message?: string,
  ): void {
    checkBranchScope(principal, branchId, message);
  }
}
