import { Body, Controller, Get, Logger, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserType } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateFamilyDto } from './dto/create-family.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { FamiliesService } from './families.service';

@ApiTags('families')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('families')
export class FamiliesController {
  private readonly logger = new Logger(FamiliesController.name);

  constructor(private readonly familiesService: FamiliesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new family (caller becomes ADMIN)' })
  @ApiResponse({ status: 201, description: 'Family created' })
  @ApiResponse({ status: 409, description: 'Already in a family' })
  create(@Body() dto: CreateFamilyDto, @CurrentUser() user: CurrentUserType) {
    this.logger.log(`POST /families — ${user.id}`);
    return this.familiesService.create(dto, user);
  }

  @Get('me')
  @ApiOperation({ summary: "Get current user's family with members" })
  @ApiResponse({ status: 200, description: 'Returns family + members' })
  @ApiResponse({ status: 404, description: 'Not in a family' })
  getMyFamily(@CurrentUser() user: CurrentUserType) {
    return this.familiesService.getMyFamily(user.familyId);
  }

  @Post('invite')
  @ApiOperation({ summary: 'Invite a user to the family by email (ADMIN only)' })
  @ApiResponse({ status: 201, description: 'User added to family' })
  @ApiResponse({ status: 403, description: 'Not an admin' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 409, description: 'User already in a family' })
  inviteMember(@Body() dto: InviteMemberDto, @CurrentUser() user: CurrentUserType) {
    this.logger.log(`POST /families/invite — ${dto.email}`);
    return this.familiesService.inviteMember(dto, user);
  }
}
