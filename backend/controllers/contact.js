const { ContactMessage } = require('../models');
const asyncHandler = require('../utils/asyncHandler');

exports.send = asyncHandler(async (req, res) => {
  await ContactMessage.create(req.body);
  res.status(201).json({ message: 'Message received' });
});
