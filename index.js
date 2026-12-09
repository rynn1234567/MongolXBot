
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

if (!TOKEN || !CLIENT_ID || !GUILD_ID) {
  throw new Error("Missing TOKEN, CLIENT_ID or GUILD_ID in Railway Variables.");
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

// MNPD COMMANDS
const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check MongolXBot connection"),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("View MNPD bot commands"),

  new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("View MNPD server information"),

  new SlashCommandBuilder()
    .setName("rolepanel")
    .setDescription("Create an MNPD role selection panel")
    .addRoleOption(option =>
      option.setName("role1")
        .setDescription("First role")
        .setRequired(true))
    .addRoleOption(option =>
      option.setName("role2")
        .setDescription("Second role")
        .setRequired(false))
    .addRoleOption(option =>
      option.setName("role3")
        .setDescription("Third role")
        .setRequired(false))
].map(command => command.toJSON());

// Register slash commands
async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands }
  );

  console.log("MNPD commands registered successfully.");
}

// Bot ready
client.once("ready", async () => {
  console.log(`${client.user.tag} is online.`);

  try {
    await registerCommands();
  } catch (error) {
    console.error("Command registration failed:", error);
  }
});

// Interaction handler
client.on("interactionCreate", async interaction => {
  try {
    if (interaction.isChatInputCommand()) {

      // PING
      if (interaction.commandName === "ping") {
        return interaction.reply({
          content: `Pong! ${client.ws.ping}ms`,
          flags: MessageFlags.Ephemeral
        });
      }

      // HELP
      if (interaction.commandName === "help") {
        const embed = new EmbedBuilder()
          .setColor(0xFFFFFF)
          .setTitle("MongolXBot | MNPD")
          .setDescription("**Mongolian National Police Department**")
          .addFields(
            { name: "General", value: "`/ping` — Check bot connection\n`/serverinfo` — Server information" },
            { name: "Management", value: "`/rolepanel` — Create a role panel" }
          )
          .setFooter({ text: "MNPD • MongolXBot" })
          .setTimestamp();

        return interaction.reply({
          embeds: [embed],
          flags: MessageFlags.Ephemeral
        });
      }

      // SERVER INFO
      if (interaction.commandName === "serverinfo") {
        const guild = interaction.guild;

        const embed = new EmbedBuilder()
          .setColor(0xFFFFFF)
          .setTitle("MNPD | Server Information")
          .addFields(
            { name: "Server Name", value: guild.name, inline: true },
            { name: "Members", value: `${guild.memberCount}`, inline: true },
            { name: "Created", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true }
          )
          .setThumbnail(guild.iconURL())
          .setFooter({ text: "MongolXBot • MNPD" })
          .setTimestamp();

        return interaction.reply({ embeds: [embed] });
      }

      // ROLE PANEL
      if (interaction.commandName === "rolepanel") {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageRoles)) {
          return interaction.reply({
            content: "You need Manage Roles permission.",
            flags: MessageFlags.Ephemeral
          });
        }

        const roles = ["role1", "role2", "role3"]
          .map(name => interaction.options.getRole(name))
          .filter(Boolean);

        const botMember = await interaction.guild.members.fetchMe();

        for (const role of roles) {
          if (role.managed || role.position >= botMember.roles.highest.position) {
            return interaction.reply({
              content: `I cannot manage **${role.name}**. Move my bot role above it.`,
              flags: MessageFlags.Ephemeral
            });
          }
        }

        const embed = new EmbedBuilder()
          .setColor(0xFFFFFF)
          .setTitle("MNPD | Role Selection")
          .setDescription(
            "Select a button to receive or remove your role.\n\n" +
            roles.map(role => `• **${role.name}**`).join("\n")
          )
          .setFooter({ text: "MongolXBot • MNPD" });

        const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
        const row = new ActionRowBuilder();

        for (const role of roles) {
          row.addComponents(
            new ButtonBuilder()
              .setCustomId(`mnpd_role_${role.id}`)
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
    if (interaction.isButton() && interaction.customId.startsWith("mnpd_role_")) {
      const roleId = interaction.customId.replace("mnpd_role_", "");
      const role = await interaction.guild.roles.fetch(roleId);

      if (!role) {
        return interaction.reply({
          content: "Role not found.",
          flags: MessageFlags.Ephemeral
        });
      }

      const member = await interaction.guild.members.fetch(interaction.user.id);
      const botMember = await interaction.guild.members.fetchMe();

      if (role.managed || role.position >= botMember.roles.highest.position) {
        return interaction.reply({
          content: "I cannot manage this role. Contact an administrator.",
          flags: MessageFlags.Ephemeral
        });
      }

      if (member.roles.cache.has(roleId)) {
        await member.roles.remove(role);
        return interaction.reply({
          content: `Removed: **${role.name}**`,
          flags: MessageFlags.Ephemeral
        });
      }

      await member.roles.add(role);
      return interaction.reply({
        content: `Added: **${role.name}**`,
        flags: MessageFlags.Ephemeral
      });
    }
  } catch (error) {
    console.error("Interaction error:", error);

    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: "An error occurred. Please contact an administrator.",
        flags: MessageFlags.Ephemeral
      }).catch(() => {});
    }
  }
});

client.login(TOKEN);
