
require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  REST,
  Routes,
  SlashCommandBuilder
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

const commands = [
  new SlashCommandBuilder()
    .setName("help")
    .setDescription("MongolXBot command list"),

  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check bot latency")
];

const rest = new REST({ version: "10" })
  .setToken(process.env.TOKEN);

client.once("ready", async () => {
  console.log(`MongolXBot online: ${client.user.tag}`);

  const embed = new EmbedBuilder()
    .setColor("#8B5CF6")
    .setTitle("MONGOLX BOT")
    .setDescription("One bot. Everything your server needs.")
    .addFields(
      { name: "🎭 Reaction Roles", value: "Role management", inline: true },
      { name: "🛡️ Moderation", value: "Server security", inline: true },
      { name: "🎫 Tickets", value: "Support system", inline: true },
      { name: "🏆 Leveling", value: "XP & leaderboard", inline: true }
    )
    .setFooter({ text: "MongolXBot • Version 1.0.0" })
    .setTimestamp();

  console.log("MongolXBot is ready!");
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "ping") {
    return interaction.reply({
      content: `🏓 Pong! ${client.ws.ping}ms`,
      ephemeral: true
    });
  }

  if (interaction.commandName === "help") {
    const embed = new EmbedBuilder()
      .setColor("#8B5CF6")
      .setTitle("🎮 MONGOLX BOT — COMMANDS")
      .setDescription("Welcome to MongolXBot!")
      .addFields(
        { name: "/help", value: "Show commands", inline: true },
        { name: "/ping", value: "Check latency", inline: true }
      )
      .setFooter({ text: "MongolXBot • Gaming System" });

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
});

async function startBot() {
  try {
    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID
      ),
      { body: commands.map(command => command.toJSON()) }
    );

    await client.login(process.env.TOKEN);
  } catch (error) {
    console.error("MongolXBot startup error:", error);
  }
}

startBot();
