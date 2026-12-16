import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@tour360/shared-contracts';
import { BaseController } from '../../../core/base/base.controller';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  RequirePermissions,
} from '../../../core/common/decorators/auth.decorators';
import { CatalogService } from './catalog.service';
import { InventoryService } from './inventory.service';
import {
  AllocateInventoryInput,
  CreateHeadOfficeProductInput,
  FulfilBranchOrderInput,
  UpdateBranchInventoryInput,
} from '../marketplace.model';
import { OrdersAdminService } from './orders-admin.service';

@ApiTags('admin-branch-marketplace')
@ApiBearerAuth()
@Controller()
export class AdminMarketplaceController extends BaseController {
  constructor(
    private readonly catalogService: CatalogService,
    private readonly inventoryService: InventoryService,
    private readonly ordersAdminService: OrdersAdminService,
  ) {
    super();
  }

  @RequirePermissions(PERMISSIONS.PRODUCT_MANAGE)
  @Post('admin/products')
  createAdminProduct(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: CreateHeadOfficeProductInput,
  ) {
    return this.catalogService.createHeadOfficeProduct(principal.userId, body);
  }

  @RequirePermissions(PERMISSIONS.PRODUCT_MANAGE)
  @Get('admin/products')
  listAdminProducts() {
    return this.catalogService.listAdminProducts();
  }

  @RequirePermissions(PERMISSIONS.PRODUCT_MANAGE)
  @Post('admin/inventory/allocate')
  allocateInventory(@Body() body: AllocateInventoryInput) {
    return this.inventoryService.allocateBranchInventory(body);
  }

  @RequirePermissions(PERMISSIONS.ORDER_READ)
  @Get('admin/orders')
  listAdminOrders() {
    return this.ordersAdminService.listAdminOrders();
  }

  @RequirePermissions(PERMISSIONS.INVENTORY_READ)
  @Get('branch/products')
  listBranchProducts(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.catalogService.listBranchProducts(principal);
  }

  @RequirePermissions(PERMISSIONS.INVENTORY_READ)
  @Get('branch/inventory')
  listBranchInventory(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.inventoryService.listBranchInventory(principal);
  }

  @RequirePermissions(PERMISSIONS.INVENTORY_UPDATE)
  @Patch('branch/inventory/:id')
  updateBranchInventory(
    @Param('id') inventoryId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: UpdateBranchInventoryInput,
  ) {
    return this.inventoryService.updateBranchInventory(inventoryId, principal, body);
  }

  @RequirePermissions(PERMISSIONS.ORDER_READ)
  @Get('branch/orders')
  listBranchOrders(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.ordersAdminService.listBranchOrders(principal);
  }

  @RequirePermissions(PERMISSIONS.ORDER_MANAGE)
  @Patch('branch/orders/:id/fulfil')
  fulfilOrder(
    @Param('id') orderId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: FulfilBranchOrderInput,
  ) {
    return this.ordersAdminService.fulfilBranchOrder(orderId, principal, body);
  }
}
