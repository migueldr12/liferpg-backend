const { badRequest, conflict, notFound } = require('../../../../shared/errors/AppError');
const { VinculacionEntity, MAX_PARTY_SIZE } = require('../../domain/entities/Vinculacion.entity');
const { generateFriendCode, normalizeFriendCode } = require('../../domain/friendCode');

class AmistadPorCodigoService {
  constructor(visualizadorRepository) {
    this.repo = visualizadorRepository;
  }

  // Cada persona tiene un código fijo. Se crea la primera vez que se pide (o al registrarse).
  async getOrCreateMyCode(userId) {
    const existing = await this.repo.getFriendCode(userId);
    if (existing) return { code: existing };

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const candidate = generateFriendCode();
      if (await this.repo.findUserByFriendCode(candidate)) continue;
      await this.repo.setFriendCode(userId, candidate);
      return { code: candidate };
    }
    throw conflict('No se pudo crear tu código de amistad. Inténtalo de nuevo.');
  }

  async addFriendByCode(userId, rawBody) {
    const code = normalizeFriendCode(rawBody?.code);
    if (!code) throw badRequest('El código debe tener 8 letras o números, por ejemplo ABCD-2345.');

    const friend = await this.repo.findUserByFriendCode(code);
    if (!friend) throw notFound('Ese código no existe. Revisa con tu amigo que lo escribiste igual.');
    if (String(friend.id) === String(userId)) {
      throw conflict('Ese es tu propio código. Compártelo con tus amigos para que te agreguen.');
    }

    if (await this.repo.findAcceptedFriendshipBetween(userId, friend.id)) {
      throw conflict(`${friend.displayName} ya forma parte de tu party.`);
    }
    const [mine, theirs] = await Promise.all([
      this.repo.countAcceptedFriends(userId),
      this.repo.countAcceptedFriends(friend.id),
    ]);
    if (mine >= MAX_PARTY_SIZE) {
      throw conflict(`Tu party está llena (${MAX_PARTY_SIZE} amigos). Quita a alguien para agregar más.`);
    }
    if (theirs >= MAX_PARTY_SIZE) {
      throw conflict(`La party de ${friend.displayName} está llena (${MAX_PARTY_SIZE} amigos).`);
    }

    const friendship = await this.repo.createFriendship({
      requesterId: userId,
      addresseeId: friend.id,
      pairKey: VinculacionEntity.buildPairKey(userId, friend.id),
    });
    return { linked: true, friendshipId: friendship.id, friendId: friend.id, friendName: friend.displayName };
  }
}

module.exports = { AmistadPorCodigoService };
