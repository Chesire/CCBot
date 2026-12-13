const { Sequelize } = require("sequelize");
const {
  UserYearEvent,
  ChannelYearEvent,
} = require("../../../core/data/eventdb");

/**
 * Totals are summed per id because findOrCreate in the event service is not
 * backed by a unique constraint, so duplicate rows for the same id are possible.
 */
async function _findTotals(model, idColumn, year, eventType) {
  const rows = await model.findAll({
    attributes: [
      idColumn,
      [Sequelize.fn("SUM", Sequelize.col("count")), "total"],
    ],
    where: { year: year, eventtype: eventType },
    group: [idColumn],
    order: [
      [Sequelize.literal("total"), "DESC"],
      [idColumn, "ASC"],
    ],
    raw: true,
  });

  return rows
    .map((row) => ({ id: String(row[idColumn]), total: Number(row.total) }))
    .filter((row) => row.total > 0);
}

const wrappedRepository = {
  /**
   * Returns every user with a count for the event type, highest first
   */
  async findUserTotals(year, eventType) {
    return await _findTotals(UserYearEvent, "userid", year, eventType);
  },

  /**
   * Returns every channel with a count for the event type, highest first
   */
  async findChannelTotals(year, eventType) {
    return await _findTotals(ChannelYearEvent, "channelid", year, eventType);
  },
};

module.exports = wrappedRepository;
