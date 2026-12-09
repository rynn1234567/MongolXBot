
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits
} = require("discord.js");

// Railway Variables
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

if (!TOKEN || !CLIENT_ID || !GUILD_ID) {
  throw new Error("TOKEN, CLIENT_ID, GUILD_ID variables are required.");
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

// Slash commands
const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check bot latency"),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show MongolXBot commands"),

  new SlashCommandBuilder()
    .setName("rolepanel")
    .setDescription("Create a button reaction role panel")
    .addRoleOption(option =>
      option.setName("role1")
        .setDescription("First role")
        .setRequired(false))
    .addRoleOption(option =>
      option.setName("role2")
        .setDescription("Second role")
        .setRequired(false))
    .addRoleOption(option =>
      option.setName("role3")
        .setDescription("Third role")
        .setRequired(false))
    .addRoleOption(option =>
      option.setName("role4")
        .setDescription("Fourth role")
        .setRequired(false))
    .addRoleOption(option =>
      option.setName("role5")
        .setDescription("Fifth role")
        .setRequired(false))
].map(command => command.toJSON());

// Register commands
const rest = new REST({ version: "10" }).setToken(TOKEN);

async function registerCommands() {
  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands }
  );
  console.log("Slash commands registered.");
}

client.once("ready", async () => {
  console.log(`${client.user.tag} is online!`);

  try {
    await registerCommands();
  } catch (error) {
    console.error("Command registration error:", error);
  }
});

// Interactions
client.on("interactionCreate", async interaction => {
  try {
    // Slash commands
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === "ping") {
        return interaction.reply({
          content: `Pong! ${client.ws.ping}ms`,
          ephemeral: true
        });
      }

      if (interaction.commandName === "help") {
        const embed = new EmbedBuilder()
          .setColor(0xFFFFFF)
          .setTitle("MongolXBot — Help")
          .setDescription("Available commands")
          .addFields(
            { name: "/ping", value: "Check bot latency" },
            { name: "/help", value: "Show this help menu" },
            { name: "/rolepanel", value: "Create a button role panel" }
          )
          .setFooter({ text: "MongolXBot • Gaming Bot" });

        return interaction.reply({
          embeds: [embed],
          ephemeral: true
        });
      }

      if (interaction.commandName === "rolepanel") {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageRoles)) {
          return interaction.reply({
            content: "You need Manage Roles permission to use this command.",
            ephemeral: true
          });
        }

        const roles = ["role1", "role2", "role3", "role4", "role5"]
          .map(name => interaction.options.getRole(name))
          .filter(Boolean);

        if (roles.length === 0) {
          return interaction.reply({
            content: "Please select at least one role.",
            ephemeral: true
          });
        }

        const botMember = await interaction.guild.members.fetchMe();

        for (const role of roles) {
          if (role.managed || role.position >= botMember.roles.highest.position) {
            return interaction.reply({
              content: `I cannot manage the role **${role.name}**. Move my bot role above it.`,
              ephemeral: true
            });
          }
        }

        const embed = new EmbedBuilder()
          .setColor(0xFFFFFF)
          .setTitle("🎮 Choose Your Roles")
          .setDescription(
            "Press a button below to receive or remove a role.\n\n" +
            roles.map(role => `• **${role.name}**`).join("\n")
          )
          .setFooter({ text: "MongolXBot • Role Selection" });

        const row = new ActionRowBuilder();

        roles.forEach((role, index) => {
          row.addComponents(
            new ButtonBuilder()
              .setCustomId(`mxrole_${role.id}`)
              .setLabel(role.name)
              .setStyle(ButtonStyle.Secondary)
          );
        });

        return interaction.reply({
          embeds: [embed],
          components: [row]
        });
      }
    }

    // Role buttons
    if (interaction.isButton() && interaction.customId.startsWith("mxrole_")) {
      const roleId = interaction.customId.replace("mxrole_", "");
      const role = await interaction.guild.roles.fetch(roleId);

      if (!role) {
        return interaction.reply({
          content: "This role no longer exists.",
          ephemeral: true
        });
      }

      const member = await interaction.guild.members.fetch(interaction.user.id);
      const botMember = await interaction.guild.members.fetchMe();

      if (role.managed || role.position >= botMember.roles.highest.position) {
        return interaction.reply({
          content: "I cannot manage this role. Please contact an administrator.",
          ephemeral: true
        });
      }

      if (member.roles.cache.has(role.id)) {
        await member.roles.remove(role);
        return interaction.reply({
          content: `Role removed: **${role.name}**`,
          ephemeral: true
        });
      } else {
        await member.roles.add(role);
        return interaction.reply({
          content: `Role added: **${role.name}**`,
          ephemeral: true
        });
      }
    }
  } catch (error) {
    console.error(error);

    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: "Something went wrong. Please check the bot permissions and role hierarchy.",
        ephemeral: true
      }).catch(() => {});
    }
  }
});

client.login(TOKEN);

