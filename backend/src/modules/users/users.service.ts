import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  username: true,
  primaryLanguage: true,
  avatarUrl: true,
  lastSeenAt: true,
  createdAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: PUBLIC_USER_SELECT,
    });
    if (!user) throw new NotFoundException();
    return user;
  }

  updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: PUBLIC_USER_SELECT,
    });
  }

  search(query: string, excludeUserId: string, rawLimit?: number) {
    if (!query?.trim()) return [];
    const limit = Number.isFinite(rawLimit) && (rawLimit as number) > 0 ? (rawLimit as number) : 20;
    return this.prisma.user.findMany({
      where: {
        id: { not: excludeUserId },
        OR: [
          { username: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: Math.min(limit, 50),
      select: {
        id: true,
        username: true,
        primaryLanguage: true,
        avatarUrl: true,
      },
    });
  }
}
