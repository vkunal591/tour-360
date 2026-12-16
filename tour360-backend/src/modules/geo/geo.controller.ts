import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@tour360/shared-contracts';
import { BaseController } from '../../core/base/base.controller';
import { Public, RequirePermissions } from '../../core/common/decorators/auth.decorators';
import { CreateCityInput, CreateCountryInput, CreateStateInput } from './geo.model';
import { GeoService } from './geo.service';

@ApiTags('geo')
@Controller()
export class GeoController extends BaseController {
  constructor(private readonly geoService: GeoService) {
    super();
  }

  @Public()
  @Get('geo/hierarchy')
  getHierarchy() {
    return this.geoService.getHierarchy();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GEO_MANAGE)
  @Post('admin/geo/countries')
  createCountry(@Body() body: CreateCountryInput) {
    return this.geoService.createCountry(body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GEO_MANAGE)
  @Post('admin/geo/states')
  createState(@Body() body: CreateStateInput) {
    return this.geoService.createState(body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GEO_MANAGE)
  @Post('admin/geo/cities')
  createCity(@Body() body: CreateCityInput) {
    return this.geoService.createCity(body);
  }
}
