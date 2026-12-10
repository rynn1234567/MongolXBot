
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

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

const COLOR = 0x202020;
const warnings = new Map();
const welcomeChannels = new Map();
const goodbyeChannels = new Map();

function createEmbed(title, description, color = COLOR) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setFooter({ text: "MongolXBot • Gaming Community" })
    .setTimestamp();
}

function warningKey(guildId, userId) {
  return `${guildId}-${userId}`;
}

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check bot latency"),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show all bot commands"),

  new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("Show server information"),

  new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("Show user information")
    .addUserOption(o =>
      o.setName("user").setDescription("Select a user").setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Show user avatar")
    .addUserOption(o =>
      o.setName("user").setDescription("Select a user").setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("rolepanel")
    .setDescription("Create a button role panel")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addRoleOption(o =>
      o.setName("role1").setDescription("First role").setRequired(true)
    )
    .addRoleOption(o =>
      o.setName("role2").setDescription("Second role").setRequired(false)
    )
    .addRoleOption(o =>
      o.setName("role3").setDescription("Third role").setRequired(false)
    )
    .addRoleOption(o =>
      o.setName("role4").setDescription("Fourth role").setRequired(false)
    )
    .addRoleOption(o =>
      o.setName("role5").setDescription("Fifth role").setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a member")
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(o =>
      o.setName("user").setDescription("Member").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("reason").setDescription("Reason").setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Kick a member")
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(o =>
      o.setName("user").setDescription("Member").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("reason").setDescription("Reason").setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("timeout")
    .setDescription("Timeout a member")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o =>
      o.setName("user").setDescription("Member").setRequired(true)
    )
    .addIntegerOption(o =>
      o.setName("minutes").setDescription("Duration in minutes")
        .setMinValue(1).setMaxValue(40320).setRequired(true)
    )
    .addStringOption(o =>
      o.setName("reason").setDescription("Reason").setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("untimeout")
    .setDescription("Remove timeout")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o =>
      o.setName("user").setDescription("Member").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("reason").setDescription("Reason").setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Warn a member")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o =>
      o.setName("user").setDescription("Member").setRequired(true)
    )
    .addStringOption(o =>
      o.setName("reason").setDescription("Reason").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("warnings")
    .setDescription("Check member warnings")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o =>
      o.setName("user").setDescription("Member").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("clear")
    .setDescription("Delete messages")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o =>
      o.setName("amount").setDescription("Amount (1-100)")
        .setMinValue(1).setMaxValue(100).setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("setwelcome")
    .setDescription("Set welcome channel")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption(o =>
      o.setName("channel").setDescription("Welcome channel")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("setgoodbye")
    .setDescription("Set goodbye channel")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption(o =>
      o.setName("channel").setDescription("Goodbye channel")
        .setRequired(true)
    )
].map(c => c.toJSON());

async function botMember(guild) {
  return guild.members.me || guild.members.fetch(client.user.id);
}

async function botCan(interaction, permission) {
  const me = await botMember(interaction.guild);

  if (!me.permissions.has(permission)) {
    await interaction.reply({
      embeds: [createEmbed("❌ Missing Permission",
        "I do not have the required permission.")],
      flags: MessageFlags.Ephemeral
    });
    return false;
  }
  return true;
}

async function hierarchyOK(interaction, target) {
  const me = await botMember(interaction.guild);

  if (
    target.id === interaction.guild.ownerId ||
    target.id === client.user.id
  ) return false;

  if (me.roles.highest.comparePositionTo(target.roles.highest) <= 0)
    return false;

  if (
    interaction.user.id !== interaction.guild.ownerId &&
    interaction.member.roles.highest.comparePositionTo(target.roles.highest) <= 0
  ) return false;

  return true;
}

function textChannel(channel) {
  return channel &&
    channel.isTextBased() &&
    typeof channel.send === "function";
}

client.once("ready", async () => {
  console.log(`${client.user.tag} is online!`);

  const rest = new REST({ version: "10" }).setToken(TOKEN);

  try {
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands }
    );
    console.log("Commands registered!");
  } catch (error) {
    console.error("Registration error:", error);
  }
});

// WELCOME EVENT
client.on("guildMemberAdd", async member => {
  const channelId = welcomeChannels.get(member.guild.id);
  if (!channelId) return;

  const channel = await member.guild.channels.fetch(channelId).catch(() => null);
  if (!textChannel(channel)) return;

  const embed = createEmbed(
    "👋 Welcome to the Server!",
    `Welcome ${member}!\n\nYou are member **#${member.guild.memberCount}**.\nEnjoy your stay!`,
    0x27AE60
  ).setThumbnail(member.user.displayAvatarURL());

  channel.send({
    embeds: [embed],
    allowedMentions: { users: [member.id] }
  }).catch(console.error);
});

// GOODBYE EVENT
client.on("guildMemberRemove", async member => {
  const channelId = goodbyeChannels.get(member.guild.id);
  if (!channelId) return;

  const channel = await member.guild.channels.fetch(channelId).catch(() => null);
  if (!textChannel(channel)) return;

  const embed = createEmbed(
    "👋 Member Left",
    `**${member.user.username}** has left the server.`,
    0x992D22
  ).setThumbnail(member.user.displayAvatarURL());

  channel.send({ embeds: [embed] }).catch(console.error);
});

client.on("interactionCreate", async interaction => {
  try {
    // ROLE BUTTONS
    if (interaction.isButton()) {
      if (!interaction.customId.startsWith("mxrole_")) return;

      const roleId = interaction.customId.slice(7);
      const role = interaction.guild.roles.cache.get(roleId);

      if (!role || role.managed || role.id === interaction.guild.id) {
        return interaction.reply({
          content: "❌ Role unavailable.",
          flags: MessageFlags.Ephemeral
        });
      }

      const me = await botMember(interaction.guild);

      if (
        !me.permissions.has(PermissionFlagsBits.ManageRoles) ||
        me.roles.highest.comparePositionTo(role) <= 0
      ) {
        return interaction.reply({
          content: "❌ I cannot manage this role.",
          flags: MessageFlags.Ephemeral
        });
      }

      const member = await interaction.guild.members.fetch(interaction.user.id);

      if (member.roles.cache.has(roleId)) {
        await member.roles.remove(role);
        return interaction.reply({
          content: `➖ Removed **${role.name}**`,
          flags: MessageFlags.Ephemeral
        });
      }

      await member.roles.add(role);
      return interaction.reply({
        content: `➕ Added **${role.name}**`,
        flags: MessageFlags.Ephemeral
      });
    }

    if (!interaction.isChatInputCommand()) return;

    const { commandName, guild } = interaction;
    if (!guild) return;

    // GENERAL
    if (commandName === "ping") {
      return interaction.reply({
        embeds: [createEmbed("🏓 Pong!", `Latency: **${client.ws.ping}ms**`)]
      });
    }

    if (commandName === "help") {
      return interaction.reply({
        embeds: [createEmbed("🎮 MongolXBot Commands",
          "**General**\n`/ping` `/help` `/serverinfo` `/userinfo` `/avatar`\n\n" +
          "**Roles**\n`/rolepanel`\n\n" +
          "**Moderation**\n`/ban` `/kick` `/timeout` `/untimeout` `/warn` `/warnings` `/clear`\n\n" +
          "**Welcome**\n`/setwelcome` `/setgoodbye`")]
      });
    }

    if (commandName === "serverinfo") {
      const embed = createEmbed("🌐 Server Information",
        `**Name:** ${guild.name}\n**Members:** ${guild.memberCount}\n**ID:** ${guild.id}\n**Created:** <t:${Math.floor(guild.createdTimestamp / 1000)}:D>`);
      if (guild.iconURL()) embed.setThumbnail(guild.iconURL());
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === "userinfo") {
      const user = interaction.options.getUser("user") || interaction.user;
      const member = await guild.members.fetch(user.id).catch(() => null);

      return interaction.reply({
        embeds: [createEmbed("👤 User Information",
          `**Username:** ${user.username}\n**ID:** ${user.id}\n**Created:** <t:${Math.floor(user.createdTimestamp / 1000)}:D>\n**Joined:** ${member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>` : "Not a member"}`)
          .setThumbnail(user.displayAvatarURL())]
      });
    }

    if (commandName === "avatar") {
      const user = interaction.options.getUser("user") || interaction.user;
      return interaction.reply({
        embeds: [createEmbed("🖼️ Avatar", `**${user.username}**`)
          .setImage(user.displayAvatarURL({ size: 1024 }))]
      });
    }

    // ROLE PANEL
    if (commandName === "rolepanel") {
      if (!await botCan(interaction, PermissionFlagsBits.ManageRoles)) return;

      const roles = [];
      for (let i = 1; i <= 5; i++) {
        const role = interaction.options.getRole(`role${i}`);
        if (role) roles.push(role);
      }

      const me = await botMember(guild);
      if (roles.some(r => r.managed || r.id === guild.id ||
        me.roles.highest.comparePositionTo(r) <= 0)) {
        return interaction.reply({
          content: "❌ Move the bot role above all selected roles.",
          flags: MessageFlags.Ephemeral
        });
      }

      const row = new ActionRowBuilder().addComponents(
        ...roles.map(role => new ButtonBuilder()
          .setCustomId(`mxrole_${role.id}`)
          .setLabel(role.name.slice(0, 80))
          .setStyle(ButtonStyle.Secondary))
      );

      return interaction.reply({
        embeds: [createEmbed("🎭 Reaction Roles",
          "Select a button to receive a role. Press again to remove it.")],
        components: [row]
      });
    }

    // SET WELCOME
    if (commandName === "setwelcome" || commandName === "setgoodbye") {
      const channel = interaction.options.getChannel("channel");

      if (!textChannel(channel)) {
        return interaction.reply({
          content: "❌ Please select a text channel.",
          flags: MessageFlags.Ephemeral
        });
      }

      const me = await botMember(guild);
      if (!channel.permissionsFor(me)?.has(PermissionFlagsBits.SendMessages) ||
          !channel.permissionsFor(me)?.has(PermissionFlagsBits.EmbedLinks)) {
        return interaction.reply({
          content: "❌ I need Send Messages and Embed Links in that channel.",
          flags: MessageFlags.Ephemeral
        });
      }

      if (commandName === "setwelcome") {
        welcomeChannels.set(guild.id, channel.id);
      } else {
        goodbyeChannels.set(guild.id, channel.id);
      }

      return interaction.reply({
        embeds: [createEmbed("⚙️ Channel Configured",
          `${commandName === "setwelcome" ? "Welcome" : "Goodbye"} channel set to ${channel}.`,
          0x27AE60)],
        flags: MessageFlags.Ephemeral
      });
    }

    // BAN
    if (commandName === "ban") {
      if (!await botCan(interaction, PermissionFlagsBits.BanMembers)) return;

      const user = interaction.options.getUser("user");
      const reason = interaction.options.getString("reason") || "No reason provided";
      const target = await guild.members.fetch(user.id).catch(() => null);

      if (target && !await hierarchyOK(interaction, target))
        return interaction.reply({ content: "❌ Role hierarchy prevents this action.", flags: MessageFlags.Ephemeral });

      await guild.members.ban(user.id, { reason });
      return interaction.reply({ embeds: [createEmbed("🔨 Member Banned", `**User:** ${user.tag}\n**Reason:** ${reason}`, 0x992D22)] });
    }

    // KICK
    if (commandName === "kick") {
      if (!await botCan(interaction, PermissionFlagsBits.KickMembers)) return;

      const user = interaction.options.getUser("user");
      const reason = interaction.options.getString("reason") || "No reason provided";
      const target = await guild.members.fetch(user.id).catch(() => null);

      if (!target)
        return interaction.reply({ content: "❌ User is not in this server.", flags: MessageFlags.Ephemeral });

      if (!await hierarchyOK(interaction, target))
        return interaction.reply({ content: "❌ Role hierarchy prevents this action.", flags: MessageFlags.Ephemeral });

      await target.kick(reason);
      return interaction.reply({ embeds: [createEmbed("👢 Member Kicked", `**User:** ${user.tag}\n**Reason:** ${reason}`, 0x992D22)] });
    }

    // TIMEOUT
    if (commandName === "timeout") {
      if (!await botCan(interaction, PermissionFlagsBits.ModerateMembers)) return;

      const user = interaction.options.getUser("user");
      const minutes = interaction.options.getInteger("minutes");
      const reason = interaction.options.getString("reason") || "No reason provided";
      const target = await guild.members.fetch(user.id).catch(() => null);

      if (!target || !await hierarchyOK(interaction, target))
        return interaction.reply({ content: "❌ Cannot manage this member.", flags: MessageFlags.Ephemeral });

      await target.timeout(minutes * 60000, reason);
      return interaction.reply({ embeds: [createEmbed("⏳ Member Timed Out", `**User:** ${user.tag}\n**Duration:** ${minutes} minutes\n**Reason:** ${reason}`, 0xD68910)] });
    }

    // UNTIMEOUT
    if (commandName === "untimeout") {
      if (!await botCan(interaction, PermissionFlagsBits.ModerateMembers)) return;

      const user = interaction.options.getUser("user");
      const reason = interaction.options.getString("reason") || "No reason provided";
      const target = await guild.members.fetch(user.id).catch(() => null);

      if (!target || !await hierarchyOK(interaction, target))
        return interaction.reply({ content: "❌ Cannot manage this member.", flags: MessageFlags.Ephemeral });

      await target.timeout(null, reason);
      return interaction.reply({ embeds: [createEmbed("✅ Timeout Removed", `**User:** ${user.tag}\n**Reason:** ${reason}`, 0x27AE60)] });
    }

    // WARN
    if (commandName === "warn") {
      if (!await botCan(interaction, PermissionFlagsBits.ModerateMembers)) return;

      const user = interaction.options.getUser("user");
      const reason = interaction.options.getString("reason");
      const target = await guild.members.fetch(user.id).catch(() => null);

      if (!target || !await hierarchyOK(interaction, target))
        return interaction.reply({ content: "❌ Cannot warn this member.", flags: MessageFlags.Ephemeral });

      const key = warningKey(guild.id, user.id);
      const list = warnings.get(key) || [];
      list.push({ reason, moderator: interaction.user.tag });
      warnings.set(key, list);

      return interaction.reply({
        embeds: [createEmbed("⚠️ Warning Issued",
          `**User:** ${user.tag}\n**Reason:** ${reason}\n**Total:** ${list.length}`, 0xD68910)]
      });
    }

    if (commandName === "warnings") {
      const user = interaction.options.getUser("user");
      const list = warnings.get(warningKey(guild.id, user.id)) || [];
      const description = list.length
        ? list.map((w, i) => `**${i + 1}.** ${w.reason}\nModerator: ${w.moderator}`).join("\n\n")
        : "No warnings found.";

      return interaction.reply({
        embeds: [createEmbed(`⚠️ Warnings: ${user.username}`, description)],
        flags: MessageFlags.Ephemeral
      });
    }

    // CLEAR
    if (commandName === "clear") {
      if (!await botCan(interaction, PermissionFlagsBits.ManageMessages)) return;

      const amount = interaction.options.getInteger("amount");
      const deleted = await interaction.channel.bulkDelete(amount, true);

      return interaction.reply({
        embeds: [createEmbed("🧹 Messages Cleared",
          `Deleted **${deleted.size}** messages.`, 0x27AE60)],
        flags: MessageFlags.Ephemeral
      });
    }

  } catch (error) {
    console.error(error);
    const response = {
      content: "❌ An error occurred. Check bot permissions and role hierarchy.",
      flags: MessageFlags.Ephemeral
    };

    if (interaction.replied || interaction.deferred)
      await interaction.followUp(response).catch(() => {});
    else
      await interaction.reply(response).catch(() => {});
  }
});

client.login(TOKEN);
