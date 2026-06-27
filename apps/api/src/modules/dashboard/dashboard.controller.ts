import { Controller, Get, Logger, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserType } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  private readonly logger = new Logger(DashboardController.name);

  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Dashboard summary: spending, budgets, bills for current month' })
  @ApiResponse({ status: 200, description: 'Dashboard summary' })
  getSummary(@CurrentUser() user: CurrentUserType) {
    this.logger.log(`GET /dashboard/summary — family ${user.familyId}`);
    return this.dashboardService.getSummary(user.familyId);
  }
}
