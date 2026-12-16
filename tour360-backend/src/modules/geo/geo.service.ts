import { Injectable } from '@nestjs/common';
import { GeoNodeType } from '@prisma/client';
import { BaseService } from '../../core/base/base.service';
import { PrismaService } from '../../core/database/prisma.service';
import { CreateCityInput, CreateCountryInput, CreateStateInput } from './geo.model';
import { createCitySchema, createCountrySchema, createStateSchema } from './geo.schema';

@Injectable()
export class GeoService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.geoNode, 'GeoNode');
  }

  getHierarchy() {
    return this.listRecords({
      where: { isServiceActive: true },
      orderBy: [{ nodeType: 'asc' }, { name: 'asc' }],
    });
  }

  createCountry(input: CreateCountryInput) {
    const data = this.parse(createCountrySchema, input, 'Invalid country payload');
    return this.createRecord({
      nodeType: GeoNodeType.country,
      name: data.name,
      isoCode: data.isoCode,
      defaultTimezone: data.defaultTimezone,
      defaultCurrency: data.defaultCurrency,
    });
  }

  createState(input: CreateStateInput) {
    const data = this.parse(createStateSchema, input, 'Invalid state payload');
    return this.createRecord({
      nodeType: GeoNodeType.state,
      name: data.name,
      parentId: data.parentId,
    });
  }

  createCity(input: CreateCityInput) {
    const data = this.parse(createCitySchema, input, 'Invalid city payload');
    return this.createRecord({
      nodeType: GeoNodeType.city,
      name: data.name,
      parentId: data.parentId,
      defaultTimezone: data.defaultTimezone,
    });
  }
}
