import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly svc: CartService) {}

  @Get()
  getCart(@CurrentUser('id') userId: string) {
    return this.svc.getCart(userId);
  }

  @Post('items')
  addItem(@CurrentUser('id') userId: string, @Body() dto: AddToCartDto) {
    return this.svc.addItem(userId, dto.productId, dto.quantity);
  }

  @Delete('items/:productId')
  removeItem(@CurrentUser('id') userId: string, @Param('productId') productId: string) {
    return this.svc.removeItem(userId, productId);
  }

  @Delete()
  clear(@CurrentUser('id') userId: string) {
    return this.svc.clear(userId);
  }
}
