const { getUserRepo } = require('../services/layerGateway');

const createUser = async (req, res) => {
  const user = await getUserRepo().createUser(req.body);
  res.status(201).json({
    success: true,
    data: user,
  });
};

const getAllUsers = async (req, res) => {
  const users = await getUserRepo().findAllUsers();
  res.status(200).json({
    success: true,
    count: users.length,
    data: users,
  });
};

const getUserById = async (req, res) => {
  const id = req.validated?.params?.id ?? Number(req.params.id);
  const user = await getUserRepo().findUserById(id);

  if (!user) {
    const err = new Error(`User with id ${id} was not found.`);
    err.statusCode = 404;
    err.code = 'USER_NOT_FOUND';
    throw err;
  }

  res.status(200).json({
    success: true,
    data: user,
  });
};

module.exports = {
  createUser,
  getAllUsers,
  getUserById,
};