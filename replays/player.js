'use strict';

// Showdown exports escape forward slashes in their embedded battle logs.
const log = document.querySelector('.battle-log-data').textContent.replaceAll('\\/', '/');
const controls = document.querySelector('.replay-controls');
const play = controls.querySelector('[data-action="play"]');
const battle = new Battle({
  id: document.querySelector('[name="replayid"]').value,
  $frame: $('.battle'),
  $logFrame: $('.battle-log').addClass('battle-seekable'),
  log: log.trim().split('\n'),
  isReplay: true,
  paused: true,
  autoresize: true
});
battle.setMute(true);
battle.subscribe(() => {
  play.textContent = battle.paused ? 'Play' : 'Pause';
});
controls.addEventListener('click', event => {
  switch (event.target.dataset.action) {
    case 'play':
      if (battle.paused) battle.play();
      else battle.pause();
      break;
    case 'reset': battle.reset(); break;
    case 'back': battle.seekBy(-1); break;
    case 'next': battle.seekBy(1); break;
    case 'end': battle.seekTurn(Infinity); break;
    case 'switch': battle.switchViewpoint(); break;
  }
});
controls.hidden = false;
