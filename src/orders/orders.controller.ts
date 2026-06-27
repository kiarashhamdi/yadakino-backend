import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly svc: OrdersService) {}

  // Customer
  @Post()
  create(@CurrentUser('id') userId: string, @Body() dto: CreateOrderDto) {
    return this.svc.createFromCart(userId, dto);
  }

  @Get()
  findAll(@CurrentUser('id') userId: string) {
    return this.svc.findAllForUser(userId);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.svc.findOne(userId, id);
  }

  @Patch(':id/cancel')
  cancel(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.svc.cancel(userId, id);
  }

  // Vendor
  @Get('vendor/incoming')
  vendorOrders(@CurrentUser('id') ownerId: string) {
    return this.svc.findForVendor(ownerId);
  }

  @Patch('vendor/:orderId/status')
  updateStatus(
    @CurrentUser('id') ownerId: string,
    @Param('orderId') orderId: string,
    @Body('status') status: string,
  ) {
    return this.svc.updateOrderStatus(ownerId, orderId, status);
  }
}
