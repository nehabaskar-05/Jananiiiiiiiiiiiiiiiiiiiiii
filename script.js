(function () {
  var reel = document.getElementById('reel');
  function step(dir) {
    var card = reel.querySelector('.snap');
    var w = card ? card.getBoundingClientRect().width + 18 : 280;
    reel.scrollBy({ left: dir * w, behavior: 'smooth' });
  }
  document.getElementById('prev').addEventListener('click', function () { step(-1); });
  document.getElementById('next').addEventListener('click', function () { step(1); });
  reel.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });

  var chaseStage = document.getElementById('chase-stage');
  var chaseNeha = document.getElementById('chase-neha');
  var chaseJanani = document.getElementById('chase-janani');
  var chaseHazards = document.getElementById('chase-hazards');
  var chaseDistance = document.getElementById('chase-distance');
  var chaseProgress = document.getElementById('chase-progress');
  var chaseStatus = document.getElementById('chase-status');
  var chaseControl = document.getElementById('chase-control');
  var chaseStart = document.getElementById('chase-start');
  var distanceLeft = 80;
  var running = false;
  var caught = false;
  var jumping = false;
  var lastFrame = 0;
  var spawnTimer = 0;
  var hazards = [];

  function updateChaseProgress() {
    var progress = 80 - distanceLeft;
    chaseDistance.textContent = distanceLeft ? distanceLeft + ' m to go' : 'Caught up!';
    chaseProgress.value = progress;
    chaseProgress.textContent = progress + ' of 80';
    chaseJanani.style.left = (72 - progress / 80 * 50) + '%';
  }

  function resetChase() {
    running = false;
    caught = false;
    jumping = false;
    distanceLeft = 80;
    lastFrame = 0;
    spawnTimer = 0;
    hazards = [];
    chaseHazards.replaceChildren();
    chaseNeha.classList.remove('jumping');
    chaseStage.classList.remove('is-running', 'is-caught');
    chaseStart.textContent = 'Ready?';
    chaseStatus.textContent = "Janani's getting away! Ready to run?";
    chaseControl.textContent = 'Start chase';
    updateChaseProgress();
  }

  function jump() {
    if (!running || jumping) return;
    jumping = true;
    chaseNeha.classList.add('jumping');
    window.setTimeout(function () {
      jumping = false;
      chaseNeha.classList.remove('jumping');
    }, 580);
  }

  function finishChase() {
    running = false;
    caught = true;
    chaseStage.classList.remove('is-running');
    chaseStage.classList.add('is-caught');
    chaseStart.textContent = 'Caught!';
    chaseStatus.textContent = 'Caught you, Janani! One more lap?';
    chaseControl.textContent = 'Play again';
    hazards.forEach(function (hazard) { hazard.element.remove(); });
    hazards = [];
  }

  function spawnHazard() {
    var element = document.createElement('span');
    element.className = 'chase-hazard';
    element.setAttribute('aria-hidden', 'true');
    chaseHazards.appendChild(element);
    hazards.push({ element: element, x: chaseStage.clientWidth + 32, hit: false, passed: false });
  }

  function runFrame(timestamp) {
    if (!running) return;
    var delta = Math.min((timestamp - (lastFrame || timestamp)) / 1000, 0.05);
    lastFrame = timestamp;
    spawnTimer += delta;
    if (spawnTimer >= 1.55) {
      spawnTimer = 0;
      spawnHazard();
    }

    var playerStart = chaseNeha.offsetLeft + 48;
    var playerEnd = chaseNeha.offsetLeft + 88;
    hazards = hazards.filter(function (hazard) {
      hazard.x -= 310 * delta;
      hazard.element.style.left = hazard.x + 'px';

      if (!hazard.hit && hazard.x < playerEnd && hazard.x + 30 > playerStart) {
        if (!jumping) {
          hazard.hit = true;
          distanceLeft = Math.min(80, distanceLeft + 12);
          chaseStatus.textContent = 'Bonk! Janani got a little farther. Jump over the next one!';
          updateChaseProgress();
        }
      }

      if (!hazard.passed && hazard.x + 30 < playerStart) {
        hazard.passed = true;
        if (!hazard.hit) {
          distanceLeft = Math.max(0, distanceLeft - 20);
          chaseStatus.textContent = 'Nice jump! You are catching up!';
          updateChaseProgress();
          if (distanceLeft === 0) {
            finishChase();
            hazard.element.remove();
            return false;
          }
        }
      }

      if (hazard.x < -40) {
        hazard.element.remove();
        return false;
      }
      return true;
    });

    if (running) window.requestAnimationFrame(runFrame);
  }

  function startChase() {
    running = true;
    chaseStage.classList.add('is-running');
    chaseControl.textContent = 'Jump!';
    chaseStatus.textContent = 'Here comes a rock! Jump to dodge it.';
    lastFrame = 0;
    window.requestAnimationFrame(runFrame);
  }

  chaseControl.addEventListener('click', function () {
    if (caught) resetChase();
    if (!running) startChase();
    else jump();
  });

  document.addEventListener('keydown', function (event) {
    if (event.code !== 'Space' && event.code !== 'ArrowUp') return;
    if (event.target.closest('button, input, textarea, select')) return;
    event.preventDefault();
    if (!running) startChase();
    else jump();
  });
})();
