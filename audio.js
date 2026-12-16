function setupAudio(box) {
  const rate = 24000;
  const gap = new Float32Array(rate * 1.2);
  // Three short phrases with the same samples in both edits.
  const phrases = [[62, 66, 69, 73], [64, 69, 71, 76], [73, 71, 69, 66]].map(notes => {
    const samples = new Float32Array(rate * 1.6);
    notes.forEach((note, index) => {
      const frequency = 440 * 2 ** ((note - 69) / 12);
      const start = index * rate * 0.3;
      for (let i = 0; i < rate * 0.7; i++) {
        const time = i / rate;
        const phase = 2 * Math.PI * frequency * time;
        const envelope = Math.min(1, time * 120, (0.7 - time) * 30) * Math.exp(-5 * time);
        samples[start + i] += envelope * (0.22 * Math.sin(phase) + 0.08 * Math.sin(phase / 2) + 0.04 * Math.sin(2 * phase));
      }
    });
    return samples;
  });

  const canvas = box.querySelector('canvas');
  const paint = canvas.getContext('2d');
  const seek = box.querySelector('input');
  const clock = box.querySelector('#clock');
  const play = box.querySelector('#play');
  const cut = box.querySelector('#cut');
  const status = box.querySelector('[role=status]');
  const seconds = value => value.toFixed(1).replace('.', t(',', '.')) + t(' с', ' s');
  let audio, source, started, frame;
  let edited = false;
  let track;

  function display() {
    if (source) seek.value = audio.currentTime - started;
    const time = seconds(seek.valueAsNumber) + ' / ' + seconds(Number(seek.max));
    if (clock.textContent !== time) clock.textContent = time;
    if (source) frame = requestAnimationFrame(display);
  }

  function stop() {
    cancelAnimationFrame(frame);
    if (source) {
      source.onended = null;
      source.stop();
      source = null;
    }
    play.textContent = t('Слушать','Play');
    display();
  }

  function start() {
    if (seek.valueAsNumber >= Number(seek.max)) seek.value = 0;
    audio ??= new AudioContext();
    audio.resume();
    source = audio.createBufferSource();
    source.buffer = audio.createBuffer(1, track.length, rate);
    source.buffer.copyToChannel(track, 0);
    source.connect(audio.destination);
    started = audio.currentTime - seek.valueAsNumber;
    source.onended = () => {
      seek.value = seek.max;
      stop();
    };
    source.start(0, seek.valueAsNumber);
    play.textContent = t('Пауза','Pause');
    display();
  }

  function renderEdit() {
    const parts = edited ? phrases : [phrases[0], gap, phrases[1], gap, phrases[2]];
    track = new Float32Array(parts.reduce((size, part) => size + part.length, 0));
    paint.clearRect(0, 0, canvas.width, canvas.height);
    const scale = canvas.width / track.length;
    let offset = 0;
    for (const part of parts) {
      track.set(part, offset);
      if (part === gap) {
        paint.fillStyle = '#ff773c';
        paint.fillRect(offset * scale, 0, part.length * scale, canvas.height);
      }
      offset += part.length;
    }
    paint.fillStyle = '#191915';
    for (let x = 0; x < canvas.width; x += 8) {
      let peak = 0;
      for (let i = Math.floor(x / scale); i < (x + 8) / scale; i++) peak = Math.max(peak, Math.abs(track[i]));
      const height = Math.max(3, peak * 550);
      paint.fillRect(x, (canvas.height - height) / 2, 5, height);
    }
    seek.max = track.length / rate;
    seek.value = 0;
    status.textContent = edited
      ? t('Убраны две паузы на 2,4 с.', 'Two gaps removed, 2.4 s saved.')
      : t('Две паузы выделены оранжевым.', 'Two gaps are highlighted in orange.');
    cut.textContent = edited ? t('Вернуть паузы','Restore pauses') : t('Убрать паузы','Cut silence');
    stop();
  }

  play.onclick = () => source ? stop() : start();
  seek.oninput = () => {
    const playing = Boolean(source);
    stop();
    if (playing && seek.value !== seek.max) start();
  };
  cut.onclick = () => {
    const playing = Boolean(source);
    edited = !edited;
    renderEdit();
    if (playing) start();
  };
  window.addEventListener('pagehide', stop);
  renderEdit();
}
