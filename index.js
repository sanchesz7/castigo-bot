const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const fs = require('fs');
require('dotenv').config(); // 🔥 importante para ler .env

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// 🔧 CONFIGURE AQUI (apenas IDs, nunca token)
const AFK_CHANNEL_ID = '1452002583559405852';
const LOG_TEXT_CHANNEL_ID = '1475297776119185509';

const DATA_FILE = './castigoData.json';

// Criar arquivo se não existir
if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({}));
}

function loadData() {
    return JSON.parse(fs.readFileSync(DATA_FILE));
}

function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

client.on('ready', () => {
    console.log(`✅ Bot logado como ${client.user.tag}`);
});

client.on('voiceStateUpdate', async (oldState, newState) => {

    const member = newState.member;

    if (!member?.voice?.channel) return;

    const currentChannelId = member.voice.channel.id;

    if (currentChannelId === AFK_CHANNEL_ID) return;

    const isMuted = newState.selfMute;
    const isDeafened = newState.selfDeaf;

    if (isMuted && isDeafened) {

        try {
            await member.voice.setChannel(AFK_CHANNEL_ID);

            const data = loadData();
            if (!data[member.id]) data[member.id] = 0;
            data[member.id]++;
            saveData(data);

            const textChannel = member.guild.channels.cache.get(LOG_TEXT_CHANNEL_ID);

            if (textChannel) {
                const embed = new EmbedBuilder()
                    .setTitle("🚨 CASTIGO LIXO 🚨")
                    .setDescription(`${member} foi enviado para o castigo lixo.`)
                    .addFields(
                        { name: "Quantidade de castigos", value: `${data[member.id]}`, inline: true }
                    )
                    .setColor(0xff0000)
                    .setTimestamp();

                await textChannel.send({ embeds: [embed] });
            }

        } catch (error) {
            console.error('Erro:', error);
        }
    }
});

client.on('messageCreate', async (message) => {

    if (message.content === "!ranking") {

        const data = loadData();

        const sorted = Object.entries(data)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);

        if (sorted.length === 0) {
            return message.reply("Ninguém foi para o castigo ainda 😭");
        }

        let rankingText = "";

        for (let i = 0; i < sorted.length; i++) {
            const user = await client.users.fetch(sorted[i][0]);
            rankingText += `**${i + 1}º** - ${user.tag} → ${sorted[i][1]} castigos\n`;
        }

        const embed = new EmbedBuilder()
            .setTitle("🏆 Ranking dos Mais Castigados")
            .setDescription(rankingText)
            .setColor(0x990000);

        message.channel.send({ embeds: [embed] });
    }
});

// 🔥 Aqui é o jeito certo
client.login(process.env.TOKEN);