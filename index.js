require('dotenv').config();
const fs = require('fs');
const { Client, GatewayIntentBits, Events, EmbedBuilder, SlashCommandBuilder } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// No Railway, usaremos o caminho /app/data para o Volume
const DB_PATH = './data/database.json'; 

if (!fs.existsSync('./data')) fs.mkdirSync('./data');
if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, '{}');

const getDB = () => JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const saveDB = (data) => fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));

client.once(Events.ClientReady, async () => {
  console.log(`🌿 Moi online!`);
  const commands = [
    new SlashCommandBuilder().setName('perfil').setDescription('Vê o teu status na moita.'),
    new SlashCommandBuilder()
      .setName('apostar')
      .setDescription('Tenta a sorte no cassino!')
      .addIntegerOption(opt => opt.setName('valor').setDescription('Quantia').setRequired(true))
  ];
  await client.application.commands.set(commands);
});

client.on(Events.MessageCreate, (message) => {
  if (message.author.bot || !message.guild) return;
  let db = getDB();
  const id = message.author.id;
  if (!db[id]) db[id] = { xp: 0, moedas: 100, nivel: 1 };
  db[id].xp += 5;
  if (db[id].xp >= db[id].nivel * 100) {
    db[id].nivel++;
    message.reply(`✨ **Level Up!** Nível ${db[id].nivel}!`);
  }
  saveDB(db);
});

client.on(Events.InteractionCreate, async (i) => {
  if (!i.isChatInputCommand()) return;
  let db = getDB();
  const id = i.user.id;
  if (!db[id]) db[id] = { xp: 0, moedas: 100, nivel: 1 };

  if (i.commandName === 'perfil') {
    const embed = new EmbedBuilder()
      .setTitle(`🌿 Status de ${i.user.username}`)
      .setColor('#2ecc71')
      .addFields(
        { name: '⭐ Nível', value: `${db[id].nivel}`, inline: true },
        { name: '💰 Moedas', value: `${db[id].moedas}`, inline: true }
      );
    await i.reply({ embeds: [embed] });
  }

  if (i.commandName === 'apostar') {
    const valor = i.options.getInteger('valor');
    if (valor > db[id].moedas || valor <= 0) return i.reply('Moedas insuficientes!');
    const ganhou = Math.random() > 0.5;
    db[id].moedas += ganhou ? valor : -valor;
    saveDB(db);
    await i.reply(ganhou ? `🎲 Ganhaste! Total: ${db[id].moedas}` : `💀 Perdeste! Total: ${db[id].moedas}`);
  }
});

client.login(process.env.DISCORD_TOKEN);