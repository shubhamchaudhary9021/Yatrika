/** Shared JSON shape: _id -> id (string), hide internals, date-only strings where the UI expects them. */
module.exports = function jsonPlugin(schema, extra) {
  schema.set('toJSON', {
    versionKey: false,
    transform(doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.passwordHash;
      delete ret.tokenVersion;
      if (extra) extra(doc, ret);
      return ret;
    },
  });
};
