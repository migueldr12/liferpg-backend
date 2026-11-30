const { asyncHandler } = require('../../../../shared/utils/asyncHandler');
const { userIdFromRequest } = require('../../../../shared/middlewares/currentUser');
const { env } = require('../../../../config/env');
const { PrismaVisualizadorRepository } = require('../../infrastructure/repositories/PrismaVisualizadorRepository');
const { GetListaPartyService } = require('../../application/services/GetListaParty.service');
const { GetPerfilEspejoService } = require('../../application/services/GetPerfilEspejo.service');
const { AmistadPorCodigoService } = require('../../application/services/AmistadPorCodigo.service');

const repository = new PrismaVisualizadorRepository();
const getListaPartyService = new GetListaPartyService(repository);
const getPerfilEspejoService = new GetPerfilEspejoService(repository);
const amistadService = new AmistadPorCodigoService(repository);

// Mismo criterio que los demás módulos: sesión de Firebase, o encabezado de pruebas fuera de producción.
function resolveUserId(req) {
  return userIdFromRequest(req, { allowDevHeader: env.allowDevAuth, devUserId: env.devUserId });
}

const getParty = asyncHandler(async (req, res) => {
  const userId = resolveUserId(req);
  const result = await getListaPartyService.execute(userId, {
    q: req.query.q,
    sort: req.query.sort,
  });
  res.json(result);
});

const removeFriend = asyncHandler(async (req, res) => {
  const userId = resolveUserId(req);
  const result = await getListaPartyService.removeFriend(userId, req.params.friendId);
  res.json(result);
});

const getPerfilEspejo = asyncHandler(async (req, res) => {
  const viewerId = resolveUserId(req);
  const result = await getPerfilEspejoService.execute(viewerId, req.params.friendId);
  res.json(result);
});

const getMiCodigo = asyncHandler(async (req, res) => {
  res.json(await amistadService.getOrCreateMyCode(resolveUserId(req)));
});

const addAmigo = asyncHandler(async (req, res) => {
  res.status(201).json(await amistadService.addFriendByCode(resolveUserId(req), req.body));
});

module.exports = {
  getParty,
  removeFriend,
  getPerfilEspejo,
  getMiCodigo,
  addAmigo,
};
