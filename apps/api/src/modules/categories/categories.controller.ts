import { Body, Controller, Get, Logger, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserType } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';

@ApiTags('categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('categories')
export class CategoriesController {
  private readonly logger = new Logger(CategoriesController.name);

  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'List global + family-specific categories' })
  @ApiResponse({ status: 200, description: 'Category list' })
  list(@CurrentUser() user: CurrentUserType) {
    return this.categoriesService.list(user.familyId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a family-specific category' })
  @ApiResponse({ status: 201, description: 'Category created' })
  @ApiResponse({ status: 400, description: 'No family' })
  create(@Body() dto: CreateCategoryDto, @CurrentUser() user: CurrentUserType) {
    this.logger.log(`POST /categories — ${dto.name}`);
    return this.categoriesService.create(dto, user.familyId);
  }
}
