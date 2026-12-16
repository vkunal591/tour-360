import { Injectable } from '@nestjs/common';
import { BaseService } from '../../../core/base/base.service';
import { PrismaService } from '../../../core/database/prisma.service';
import { CreateFranchiseInput } from '../branches.model';
import { createFranchiseSchema } from '../branches.schema';

@Injectable()
export class FranchiseService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.franchise, 'Franchise');
  }

  async listFranchises() {
    const list = await this.prisma.franchise.findMany({
      include: { branch: { select: { id: true, name: true, branchCode: true, status: true } } },
      orderBy: { createdAtUtc: 'desc' },
    });
    return list.map((f) => ({
      ...f,
      franchiseFeeMinor: Number(f.franchiseFeeMinor),
      securityDepositMinor: Number(f.securityDepositMinor),
    }));
  }

  async createFranchise(body: CreateFranchiseInput) {
    const data = this.parse(createFranchiseSchema, body, 'Invalid franchise payload');
    await this.findByIdOrThrow(data.branchId, {
      delegate: this.prisma.branch,
      notFoundMessage: 'Branch not found',
    });
    const created = await this.prisma.franchise.create({
      data: {
        branchId: data.branchId,
        legalEntityName: data.legalEntityName,
        agreementDocKey: data.agreementDocKey ?? null,
        agreementStartAtUtc: data.agreementStartAtUtc
          ? new Date(data.agreementStartAtUtc)
          : new Date(),
        agreementEndAtUtc: data.agreementEndAtUtc
          ? new Date(data.agreementEndAtUtc)
          : new Date(Date.now() + 365 * 86400_000),
        franchiseFeeMinor: BigInt(data.franchiseFeeMinor ?? 500000),
        securityDepositMinor: BigInt(data.securityDepositMinor ?? 250000),
        currency: (data.currency ?? 'USD').toUpperCase(),
        platformShareBps: data.platformShareBps ?? 2000,
        franchiseShareBps: data.franchiseShareBps ?? 8000,
        renewalStatus: 'active',
      },
      include: { branch: { select: { id: true, name: true, branchCode: true, status: true } } },
    });
    return {
      ...created,
      franchiseFeeMinor: Number(created.franchiseFeeMinor),
      securityDepositMinor: Number(created.securityDepositMinor),
    };
  }

  async approveFranchise(franchiseId: string) {
    const existing = await this.findByIdOrThrow(franchiseId, {
      notFoundMessage: 'Franchise not found',
    });
    return this.prisma.$transaction(async (tx) => {
      await tx.branch.update({
        where: { id: existing.branchId },
        data: { status: 'approved' },
      });
      const updated = await tx.franchise.update({
        where: { id: franchiseId },
        data: { renewalStatus: 'active' },
      });
      return {
        ...updated,
        franchiseFeeMinor: Number(updated.franchiseFeeMinor),
        securityDepositMinor: Number(updated.securityDepositMinor),
      };
    });
  }
}
