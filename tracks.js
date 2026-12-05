/* Edit this file to change the words on the tape. Nothing else needs touching. */
const CONFIG = {
  title: 'You had me at Ni Hao',
  // Leave empty to keep it nameless.
  to: 'Andrew',
  from: 'Charlotte',
  // One dry line under the title. Keep it short.
  dedication: '',
  // Set to false to skip the flower and go straight to the tape.
  intro: true,
};

/* Audio files live in ./audio/ and are named "NN.mp3" (01.mp3 … 34.mp3).
   If a file is missing the player shows it greyed out and skips it. */
const SIDES = [
  {
    side: 'A',
    chapters: [
      {
        title: 'Hallo, ich bin Charlotte',
        tracks: [
          { n: 1, title: 'Charlotte', artist: 'The Kite Machine', dur: '4:39', file: 'audio/Charlotte - The Kite Machine.mp3.mpeg' },
          { n: 2, title: 'L.O.V.E.', artist: 'Leoniden', dur: '3:14', file: 'audio/L.O.V.E. - Leoniden.mp3.mpeg' },
          { n: 3, title: 'Bitch', artist: 'Von Wegen Lisbeth', dur: '3:47', file: 'audio/Bitch - Von Wegen Lisbeth.mp3.mpeg' },
          { n: 4, title: 'Bussi Baby', artist: 'Wanda', dur: '3:03', file: 'audio/Bussi Baby - Wanda.mp3.mpeg' },
          { n: 5, title: 'Meine Kneipe', artist: 'Von Wegen Lisbeth', dur: '3:03', file: 'audio/Meine Kneipe - Von Wegen Lisbeth.mp3.mpeg' },
          { n: 6, title: 'Bologna', artist: 'Wanda', dur: '3:34', file: 'audio/Bologna - Wanda (1).mp3.mpeg' },
          { n: 7, title: 'Klimpa Klimpa', artist: 'Dominik Hartz', dur: '2:03', file: 'audio/Klimpa Klimpa - Dominik Hartz.mp3.mpeg' },
        ],
      },
      {
        title: 'Nachts',
        tracks: [
          { n: 8, title: 'Moonshake', artist: 'CAN', dur: '3:03', file: 'audio/Moonshake - CAN.mp3.mpeg' },
          { n: 9, title: 'Soma (God for Gods)', artist: 'Suns of Thyme', dur: '4:01', file: 'audio/Soma - God for Gods - Suns of Thyme.mp3.mpeg' },
          { n: 10, title: 'all i need (Demo)', artist: 'EASY EASY', dur: '2:36', file: 'audio/all i need - Demo - EASY EASY.mp3.mpeg' },
          { n: 11, title: 'Dachlatte', artist: 'nand', dur: '3:21', file: 'audio/Dachlatte - nand.mp3.mpeg' },
          { n: 12, title: "Love's a Stranger", artist: 'Warhaus', dur: '3:26', file: "audio/Love's a Stranger - Warhaus.mp3.mpeg" },
          { n: 13, title: 'Wohlfühlen', artist: 'nand', dur: '3:20', file: 'audio/Wohlfühlen - nand.mp3.mpeg' },
          { n: 14, title: 'Honey Whiskey', artist: 'Nothing But Thieves', dur: '3:11', file: 'audio/Honey Whiskey - Nothing But Thieves (1).mp3.mpeg' },
          { n: 15, title: 'Doomsday Machine', artist: 'Kadavar', dur: '4:47', file: 'audio/Doomsday Machine - Kadavar.mp3.mpeg' },
          { n: 16, title: 'Du riechst so gut', artist: 'Rammstein', dur: '4:51', file: 'audio/Du riechst so gut - Rammstein.mp3.mpeg' },
        ],
      },
    ],
  },
  {
    side: 'B',
    chapters: [
      {
        title: 'Crash course: Deutschland',
        tracks: [
          { n: 17, title: 'Durch den Monsun (Radio Mix)', artist: 'Tokio Hotel', dur: '3:56', file: 'audio/Durch den Monsun - Radio Mix - Tokio Hotel.mp3.mpeg' },
          { n: 18, title: 'Stures dummes Herz', artist: 'TRÄNEN', dur: '2:56', file: 'audio/Stures dummes Herz - TRÄNEN.mp3.mpeg' },
          { n: 19, title: 'Perfekte Welle', artist: 'Juli', dur: '3:19', file: 'audio/Perfekte Welle - Juli.mp3.mpeg' },
          { n: 20, title: 'Elektrisches Gefühl', artist: 'Juli', dur: '3:42', file: 'audio/Elektrisches Gefühl - Juli.mp3.mpeg' },
          { n: 21, title: 'Vienna Calling', artist: 'Falco', dur: '4:10', file: 'audio/Vienna Calling - Falco.mp3.mpeg' },
          { n: 22, title: 'Skandal im Sperrbezirk', artist: 'Spider Murphy Gang', dur: '3:39', file: 'audio/Skandal im Sperrbezirk - Spider Murphy Gang.mp3.mpeg' },
          { n: 23, title: 'Schüttel deinen Speck', artist: 'Peter Fox', dur: '2:51', file: 'audio/Schüttel deinen Speck - Peter Fox.mp3.mpeg' },
          { n: 24, title: 'OMG!', artist: 'Marteria', dur: '3:49', file: 'audio/OMG! - Marteria.mp3.mpeg' },
          { n: 25, title: 'Easy', artist: 'CRO', dur: '2:53', file: 'audio/Easy - CRO.mp3.mpeg' },
          { n: 26, title: 'Femme Like U', artist: 'K.Maro', dur: '4:08', file: 'audio/Femme Like U - K.Maro.mp3.mpeg' },
        ],
      },
      {
        title: 'Kein Liebeslied',
        tracks: [
          { n: 27, title: 'Wenn du tanzt', artist: 'Von Wegen Lisbeth', dur: '3:50', file: 'audio/Wenn du tanzt - Von Wegen Lisbeth.mp3.mpeg' },
          { n: 28, title: 'Lila Wolken', artist: 'Marteria, Yasha, Miss Platnum', dur: '3:48', file: 'audio/Lila Wolken - Marteria, Yasha, Miss Platnum.mp3.mpeg' },
          { n: 29, title: 'Concubine', artist: 'NO CIGAR', dur: '4:16', file: 'audio/Concubine - NO CIGAR.mp3.mpeg' },
          { n: 30, title: 'Cherry Wine', artist: 'grentperez', dur: '2:53', file: 'audio/Cherry Wine - grentperez.mp3.mpeg' },
          { n: 31, title: 'Habibi', artist: 'Tamino', dur: '5:07', file: 'audio/Habibi - Tamino.mp3.mpeg' },
          { n: 32, title: 'Bitte brich mein Herz nicht Baby', artist: 'Left Boy', dur: '4:13', file: 'audio/Bitte brich mein Herz nicht Baby - Left Boy.mp3.mpeg' },
          { n: 33, title: 'Ein Kompliment', artist: 'Sportfreunde Stiller', dur: '3:18', file: 'audio/Ein Kompliment - Sportfreunde Stiller.mp3.mpeg' },
          { n: 34, title: 'Kein Liebeslied', artist: 'Kraftklub', dur: '4:18', file: 'audio/Kein Liebeslied - Kraftklub.mp3.mpeg' },
        ],
      },
    ],
  },
];
