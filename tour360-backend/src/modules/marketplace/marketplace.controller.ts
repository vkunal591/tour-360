import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@tour360/shared-contracts';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { MarketplaceService } from './marketplace.service';

@ApiTags('marketplace-and-orders')
@Controller()
export class MarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  @Public()
  @Get('products')
  listProducts(
    @Query() query: { destinationId?: string; category?: string; q?: string },
  ) {
    return this.marketplaceService.listPublishedProducts(query);
  }

  @Public()
  @Get('destinations/:id/products')
  listDestinationProducts(@Param('id') destinationId: string) {
    return this.marketplaceService.listPublishedProducts({ destinationId });
  }

  @Public()
  @Get('products/:id')
  getProductDetail(@Param('id') id: string) {
    return this.marketplaceService.getPublishedProductDetail(id);
  }

  @ApiBearerAuth()
  @Get('cart')
  getCart(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.marketplaceService.getCart(principal.userId);
  }

  @ApiBearerAuth()
  @Post('cart/items')
  addCartItem(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: { productId: string; variantId?: string; qty: number },
  ) {
    return this.marketplaceService.addCartItem(principal.userId, body);
  }

  @ApiBearerAuth()
  @Patch('cart/items/:itemId')
  updateCartItem(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('itemId') itemId: string,
    @Body() body: { qty: number },
  ) {
    return this.marketplaceService.updateCartItem(principal.userId, itemId, body.qty);
  }

  @ApiBearerAuth()
  @Delete('cart/items/:itemId')
  removeCartItem(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('itemId') itemId: string,
  ) {
    return this.marketplaceService.removeCartItem(principal.userId, itemId);
  }

  @ApiBearerAuth()
  @Post('orders')
  checkoutOrder(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      shippingAddress: {
        fullName: string;
        line1: string;
        city: string;
        countryCode: string;
        postalCode: string;
      };
      items?: Array<{ productId: string; variantId?: string; qty: number }>;
    },
  ) {
    return this.marketplaceService.checkoutOrder(principal.userId, body);
  }

  @ApiBearerAuth()
  @Get('orders')
  listCustomerOrders(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.marketplaceService.listCustomerOrders(principal.userId);
  }

  @ApiBearerAuth()
  @Get('orders/:id')
  getCustomerOrder(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
  ) {
    return this.marketplaceService.getCustomerOrder(principal.userId, id);
  }

  @ApiBearerAuth()
  @Get('orders/:id/tracking')
  getOrderTracking(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
  ) {
    return this.marketplaceService.getOrderTracking(principal.userId, id);
  }

  @ApiBearerAuth()
  @Post('orders/:id/return-request')
  requestReturn(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() body: { reason: string },
  ) {
    return this.marketplaceService.requestOrderReturn(principal.userId, id, body.reason);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PRODUCT_MANAGE)
  @Post('admin/products')
  createAdminProduct(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      destinationId: string;
      sku?: string;
      title: string;
      category: string;
      description: string;
      variantsJson?: unknown[];
      basePriceMinor: number;
      baseCurrency: string;
      countryPricing?: unknown[];
      weightGrams: number;
      publishImmediately?: boolean;
    },
  ) {
    return this.marketplaceService.createHeadOfficeProduct(principal.userId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PRODUCT_MANAGE)
  @Get('admin/products')
  listAdminProducts() {
    return this.marketplaceService.listAdminProducts();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PRODUCT_MANAGE)
  @Post('admin/inventory/allocate')
  allocateInventory(
    @Body()
    body: {
      branchId: string;
      productId: string;
      variantId?: string;
      allocatedQty: number;
      fulfilmentCountries?: string[];
    },
  ) {
    return this.marketplaceService.allocateBranchInventory(body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.ORDER_READ)
  @Get('admin/orders')
  listAdminOrders() {
    return this.marketplaceService.listAdminOrders();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.INVENTORY_READ)
  @Get('branch/products')
  listBranchProducts(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.marketplaceService.listBranchProducts(principal);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.INVENTORY_READ)
  @Get('branch/inventory')
  listBranchInventory(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.marketplaceService.listBranchInventory(principal);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.INVENTORY_UPDATE)
  @Patch('branch/inventory/:id')
  updateBranchInventory(
    @Param('id') inventoryId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: { allocatedQty?: number; fulfilmentCountries?: string[] },
  ) {
    return this.marketplaceService.updateBranchInventory(inventoryId, principal, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.ORDER_READ)
  @Get('branch/orders')
  listBranchOrders(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.marketplaceService.listBranchOrders(principal);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.ORDER_MANAGE)
  @Patch('branch/orders/:id/fulfil')
  fulfilOrder(
    @Param('id') orderId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      status: 'packing' | 'shipped' | 'delivered';
      trackingNumber?: string;
      carrier?: string;
    },
  ) {
    return this.marketplaceService.fulfilBranchOrder(orderId, principal, body);
  }
}
