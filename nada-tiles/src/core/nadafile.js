// .nada files: one portable file with the chart and (for MP3 songs) the audio,
// so songs can be shared over WhatsApp/Drive without the Market.
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { useApp, rawSongAudio, newId } from '../store.js';

function bufToB64(buf) {
  const bytes = new Uint8Array(buf); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function b64ToBuf(b64) {
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}
const KEEP = ['title', 'artist', 'creator', 'theme', 'mode', 'notes', 'acc', 'bpm', 'offset', 'tileDur', 'duration', 'difficulty', 'audioType', 'emoji', 'cover'];

export async function exportNada(song) {
  const audioBuf = song.mode === 'audio' ? await rawSongAudio(song) : null;
  const data = Object.fromEntries(KEEP.filter(k => song[k] !== undefined).map(k => [k, song[k]]));
  const text = JSON.stringify({ format: 'nada-tiles', version: 1, song: data, audio: audioBuf ? bufToB64(audioBuf) : null });
  const name = (song.title || 'lagu').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40) + '.nada';
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    const { uri } = await Filesystem.getUri({ path: name, directory: Directory.Cache });
    await Share.share({ title: song.title, text: `Lagu "${song.title}" untuk Nada Tiles 🎹`, files: [uri], dialogTitle: 'Kirim file lagu' });
  } else {
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
}

export async function importNada(file) {
  if (file.size > 40 * 1024 * 1024) throw new Error('File terlalu besar');
  let obj;
  try { obj = JSON.parse(await file.text()); } catch { throw new Error('Bukan file .nada'); }
  if (obj?.format !== 'nada-tiles' || !obj.song || !Array.isArray(obj.song.notes)) throw new Error('Bukan file .nada yang valid');
  const s = obj.song;
  const notes = s.notes.filter(n => Number.isFinite(+n.t) && n.l >= 0 && n.l <= 3).slice(0, 20000);
  const song = {
    ...Object.fromEntries(KEEP.filter(k => s[k] !== undefined).map(k => [k, s[k]])),
    notes, id: newId(), source: 'mine', title: String(s.title || 'Lagu Import').slice(0, 60), mode: s.mode === 'piano' ? 'piano' : 'audio'
  };
  const audioBuf = obj.audio ? b64ToBuf(obj.audio) : null;
  if (song.mode === 'audio' && !audioBuf) throw new Error('File ini tidak berisi audio');
  return await useApp.getState().saveSong(song, audioBuf);
}
