(function () {
  'use strict';

  var $ = function (selector) { return document.querySelector(selector); };
  var screens = {
    start: $('#start-screen'),
    game: $('#game-screen'),
    ending: $('#ending-screen'),
    memories: $('#memory-screen')
  };
  var canvases = {
    title: $('#title-canvas'),
    game: $('#game-canvas'),
    ending: $('#ending-canvas'),
    memories: $('#memory-canvas')
  };
  var spriteRows = [
    { name: 'idle', frames: 6, fps: 6 },
    { name: 'walk', frames: 8, fps: 10 },
    { name: 'run', frames: 8, fps: 12 },
    { name: 'jump', frames: 6, fps: 9 },
    { name: 'wave', frames: 6, fps: 8 },
    { name: 'celebrate', frames: 6, fps: 8 },
    { name: 'slide', frames: 6, fps: 10 },
    { name: 'hurt', frames: 5, fps: 8 }
  ];
  var grid = { left: 252, top: 123, cellWidth: 380, cellHeight: 402, stepX: 384, stepY: 408, cropX: 6, cropY: 32, cropWidth: 368, cropHeight: 344 };
  var characters = {
    flower: { src: 'flower_girl_animation_sheet.png', label: 'Janani', image: new Image(), actions: {} },
    braided: { src: 'braided_girl_animation_sheet.png', label: 'Neha', image: new Image(), actions: {} }
  };
  var assetsReady = false;
  var visibleScreen = 'start';
  var memoriesReturn = 'ending';
  var gameState = 'ready';
  var paused = false;
  var lives = 3;
  var coins = 0;
  var score = 0;
  var distance = 0;
  var stageIndex = 0;
  var laneOffset = 0;
  var jumpStarted = -Infinity;
  var slideStarted = -Infinity;
  var boostJumpStarted = -Infinity;
  var hurtUntil = 0;
  var jumpDuration = 760;
  var slideDuration = 900;
  var boostJumpDuration = 900;
  var hurtDuration = 680;
  var boostJumpReady = false;
  var speedBoostUntil = 0;
  var invulnerableUntil = 0;
  var celebrationUntil = 0;
  var worldOffset = 0;
  var obstacleTimer = 0;
  var coinTimer = 0;
  var heartTimer = 0;
  var boostTimer = 0;
  var toastUntil = 0;
  var toastMessage = '';
  var lastFrameTime = 0;
  var lastMessageAt = 0;
  var endingStartedAt = 0;
  var lastMilestone = 0;
  var entities = [];
  var effects = [];
  var letterTimer = 0;
  var letterIndex = 0;
  var soundMuted = false;
  var audioContext = null;
  var masterGain = null;
  var musicTimer = 0;
  var musicNote = 0;
  var endingTimers = [];
  var finalLetter = [
    'Dear Janani,',
    '',
    'Some people become a part of our journey in ways we never expect.',
    '',
    'And some memories become little treasures that time can never take away.',
    '',
    'Thank you for all the moments, the laughter, the little adventures, and everything in between.',
    '',
    'No matter where life takes us, a part of these memories will always stay with me.',
    '',
    'I will never forget you.',
    '',
    'Thank you, Janani. ❤️'
  ].join('\n');
  var stageInfo = [
    { title: 'The Little Beginning', skyTop: '#82b9ff', skyBottom: '#dbf4ff', far: '#86c9bd', near: '#69b974', ground: '#8b5a48', grass: '#8bd34b', accent: '#ffe985', night: false },
    { title: 'The Adventure', skyTop: '#f99b89', skyBottom: '#ffe0a6', far: '#bc7890', near: '#758c78', ground: '#74514d', grass: '#96ab5e', accent: '#ffd36e', night: false },
    { title: 'The Final Journey', skyTop: '#373a75', skyBottom: '#bb719e', far: '#5d5f99', near: '#4d766c', ground: '#4a3a61', grass: '#78a777', accent: '#ffe993', night: true }
  ];
  var stageStarts = [0, 300, 750];
  var finishDistance = 1200;
  var stageNames = ['The Little Beginning', 'The Adventure', 'The Final Journey'];
  var milestoneMessages = ['Together is better!', 'One more adventure!', 'Keep going!', "You're doing amazing!"];
  var companionLines = ['Go, Janani!', 'Bestie power!', 'You got this!', 'Ooh, shiny!', 'Hop hop hooray!', "I'm right here!"];
  var companionMessage = '';
  var companionMessageUntil = 0;
  var companionMessageNextAt = 0;

  function loadSheet(character) {
    return new Promise(function (resolve) {
      character.image.onload = function () {
        character.actions = extractActions(character.image);
        resolve(true);
      };
      character.image.onerror = function () { resolve(false); };
      character.image.src = character.src;
    });
  }

  function extractActions(image) {
    var sheetCanvas = document.createElement('canvas');
    sheetCanvas.width = image.naturalWidth;
    sheetCanvas.height = image.naturalHeight;
    var sheetContext = sheetCanvas.getContext('2d', { willReadFrequently: true });
    sheetContext.drawImage(image, 0, 0);
    var actions = {};
    spriteRows.forEach(function (action, rowIndex) {
      actions[action.name] = [];
      for (var frameIndex = 0; frameIndex < action.frames; frameIndex += 1) {
        var frameCanvas = document.createElement('canvas');
        frameCanvas.width = grid.cropWidth;
        frameCanvas.height = grid.cropHeight;
        var frameContext = frameCanvas.getContext('2d', { willReadFrequently: true });
        var sourceX = grid.left + frameIndex * grid.stepX + grid.cropX;
        var sourceY = grid.top + rowIndex * grid.stepY + grid.cropY;
        frameContext.drawImage(image, sourceX, sourceY, grid.cropWidth, grid.cropHeight, 0, 0, grid.cropWidth, grid.cropHeight);
        var pixels = frameContext.getImageData(0, 0, grid.cropWidth, grid.cropHeight);
        var key = sheetContext.getImageData(sourceX + 2, sourceY + 2, 1, 1).data;
        for (var pixelIndex = 0; pixelIndex < pixels.data.length; pixelIndex += 4) {
          var isBackdrop = Math.abs(pixels.data[pixelIndex] - key[0]) < 22 &&
            Math.abs(pixels.data[pixelIndex + 1] - key[1]) < 22 &&
            Math.abs(pixels.data[pixelIndex + 2] - key[2]) < 22;
          if (isBackdrop) pixels.data[pixelIndex + 3] = 0;
        }
        frameContext.putImageData(pixels, 0, 0);
        actions[action.name].push(frameCanvas);
      }
    });
    return actions;
  }

  function prepareCanvas(canvas) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    var pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    var width = Math.round(rect.width * pixelRatio);
    var height = Math.round(rect.height * pixelRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    var context = canvas.getContext('2d');
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.imageSmoothingEnabled = false;
    return { context: context, width: rect.width, height: rect.height };
  }

  function drawCloud(context, x, y, size) {
    var unit = Math.max(4, Math.round(size / 7));
    context.fillStyle = 'rgba(255,255,255,.82)';
    context.fillRect(x + unit, y + unit, unit * 5, unit * 2);
    context.fillRect(x, y + unit * 2, unit * 7, unit * 2);
    context.fillRect(x + unit * 2, y, unit * 3, unit * 2);
    context.fillStyle = 'rgba(190,222,255,.55)';
    context.fillRect(x + unit, y + unit * 3, unit * 5, Math.max(2, unit / 2));
  }

  function drawFlower(context, x, y, scale, color, time) {
    var unit = Math.max(2, Math.round(scale));
    var sway = Math.round(Math.sin(time * 2 + x) * unit);
    context.fillStyle = '#438b51';
    context.fillRect(x + unit * 2, y + unit * 2, unit, unit * 4);
    context.fillRect(x + unit, y + unit * 4, unit * 2, unit);
    context.fillRect(x + unit * 2, y + unit * 5, unit * 2, unit);
    context.fillStyle = color;
    context.fillRect(x + unit + sway, y, unit * 2, unit * 2);
    context.fillRect(x - unit + sway, y + unit * 2, unit * 2, unit * 2);
    context.fillRect(x + unit + sway, y + unit * 4, unit * 2, unit * 2);
    context.fillRect(x + unit * 3 + sway, y + unit * 2, unit * 2, unit * 2);
    context.fillStyle = '#ffe77d';
    context.fillRect(x + unit + sway, y + unit * 2, unit * 2, unit * 2);
  }

  function drawPixelTree(context, x, groundY, scale, stage) {
    var unit = Math.max(3, Math.round(scale));
    context.fillStyle = stage.near;
    context.fillRect(x + unit * 3, groundY - unit * 8, unit * 3, unit * 8);
    context.fillRect(x + unit, groundY - unit * 12, unit * 7, unit * 5);
    context.fillRect(x, groundY - unit * 9, unit * 9, unit * 5);
    context.fillRect(x + unit * 2, groundY - unit * 14, unit * 5, unit * 4);
    context.fillStyle = stage.grass;
    context.fillRect(x + unit * 2, groundY - unit * 10, unit * 2, unit * 2);
  }

  function drawPixelHeart(context, x, y, size, color) {
    var unit = size / 8;
    context.fillStyle = color;
    context.fillRect(x + unit, y, unit * 2, unit * 2);
    context.fillRect(x + unit * 5, y, unit * 2, unit * 2);
    context.fillRect(x, y + unit * 2, unit * 8, unit * 3);
    context.fillRect(x + unit, y + unit * 5, unit * 6, unit);
    context.fillRect(x + unit * 2, y + unit * 6, unit * 4, unit);
    context.fillRect(x + unit * 3, y + unit * 7, unit * 2, unit);
  }

  function drawWorld(context, width, height, stageIndexValue, time, scroll, scene) {
    var stage = stageInfo[stageIndexValue];
    var sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, stage.skyTop);
    sky.addColorStop(.72, stage.skyBottom);
    sky.addColorStop(1, stage.grass);
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    var unit = Math.max(3, Math.round(height / 115));

    if (stage.night) {
      for (var star = 0; star < 36; star += 1) {
        var sx = ((star * 137 + Math.floor(scroll * .025)) % (width + 10));
        var sy = (star * 61 + 23) % Math.max(50, height * .47);
        var twinkle = Math.sin(time * 2.4 + star) > .3;
        context.fillStyle = twinkle ? '#fff4bd' : '#f7d8f5';
        context.fillRect(sx, sy, star % 4 === 0 ? unit * 1.3 : unit, star % 4 === 0 ? unit * 1.3 : unit);
      }
    }

    for (var cloud = 0; cloud < 5; cloud += 1) {
      var cloudSize = unit * (9 + cloud % 3);
      var cloudX = ((cloud * width * .27 - scroll * (.025 + cloud * .002)) % (width + cloudSize * 2) + width + cloudSize * 2) % (width + cloudSize * 2) - cloudSize;
      drawCloud(context, cloudX, height * (.08 + (cloud % 3) * .075), cloudSize);
    }

    var hillBase = height * .70;
    context.fillStyle = stage.far;
    for (var hill = -1; hill < width / (unit * 22) + 2; hill += 1) {
      var hillWidth = unit * (22 + (hill % 3) * 4);
      var hillX = hill * unit * 22 - (scroll * .10 % (unit * 22));
      var hillTop = hillBase - unit * (5 + ((hill + 8) % 4) * 2);
      context.fillRect(hillX + hillWidth * .25, hillTop, hillWidth * .5, height - hillTop);
      context.fillRect(hillX + hillWidth * .1, hillTop + unit * 5, hillWidth * .8, height - hillTop);
      context.fillRect(hillX, hillTop + unit * 10, hillWidth, height - hillTop);
    }

    var farGround = height * .74;
    for (var tree = -1; tree < width / (unit * 18) + 2; tree += 1) {
      var treeX = tree * unit * 18 - (scroll * .24 % (unit * 18));
      drawPixelTree(context, treeX, farGround, unit, stage);
    }

    var groundY = height * .80;
    context.fillStyle = stage.ground;
    context.fillRect(0, groundY, width, height - groundY);
    context.fillStyle = stage.grass;
    context.fillRect(0, groundY - unit * 2, width, unit * 2);
    context.fillStyle = 'rgba(255,255,255,.25)';
    var tile = unit * 6;
    for (var patch = -1; patch < width / tile + 2; patch += 1) {
      var patchX = patch * tile - (scroll % tile);
      context.fillRect(patchX, groundY + unit * (2 + (patch % 3)), unit * 2, unit);
      context.fillRect(patchX + unit * 3, groundY + unit * (5 + (patch % 2)), unit, unit);
    }

    for (var bloom = -1; bloom < width / (unit * 24) + 2; bloom += 1) {
      var bloomX = bloom * unit * 24 - (scroll * .82 % (unit * 24));
      var bloomColor = bloom % 2 ? '#f49abb' : '#fff3a2';
      drawFlower(context, bloomX, groundY - unit * 6, unit * .85, bloomColor, time);
    }

    for (var butterfly = 0; butterfly < 3; butterfly += 1) {
      var butterflyX = ((butterfly * width * .43 + time * (18 + butterfly * 5)) % (width + 20));
      var butterflyY = height * (.46 + Math.sin(time * 2 + butterfly * 4) * .04);
      context.fillStyle = butterfly % 2 ? '#ffe89c' : '#ffd6ee';
      context.fillRect(butterflyX, butterflyY, unit * 2, unit);
      context.fillRect(butterflyX + unit * 2, butterflyY - unit, unit, unit * 2);
      context.fillRect(butterflyX + unit * 3, butterflyY, unit * 2, unit);
    }

    if (stage.night) {
      context.fillStyle = 'rgba(255,229,157,.18)';
      context.fillRect(0, groundY - unit * 2, width, unit * 2);
      for (var firefly = 0; firefly < 12; firefly += 1) {
        context.fillStyle = Math.sin(time * 3 + firefly) > 0 ? '#fff0a1' : '#ffd1f4';
        context.fillRect((firefly * 83 + time * 14) % width, groundY - unit * (7 + firefly % 8), unit, unit);
      }
        var gateX = width - unit * 19;
        context.fillStyle = 'rgba(255,235,166,.14)';
        context.fillRect(gateX - unit * 4, groundY - unit * 24, unit * 25, unit * 24);
        context.fillStyle = '#ffe99a';
        context.fillRect(gateX, groundY - unit * 19, unit * 3, unit * 19);
        context.fillRect(gateX + unit * 12, groundY - unit * 19, unit * 3, unit * 19);
        context.fillRect(gateX + unit * 2, groundY - unit * 22, unit * 11, unit * 3);
        context.fillStyle = '#fff6d7';
        context.fillRect(gateX + unit * 4, groundY - unit * 18, unit * 7, unit * 15);
        for (var pathMark = 0; pathMark < gateX; pathMark += unit * 8) {
          context.fillStyle = 'rgba(255,235,166,.72)';
          context.fillRect(pathMark, groundY - unit, unit * 3, unit);
        }
    }
    if (scene === 'game') return groundY - unit * 2;
    return groundY - unit * 2;
  }

  function drawSprite(context, characterKey, actionName, time, centerX, groundY, characterHeight, lift) {
    var character = characters[characterKey];
    var frames = character.actions[actionName] || character.actions.idle;
    if (!frames || !frames.length) return;
    var action = spriteRows.find(function (row) { return row.name === actionName; }) || spriteRows[0];
    var oneShot = actionName === 'jump' || actionName === 'slide' || actionName === 'hurt';
    var frameIndex = oneShot
      ? Math.min(frames.length - 1, Math.floor(time * action.fps))
      : Math.floor(time * action.fps) % frames.length;
    var frameCanvas = frames[frameIndex];
    var width = characterHeight * grid.cropWidth / grid.cropHeight;
    context.drawImage(frameCanvas, centerX - width / 2, groundY - characterHeight - (lift || 0), width, characterHeight);
  }

  function drawPair(context, width, height, groundY, time, action, lane, lift, scene, runnerAnimationTime) {
    var charHeight = Math.min(236, height * (scene === 'title' ? .42 : .46), width * (scene === 'title' ? .34 : .32));
    var braidedHeight = charHeight * 1.07;
    var base = width * (scene === 'ending' || scene === 'memories' ? .5 : .25) + (scene === 'game' ? lane * .55 : lane);
    if (scene === 'title') base = width * .77;
    if (scene === 'ending' || scene === 'memories') base = width * .5;
    var partnerShift = scene === 'ending' || scene === 'memories' ? width * .15 : width * .105;
    var flowerX = base + partnerShift + (scene === 'game' ? lane * .45 : 0);
    var braidedX = base - partnerShift;
    var companionAction = scene === 'game' ? 'wave' : action;
    var companionLift = scene === 'game'
      ? Math.max(7, height * .075) + Math.sin(time * 3.4) * height * .025
      : lift;
    if (scene === 'game') {
      context.fillStyle = 'rgba(57,48,79,.22)';
      context.fillRect(Math.round(braidedX - braidedHeight * .18), Math.round(groundY - 2), Math.round(braidedHeight * .36), 2);
    }
    drawSprite(context, 'braided', companionAction, time + .1, braidedX, groundY, braidedHeight, companionLift);
    drawSprite(context, 'flower', action, runnerAnimationTime === undefined ? time : runnerAnimationTime, flowerX, groundY, charHeight, lift);
  }

  function drawCompanionBubble(context, width, height, groundY, time, unit) {
    if (!companionMessage || time >= companionMessageUntil) return;
    var fontSize = Math.max(10, unit * 3);
    var padding = Math.max(5, unit * 1.4);
    var braidedCenter = width * .25 - width * .105 + laneOffset * .55;
    var charHeight = Math.min(236, height * .46, width * .32) * 1.07;
    var floatLift = Math.max(7, height * .075) + Math.sin(time / 1000 * 3.4) * height * .025;
    context.save();
    context.font = 'bold ' + fontSize + 'px "Courier New", monospace';
    var bubbleWidth = Math.min(width * .62, context.measureText(companionMessage).width + padding * 2);
    var bubbleHeight = fontSize + padding * 2;
    var x = Math.max(unit, Math.min(width - bubbleWidth - unit, braidedCenter - bubbleWidth / 2));
    var y = Math.max(unit * 4, groundY - charHeight - floatLift - bubbleHeight - unit * 3);
    context.fillStyle = '#39304f';
    context.beginPath();
    context.moveTo(braidedCenter - unit * 2, y + bubbleHeight - 2);
    context.lineTo(braidedCenter + unit * 2, y + bubbleHeight - 2);
    context.lineTo(braidedCenter, y + bubbleHeight + unit * 3);
    context.closePath();
    context.fill();
    context.fillRect(x - 2, y - 2, bubbleWidth + 4, bubbleHeight + 4);
    context.fillStyle = '#fff9e8';
    context.beginPath();
    context.moveTo(braidedCenter - unit, y + bubbleHeight - 1);
    context.lineTo(braidedCenter + unit, y + bubbleHeight - 1);
    context.lineTo(braidedCenter, y + bubbleHeight + unit * 2);
    context.closePath();
    context.fill();
    context.fillRect(x, y, bubbleWidth, bubbleHeight);
    context.fillStyle = '#39304f';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(companionMessage, x + bubbleWidth / 2, y + bubbleHeight / 2, bubbleWidth - padding);
    context.restore();
  }

  function drawObstacle(context, entity, groundY, unit) {
    var x = Math.round(entity.x);
    if (entity.kind === 'branch') {
      var treeWidth = unit * 24;
      var treeTop = Math.max(unit * 5, groundY - Math.max(unit * 30, groundY * .62));
      context.fillStyle = '#31563d';
      context.fillRect(x + unit * 17, treeTop + unit * 5, unit * 4, groundY - treeTop - unit * 5);
      context.fillRect(x + unit * 3, groundY - unit * 23, unit * 20, unit * 4);
      context.fillStyle = '#397348';
      context.fillRect(x + unit, treeTop + unit * 3, unit * 16, unit * 9);
      context.fillRect(x + unit * 5, treeTop, unit * 14, unit * 8);
      context.fillRect(x + unit * 13, treeTop + unit * 4, unit * 9, unit * 8);
      context.fillStyle = '#62a851';
      context.fillRect(x + unit * 3, treeTop + unit * 3, unit * 7, unit * 4);
      context.fillRect(x + unit * 9, treeTop + unit, unit * 7, unit * 4);
      context.fillRect(x + unit * 15, treeTop + unit * 5, unit * 5, unit * 3);
      context.fillRect(x + unit * 7, groundY - unit * 20, unit * 3, unit * 4);
      context.fillRect(x + unit * 13, groundY - unit * 20, unit * 3, unit * 4);
      context.fillStyle = '#fff5ce';
      context.fillRect(x + unit * 3, treeTop - unit * 6, unit * 12, unit * 4);
      context.fillStyle = '#39304f';
      context.font = 'bold ' + Math.max(8, unit * 2) + 'px monospace';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('DUCK!', x + unit * 9, treeTop - unit * 4, unit * 11);
      entity.width = treeWidth;
      entity.height = groundY - treeTop;
      entity.top = treeTop;
    } else if (entity.kind === 'log') {
      context.fillStyle = '#80513f';
      context.fillRect(x, groundY - unit * 5, unit * 13, unit * 5);
      context.fillStyle = '#b87855';
      context.fillRect(x + unit, groundY - unit * 4, unit * 10, unit * 2);
      context.fillStyle = '#f2c487';
      context.fillRect(x + unit, groundY - unit * 5, unit * 2, unit * 5);
      context.fillRect(x + unit * 10, groundY - unit * 5, unit * 2, unit * 5);
      entity.width = unit * 13;
      entity.height = unit * 5;
      entity.top = groundY - entity.height;
    } else {
      context.fillStyle = '#716d87';
      context.fillRect(x + unit * 2, groundY - unit * 7, unit * 6, unit * 7);
      context.fillRect(x + unit, groundY - unit * 5, unit * 9, unit * 5);
      context.fillRect(x + unit * 3, groundY - unit * 8, unit * 4, unit * 2);
      context.fillStyle = '#aaa5bb';
      context.fillRect(x + unit * 3, groundY - unit * 6, unit * 2, unit);
      entity.width = unit * 10;
      entity.height = unit * 8;
      entity.top = groundY - entity.height;
    }
  }

  function drawCoin(context, entity, time, unit) {
    var bob = Math.sin(time * 5 + entity.phase) * unit * 2;
    var x = Math.round(entity.x);
    var y = Math.round(entity.y + bob);
    context.fillStyle = '#b8782b';
    context.fillRect(x, y + unit, unit * 7, unit * 8);
    context.fillRect(x + unit, y, unit * 5, unit * 10);
    context.fillStyle = '#ffd34f';
    context.fillRect(x + unit, y + unit, unit * 5, unit * 7);
    context.fillRect(x + unit * 2, y + unit * 2, unit * 2, unit * 4);
    context.fillStyle = '#fff4a8';
    context.fillRect(x + unit * 2, y + unit * 2, unit, unit * 2);
    entity.width = unit * 7;
    entity.height = unit * 10;
    entity.drawY = y;
  }

  function drawHeartItem(context, entity, time, unit) {
    var bob = Math.sin(time * 4 + entity.phase) * unit * 2;
    var size = unit * 9;
    entity.drawY = entity.y + bob;
    drawPixelHeart(context, entity.x, entity.drawY, size, '#ff668b');
    context.fillStyle = '#ffd0df';
    context.fillRect(entity.x + unit * 2, entity.drawY + unit * 2, unit * 2, unit);
    entity.width = size;
    entity.height = size;
  }

  function drawBoostTile(context, entity, time, unit) {
    var bob = Math.sin(time * 4 + entity.phase) * unit * 1.5;
    var x = Math.round(entity.x);
    var y = Math.round(entity.y + bob);
    var tileWidth = unit * 14;
    var tileHeight = unit * 5;
    context.fillStyle = 'rgba(107,239,221,.18)';
    context.fillRect(x - unit * 2, y - unit * 3, tileWidth + unit * 4, tileHeight + unit * 6);
    context.fillStyle = '#3a827e';
    context.fillRect(x, y + unit, tileWidth, tileHeight);
    context.fillStyle = '#72e0c3';
    context.fillRect(x + unit, y, tileWidth - unit * 2, tileHeight);
    context.fillStyle = '#c9ffe1';
    context.fillRect(x + unit * 2, y + unit, tileWidth - unit * 4, unit);
    context.fillStyle = '#fff5ce';
    context.font = 'bold ' + Math.max(8, unit * 2) + 'px monospace';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('HOP X2', x + tileWidth / 2, y + tileHeight / 2, tileWidth - unit * 2);
    entity.drawY = y + tileHeight / 2;
    entity.width = tileWidth;
    entity.height = tileHeight;
  }

  function setHud() {
    $('#coin-count').textContent = String(coins).padStart(3, '0');
    $('#distance-count').textContent = Math.floor(distance) + ' m';
    $('#score-count').textContent = String(score).padStart(5, '0');
    $('#stage-title').textContent = stageNames[stageIndex];
    var hearts = $('#life-row').children;
    $('#life-row').parentElement.setAttribute('aria-label', lives + ' hearts remaining');
    for (var index = 0; index < hearts.length; index += 1) {
      hearts[index].classList.toggle('lost', index >= lives);
    }
  }

  function setToast(message, duration) {
    toastMessage = message;
    toastUntil = performance.now() + (duration || 1800);
    var element = $('#game-toast');
    element.textContent = message;
    element.classList.add('show');
    window.clearTimeout(setToast.timer);
    setToast.timer = window.setTimeout(function () { element.classList.remove('show'); }, duration || 1800);
  }

  function showCompanionMessage(message, now) {
    companionMessage = message;
    companionMessageUntil = now + 2400;
    companionMessageNextAt = now + 6500 + Math.random() * 3500;
  }

  function getCurrentStage(distanceValue) {
    if (distanceValue >= stageStarts[2]) return 2;
    if (distanceValue >= stageStarts[1]) return 1;
    return 0;
  }

  function resetRun() {
    lives = 3;
    coins = 0;
    score = 0;
    distance = 0;
    stageIndex = 0;
    laneOffset = 0;
    jumpStarted = -Infinity;
    slideStarted = -Infinity;
    hurtUntil = 0;
    invulnerableUntil = 0;
    celebrationUntil = 0;
    worldOffset = 0;
    obstacleTimer = .7;
    coinTimer = .4;
    heartTimer = 0;
    boostTimer = 0;
    boostJumpStarted = -Infinity;
    boostJumpReady = false;
    speedBoostUntil = 0;
    $('#jump-button').textContent = 'HOP';
    $('#jump-button').setAttribute('aria-label', 'Hop over a rock');
    lastMessageAt = 0;
    lastMilestone = 0;
    companionMessage = 'Go, Janani!';
    companionMessageUntil = performance.now() + 5000;
    companionMessageNextAt = companionMessageUntil + 5500;
    entities = [];
    effects = [];
    paused = false;
    gameState = 'playing';
    $('#game-screen').classList.remove('is-paused');
    $('#pause-overlay').hidden = true;
    $('#game-over-overlay').hidden = true;
    $('#pause-button').textContent = 'PAUSE';
    setHud();
  }

  function startAdventure() {
    if (!assetsReady) return;
    resetRun();
    switchScreen('game');
    startMusic();
    playSound('start');
    setToast('Janani, hop rocks; duck branches!', 2400);
  }

  function switchScreen(name) {
    endingTimers.forEach(window.clearTimeout);
    endingTimers = [];
    if (letterTimer) window.clearInterval(letterTimer);
    letterTimer = 0;
    visibleScreen = name;
    Object.keys(screens).forEach(function (screenName) {
      screens[screenName].hidden = screenName !== name;
    });
    document.body.dataset.screen = name;
  }

  function scheduleEnding(callback, delay) {
    endingTimers.push(window.setTimeout(callback, delay));
  }

  function beginEnding() {
    gameState = 'ending';
    endingStartedAt = performance.now();
    stopMusic();
    switchScreen('ending');
    $('#envelope').classList.remove('visible', 'open');
    $('#letter-panel').classList.remove('visible');
    $('#ending-footer').classList.remove('visible');
    $('#letter-copy').textContent = '';
    playSound('magic');
    scheduleEnding(function () { $('#envelope').classList.add('visible'); }, 900);
    scheduleEnding(function () {
      $('#envelope').classList.add('open');
      $('#letter-panel').classList.add('visible');
      playSound('letter');
      startLetterReveal();
    }, 1900);
  }

  function startLetterReveal() {
    letterIndex = 0;
    var target = $('#letter-copy');
    target.classList.add('letter-caret');
    letterTimer = window.setInterval(function () {
      if (letterIndex >= finalLetter.length) {
        window.clearInterval(letterTimer);
        letterTimer = 0;
        target.classList.remove('letter-caret');
        $('#ending-footer').classList.add('visible');
        return;
      }
      target.textContent += finalLetter.charAt(letterIndex);
      letterIndex += 1;
      if (letterIndex % 24 === 0) {
        $('#letter-panel').scrollTop = $('#letter-panel').scrollHeight;
      }
    }, 17);
  }

  function startAgain() {
    stopMusic();
    switchScreen('start');
    gameState = 'ready';
  }

  function openMemories() {
    memoriesReturn = visibleScreen;
    var backLabel = memoriesReturn === 'ending' ? 'Back to the letter' : 'Back to start';
    $('#memory-back-button').textContent = backLabel;
    $('#memory-back-footer').textContent = backLabel;
    screens.memories.scrollTop = 0;
    switchScreen('memories');
    gameState = 'memories';
  }

  function spawnEntity(kind) {
    var width = canvases.game.clientWidth || 900;
    var height = canvases.game.clientHeight || 500;
    var groundY = height * .80;
    var unit = Math.max(3, Math.round(height / 115));
    if (kind === 'obstacle') {
      var kinds = ['rock', 'log', 'branch'];
      var obstacleKind = kinds[Math.floor(Math.random() * kinds.length)];
      entities.push({ type: 'obstacle', kind: obstacleKind, x: width + unit * 16, width: unit * 10, height: unit * 8, hit: false });
    } else if (kind === 'boostTile') {
      entities.push({ type: 'boostTile', x: width + unit * 12, y: groundY - height * .43, width: unit * 14, height: unit * 5, phase: Math.random() * 6 });
    } else if (kind === 'heart') {
      entities.push({ type: 'heart', x: width + unit * 10, y: groundY - unit * 15, phase: Math.random() * 6 });
    } else {
      var row = Math.random() < .4 ? 1 : 0;
      for (var coinIndex = 0; coinIndex < 3; coinIndex += 1) {
        entities.push({ type: 'coin', x: width + unit * (10 + coinIndex * 9), y: groundY - unit * (row ? 20 : 13), phase: coinIndex * .8 });
      }
    }
  }

  function spawnSparks(x, y, color) {
    for (var index = 0; index < 9; index += 1) {
      var angle = Math.PI * 2 * index / 9;
      var speed = 35 + Math.random() * 45;
      effects.push({ type: 'spark', x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 18, color: color, age: 0, duration: .62 });
    }
  }

  function drawEffects(context, unit) {
    effects.forEach(function (effect) {
      var remaining = Math.max(0, 1 - effect.age / effect.duration);
      context.globalAlpha = remaining;
      if (effect.type === 'heart') {
        drawPixelHeart(context, effect.x, effect.y, unit * 8, '#ff668b');
        context.fillStyle = '#fff4bd';
        context.font = 'bold ' + Math.max(9, unit * 2.4) + 'px monospace';
        context.fillText('+1 HEART', effect.x + unit * 9, effect.y + unit * 5);
      } else {
        var size = Math.max(3, Math.round(unit * remaining));
        context.fillStyle = effect.color;
        context.fillRect(Math.round(effect.x), Math.round(effect.y), size * 2, size * 2);
        context.fillRect(Math.round(effect.x - size), Math.round(effect.y + size), size, size);
      }
    });
    context.globalAlpha = 1;
  }

  function currentAction(now) {
    if (now < hurtUntil) return 'hurt';
    if (now - boostJumpStarted < boostJumpDuration) return 'jump';
    if (now - jumpStarted < jumpDuration) return 'jump';
    if (now - slideStarted < slideDuration) return 'slide';
    if (now < celebrationUntil) return 'celebrate';
    return 'run';
  }

  function getJumpHeight(now, height) {
    var boostElapsed = now - boostJumpStarted;
    if (boostElapsed >= 0 && boostElapsed < boostJumpDuration) {
      return Math.sin(boostElapsed / boostJumpDuration * Math.PI) * height * .52;
    }
    var jumpElapsed = now - jumpStarted;
    if (jumpElapsed >= 0 && jumpElapsed < jumpDuration) {
      return Math.sin(jumpElapsed / jumpDuration * Math.PI) * height * .30;
    }
    return 0;
  }

  function playerCenter(width) {
    return width * (.25 + .105) + laneOffset;
  }

  function updateGame(delta, now) {
    if (gameState !== 'playing' || paused) return;
    var newStage = getCurrentStage(distance);
    var speed = 220 + newStage * 24 + Math.min(50, distance * .035) + (now < speedBoostUntil ? 110 : 0);
    var unitsPerSecond = 30 + newStage * 3 + (now < speedBoostUntil ? 12 : 0);
    distance = Math.min(finishDistance, distance + unitsPerSecond * delta);
    worldOffset += speed * delta;
    if (distance >= finishDistance) {
      beginEnding();
      return;
    }

    if (now >= companionMessageNextAt) {
      var companionLine = companionLines[Math.floor(Math.random() * companionLines.length)];
      showCompanionMessage(companionLine, now);
    }

    newStage = getCurrentStage(distance);
    var stageChanged = newStage !== stageIndex;
    if (stageChanged) {
      stageIndex = newStage;
      setHud();
      setToast(stageNames[stageIndex], 2400);
      playSound('stage');
    }

    var milestone = distance >= 1100 ? 1100 : distance >= 750 ? 750 : distance >= 300 ? 300 : 0;
    if (milestone > lastMilestone && milestone) {
      lastMilestone = milestone;
      celebrationUntil = now + 1300;
      if (!stageChanged) setToast(milestoneMessages[Math.floor(Math.random() * milestoneMessages.length)], 1800);
      playSound('milestone');
    }

    var spawnInterval = Math.max(1.45, 2.15 - stageIndex * .12 - distance / 4000);
    obstacleTimer += delta;
    coinTimer += delta;
    heartTimer += delta;
    if (obstacleTimer >= spawnInterval) {
      obstacleTimer = 0;
      if (Math.random() < .76) spawnEntity('obstacle');
      else spawnEntity('coins');
    }
    if (coinTimer >= 1.05) {
      coinTimer = 0;
      if (Math.random() < .72) spawnEntity('coins');
    }
    if (heartTimer >= 11) {
      heartTimer = 0;
      if (lives < 3) spawnEntity('heart');
    }
    boostTimer += delta;
    if (boostTimer >= Math.max(6, 8 - stageIndex * .6)) {
      boostTimer = 0;
      spawnEntity('boostTile');
    }

    var dimensions = canvases.game.getBoundingClientRect();
    var width = dimensions.width;
    var height = dimensions.height;
    var groundY = height * .78;
    var unit = Math.max(3, Math.round(height / 115));
    var center = playerCenter(width);
    var action = currentAction(now);
    var jumping = action === 'jump';
    var sliding = action === 'slide';
    var jumpHeight = jumping ? getJumpHeight(now, height) : 0;

    entities = entities.filter(function (entity) {
      entity.x -= speed * delta;
      if (entity.type === 'obstacle') {
        drawObstacleDummy(entity, groundY, unit);
        var obstacleSafe = entity.kind === 'branch' ? sliding : jumping;
        var overlapping = entity.x + entity.width > center - width * .025 && entity.x < center + width * .045;
        if (!entity.dodged && obstacleSafe && overlapping) {
          entity.dodged = true;
          score += 25;
          spawnSparks(center, groundY - height * .32, '#fff0a1');
          setToast('Nice hop! +25', 900);
          playSound('milestone');
        }
        if (!entity.hit && !obstacleSafe && now > invulnerableUntil && overlapping) {
          entity.hit = true;
          lives = Math.max(0, lives - 1);
          hurtUntil = now + hurtDuration;
          invulnerableUntil = now + 1050;
          setHud();
          setToast(lives ? 'Oof! Stay together and keep going!' : 'Oh no! One more try?', 1600);
          playSound('hurt');
          if (!lives) {
            gameState = 'over';
            $('#game-over-overlay').hidden = false;
            $('#game-over-title').textContent = 'A LITTLE STUMBLE';
            stopMusic();
          }
        }
      } else if (entity.type === 'boostTile') {
        var tileCenterX = entity.x + entity.width / 2;
        var tileCenterY = entity.drawY || entity.y;
        var playerY = groundY - height * .23 - jumpHeight;
        var landedOnTile = jumping &&
          Math.abs(tileCenterX - center) < width * .06 + entity.width * .25 &&
          Math.abs(tileCenterY - playerY) < height * .2;
        if (!entity.collected && landedOnTile) {
          entity.collected = true;
          boostJumpReady = true;
          speedBoostUntil = now + 3200;
          score += 50;
          setHud();
          $('#jump-button').textContent = 'HOP X2';
          $('#jump-button').setAttribute('aria-label', 'Use your higher double hop');
          spawnSparks(tileCenterX, tileCenterY, '#72e0c3');
          showCompanionMessage('Sky tile! Double hop!', now);
          setToast('Sky tile! HOP again for a higher leap!', 2600);
          playSound('milestone');
        }
      } else if (!entity.collected) {
        var itemCenterY = entity.drawY || entity.y;
        var playerY = groundY - height * .23 - jumpHeight;
        if (Math.abs(entity.x - center) < width * .055 && Math.abs(itemCenterY - playerY) < height * .25) {
          entity.collected = true;
          if (entity.type === 'coin') {
            coins += 1;
            score += 10;
            spawnSparks(entity.x, itemCenterY, '#ffd34f');
            showCompanionMessage('Ooh, shiny!', now);
            playSound('coin');
            setToast('+1 little treasure!', 700);
          } else {
            lives = Math.min(3, lives + 1);
            effects.push({ type: 'heart', x: center - 6, y: itemCenterY - 5, vx: 0, vy: -32, age: 0, duration: 1.05 });
            playSound('heart');
            setHud();
            setToast('A little extra heart!', 1100);
          }
        }
      }
      return entity.x > -80 && !entity.collected;
    });
    effects = effects.filter(function (effect) {
      effect.age += delta;
      effect.x += (effect.vx || 0) * delta;
      effect.y += (effect.vy || 0) * delta;
      return effect.age < effect.duration;
    });
    score += Math.floor(unitsPerSecond * delta);
    setHud();
  }

  function drawObstacleDummy(entity, groundY, unit) {
    if (entity.kind === 'branch') {
      var treeTop = Math.max(unit * 5, groundY - Math.max(unit * 30, groundY * .62));
      entity.width = unit * 24;
      entity.height = groundY - treeTop;
      entity.top = treeTop;
    } else if (entity.kind === 'log') {
      entity.width = unit * 13;
      entity.height = unit * 5;
      entity.top = groundY - entity.height;
    } else {
      entity.width = unit * 10;
      entity.height = unit * 8;
      entity.top = groundY - entity.height;
    }
  }

  function drawGameScene(now) {
    var prepared = prepareCanvas(canvases.game);
    if (!prepared) return;
    var context = prepared.context;
    var width = prepared.width;
    var height = prepared.height;
    context.clearRect(0, 0, width, height);
    var groundY = drawWorld(context, width, height, stageIndex, now / 1000, worldOffset, 'game');
    var unit = Math.max(3, Math.round(height / 115));
    entities.forEach(function (entity) {
      if (entity.type === 'obstacle') drawObstacle(context, entity, groundY, unit);
      else if (entity.type === 'coin') drawCoin(context, entity, now / 1000, unit);
      else if (entity.type === 'heart') drawHeartItem(context, entity, now / 1000, unit);
      else drawBoostTile(context, entity, now / 1000, unit);
    });
    var action = gameState === 'playing' ? currentAction(now) : 'hurt';
    var jumpHeight = action === 'jump' ? getJumpHeight(now, height) : 0;
    var actionStartedAt = action === 'jump' ? jumpStarted : action === 'slide' ? slideStarted : action === 'hurt' ? hurtUntil - hurtDuration : now;
    var runnerAnimationTime = action === 'jump' || action === 'slide' || action === 'hurt'
      ? Math.max(0, (now - actionStartedAt) / 1000)
      : now / 1000;
    drawPair(context, width, height, groundY, now / 1000, action, laneOffset, jumpHeight, 'game', runnerAnimationTime);
    drawCompanionBubble(context, width, height, groundY, now, unit);
    drawEffects(context, unit);
  }

  function drawIdleScene(canvas, stage, now, action, scene) {
    var prepared = prepareCanvas(canvas);
    if (!prepared) return;
    var context = prepared.context;
    context.clearRect(0, 0, prepared.width, prepared.height);
    var groundY = drawWorld(context, prepared.width, prepared.height, stage, now / 1000, now * .035, scene);
    drawPair(context, prepared.width, prepared.height, groundY, now / 1000, action, 0, 0, scene);
  }

  function drawFrame(now) {
    if (visibleScreen === 'start') drawIdleScene(canvases.title, 0, now, 'idle', 'title');
    if (visibleScreen === 'game') drawGameScene(now);
    if (visibleScreen === 'ending') {
      var endingAction = now - endingStartedAt < 3000 ? 'celebrate' : 'idle';
      drawIdleScene(canvases.ending, 2, now, endingAction, 'ending');
    }
    if (visibleScreen === 'memories') drawIdleScene(canvases.memories, 2, now, 'wave', 'memories');
  }

  function animationFrame(now) {
    if (!lastFrameTime) lastFrameTime = now;
    var delta = Math.min((now - lastFrameTime) / 1000, .05);
    lastFrameTime = now;
    updateGame(delta, now);
    drawFrame(now);
    window.requestAnimationFrame(animationFrame);
  }

  function jump() {
    var now = performance.now();
    if (gameState !== 'playing' || paused) return;
    if (boostJumpReady) {
      boostJumpReady = false;
      boostJumpStarted = now;
      jumpStarted = -Infinity;
      slideStarted = -Infinity;
      speedBoostUntil = Math.max(speedBoostUntil, now + 3000);
      $('#jump-button').textContent = 'HOP';
      $('#jump-button').setAttribute('aria-label', 'Hop over a rock');
      showCompanionMessage('Wheee, Janani!', now);
      setToast('DOUBLE HOP! Speed boost!', 1500);
      playSound('jump');
      return;
    }
    if (now - jumpStarted < jumpDuration || now - boostJumpStarted < boostJumpDuration) return;
    jumpStarted = now;
    slideStarted = -Infinity;
    playSound('jump');
  }

  function slide() {
    if (gameState !== 'playing' || paused || performance.now() - slideStarted < slideDuration) return;
    slideStarted = performance.now();
    jumpStarted = -Infinity;
    boostJumpStarted = -Infinity;
    playSound('slide');
  }

  function moveLane(direction) {
    if (gameState !== 'playing' || paused) return;
    var maxOffset = Math.min(70, (canvases.game.clientWidth || 900) * .07);
    laneOffset = Math.max(-maxOffset, Math.min(maxOffset, laneOffset + direction * 34));
  }

  function togglePause() {
    if (gameState !== 'playing') return;
    paused = !paused;
    $('#game-screen').classList.toggle('is-paused', paused);
    $('#pause-overlay').hidden = !paused;
    $('#pause-button').textContent = paused ? 'RESUME' : 'PAUSE';
    if (paused) stopMusic(); else startMusic();
  }

  function ensureAudio() {
    if (!audioContext) {
      var AudioConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioConstructor) return false;
      audioContext = new AudioConstructor();
      masterGain = audioContext.createGain();
      masterGain.gain.value = soundMuted ? 0 : .18;
      masterGain.connect(audioContext.destination);
    }
    if (audioContext.state === 'suspended') audioContext.resume();
    return true;
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (soundMuted || !ensureAudio()) return;
    var oscillator = audioContext.createOscillator();
    var gain = audioContext.createGain();
    var startAt = audioContext.currentTime;
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, startAt);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, startAt + duration);
    gain.gain.setValueAtTime(.001, startAt);
    gain.gain.linearRampToValueAtTime(volume || .35, startAt + .015);
    gain.gain.exponentialRampToValueAtTime(.001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + .02);
  }

  function playSound(name) {
    if (!ensureAudio() || soundMuted) return;
    if (name === 'coin') { tone(880, .10, 'sine', .28); window.setTimeout(function () { tone(1320, .18, 'sine', .22); }, 65); }
    else if (name === 'jump') tone(260, .22, 'triangle', .23, 520);
    else if (name === 'slide') tone(400, .16, 'triangle', .15, 190);
    else if (name === 'hurt') tone(210, .28, 'sawtooth', .12, 100);
    else if (name === 'heart') { tone(660, .16, 'sine', .2); window.setTimeout(function () { tone(990, .24, 'sine', .19); }, 90); }
    else if (name === 'magic') { tone(523, .35, 'sine', .2); window.setTimeout(function () { tone(784, .42, 'sine', .18); }, 170); window.setTimeout(function () { tone(1047, .55, 'sine', .16); }, 340); }
    else if (name === 'letter') tone(740, .42, 'triangle', .16, 1047);
    else if (name === 'stage') { tone(440, .12, 'square', .11); window.setTimeout(function () { tone(660, .18, 'square', .1); }, 110); }
    else if (name === 'milestone') { tone(523, .17, 'triangle', .18); window.setTimeout(function () { tone(659, .17, 'triangle', .16); }, 120); window.setTimeout(function () { tone(784, .25, 'triangle', .16); }, 240); }
    else if (name === 'start') tone(390, .2, 'triangle', .18, 660);
    else tone(330, .07, 'square', .08);
  }

  function startMusic() {
    if (!ensureAudio() || musicTimer) return;
    var notes = [392, 494, 587, 494, 440, 523, 659, 523];
    musicTimer = window.setInterval(function () {
      if (visibleScreen === 'game' && !paused && gameState === 'playing') {
        tone(notes[musicNote % notes.length], .34, 'sine', .055);
        if (musicNote % 4 === 0) tone(notes[(musicNote + 2) % notes.length] / 2, .5, 'triangle', .027);
        musicNote += 1;
      }
    }, 430);
  }

  function stopMusic() {
    if (musicTimer) window.clearInterval(musicTimer);
    musicTimer = 0;
  }

  function toggleSound() {
    soundMuted = !soundMuted;
    $('#sound-toggle').textContent = soundMuted ? '♪×' : '♪';
    $('#sound-toggle').setAttribute('aria-label', soundMuted ? 'Unmute music and sound' : 'Mute music and sound');
    if (ensureAudio()) masterGain.gain.setTargetAtTime(soundMuted ? 0 : .18, audioContext.currentTime, .04);
    if (visibleScreen === 'game' && gameState === 'playing' && !paused && !soundMuted) startMusic();
    if (soundMuted) stopMusic();
    if (!soundMuted) playSound('tap');
  }

  function handleKeydown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    var target = event.target;
    if (target && target.closest && target.closest('button, input, textarea, select')) {
      if (event.code !== 'KeyP') return;
    }
    if (event.code === 'KeyP') {
      event.preventDefault();
      togglePause();
      return;
    }
    if (gameState !== 'playing' || paused) return;
    if (event.code === 'Space' || event.code === 'ArrowUp') { event.preventDefault(); jump(); }
    else if (event.code === 'ArrowDown') { event.preventDefault(); slide(); }
    else if (event.code === 'ArrowLeft') { event.preventDefault(); moveLane(-1); }
    else if (event.code === 'ArrowRight') { event.preventDefault(); moveLane(1); }
  }

  function bindTouchButton(selector, action) {
    var button = $(selector);
    button.addEventListener('pointerdown', function (event) {
      event.preventDefault();
      action();
    });
    button.addEventListener('click', function (event) {
      event.preventDefault();
      if (event.detail === 0) action();
    });
  }

  $('#start-button').addEventListener('click', startAdventure);
  $('#next-page-button').addEventListener('click', openMemories);
  $('#sound-toggle').addEventListener('click', toggleSound);
  $('#pause-button').addEventListener('click', togglePause);
  $('#resume-button').addEventListener('click', togglePause);
  $('#quit-pause-button').addEventListener('click', startAgain);
  $('#game-over-button').addEventListener('click', startAdventure);
  $('#play-again-button').addEventListener('click', startAdventure);
  $('#memories-button').addEventListener('click', openMemories);
  function returnFromMemories() {
    switchScreen(memoriesReturn);
    gameState = memoriesReturn === 'ending' ? 'ending' : 'ready';
  }
  $('#memory-back-button').addEventListener('click', returnFromMemories);
  $('#memory-back-footer').addEventListener('click', returnFromMemories);
  $('#memory-play-button').addEventListener('click', startAdventure);
  document.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button || ['sound-toggle', 'start-button', 'jump-button', 'slide-button'].indexOf(button.id) !== -1) return;
    playSound('tap');
  });
  bindTouchButton('#jump-button', jump);
  bindTouchButton('#slide-button', slide);
  bindTouchButton('#left-button', function () { moveLane(-1); });
  bindTouchButton('#right-button', function () { moveLane(1); });
  document.addEventListener('keydown', handleKeydown);
  document.addEventListener('visibilitychange', function () {
    lastFrameTime = performance.now();
  });
  window.addEventListener('resize', function () { drawFrame(performance.now()); });
  $('#letter-copy').textContent = '';

  Promise.all([loadSheet(characters.flower), loadSheet(characters.braided)]).then(function (results) {
    assetsReady = results.every(Boolean);
    $('#start-button').disabled = !assetsReady;
    if (assetsReady) $('#start-button').textContent = 'START ADVENTURE';
    $('#asset-status').textContent = assetsReady ? 'Two friends, one little adventure.' : 'The character sheets could not be loaded. Keep the PNG files beside index.html.';
    if (!assetsReady) $('#start-button').textContent = 'CHARACTER ART NOT FOUND';
  });
  window.requestAnimationFrame(animationFrame);
})();
