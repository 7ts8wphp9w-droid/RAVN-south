const repbookSounds = (() => {
  const postingAsset = './assets/repbook-post-chime.wav?v=focus-pulse';
  // A short, silent recording lets Safari authorize the player inside the tap.
  const silentClip = 'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
  const useNativePlayer = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const buffers = new Map();
  const players = new Map();
  const repAsset = './assets/rep-coins.wav';
  let context;
  let activeChimes = 0;
  let previousSessionType;

  function withPlaybackAudio(source) {
    const session = navigator.audioSession;
    if (!session) return () => source.disconnect();

    if (!activeChimes) {
      previousSessionType = session.type;
      try {
        // iOS can mute notification-style Web Audio while in Silent Mode.
        session.type = 'playback';
      } catch {
        // Continue with the browser's default audio session.
      }
    }
    activeChimes++;
    return () => {
      source.disconnect();
      activeChimes--;
      if (!activeChimes && session.type === 'playback') {
        try { session.type = previousSessionType; } catch {}
      }
    };
  }

  function unlock() {
    try {
      const Engine = window.AudioContext || window.webkitAudioContext;
      if (!Engine) return;
      if (!context || context.state === 'closed') context = new Engine();
      if (context.state !== 'running') {
        context.resume().catch(()=>{});
        const silence = context.createBufferSource();
        silence.buffer = context.createBuffer(1, 1, context.sampleRate);
        silence.connect(context.destination);
        silence.onended = () => silence.disconnect();
        silence.start();
      }
      return context;
    } catch {}
  }
  function prepare(asset) {
    try {
      const engine = unlock();
      if (!engine) return;
      const resumed = engine.state === 'running' ? true : engine.resume().then(()=>true,()=>false);
      if (!buffers.has(asset)) {
        const buffer = fetch(asset).then(response => {
          if (!response.ok) throw Error('Sound unavailable');
          return response.arrayBuffer();
        }).then(bytes => context.decodeAudioData(bytes)).catch(() => {
          buffers.delete(asset);
          return null;
        });
        buffers.set(asset, buffer);
      }
      const ready = Promise.all([resumed, buffers.get(asset)]);
      return () => {
        void ready.then(async ([running, buffer]) => {
          if (!running || !buffer) return;
          if (context.state !== 'running') await context.resume();
          const source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(context.destination);
          const release = withPlaybackAudio(source);
          source.onended = release;
          try {
            source.start();
          } catch {
            release();
          }
        }).catch(() => {});
      };
    } catch {
      // Posting remains available when audio is unavailable.
    }
  }

  // Keep a separate gesture-authorized player for each asynchronous action.
  function chime(asset) {
    const fallback = prepare(asset);
    if (!useNativePlayer) return fallback;
    try {
      if (!players.has(asset)) {
        const player = new Audio(silentClip);
        const ready = player.play().then(()=>true,()=>{
          if(players.get(asset)?.player===player) players.delete(asset);
          return false;
        });
        players.set(asset,{player,ready});
      }
      const {player,ready} = players.get(asset);
      return async () => {
        try {
          if (await ready) {
            if (player.getAttribute('src') !== asset) player.src = asset;
            player.currentTime = 0;
            await player.play();
            return;
          }
        } catch {
          if (players.get(asset)?.player===player) players.delete(asset);
        }
        fallback?.();
      };
    } catch { return fallback; }
  }

  function tone(bell=false) {
    const engine=unlock();
    return () => {
      if (!engine || engine.state!=='running') return;
      try {
        const now=engine.currentTime;
        (bell?[784,1175]:[370,554]).forEach((frequency,i)=>{
          const osc=engine.createOscillator(),gain=engine.createGain();
          const start=now+i*(bell?0.09:0.055);
          osc.frequency.value=frequency;
          gain.gain.setValueAtTime(0,start);
          gain.gain.linearRampToValueAtTime(0.14,start+0.006);
          gain.gain.exponentialRampToValueAtTime(0.0001,start+(bell?0.55:0.17));
          osc.connect(gain);gain.connect(engine.destination);
          osc.onended=withPlaybackAudio(gain);
          osc.start(start);osc.stop(start+(bell?0.56:0.18));
        });
      } catch {}
    };
  }
  return {
    unlock,withPlaybackAudio,
    primePosting: () => { chime(postingAsset); },
    posting: () => chime(postingAsset),
    rep: () => chime(repAsset),
    follow: () => tone(),
    bell: () => { if(context?.state==='running') tone(true)(); },
    test: () => chime(postingAsset)?.()
  };
})();
