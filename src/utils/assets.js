import forYouImg from '../assets/for-you.jpg';
import merryCatImg from '../assets/merry-christmas.jpg';
import hugKittenImg from '../assets/sending-a-hug.jpg';
import santaKnockGif from '../assets/santa-knock.gif';
import sadSantaGif from '../assets/sad-santa.gif';
import snowmanDanceGif from '../assets/snowman-dance.gif';
import endHugGif from '../assets/end-hug.gif';
import giftMemoriesImg from '../assets/gift-memories.webp';
import giftLetterImg from '../assets/gift-letter.webp';
import giftSongImg from '../assets/gift-song.webp';

export const ASSETS = {
  forYouImg,
  merryCatImg,
  hugKittenImg,
  santaKnockGif,
  sadSantaGif,
  snowmanDanceGif,
  endHugGif,
  giftMemoriesImg,
  giftLetterImg,
  giftSongImg,
};

const ALL_ASSET_URLS = Object.values(ASSETS);

// Retain references so the browser keeps decoded images warm in memory
const cachedImages = [];
let started = false;

/**
 * Fetches and pre-decodes every static image & GIF asset into memory on first load
 * so every screen transition displays instantaneously with zero flicker.
 */
export function preloadAllAssets() {
  if (started || typeof window === 'undefined') return;
  started = true;

  ALL_ASSET_URLS.forEach((src) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
    cachedImages.push(img);
  });
}
