const app = require('../server/index');
const { initDatabase } = require('../server/db/migrations');
const { seed } = require('../server/db/seed');

let initPromise = null;

module.exports = async (req, res) => {
  if (!initPromise) {
    initPromise = initDatabase()
      .then(() => seed())
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  await initPromise;
  return app(req, res);
};
