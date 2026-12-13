const { SlashCommandBuilder } = require("discord.js");
const wrappedService = require("./service/wrapped-service");
const wrappedPresentation = require("./presentation/wrapped-presentation");

const data = new SlashCommandBuilder()
  .setName("wrapped")
  .setDescription("Show the yearly wrapped")
  .addSubcommand((subCommand) =>
    subCommand.setName("show").setDescription("Show the server's wrapped"),
  )
  .addSubcommand((subCommand) =>
    subCommand.setName("me").setDescription("Show your own wrapped"),
  );

async function showServer(interaction) {
  await interaction.deferReply();

  try {
    const wrapped = await wrappedService.getServerWrapped(
      interaction.guild,
      interaction.client,
    );
    await interaction.editReply({
      embeds: wrappedPresentation.buildServerWrappedEmbeds(
        wrapped,
        interaction.guild,
      ),
    });
  } catch (error) {
    console.error("[Wrapped] error fetching server wrapped: ", error);
    await interaction.editReply(wrappedPresentation.getErrorMessage());
  }
}

async function showUser(interaction) {
  await interaction.deferReply({ ephemeral: true });

  try {
    const wrapped = await wrappedService.getUserWrapped(interaction.user.id);
    await interaction.editReply({
      embeds: [
        wrappedPresentation.buildUserWrappedEmbed(
          wrapped,
          interaction.member ?? interaction.user,
        ),
      ],
    });
  } catch (error) {
    console.error("[Wrapped] error fetching user wrapped: ", error);
    await interaction.editReply(wrappedPresentation.getErrorMessage());
  }
}

module.exports = {
  cooldown: 5,
  data: data,
  async execute(interaction) {
    const subCommand = interaction.options.getSubcommand();
    console.log(
      `[Wrapped][caller:${interaction.user.displayName}] Used wrapped ${subCommand}`,
    );

    if (!wrappedService.isWrappedSeason()) {
      await interaction.reply({
        content: wrappedPresentation.getOffSeasonMessage(),
        ephemeral: subCommand === "me",
      });
    } else if (subCommand === "show") {
      await showServer(interaction);
    } else if (subCommand === "me") {
      await showUser(interaction);
    } else {
      await interaction.reply("Unknown command");
    }
  },
};
