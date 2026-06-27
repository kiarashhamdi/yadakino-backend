import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductsQueryDto } from './dto/products-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('products')
export class ProductsController {
  constructor(private readonly svc: ProductsService) {}

  // Public
  @Get()         findAll(@Query() query: ProductsQueryDto)  { return this.svc.findAll(query); }
  @Get(':slug')  findOne(@Param('slug') slug: string)        { return this.svc.findOne(slug);  }

  // Vendor only
  @Post()
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser('id') ownerId: string, @Body() dto: CreateProductDto) {
    return this.svc.create(ownerId, dto);
  }

  @Patch(':id/stock')
  @UseGuards(JwtAuthGuard)
  updateStock(
    @CurrentUser('id') ownerId: string,
    @Param('id') id: string,
    @Body('quantity') qty: number,
  ) { return this.svc.updateStock(ownerId, id, qty); }

  @Patch(':id/publish')
  @UseGuards(JwtAuthGuard)
  publish(@CurrentUser('id') ownerId: string, @Param('id') id: string) {
    return this.svc.publish(ownerId, id);
  }
}
