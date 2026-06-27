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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserType } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BillsService } from './bills.service';
import { CreateBillDto } from './dto/create-bill.dto';

@ApiTags('bills')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bills')
export class BillsController {
  private readonly logger = new Logger(BillsController.name);

  constructor(private readonly billsService: BillsService) {}

  @Get()
  @ApiOperation({ summary: 'List active bills with days until due' })
  @ApiResponse({ status: 200, description: 'Bill list with daysUntilDue' })
  list(@CurrentUser() user: CurrentUserType) {
    return this.billsService.list(user.familyId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a recurring bill' })
  @ApiResponse({ status: 201, description: 'Bill created' })
  create(@Body() dto: CreateBillDto, @CurrentUser() user: CurrentUserType) {
    this.logger.log(`POST /bills — ${dto.name}`);
    return this.billsService.create(dto, user.familyId);
  }

  @Patch(':id/pay')
  @ApiOperation({ summary: 'Mark bill as paid and queue payment processing' })
  @ApiResponse({ status: 200, description: 'Bill marked paid, payment queued' })
  @ApiResponse({ status: 404, description: 'Not found' })
  markPaid(@Param('id') id: string, @CurrentUser() user: CurrentUserType) {
    this.logger.log(`PATCH /bills/${id}/pay`);
    return this.billsService.markPaid(id, user.familyId);
  }

  @Get('jobs/:jobId')
  @ApiOperation({ summary: 'Check bill payment job status' })
  @ApiResponse({ status: 200, description: 'Job status' })
  getJobStatus(@Param('jobId') jobId: string, @CurrentUser() user: CurrentUserType) {
    return this.billsService.getJobStatus(jobId, user.familyId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a bill' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  remove(@Param('id') id: string, @CurrentUser() user: CurrentUserType) {
    this.logger.log(`DELETE /bills/${id}`);
    return this.billsService.remove(id, user.familyId);
  }
}
