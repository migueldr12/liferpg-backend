const { getPrisma } = require('../../../../shared/infrastructure/database/prisma');
const { VisualizadorRepository } = require('../../domain/repositories/VisualizadorRepository');
const { VisualizadorMapper } = require('../mappers/Visualizador.mapper');

class PrismaVisualizadorRepository extends VisualizadorRepository {
  async getAcceptedFriends(userId) {
    const prisma = getPrisma();
    const friendships = await prisma.friendship.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
      include: {
        requester: { include: { profile: true } },
        addressee: { include: { profile: true } },
      },
    });

    return friendships
      .map((f) => {
        const friendUser = String(f.requesterId) === String(userId) ? f.addressee : f.requester;
        if (!friendUser) return null;
        return VisualizadorMapper.toPartyMember(friendUser, f);
      })
      .filter(Boolean);
  }

  async countAcceptedFriends(userId) {
    const prisma = getPrisma();
    return prisma.friendship.count({
      where: {
        status: 'ACCEPTED',
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
    });
  }

  async findAcceptedFriendshipBetween(userId, targetUserId) {
    const prisma = getPrisma();
    return prisma.friendship.findFirst({
      where: {
        status: 'ACCEPTED',
        OR: [
          { requesterId: userId, addresseeId: targetUserId },
          { requesterId: targetUserId, addresseeId: userId },
        ],
      },
    });
  }

  async deleteFriendship(friendshipId) {
    const prisma = getPrisma();
    return prisma.friendship.delete({
      where: { id: friendshipId },
    });
  }

  async getMirrorProfileData(targetUserId) {
    const prisma = getPrisma();
    return prisma.user.findUnique({
      where: { id: targetUserId },
      include: {
        profile: true,
        outfits: { where: { isActive: true }, take: 1 },
        moodLogs: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
  }

  async getFriendCode(userId) {
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { friendCode: true } });
    return user?.friendCode ?? null;
  }

  async setFriendCode(userId, code) {
    const prisma = getPrisma();
    await prisma.user.update({ where: { id: userId }, data: { friendCode: code } });
  }

  async findUserByFriendCode(code) {
    const prisma = getPrisma();
    const user = await prisma.user.findFirst({
      where: { friendCode: code, deletedAt: null },
      select: { id: true, displayName: true },
    });
    return user ?? null;
  }

  async createFriendship({ requesterId, addresseeId, pairKey }) {
    const prisma = getPrisma();
    return prisma.friendship.upsert({
      where: { pairKey },
      update: { status: 'ACCEPTED', acceptedAt: new Date(), endedAt: null },
      create: { requesterId, addresseeId, pairKey, status: 'ACCEPTED', acceptedAt: new Date() },
    });
  }
}

module.exports = { PrismaVisualizadorRepository };