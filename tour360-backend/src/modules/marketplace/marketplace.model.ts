export type {
  AddCartItemInput,
  AllocateInventoryInput,
  CheckoutOrderInput,
  CreateHeadOfficeProductInput,
  FulfilBranchOrderInput,
  UpdateBranchInventoryInput,
} from './marketplace.schema';

export interface ProductListQuery {
  destinationId?: string;
  category?: string;
  q?: string;
}
