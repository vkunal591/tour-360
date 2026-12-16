import { Module } from '@nestjs/common';
import { AdminMarketplaceController } from './helpers/admin-marketplace.controller';
import { CartService } from './helpers/cart.service';
import { CatalogService } from './helpers/catalog.service';
import { InventoryService } from './helpers/inventory.service';
import { MarketplaceController } from './marketplace.controller';
import { MarketplaceService } from './marketplace.service';
import { OrdersAdminService } from './helpers/orders-admin.service';
import { OrdersService } from './helpers/orders.service';

@Module({
  controllers: [MarketplaceController, AdminMarketplaceController],
  providers: [
    CatalogService,
    InventoryService,
    CartService,
    OrdersService,
    OrdersAdminService,
    MarketplaceService,
  ],
  exports: [MarketplaceService],
})
export class MarketplaceModule {}
