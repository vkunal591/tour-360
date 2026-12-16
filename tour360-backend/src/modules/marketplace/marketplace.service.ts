import { Injectable, Optional } from '@nestjs/common';
import { AuthenticatedPrincipal } from '../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../core/database/prisma.service';
import { CartService } from './helpers/cart.service';
import { CatalogService } from './helpers/catalog.service';
import { calculateShippingMinor } from './helpers/marketplace.helpers';
import { InventoryService } from './helpers/inventory.service';
import {
  AddCartItemInput,
  AllocateInventoryInput,
  CheckoutOrderInput,
  CreateHeadOfficeProductInput,
  FulfilBranchOrderInput,
  ProductListQuery,
  UpdateBranchInventoryInput,
} from './marketplace.model';
import { OrdersAdminService } from './helpers/orders-admin.service';
import { OrdersService } from './helpers/orders.service';

@Injectable()
export class MarketplaceService {
  private readonly catalog: CatalogService;
  private readonly inventory: InventoryService;
  private readonly cart: CartService;
  private readonly orders: OrdersService;
  private readonly ordersAdmin: OrdersAdminService;

  constructor(
    prisma: PrismaService,
    @Optional() catalog?: CatalogService,
    @Optional() inventory?: InventoryService,
    @Optional() cart?: CartService,
    @Optional() orders?: OrdersService,
    @Optional() ordersAdmin?: OrdersAdminService,
  ) {
    this.catalog = catalog ?? new CatalogService(prisma);
    this.inventory = inventory ?? new InventoryService(prisma);
    this.cart = cart ?? new CartService(prisma);
    this.orders = orders ?? new OrdersService(prisma);
    this.ordersAdmin = ordersAdmin ?? new OrdersAdminService(prisma);
  }

  calculateShippingMinor(weightGrams: number, countryCode: string): number {
    return calculateShippingMinor(weightGrams, countryCode);
  }

  listPublishedProducts(query: ProductListQuery) {
    return this.catalog.listPublishedProducts(query);
  }

  getPublishedProductDetail(productId: string) {
    return this.catalog.getPublishedProductDetail(productId);
  }

  createHeadOfficeProduct(adminUserId: string, body: CreateHeadOfficeProductInput) {
    return this.catalog.createHeadOfficeProduct(adminUserId, body);
  }

  listAdminProducts() {
    return this.catalog.listAdminProducts();
  }

  allocateBranchInventory(body: AllocateInventoryInput) {
    return this.inventory.allocateBranchInventory(body);
  }

  listBranchProducts(principal: AuthenticatedPrincipal) {
    return this.catalog.listBranchProducts(principal);
  }

  listBranchInventory(principal: AuthenticatedPrincipal) {
    return this.inventory.listBranchInventory(principal);
  }

  updateBranchInventory(
    inventoryId: string,
    principal: AuthenticatedPrincipal,
    body: UpdateBranchInventoryInput,
  ) {
    return this.inventory.updateBranchInventory(inventoryId, principal, body);
  }

  getCart(customerId: string) {
    return this.cart.getCart(customerId);
  }

  addCartItem(customerId: string, body: AddCartItemInput) {
    return this.cart.addCartItem(customerId, body);
  }

  updateCartItem(customerId: string, itemId: string, qty: number) {
    return this.cart.updateCartItem(customerId, itemId, qty);
  }

  removeCartItem(customerId: string, itemId: string) {
    return this.cart.removeCartItem(customerId, itemId);
  }

  checkoutOrder(customerId: string, body: CheckoutOrderInput) {
    return this.orders.checkoutOrder(customerId, body);
  }

  listCustomerOrders(customerId: string) {
    return this.orders.listCustomerOrders(customerId);
  }

  getCustomerOrder(customerId: string, orderId: string) {
    return this.orders.getCustomerOrder(customerId, orderId);
  }

  getOrderTracking(customerId: string, orderId: string) {
    return this.orders.getOrderTracking(customerId, orderId);
  }

  requestOrderReturn(customerId: string, orderId: string, reason: string) {
    return this.orders.requestOrderReturn(customerId, orderId, reason);
  }

  listBranchOrders(principal: AuthenticatedPrincipal) {
    return this.ordersAdmin.listBranchOrders(principal);
  }

  listAdminOrders() {
    return this.ordersAdmin.listAdminOrders();
  }

  fulfilBranchOrder(
    orderId: string,
    principal: AuthenticatedPrincipal,
    body: FulfilBranchOrderInput,
  ) {
    return this.ordersAdmin.fulfilBranchOrder(orderId, principal, body);
  }
}
