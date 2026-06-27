import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserType } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ListExpensesDto } from './dto/list-expenses.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ExpensesService } from './expenses.service';

@ApiTags('expenses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('expenses')
export class ExpensesController {
  private readonly logger = new Logger(ExpensesController.name);

  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  @ApiOperation({ summary: 'Create an expense' })
  @ApiResponse({ status: 201, description: 'Expense created' })
  create(@Body() dto: CreateExpenseDto, @CurrentUser() user: CurrentUserType) {
    this.logger.log(`POST /expenses — user ${user.id}`);
    return this.expensesService.create(dto, user.id, user.familyId);
  }

  @Get()
  @ApiOperation({ summary: 'List expenses with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Paginated expense list' })
  list(@Query() query: ListExpensesDto, @CurrentUser() user: CurrentUserType) {
    return this.expensesService.list(query, user.familyId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single expense' })
  @ApiResponse({ status: 200, description: 'Expense' })
  @ApiResponse({ status: 404, description: 'Not found' })
  findOne(@Param('id') id: string, @CurrentUser() user: CurrentUserType) {
    return this.expensesService.findOne(id, user.familyId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an expense (owner only)' })
  @ApiResponse({ status: 200, description: 'Updated expense' })
  @ApiResponse({ status: 403, description: 'Not the owner' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateExpenseDto,
    @CurrentUser() user: CurrentUserType,
  ) {
    this.logger.log(`PATCH /expenses/${id}`);
    return this.expensesService.update(id, dto, user.id, user.familyId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an expense (owner only)' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 403, description: 'Not the owner' })
  remove(@Param('id') id: string, @CurrentUser() user: CurrentUserType) {
    this.logger.log(`DELETE /expenses/${id}`);
    return this.expensesService.remove(id, user.id, user.familyId);
  }
}
