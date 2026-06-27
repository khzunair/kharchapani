import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(private readonly prisma: PrismaService) {}

  list(familyId: string | null) {
    this.logger.log(`Listing categories for family ${familyId}`);
    return this.prisma.category.findMany({
      where: { OR: [{ familyId: null }, { familyId: familyId ?? undefined }] },
      orderBy: { name: 'asc' },
    });
  }

  async create(dto: CreateCategoryDto, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    this.logger.log(`Creating category "${dto.name}" for family ${familyId}`);
    return this.prisma.category.create({ data: { ...dto, familyId } });
  }
}
