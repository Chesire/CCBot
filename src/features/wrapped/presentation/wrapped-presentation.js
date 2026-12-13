const { EmbedBuilder, escapeMarkdown } = require("discord.js");

const _medals = ["🥇", "🥈", "🥉"];
const _brandColor = 0xc100ff;

const wrappedPresentation = {
  _formatNumber(value) {
    return value.toLocaleString("en-GB");
  },

  _percent(part, total) {
    return total > 0 ? Math.round((part / total) * 100) : 0;
  },

  _sumCounts(entries) {
    return entries.reduce((total, entry) => total + entry.count, 0);
  },

  _formatLeaderboard(entries, formatName) {
    if (entries.length === 0) {
      return "Nobody... yet";
    }

    return entries
      .map((entry) => {
        const place = _medals[entry.rank - 1] ?? `${entry.rank}.`;
        return `${place} ${formatName(entry)} · ${this._formatNumber(entry.count)}`;
      })
      .join("\n");
  },

  _formatUserName(entry) {
    return `**${escapeMarkdown(entry.name)}**`;
  },

  _buildLeaderboardEmbed({ title, color, entries, formatName, footer }) {
    const embed = new EmbedBuilder()
      .setTitle(title)
      .setColor(color)
      .setDescription(this._formatLeaderboard(entries, formatName));

    const thumbnail = entries[0]?.avatarURL;
    if (thumbnail) {
      embed.setThumbnail(thumbnail);
    }
    if (entries.length > 0 && footer) {
      embed.setFooter({ text: footer });
    }
    return embed;
  },

  buildOverviewEmbed(wrapped, guild) {
    const { totals, challenges, year } = wrapped;
    const activeChallenges =
      challenges.daily + challenges.weekly + challenges.monthly;
    const hasData = totals.messages > 0;

    const embed = new EmbedBuilder()
      .setTitle(`Server Wrapped ${year}`)
      .setColor(_brandColor)
      .setDescription(
        hasData
          ? `Here's what the server got up to in ${year}.`
          : "The counters are running, but nothing has been recorded for this year yet.",
      )
      .addFields(
        {
          name: "Messages",
          value: this._formatNumber(totals.messages),
          inline: true,
        },
        {
          name: "Active members",
          value: this._formatNumber(totals.activeMembers),
          inline: true,
        },
        {
          name: "Active channels",
          value: this._formatNumber(totals.activeChannels),
          inline: true,
        },
        {
          name: "Times shamed",
          value: this._formatNumber(totals.shamed),
          inline: true,
        },
        {
          name: "Challenges missed",
          value: this._formatNumber(totals.missed),
          inline: true,
        },
        {
          name: "Times lost",
          value: this._formatNumber(totals.lost),
          inline: true,
        },
        {
          name: "Challenges running now",
          value:
            activeChallenges > 0
              ? `**${activeChallenges}** · ${challenges.daily} daily · ${challenges.weekly} weekly · ${challenges.monthly} monthly`
              : "None",
          inline: false,
        },
      )
      .setFooter({ text: `CCBot Wrapped · ${year}` });

    const icon = guild.iconURL();
    if (icon) {
      embed.setThumbnail(icon);
    }
    return embed;
  },

  buildServerWrappedEmbeds(wrapped, guild) {
    const { totals, leaderboards, channels, year } = wrapped;

    return [
      this.buildOverviewEmbed(wrapped, guild),
      this._buildLeaderboardEmbed({
        title: "Most Talkative",
        color: 0x4ecdc4,
        entries: leaderboards.messages,
        formatName: (entry) => this._formatUserName(entry),
        footer: `The top ${leaderboards.messages.length} sent ${this._percent(this._sumCounts(leaderboards.messages), totals.messages)}% of all ${this._formatNumber(totals.messages)} messages`,
      }),
      this._buildLeaderboardEmbed({
        title: "Busiest Channels",
        color: 0x5865f2,
        entries: channels,
        formatName: (entry) => `<#${entry.id}>`,
        footer: `${this._percent(this._sumCounts(channels), totals.messages)}% of messages landed in these ${channels.length} channels`,
      }),
      this._buildLeaderboardEmbed({
        title: "Hall of Shame",
        color: 0xff6b6b,
        entries: leaderboards.shamed,
        formatName: (entry) => this._formatUserName(entry),
        footer: `${this._formatNumber(totals.shamed)} shames handed out in ${year}`,
      }),
      this._buildLeaderboardEmbed({
        title: "Challenges Missed",
        color: 0xffe66d,
        entries: leaderboards.missed,
        formatName: (entry) => this._formatUserName(entry),
        footer: `${this._formatNumber(totals.missed)} missed challenges across the server`,
      }),
      this._buildLeaderboardEmbed({
        title: "Lost The Game",
        color: 0xa8dadc,
        entries: leaderboards.lost,
        formatName: (entry) => this._formatUserName(entry),
        footer: `The game was lost ${this._formatNumber(totals.lost)} times in ${year}`,
      }),
    ];
  },

  _formatUserStat(stat) {
    const count = `**${this._formatNumber(stat.count)}**`;
    return stat.rank ? `${count}\n#${stat.rank} of ${stat.outOf}` : count;
  },

  buildUserWrappedEmbed(wrapped, user) {
    return new EmbedBuilder()
      .setTitle(`${user.displayName}'s ${wrapped.year} Wrapped`)
      .setColor(_brandColor)
      .setThumbnail(user.displayAvatarURL())
      .setDescription(
        `You sent **${this._percent(wrapped.messages.count, wrapped.serverMessages)}%** of every message on the server this year.`,
      )
      .addFields(
        {
          name: "Messages",
          value: this._formatUserStat(wrapped.messages),
          inline: true,
        },
        {
          name: "Times shamed",
          value: this._formatUserStat(wrapped.shamed),
          inline: true,
        },
        {
          name: "Challenges missed",
          value: this._formatUserStat(wrapped.missed),
          inline: true,
        },
        {
          name: "Times lost",
          value: this._formatUserStat(wrapped.lost),
          inline: true,
        },
      )
      .setFooter({ text: `CCBot Wrapped · ${wrapped.year}` });
  },

  getOffSeasonMessage() {
    return "Its not yet time for wrapped";
  },

  getErrorMessage() {
    return "Error fetching wrapped data. Please try again later.";
  },
};

module.exports = wrappedPresentation;
