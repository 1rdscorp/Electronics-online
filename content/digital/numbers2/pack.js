/* Pack: content/digital/numbers2 — binary multiplication and division (Booth, restoring and non-restoring),
 * error-detecting and error-correcting codes (Hamming, SEC-DED, CRC), the Quine–McCluskey method. Stage 8. */
EL.include([
  'kit.js',                       // EL.num2Kit: Booth, division, Hamming, CRC and Quine–McCluskey helpers
  'sim-booth.js',                 // booth-multiplier
  'sim-divider.js',               // binary-divider
  'sim-hamming.js',               // hamming-74
  'sim-crc.js',                   // crc-lfsr
  'sim-qm.js',                    // qm-tool
  'lesson-binary-multiply-divide.js',
  'lesson-error-correcting-codes.js',
  'lesson-quine-mccluskey.js',
  'labs.js',                      // booth-multiplier-lab, hamming-correction-lab
  'exercises.js',                 // practice generators
  'glossary.js',                  // new glossary terms
], 'content/digital/numbers2/');
