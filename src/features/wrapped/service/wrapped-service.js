const wrappedRepository = require("../data/wrapped-repository");
const challengeRepository = require("../../challenge/data/challenge-repository");
const {
  USER_EVENT_TYPES,
  CHANNEL_EVENT_TYPES,
} = require("../../../core/services/event-service");
const UserFetcher = require("../../../core/utils/user-fetcher");

const _userLeaderboardSize = 10;
const _channelLeaderboardSize = 5;

const wrappedService = {
  /**
   * Wrapped season runs from Christmas day to the end of January
   */
  isWrappedSeason(now = new Date()) {
    const month = now.getMonth();
    return (month === 11 && now.getDate() >= 25) || month === 0;
  },

  /**
   * January shows the year that has just ended
   */
  getWrappedYear(now = new Date()) {
    return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  },

  async getServerWrapped(guild, client) {
    const year = this.getWrappedYear();
    console.log(`[WrappedService] building server wrapped for ${year}`);

    const [userTotals, channels, challengeCounts] = await Promise.all([
      this._findAllUserTotals(year),
      wrappedRepository.findChannelTotals(
        year,
        CHANNEL_EVENT_TYPES.CHANNEL_MESSAGE_COUNT,
      ),
      challengeRepository.countByTimeframe(),
    ]);
    const { messages, shamed, missed, lost } = userTotals;

    const topRows = {
      messages: this._rank(messages).slice(0, _userLeaderboardSize),
      shamed: this._rank(shamed).slice(0, _userLeaderboardSize),
      missed: this._rank(missed).slice(0, _userLeaderboardSize),
      lost: this._rank(lost).slice(0, _userLeaderboardSize),
    };

    const userIds = new Set(
      Object.values(topRows)
        .flat()
        .map((row) => row.id),
    );
    const userMap = await UserFetcher.fetchUsersByIds(
      Array.from(userIds),
      guild,
      client,
    );
    const toUserEntry = (row) => ({
      id: row.id,
      name: userMap[row.id].displayName,
      avatarURL: userMap[row.id].displayAvatarURL?.() ?? null,
      count: row.total,
      rank: row.rank,
    });

    return {
      year: year,
      totals: {
        messages: this._sum(messages),
        activeMembers: messages.length,
        activeChannels: channels.length,
        shamed: this._sum(shamed),
        missed: this._sum(missed),
        lost: this._sum(lost),
      },
      challenges: this._toTimeframeCounts(challengeCounts),
      leaderboards: {
        messages: topRows.messages.map(toUserEntry),
        shamed: topRows.shamed.map(toUserEntry),
        missed: topRows.missed.map(toUserEntry),
        lost: topRows.lost.map(toUserEntry),
      },
      channels: this._rank(channels)
        .slice(0, _channelLeaderboardSize)
        .map((row) => ({ id: row.id, count: row.total, rank: row.rank })),
    };
  },

  async getUserWrapped(userId) {
    const year = this.getWrappedYear();
    console.log(`[WrappedService] building wrapped for ${userId} in ${year}`);

    const { messages, shamed, missed, lost } =
      await this._findAllUserTotals(year);

    return {
      year: year,
      serverMessages: this._sum(messages),
      messages: this._statFor(messages, userId),
      shamed: this._statFor(shamed, userId),
      missed: this._statFor(missed, userId),
      lost: this._statFor(lost, userId),
    };
  },

  async _findAllUserTotals(year) {
    const [messages, shamed, missed, lost] = await Promise.all(
      [
        USER_EVENT_TYPES.USER_MESSAGE_COUNT,
        USER_EVENT_TYPES.USER_SHAMED_COUNT,
        USER_EVENT_TYPES.USER_MISSED_CHALLENGES,
        USER_EVENT_TYPES.USER_TIMES_LOST,
      ].map((eventType) => wrappedRepository.findUserTotals(year, eventType)),
    );
    return { messages, shamed, missed, lost };
  },

  _sum(rows) {
    return rows.reduce((total, row) => total + row.total, 0);
  },

  /**
   * Adds a competition rank to rows sorted highest first, so ties share a rank
   */
  _rank(rows) {
    let rank = 0;
    return rows.map((row, i) => {
      if (i === 0 || rows[i - 1].total !== row.total) {
        rank = i + 1;
      }
      return { ...row, rank: rank };
    });
  },

  _statFor(rows, userId) {
    const row = this._rank(rows).find((r) => r.id === userId);
    return row
      ? { count: row.total, rank: row.rank, outOf: rows.length }
      : { count: 0, rank: null, outOf: rows.length };
  },

  _toTimeframeCounts(groupedCounts) {
    const counts = { daily: 0, weekly: 0, monthly: 0 };
    for (const { timeframe, count } of groupedCounts) {
      if (timeframe in counts) {
        counts[timeframe] = count;
      }
    }
    return counts;
  },
};

module.exports = wrappedService;
