import { BadRequestException } from '@nestjs/common';
import { DEFAULT_PUBLIC_SITE_CONFIG } from '@tour360/shared-contracts';
import { filterPublicSiteConfig } from '../src/modules/operations/helpers/site-config.helper';
import { OperationsService } from '../src/modules/operations/operations.service';

describe('Sprint 10 Operations Public Site Config & Audit', () => {
  it('uses the default public site config when no admin config is stored', async () => {
    const service = new OperationsService({
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
    } as any);

    await expect(service.getAdminSiteConfig()).resolves.toEqual(DEFAULT_PUBLIC_SITE_CONFIG);
  });

  it('filters disabled groups and links from public site config', async () => {
    const config = {
      ...DEFAULT_PUBLIC_SITE_CONFIG,
      headerGroups: [
        {
          ...DEFAULT_PUBLIC_SITE_CONFIG.headerGroups[0],
          links: [
            DEFAULT_PUBLIC_SITE_CONFIG.headerGroups[0].links[0],
            { ...DEFAULT_PUBLIC_SITE_CONFIG.headerGroups[0].links[1], enabled: false },
          ],
        },
        { ...DEFAULT_PUBLIC_SITE_CONFIG.headerGroups[1], enabled: false },
      ],
    };
    const service = new OperationsService({
      platformSetting: { findUnique: jest.fn().mockResolvedValue({ valueJson: config }) },
    } as any);

    const publicConfig = await service.getPublicSiteConfig();
    expect(publicConfig.headerGroups).toHaveLength(1);
    expect(publicConfig.headerGroups[0].links).toHaveLength(1);
  });

  it('persists valid public site config and records an audit diff', async () => {
    const platformSetting = { upsert: jest.fn().mockResolvedValue({}) };
    const auditLog = { create: jest.fn().mockResolvedValue({}) };
    const transaction = { platformSetting, auditLog };
    const prisma = {
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn(async (callback: (tx: typeof transaction) => Promise<void>) =>
        callback(transaction),
      ),
    };
    const service = new OperationsService(prisma as any);

    await expect(service.saveAdminSiteConfig('staff-1', DEFAULT_PUBLIC_SITE_CONFIG)).resolves.toEqual(
      DEFAULT_PUBLIC_SITE_CONFIG,
    );
    expect(platformSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { key: 'public_site_config' },
        update: expect.objectContaining({ updatedByStaffId: 'staff-1' }),
      }),
    );
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorStaffId: 'staff-1',
          resourceType: 'public_site_config',
        }),
      }),
    );
  });

  it('rejects external links in public site config', async () => {
    const service = new OperationsService({} as any);
    const unsafeConfig = {
      ...DEFAULT_PUBLIC_SITE_CONFIG,
      headerGroups: DEFAULT_PUBLIC_SITE_CONFIG.headerGroups.map((group, index) =>
        index === 0
          ? {
              ...group,
              links: group.links.map((link, linkIndex) =>
                linkIndex === 0 ? { ...link, href: 'https://example.com' } : link,
              ),
            }
          : group,
      ),
    };

    await expect(service.saveAdminSiteConfig('staff-1', unsafeConfig)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('filters /virtual-tour/ and /support links by live360 and customerSupport flags', () => {
    const configWithRoutes = {
      ...DEFAULT_PUBLIC_SITE_CONFIG,
      headerGroups: [
        {
          id: 'grp-vr',
          label: 'Virtual Tours',
          href: '/virtual-tour/taj-mahal',
          enabled: true,
          links: [{ id: 'l-vr', label: 'Taj 360', href: '/virtual-tour/taj-mahal', enabled: true }],
        },
        {
          id: 'grp-sup',
          label: 'Support',
          href: '/support',
          enabled: true,
          links: [{ id: 'l-sup', label: 'Help Desk', href: '/support', enabled: true }],
        },
      ],
    };

    const filtered = filterPublicSiteConfig({
      ...configWithRoutes,
      features: { ...configWithRoutes.features, live360: false, customerSupport: false },
    });
    expect(filtered.headerGroups).toHaveLength(0);
  });
});
