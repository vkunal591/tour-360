import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { GeoNodeType } from '@prisma/client';
import { PERMISSIONS } from '@tour360/shared-contracts';
import { Public, RequirePermissions } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('geo')
@Controller()
export class GeoController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('geo/hierarchy')
  async getHierarchy() {
    return this.prisma.geoNode.findMany({
      where: { isServiceActive: true },
      orderBy: [{ nodeType: 'asc' }, { name: 'asc' }],
    });
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GEO_MANAGE)
  @Post('admin/geo/countries')
  async createCountry(
    @Body() body: { name: string; isoCode: string; defaultTimezone?: string; defaultCurrency?: string },
  ) {
    return this.prisma.geoNode.create({
      data: {
        nodeType: GeoNodeType.country,
        name: body.name,
        isoCode: body.isoCode,
        defaultTimezone: body.defaultTimezone ?? 'UTC',
        defaultCurrency: body.defaultCurrency ?? 'USD',
      },
    });
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GEO_MANAGE)
  @Post('admin/geo/states')
  async createState(@Body() body: { name: string; parentId: string }) {
    return this.prisma.geoNode.create({
      data: {
        nodeType: GeoNodeType.state,
        name: body.name,
        parentId: body.parentId,
      },
    });
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GEO_MANAGE)
  @Post('admin/geo/cities')
  async createCity(@Body() body: { name: string; parentId: string; defaultTimezone?: string }) {
    return this.prisma.geoNode.create({
      data: {
        nodeType: GeoNodeType.city,
        name: body.name,
        parentId: body.parentId,
        defaultTimezone: body.defaultTimezone ?? 'UTC',
      },
    });
  }
}
