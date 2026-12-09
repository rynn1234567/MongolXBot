
require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  REST,
  Routes,
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

// COMMANDS
const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check MongolXBot latency"),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show MongolXBot commands"),

  new SlashCommandBuilder()
    .setName("rolepanel")
    .setDescription("Create a gaming reaction role panel")
    .addRoleOption(o =>
      o.setName("role1").setDescription("First role").setRequired(true))
    .addRoleOption(o =>
      o.setName("role2").setDescription("Second role").setRequired(true))
    .addRoleOption(o =>
      o.setName("role3").setDescription("Third role").setRequired(false))
    .addRoleOption(o =>
      o.setName("role4").setDescription("Fourth role").setRequired(false))
    .addRoleOption(o =>
      o.setName("role5").setDescription("Fifth role").setRequired(false))
];

// BOT READY
client.once("ready", () => {
  console.log(`MongolXBot online: ${client.user.tag}`);
});

// INTERACTIONS
client.on("interactionCreate", async interaction => {

  // SLASH COMMANDS
  if (interaction.isChatInputCommand()) {

    if (interaction.commandName === "ping") {
      return interaction.reply({
        content: `🏓 Pong! ${client.ws.ping}ms`,
        ephemeral: true
      });
    }

    if (interaction.commandName === "help") {
      const embed = new EmbedBuilder()
        .setColor("#FFFFFF")
        .setTitle("MONGOLXBOT | COMMANDS")
        .setDescription("All available MongolXBot commands.")
        .addFields(
          { name: "General", value: "`/help` `/ping`" },
          { name: "Roles", value: "`/rolepanel`" }
        )
        .setFooter({ text: "MongolXBot • Version 1.0.0" })
        .setTimestamp();

      return interaction.reply({
        embeds: [embed],
        ephemeral: true
      });
    }

    if (interaction.commandName === "rolepanel") {

      if (!interaction.memberPermissions.has(
        PermissionFlagsBits.Administrator
      )) {
        return interaction.reply({
          content: "❌ Only administrators can create role panels.",
          ephemeral: true
        });
      }

      const roles = [];

      for (let i = 1; i <= 5; i++) {
        const role = interaction.options.getRole(`role${i}`);
        if (role) roles.push(role);
      }

      const botMember = await interaction.guild.members.fetchMe();

      if (roles.some(role => role.position >= botMember.roles.highest.position)) {
        return interaction.reply({
          content: "❌ Move MongolXBot's role above the selected roles first.",
          ephemeral: true
        });
      }

      const embed = new EmbedBuilder()
        .setColor("#FFFFFF")
        .setTitle("🎮 MONGOLXBOT | ROLE SELECTION")
        .setDescription(
          "Choose your roles using the buttons below.\n\n" +
          "Click again to remove a role."
        )
        .addFields({
          name: "AVAILABLE ROLES",
          value: roles.map(role => `・${role.name}`).join("\n")
        })
        .setFooter({ text: "MongolXBot • Gaming System" })
        .setTimestamp();

      const row = new ActionRowBuilder();

      for (const role of roles) {
        row.addComponents(
          new ButtonBuilder()
            .setCustomId(`mxrole_${role.id}`)
            .setLabel(role.name)
            .setStyle(ButtonStyle.Secondary)
        );
      }

      return interaction.reply({
        embeds: [embed],
        components: [row]
      });
    }
  }

  // ROLE BUTTONS
  if (interaction.isButton()) {
    if (!interaction.customId.startsWith("mxrole_")) return;

    const roleId = interaction.customId.replace("mxrole_", "");
    const role = interaction.guild.roles.cache.get(roleId);

    if (!role) {
      return interaction.reply({
        content: "❌ This role no longer exists.",
        ephemeral: true
      });
    }

    try {
      const member = await interaction.guild.members.fetch(
        interaction.user.id
      );

      const botMember = await interaction.guild.members.fetchMe();

      if (role.position >= botMember.roles.highest.position) {
        return interaction.reply({
          content: "❌ I cannot manage this role. Check my role position.",
          ephemeral: true
        });
      }

      if (member.roles.cache.has(roleId)) {
        await member.roles.remove(roleId);

        return interaction.reply({
          content: `➖ Removed **${role.name}** from your roles.`,
          ephemeral: true
        });
      }

      await member.roles.add(roleId);

      return interaction.reply({
        content: `➕ You received **${role.name}**!`,
        ephemeral: true
      });

    } catch (error) {
      console.error(error);

      if (!interaction.replied) {
        await interaction.reply({
          content: "❌ Something went wrong. Check bot permissions.",
          ephemeral: true
        });
      }
    }
  }
});

// REGISTER COMMANDS AND LOGIN
async function startBot() {
  try {
    const rest = new REST({ version: "10" })
      .setToken(process.env.TOKEN);

    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID
      ),
      { body: commands.map(command => command.toJSON()) }
    );

    console.log("Slash commands registered!");

    await client.login(process.env.TOKEN);

  } catch (error) {
    console.error("Startup error:", error);
  }
}

startBot();

      
