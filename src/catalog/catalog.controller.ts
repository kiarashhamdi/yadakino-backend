import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { CreateCatalogProductDto } from './dto/create-catalog-product.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../../generated/prisma/client.js';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly svc: CatalogService) {}

  // Public
  @Get()
  search(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('brand') brand?: string,
    @Query('modelId') modelId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) { return this.svc.search({ q, category, brand, modelId, page, limit }); }

  @Get(':slug')
  getOne(@Param('slug') slug: string) { return this.svc.getOne(slug); }

  // Authenticated: submit product to catalog
  @Post('submit')
  @UseGuards(JwtAuthGuard)
  submit(@CurrentUser('id') userId: string, @Body() dto: CreateCatalogProductDto) {
    return this.svc.submit(userId, dto);
  }

  // Vendor: manage listings
  @Get('vendor/listings')
  @UseGuards(JwtAuthGuard)
  getMyListings(@CurrentUser('id') ownerId: string) {
    return this.svc.getMyListings(ownerId);
  }

  @Post('vendor/listings')
  @UseGuards(JwtAuthGuard)
  createListing(
    @CurrentUser('id') ownerId: string,
    @Body('catalogProductId') catalogProductId: string,
    @Body('price') price: number,
    @Body('sku') sku?: string,
  ) { return this.svc.createListing(ownerId, catalogProductId, price, sku); }

  @Patch('vendor/listings/:id/stock')
  @UseGuards(JwtAuthGuard)
  updateStock(@CurrentUser('id') ownerId: string, @Param('id') id: string, @Body('quantity') quantity: number) {
    return this.svc.updateListingStock(ownerId, id, quantity);
  }

  @Patch('vendor/listings/:id/price')
  @UseGuards(JwtAuthGuard)
  updatePrice(@CurrentUser('id') ownerId: string, @Param('id') id: string, @Body('price') price: number) {
    return this.svc.updateListingPrice(ownerId, id, price);
  }

  @Patch('vendor/listings/:id/publish')
  @UseGuards(JwtAuthGuard)
  publish(@CurrentUser('id') ownerId: string, @Param('id') id: string) {
    return this.svc.publishListing(ownerId, id);
  }

  @Delete('vendor/listings/:id')
  @UseGuards(JwtAuthGuard)
  deleteListing(@CurrentUser('id') ownerId: string, @Param('id') id: string) {
    return this.svc.deleteListing(ownerId, id);
  }

  // Admin: approve pending catalog products
  @Get('admin/pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  getPending() { return this.svc.getPendingCatalogProducts(); }

  @Patch('admin/:id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  approve(@Param('id') id: string) { return this.svc.approveCatalogProduct(id); }
}
