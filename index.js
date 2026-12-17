const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  downloadContentFromMessage,
  prepareWAMessageMedia,
  generateWAMessageFromContent,
  proto
} = require('@whiskeysockets/baileys');
const P = require('pino');
const fs = require('fs');
const webp = require('node-webpmux');
const path = require('path');
const readline = require('readline');
const { execSync } = require('child_process');

const STICKER_PATH = path.join(process.env.HOME, 'wa_voice_sticker', 'stickers', 'maalesh.webp');
const AUDIO_PATH = path.join(process.env.HOME, 'wa_voice_sticker', 'audios', 'maalesh.ogg');
const AUTH_DIR = path.join(__dirname, 'auth_maalesh');
const TMP_DIR = path.join(__dirname, 'tmp');

const STICKER_TRIGGER = 'sticker';

async function addStickerMetadata(stickerBuffer) {
  const img = new webp.Image();
  await img.load(stickerBuffer);

  const metadata = {
    'sticker-pack-id': 'prime-yassein',
    'sticker-pack-name': '『PRIME』',
    'sticker-pack-publisher': 'by Yassein Hussein 👑',
    emojis: []
  };

  const header = Buffer.from([
    0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00, 0x00, 0x00
  ]);

  const jsonBuffer = Buffer.from(JSON.stringify(metadata), 'utf8');
  const exif = Buffer.concat([header, jsonBuffer]);
  exif.writeUIntLE(jsonBuffer.length, 14, 4);

  img.exif = exif;
  return await img.save(null);
}


if (!fs.existsSync(TMP_DIR)) {
  fs.mkdirSync(TMP_DIR, { recursive: true });
}

let pairingRequested = false;

const askQuestion = (query) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(query, (ans) => {
    rl.close();
    resolve(ans.replace(/\D/g, '').trim());
  }));
};

function getMessageText(message) {
  if (!message) return '';
  return (
    message.conversation ||
    message.extendedTextMessage?.text ||
    message.videoMessage?.caption ||
    message.imageMessage?.caption ||
    ''
  ).trim();
}

