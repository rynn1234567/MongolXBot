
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
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

// CONFIG
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

if (!TOKEN || !CLIENT_ID || !GUILD_ID) {
  throw new Error("Missing TOKEN, CLIENT_ID or GUILD_ID.");
}

// CLIENT
const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// EMBED DESIGN
const COLORS = {
  main: 0xFFFFFF,
  dark: 0x202020,
  success: 0x57F287,
  error: 0xED4245
};

function createEmbed(title, description, color = COLORS.main) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setFooter({ text: "MongolXBot • Gaming Community" })
    .setTimestamp();
}

// SLASH COMMANDS
const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check bot latency"),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("View all bot commands"),

  new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("View server information"),

  new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("View user information")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Select a user")
        .setRequired(false)),

  new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("View a user's avatar")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Select a user")
        .setRequired(false)),

  new SlashCommandBuilder()
    .setName("rolepanel")
    .setDescription("Create a button role panel")
    .addRoleOption(option =>
      option.setName("role1")
        .setDescription("First role")
        .setRequired(true))
    .addRoleOption(option =>
      option.setName("role2")
        .setDescription("Second role"))
    .addRoleOption(option =>
      option.setName("role3")
        .setDescription("Third role"))
    .addRoleOption(option =>
      option.setName("role4")
        .setDescription("Fourth role"))
    .addRoleOption(option =>
      option.setName("role5")
        .setDescription("Fifth role"))
].map(command => command.toJSON());

// REGISTER COMMANDS
async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands }
  );

  console.log("Slash commands registered!");
}

// BOT READY
client.once("ready", async () => {
  console.log(`${client.user.tag} is online!`);

  try {
    await registerCommands();
  } catch (error) {
    console.error("Registration error:", error);
  }
});

// INTERACTION HANDLER
client.on("interactionCreate", async interaction => {
  try {
    if (interaction.isChatInputCommand()) {

      // PING
      if (interaction.commandName === "ping") {
        const embed = createEmbed(
          "🏓 Pong!",
          `**Bot Latency:** ${client.ws.ping}ms\n**Status:** Online`,
          COLORS.success
        );

        return interaction.reply({ embeds: [embed] });
      }

      // HELP
      if (interaction.commandName === "help") {
        const embed = createEmbed(
          "🎮 MongolXBot | Help Center",
          "**GENERAL**\n`/ping` — Bot latency\n`/help` — Command list\n`/serverinfo` — Server information\n`/userinfo` — User information\n`/avatar` — View avatar\n\n**ROLE MANAGEMENT**\n`/rolepanel` — Create button role panel\n\n**COMING NEXT**\nModeration • Welcome • Tickets\nLevels • Leaderboard • Fun"
        );

        return interaction.reply({
          embeds: [embed],
          flags: MessageFlags.Ephemeral
        });
      }

      // SERVER INFO
      if (interaction.commandName === "serverinfo") {
        const guild = interaction.guild;

        const embed = createEmbed(
          "🌐 Server Information",
          `**Name:** ${guild.name}\n**Members:** ${guild.memberCount}\n**Created:** <t:${Math.floor(guild.createdTimestamp / 1000)}:D>\n**Server ID:** \`${guild.id}\``
        );

        if (guild.iconURL()) {
          embed.setThumbnail(guild.iconURL({ size: 256 }));
        }

        return interaction.reply({ embeds: [embed] });
      }

      // USER INFO
      if (interaction.commandName === "userinfo") {
        const user = interaction.options.getUser("user") || interaction.user;
        const member = await interaction.guild.members.fetch(user.id);

        const embed = createEmbed(
          "👤 User Information",
          `**Username:** ${user.username}\n**Display Name:** ${member.displayName}\n**User ID:** \`${user.id}\`\n**Account Created:** <t:${Math.floor(user.createdTimestamp / 1000)}:D>\n**Joined Server:** <t:${Math.floor(member.joinedTimestamp / 1000)}:D>`
        ).setThumbnail(user.displayAvatarURL({ size: 256 }));

        return interaction.reply({ embeds: [embed] });
      }

      // AVATAR
      if (interaction.commandName === "avatar") {
        const user = interaction.options.getUser("user") || interaction.user;
        const avatar = user.displayAvatarURL({
          size: 1024,
          extension: "png"
        });

        const embed = createEmbed(
          "🖼️ Avatar Viewer",
          `**User:** ${user.username}`
        ).setImage(avatar);

        return interaction.reply({ embeds: [embed] });
      }

      // ROLE PANEL
      if (interaction.commandName === "rolepanel") {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageRoles)) {
          return interaction.reply({
            embeds: [
              createEmbed(
                "❌ Permission Denied",
                "You need the **Manage Roles** permission.",
                COLORS.error
              )
            ],
            flags: MessageFlags.Ephemeral
          });
        }

        const roles = ["role1", "role2", "role3", "role4", "role5"]
          .map(name => interaction.options.getRole(name))
          .filter(Boolean);

        const botMember = await interaction.guild.members.fetchMe();

        for (const role of roles) {
          if (
            role.managed ||
            role.id === interaction.guild.id ||
            role.position >= botMember.roles.highest.position
          ) {
            return interaction.reply({
              embeds: [
                createEmbed(
                  "❌ Invalid Role",
                  `I cannot manage **${role.name}**. Move my bot role above it.`,
                  COLORS.error
                )
              ],
              flags: MessageFlags.Ephemeral
            });
          }
        }

        const embed = createEmbed(
          "🎮 Role Selection",
          "Choose your preferred roles using the buttons below.\n\n" +
          roles.map(role => `▫️ **${role.name}**`).join("\n") +
          "\n\nClick again to remove your role."
        );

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
    if (
      interaction.isButton() &&
      interaction.customId.startsWith("mxrole_")
    ) {
      const roleId = interaction.customId.slice(7);
      const role = await interaction.guild.roles.fetch(roleId);

      if (!role) {
        return interaction.reply({
          embeds: [
            createEmbed("❌ Role Not Found", "This role no longer exists.", COLORS.error)
          ],
          flags: MessageFlags.Ephemeral
        });
      }

      const member = await interaction.guild.members.fetch(interaction.user.id);
      const botMember = await interaction.guild.members.fetchMe();

      if (
        role.managed ||
        role.id === interaction.guild.id ||
        role.position >= botMember.roles.highest.position
      ) {
        return interaction.reply({
          embeds: [
            createEmbed("❌ Cannot Manage Role", "Contact a server administrator.", COLORS.error)
          ],
          flags: MessageFlags.Ephemeral
        });
      }

      if (member.roles.cache.has(roleId)) {
        await member.roles.remove(role);

        return interaction.reply({
          embeds: [
            createEmbed("➖ Role Removed", `You no longer have **${role.name}**.`, COLORS.dark)
          ],
          flags: MessageFlags.Ephemeral
        });
      }

      await member.roles.add(role);

      return interaction.reply({
        embeds: [
          createEmbed("✅ Role Added", `You received **${role.name}**!`, COLORS.success)
        ],
        flags: MessageFlags.Ephemeral
      });
    }

  } catch (error) {
    console.error("Interaction error:", error);

    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      await interaction.reply({
        embeds: [
          createEmbed(
            "⚠️ Something Went Wrong",
            "Please check the bot permissions and try again.",
            COLORS.error
          )
        ],
        flags: MessageFlags.Ephemeral
      }).catch(() => {});
    }
  }
});

// LOGIN
client.login(TOKEN);
                
