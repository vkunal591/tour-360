import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BaseController } from '../../core/base/base.controller';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
} from '../../core/common/decorators/auth.decorators';
import { CartService } from './helpers/cart.service';
import { CatalogService } from './helpers/catalog.service';
import {
  AddCartItemInput,
  CheckoutOrderInput,
  ProductListQuery,
} from './marketplace.model';
import { OrdersService } from './helpers/orders.service';

@ApiTags('marketplace-and-orders')
@Controller()
export class MarketplaceController extends BaseController {
  constructor(
    private readonly catalogService: CatalogService,
    private readonly cartService: CartService,
    private readonly ordersService: OrdersService,
  ) {
    super();
  }

  @Public()
  @Get('products')
  listProducts(@Query() query: ProductListQuery) {
    return this.catalogService.listPublishedProducts(query);
  }

  @Public()
  @Get('destinations/:id/products')
  listDestinationProducts(@Param('id') destinationId: string) {
    return this.catalogService.listPublishedProducts({ destinationId });
  }

  @Public()
  @Get('products/:id')
  getProductDetail(@Param('id') id: string) {
    return this.catalogService.getPublishedProductDetail(id);
  }

  @ApiBearerAuth()
  @Get('cart')
  getCart(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.cartService.getCart(principal.userId);
  }

  @ApiBearerAuth()
  @Post('cart/items')
  addCartItem(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: AddCartItemInput,
  ) {
    return this.cartService.addCartItem(principal.userId, body);
  }

  @ApiBearerAuth()
  @Patch('cart/items/:itemId')
  updateCartItem(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('itemId') itemId: string,
    @Body() body: { qty: number },
  ) {
    return this.cartService.updateCartItem(principal.userId, itemId, body.qty);
  }

  @ApiBearerAuth()
  @Delete('cart/items/:itemId')
  removeCartItem(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('itemId') itemId: string,
  ) {
    return this.cartService.removeCartItem(principal.userId, itemId);
  }

  @ApiBearerAuth()
  @Post('orders')
  checkoutOrder(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: CheckoutOrderInput,
  ) {
    return this.ordersService.checkoutOrder(principal.userId, body);
  }

  @ApiBearerAuth()
  @Get('orders')
  listCustomerOrders(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.ordersService.listCustomerOrders(principal.userId);
  }

  @ApiBearerAuth()
  @Get('orders/:id')
  getCustomerOrder(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
  ) {
    return this.ordersService.getCustomerOrder(principal.userId, id);
  }

  @ApiBearerAuth()
  @Get('orders/:id/tracking')
  getOrderTracking(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
  ) {
    return this.ordersService.getOrderTracking(principal.userId, id);
  }

  @ApiBearerAuth()
  @Post('orders/:id/return-request')
  requestReturn(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() body: { reason: string },
  ) {
    return this.ordersService.requestOrderReturn(principal.userId, id, body.reason);
  }
}
