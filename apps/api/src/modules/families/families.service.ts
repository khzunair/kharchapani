import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CurrentUserType } from '../auth/decorators/current-user.decorator';
import { CreateFamilyDto } from './dto/create-family.dto';
import { InviteMemberDto } from './dto/invite-member.dto';

@Injectable()
export class FamiliesService {
  private readonly logger = new Logger(FamiliesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateFamilyDto, user: CurrentUserType) {
    if (user.familyId) {
      throw new ConflictException('You are already in a family');
    }
    this.logger.log(`Creating family "${dto.name}" for user ${user.id}`);

    return this.prisma.$transaction(async (tx) => {
      const family = await tx.family.create({ data: { name: dto.name } });
      await tx.user.update({
        where: { id: user.id },
        data: { familyId: family.id, role: 'ADMIN' },
      });
      return family;
    });
  }

  async getMyFamily(familyId: string | null) {
    if (!familyId) throw new NotFoundException('You are not in a family yet');

    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
      include: {
        users: {
          select: { id: true, email: true, name: true, role: true, createdAt: true },
        },
      },
    });
    if (!family) throw new NotFoundException('Family not found');
    return family;
  }

  async inviteMember(dto: InviteMemberDto, user: CurrentUserType) {
    if (!user.familyId) throw new BadRequestException('You must create a family first');
    if (user.role !== 'ADMIN') throw new ForbiddenException('Only family admins can invite members');

    this.logger.log(`Inviting ${dto.email} to family ${user.familyId}`);

    const invitee = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!invitee) throw new NotFoundException('User not found');
    if (invitee.familyId) throw new ConflictException('User is already in a family');

    return this.prisma.user.update({
      where: { id: invitee.id },
      data: { familyId: user.familyId, role: 'MEMBER' },
      select: { id: true, email: true, name: true, role: true, familyId: true },
    });
  }
}
