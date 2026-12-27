(function (global) {
  "use strict";

  var audioCtx = null;

  function ensureAudioContext() {
    if (!audioCtx) {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function unlockAudioAndSpeech() {
    var ctx = ensureAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    // Play a tiny silent buffer to unlock iOS/Android Web Audio output for voice-note playback
    if (ctx) {
      try {
        var buf = ctx.createBuffer(1, 1, 22050);
        var src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
      } catch (_e) {}
    }
  }

  global.VoicemailAudio = {
    ensureAudioContext: ensureAudioContext,
    unlockAudioAndSpeech: unlockAudioAndSpeech
  };
})(window);
