const mongoose = require('mongoose');
const plugin = require('./plugin');

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
  subject: { type: String, trim: true, maxlength: 140, default: '' },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
}, { timestamps: true });

plugin(schema, (doc, ret) => { ret.date = new Date(ret.createdAt).toISOString().slice(0, 10); });
module.exports = mongoose.model('ContactMessage', schema);
