import { Body, Controller, Get, Logger, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserType } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BudgetsService } from './budgets.service';
import { CreateBudgetDto } from './dto/create-budget.dto';

@ApiTags('budgets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('budgets')
export class BudgetsController {
  private readonly logger = new Logger(BudgetsController.name);

  constructor(private readonly budgetsService: BudgetsService) {}

  @Get(':year/:month')
  @ApiOperation({ summary: 'Get budget goals with actual spending for a month' })
  @ApiResponse({ status: 200, description: 'Budget status list' })
  getMonthBudgets(
    @Param('year', ParseIntPipe) year: number,
    @Param('month', ParseIntPipe) month: number,
    @CurrentUser() user: CurrentUserType,
  ) {
    return this.budgetsService.getMonthBudgets(year, month, user.familyId);
  }

  @Post()
  @ApiOperation({ summary: 'Set (or update) a monthly budget goal for a category' })
  @ApiResponse({ status: 201, description: 'Budget goal set' })
  createOrUpdate(@Body() dto: CreateBudgetDto, @CurrentUser() user: CurrentUserType) {
    this.logger.log(`POST /budgets — category ${dto.categoryId}, ${dto.year}-${dto.month}`);
    return this.budgetsService.createOrUpdate(dto, user.familyId);
  }
}
