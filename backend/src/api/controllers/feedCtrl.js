const { getUserRepo, getFeedRepo, getProducer } = require('../services/layerGateway');

const getUserFeed = async (req, res) => {
  const userId = req.validated?.params?.userId ?? Number(req.params.userId);
  const limit = req.validated?.query?.limit ?? 20;
  const offset = req.validated?.query?.offset ?? 0;

  const user = await getUserRepo().findUserById(userId);
  if (!user) {
    const err = new Error(`User with id ${userId} was not found.`);
    err.statusCode = 404;
    err.code = 'USER_NOT_FOUND';
    throw err;
  }

  const items = await getFeedRepo().getUserFeed(userId, limit, offset);

  res.status(200).json({
    success: true,
    userId,
    count: items.length,
    data: items,
  });
};

const getRecentEvents = async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const events = await getProducer().getRecentEvents(limit);

  res.status(200).json({
    success: true,
    count: events.length,
    data: events,
  });
};

module.exports = { getUserFeed, getRecentEvents };