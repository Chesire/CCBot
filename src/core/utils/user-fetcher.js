class UserFetcher {
  /**
   * Resolves ids to guild members first so server nicknames are used,
   * falling back to the global user for anyone who has left the guild
   */
  static async fetchUsersByIds(userIds, guild, client) {
    const userMap = {};
    if (userIds.length === 0) {
      return userMap;
    }

    try {
      console.log(`[UserFetcher] fetching ${userIds.length} guild members...`);
      const members = await guild.members.fetch({ user: userIds });
      members.forEach((member) => {
        userMap[member.id] = member;
      });
    } catch (error) {
      console.log(
        `[UserFetcher] Failed to fetch guild members: ${error.message}`,
      );
    }

    for (const userId of userIds.filter((id) => !userMap[id])) {
      try {
        console.log(
          `[UserFetcher] ${userId} not in guild, fetching from client...`,
        );
        userMap[userId] = await client.users.fetch(userId);
      } catch (error) {
        console.log(`[UserFetcher] Failed to fetch user: ${error.message}`);
        userMap[userId] = {
          id: userId,
          username: `User ${userId}`,
          displayName: `User ${userId}`,
          bot: false,
          avatar: null,
        };
      }
    }

    return userMap;
  }
}

module.exports = UserFetcher;
