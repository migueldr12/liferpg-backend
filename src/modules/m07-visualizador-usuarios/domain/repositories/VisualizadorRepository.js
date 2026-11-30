class VisualizadorRepository {
  async getAcceptedFriends(userId) {
    throw new Error('Método getAcceptedFriends no implementado');
  }

  async countAcceptedFriends(userId) {
    throw new Error('Método countAcceptedFriends no implementado');
  }

  async findAcceptedFriendshipBetween(userId, targetUserId) {
    throw new Error('Método findAcceptedFriendshipBetween no implementado');
  }

  async deleteFriendship(friendshipId) {
    throw new Error('Método deleteFriendship no implementado');
  }

  async getMirrorProfileData(targetUserId) {
    throw new Error('Método getMirrorProfileData no implementado');
  }

  async getFriendCode(userId) {
    throw new Error('Método getFriendCode no implementado');
  }

  async setFriendCode(userId, code) {
    throw new Error('Método setFriendCode no implementado');
  }

  async findUserByFriendCode(code) {
    throw new Error('Método findUserByFriendCode no implementado');
  }

  async createFriendship({ requesterId, addresseeId, pairKey }) {
    throw new Error('Método createFriendship no implementado');
  }
}

module.exports = { VisualizadorRepository };