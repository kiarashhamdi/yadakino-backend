import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { VendorService } from './vendor.service';
import { CreateStoreDto } from '../stores/dto/create-store.dto';
import { CreateProductDto } from '../products/dto/create-product.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('vendor')
export class VendorController {
  constructor(private readonly svc: VendorService) {}

  // Store
  @Post('store')
  registerStore(@CurrentUser('id') id: string, @Body() dto: CreateStoreDto) {
    return this.svc.registerStore(id, dto);
  }

  @Get('store')
  getStore(@CurrentUser('id') id: string) {
    return this.svc.getMyStore(id);
  }

  // Products
  @Get('products')
  getProducts(@CurrentUser('id') id: string) {
    return this.svc.getMyProducts(id);
  }

  @Post('products')
  createProduct(@CurrentUser('id') id: string, @Body() dto: CreateProductDto) {
    return this.svc.createProduct(id, dto);
  }

  @Patch('products/:id')
  updateProduct(
    @CurrentUser('id') ownerId: string,
    @Param('id') productId: string,
    @Body() dto: Partial<CreateProductDto>,
  ) {
    return this.svc.updateProduct(ownerId, productId, dto);
  }

  @Delete('products/:id')
  deleteProduct(@CurrentUser('id') ownerId: string, @Param('id') productId: string) {
    return this.svc.deleteProduct(ownerId, productId);
  }

  @Patch('products/:id/stock')
  updateStock(
    @CurrentUser('id') ownerId: string,
    @Param('id') productId: string,
    @Body('quantity') quantity: number,
  ) {
    return this.svc.updateStock(ownerId, productId, quantity);
  }

  @Patch('products/:id/publish')
  publish(@CurrentUser('id') ownerId: string, @Param('id') productId: string) {
    return this.svc.publishProduct(ownerId, productId);
  }

  // Incoming orders
  @Get('orders')
  getOrders(@CurrentUser('id') id: string) {
    return this.svc.getIncomingOrders(id);
  }
}