async function downloadVideoBuffer(videoMsg) {
  const stream = await downloadContentFromMessage(videoMsg, 'video');
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
function extractAudioFromVideo(videoBuffer) {
  const ts = Date.now();
  const input = path.join(TMP_DIR, `audio_in_${ts}.mp4`);
  const output = path.join(TMP_DIR, `audio_out_${ts}.ogg`);

  fs.writeFileSync(input, videoBuffer);

  try {
    execSync(
      `ffmpeg -y -i "${input}" -vn -t 15 -c:a libopus -b:a 64k -ac 1 -ar 48000 "${output}"`,
      { stdio: 'ignore' }
    );

    return fs.readFileSync(output);
  } finally {
    if (fs.existsSync(input)) fs.unlinkSync(input);
    if (fs.existsSync(output)) fs.unlinkSync(output);
  }
}
function convertVideoToSticker(videoBuffer) {
  const ts = Date.now();
  const inMp4 = path.join(TMP_DIR, `in_${ts}.mp4`);
  const outWebp = path.join(TMP_DIR, `out_${ts}.webp`);

  fs.writeFileSync(inMp4, videoBuffer);

  try {
    execSync(
      `ffmpeg -y -i "${inMp4}" -t 5 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15" -c:v libwebp -loop 0 -preset default -an -vsync 0 "${outWebp}"`,
      { stdio: 'ignore' }
    );
    return fs.readFileSync(outWebp);
  } finally {
    if (fs.existsSync(inMp4)) fs.unlinkSync(inMp4);
    if (fs.existsSync(outWebp)) fs.unlinkSync(outWebp);
  }
}


function convertVideoWithAudio(videoBuffer) {
  const ts = Date.now();
  const input = path.join(TMP_DIR, `in_${ts}.mp4`);
  const output = path.join(TMP_DIR, `out_${ts}.mp4`);

  fs.writeFileSync(input, videoBuffer);

  try {
    execSync(
      `ffmpeg -y -i "${input}" -t 15 -c:v libx264 -preset veryfast -crf 28 -c:a aac -b:a 128k -movflags +faststart "${output}"`,
      { stdio: 'ignore' }
    );

    return fs.readFileSync(output);
  } finally {
    if (fs.existsSync(input)) fs.unlinkSync(input);
    if (fs.existsSync(output)) fs.unlinkSync(output);
  }
}
async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger: P({ level: 'silent' }),
    auth: state,
    browser: ['Ubuntu', 'Chrome', '20.0.04'],
    printQRInTerminal: false
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (!sock.authState.creds.registered && (qr || connection === 'connecting') && !pairingRequested) {
      pairingRequested = true;
      try {
        await new Promise((r) => setTimeout(r, 1500));
        console.log('\n--- ربط واتساب بكود الربط (Pairing Code) ---');
        const phoneNumber = await askQuestion('اكتب رقم الواتساب بكود الدولة بدون + أو أصفار (مثال 2010...): ');
        const code = await sock.requestPairingCode(phoneNumber);
        console.log('\nكود الربط الخاص بك هو:', code);
        console.log('افتح واتساب -> Linked Devices -> Link with phone number instead وأدخل الكود.\n');
      } catch (err) {
        pairingRequested = false;
        console.error('تعذر طلب كود الربط الآن، جاري المحاولة مرة أخرى...', err?.output?.statusCode || err?.message);
      }
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      console.log('انقطع الاتصال، رمز الحالة:', statusCode, '| إعادة المحاولة:', shouldReconnect);
      if (shouldReconnect) {
        startBot();
      } else {
        fs.rmSync(AUTH_DIR, { recursive: true, force: true });
        pairingRequested = false;
        startBot();
      }
    } else if (connection === 'open') {
      pairingRequested = false;
      console.log('تم الاتصال بواتساب بنجاح! بوت PRIME جاهز.');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    const msg = messages[0];
    if (!msg.message) return;

    const jid = msg.key.remoteJid;
    const text = getMessageText(msg.message).toLowerCase();
    const quotedVideo =
      msg.message.extendedTextMessage?.contextInfo?.quotedMessage?.videoMessage ||
      null;
// Sound Sticker
if (quotedVideo && text.includes('صوت')) {
  try {
    console.log('جاري تجهيز Sound Sticker...');

    const videoBuffer = await downloadVideoBuffer(quotedVideo);
    const stickerBuffer = await addStickerMetadata(convertVideoToSticker(videoBuffer));
    const audioBuffer = extractAudioFromVideo(videoBuffer);

    const stickerMedia = await prepareWAMessageMedia(
      { sticker: stickerBuffer },
      { upload: sock.waUploadToServer, jid }
    );

    const audioMedia = await prepareWAMessageMedia(
      {
        audio: audioBuffer,
        mimetype: 'audio/ogg; codecs=opus',
        ptt: false
      },
      { upload: sock.waUploadToServer, jid }
    );

    if (!stickerMedia.stickerMessage || !audioMedia.audioMessage) {
      throw new Error('فشل تجهيز ملفات الملصق أو الصوت');
    }

    const stickerMessage = stickerMedia.stickerMessage;
    stickerMessage.audioMessage = audioMedia.audioMessage;
    stickerMessage.isAnimated = true;

    const generated = generateWAMessageFromContent(
      jid,
      {
        audioStickerMessage: {
          message: { stickerMessage }
        }
      },
      { userJid: sock.user.id }
    );

    await sock.relayMessage(
      jid,
      generated.message,
      { messageId: generated.key.id }
    );

    console.log('تم إرسال Sound Sticker');
  } catch (err) {
    console.error('Sound Sticker error:', err?.stack || err);
  }

  return;
}
// 1) تحويل فيديو تم الرد عليه بكلمة الأمر إلى استيكر
    if (quotedVideo && text.includes(STICKER_TRIGGER)) {
      try {
        console.log('جاري تحويل الفيديو المقتبس إلى استيكر...');
        const videoBuffer = await downloadVideoBuffer(quotedVideo);
        const stickerBuffer = await addStickerMetadata(convertVideoToSticker(videoBuffer));
        await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg });
        console.log('تم إرسال الاستيكر بنجاح.');
      } catch (err) {
        console.error('حدث خطأ أثناء تحويل أو إرسال الاستيكر:', err?.message || err);
      }
      return;
    }

    // PRIME MENU
    if (text === 'menu' || text === '.menu') {
      const menuText = `👑 『PRIME』 BOT

━━━━━━━━━━━━━━

⚡ أهلاً بك في PRIME

📌 الأوامر المتاحة:

🎨 STICKERS
• sticker : تحويل الفيديو إلى استيكر
• maalesh : إرسال الاستيكر والصوت
• صوت : إنشاء Sound Sticker من فيديو

🤖 GENERAL
• menu : عرض قائمة الأوامر
• .menu : عرض القائمة

━━━━━━━━━━━━━━
👑 『PRIME』
by Yassein Hussein`;

      await sock.sendMessage(jid, { text: menuText }, { quoted: msg });
      return;
    }

    // تجاهل رسائل البوت في باقي الأوامر
    if (msg.key.fromMe) return;

    if (text.includes('maalesh')) {
      try {
        if (fs.existsSync(STICKER_PATH)) {
          await sock.sendMessage(jid, { sticker: await addStickerMetadata(fs.readFileSync(STICKER_PATH)) }, { quoted: msg });
        } else {
          console.log('ملف الاستيكر غير موجود في:', STICKER_PATH);
        }

        if (fs.existsSync(AUDIO_PATH)) {
          await sock.sendMessage(
            jid,
            {
              audio: fs.readFileSync(AUDIO_PATH),
              mimetype: 'audio/ogg; codecs=opus',
              ptt: true
            },
            { quoted: msg }
          );
        } else {
          console.log('ملف الصوت غير موجود في:', AUDIO_PATH);
        }
      } catch (err) {
        console.error('حدث خطأ أثناء إرسال الرد:', err);
      }
    }
  });
}

startBot();
