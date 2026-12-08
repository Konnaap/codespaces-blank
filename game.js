const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const timerElement = document.querySelector("#timer");
const healthOneElement = document.querySelector("#health-one");
const healthTwoElement = document.querySelector("#health-two");
const messageElement = document.querySelector("#round-message");
const restartButton = document.querySelector("#restart");
const hudElement = document.querySelector(".hud");
const selectionScreenElement = document.querySelector("#character-select");
const rosterGridElement = document.querySelector("#roster-grid");
const selectionStatusElement = document.querySelector("#selection-status");
const fighterNameElements = [
  document.querySelector("#fighter-name-one"),
  document.querySelector("#fighter-name-two"),
];
const controlNameElements = [
  document.querySelector("#control-name-one"),
  document.querySelector("#control-name-two"),
];

const WIDTH = 1000;
const HEIGHT = 563;
const FLOOR = 454;
const ROUND_SECONDS = 100;
const CHARACTERS = [
  { id: "jack", name: "Jack", title: "Leather Brawler", gender: "man", build: "heavy", style: "biker", accent: "#d75a45", skin: "#c78c6b", hair: "#101117", top: "#30353d", shade: "#171b24", under: "#98968c", pants: "#3565a0", pantsShade: "#1c3459", boots: "#171a20" },
  { id: "mira", name: "Mira", title: "Lantern Dancer", gender: "woman", build: "athletic", style: "crop", accent: "#58b9d1", skin: "#e4ad85", hair: "#21191d", top: "#f5f0e7", shade: "#cac5bc", under: "#dce9ef", pants: "#eee9df", pantsShade: "#bcb8b1", boots: "#d1cbc1" },
  { id: "brick", name: "Brick", title: "Dockside Tank", gender: "man", build: "heavy", style: "tank", accent: "#e17b3d", skin: "#ab7257", hair: "#2b211d", top: "#9b3c2f", shade: "#5c2526", under: "#d9b677", pants: "#655146", pantsShade: "#392e2d", boots: "#242124" },
  { id: "kira", name: "Kira", title: "Neon Kickboxer", gender: "woman", build: "athletic", style: "crop", accent: "#e86aa1", skin: "#f0bf9d", hair: "#38202f", top: "#b84273", shade: "#682b4b", under: "#f2c8d7", pants: "#312d49", pantsShade: "#1d1b32", boots: "#e8d9df" },
  { id: "axel", name: "Axel", title: "Back-Alley Runner", gender: "man", build: "average", style: "hoodie", accent: "#64a9e0", skin: "#d19a76", hair: "#292225", top: "#467fa9", shade: "#264764", under: "#c1d6dc", pants: "#374454", pantsShade: "#202a38", boots: "#191c24" },
  { id: "mei", name: "Mei", title: "Jade Fist", gender: "woman", build: "athletic", style: "gi", accent: "#71c68c", skin: "#ecc09b", hair: "#17181d", top: "#378467", shade: "#1d5147", under: "#d3d8c6", pants: "#e2d9c4", pantsShade: "#a99c83", boots: "#302d32" },
  { id: "rook", name: "Rook", title: "Iron Guard", gender: "man", build: "heavy", style: "vest", accent: "#d5a74d", skin: "#c58d6b", hair: "#42352d", top: "#876738", shade: "#4b3b32", under: "#c2b9a2", pants: "#4f5149", pantsShade: "#30342f", boots: "#24211e" },
  { id: "nyx", name: "Nyx", title: "Night Courier", gender: "woman", build: "athletic", style: "coat", accent: "#a985de", skin: "#d7a27e", hair: "#21192b", top: "#51416e", shade: "#2d2545", under: "#bd9fd4", pants: "#35334b", pantsShade: "#202033", boots: "#1b1925" },
  { id: "dax", name: "Dax", title: "Street Champion", gender: "man", build: "average", style: "street", accent: "#57c4b1", skin: "#bd8060", hair: "#19181a", top: "#387c76", shade: "#224e51", under: "#d0b38b", pants: "#b45c36", pantsShade: "#683b32", boots: "#272126" },
  { id: "sora", name: "Sora", title: "Skyline Striker", gender: "woman", build: "athletic", style: "gi", accent: "#6d9ce5", skin: "#f0c49f", hair: "#36221e", top: "#547fc0", shade: "#2b477b", under: "#eadcc6", pants: "#eee2ca", pantsShade: "#bba98e", boots: "#35313a" },
];
const keys = new Set();
const pendingPunches = new Map();

let lastFrame = 0;
let elapsed = 0;
let timeLeft = ROUND_SECONDS;
let roundOver = false;
let shake = 0;
let gameMode = "select";
let selectionCursors = [0, CHARACTERS.length - 1];
let selectedCharacters = [null, null];
let lockedPlayers = [false, false];
let selectionNotice = "";

function makeFighter(player, x, direction, character) {
  return {
    player,
    x,
    direction,
    character,
    health: 100,
    crouching: false,
    jumping: false,
    jumpVelocity: 0,
    attack: "",
    attackTime: 0,
    cooldown: 0,
    hitFlash: 0,
    walkTime: 0,
    landed: false,
  };
}

let fighters;

function resetRound() {
  if (!selectedCharacters[0] || !selectedCharacters[1]) {
    startCharacterSelect();
    return;
  }
  gameMode = "fight";
  selectionScreenElement.hidden = true;
  hudElement.hidden = false;
  fighters = [
    makeFighter(1, 295, 1, selectedCharacters[0]),
    makeFighter(2, 705, -1, selectedCharacters[1]),
  ];
  keys.clear();
  for (const timeout of pendingPunches.values()) clearTimeout(timeout);
  pendingPunches.clear();
  elapsed = 0;
  timeLeft = ROUND_SECONDS;
  roundOver = false;
  shake = 0;
  timerElement.textContent = ROUND_SECONDS;
  healthOneElement.style.width = "100%";
  healthTwoElement.style.width = "100%";
  messageElement.textContent = "";
  updateFighterNames();
}

function updateFighterNames() {
  for (let player = 0; player < 2; player += 1) {
    const character = selectedCharacters[player] || CHARACTERS[selectionCursors[player]];
    fighterNameElements[player].textContent = character.name.toUpperCase();
    controlNameElements[player].textContent = character.name;
  }
}

function buildRoster() {
  for (const [index, character] of CHARACTERS.entries()) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "roster-card";
    card.dataset.index = String(index);
    card.setAttribute("aria-label", `${character.name}, ${character.title}`);
    card.style.setProperty("--fighter-color", character.accent);

    const avatar = document.createElement("span");
    avatar.className = "roster-avatar";
    const initials = document.createElement("span");
    initials.textContent = character.name.slice(0, 2).toUpperCase();
    avatar.append(initials);

    const copy = document.createElement("span");
    copy.className = "roster-copy";
    const name = document.createElement("span");
    name.className = "roster-name";
    name.textContent = character.name;
    const title = document.createElement("span");
    title.className = "roster-tagline";
    title.textContent = character.title;
    const cursors = document.createElement("span");
    cursors.className = "roster-cursors";
    copy.append(name, title, cursors);
    card.append(avatar, copy);
    rosterGridElement.append(card);
  }
}

function startCharacterSelect() {
  gameMode = "select";
  selectionCursors = [0, CHARACTERS.length - 1];
  selectedCharacters = [null, null];
  lockedPlayers = [false, false];
  selectionNotice = "";
  keys.clear();
  for (const timeout of pendingPunches.values()) clearTimeout(timeout);
  pendingPunches.clear();
  fighters = [
    makeFighter(1, 295, 1, CHARACTERS[selectionCursors[0]]),
    makeFighter(2, 705, -1, CHARACTERS[selectionCursors[1]]),
  ];
  hudElement.hidden = true;
  selectionScreenElement.hidden = false;
  roundOver = false;
  elapsed = 0;
  timeLeft = ROUND_SECONDS;
  timerElement.textContent = ROUND_SECONDS;
  healthOneElement.style.width = "100%";
  healthTwoElement.style.width = "100%";
  messageElement.textContent = "";
  updateFighterNames();
  updateSelectionUI();
}

function updateSelectionUI() {
  const cards = rosterGridElement.querySelectorAll(".roster-card");
  cards.forEach((card, index) => {
    card.classList.toggle("cursor-one", selectionCursors[0] === index && !lockedPlayers[0]);
    card.classList.toggle("cursor-two", selectionCursors[1] === index && !lockedPlayers[1]);
    card.classList.toggle("locked-one", selectedCharacters[0] === CHARACTERS[index]);
    card.classList.toggle("locked-two", selectedCharacters[1] === CHARACTERS[index]);
    const labels = [];
    if (selectionCursors[0] === index) labels.push(lockedPlayers[0] ? "P1 LOCKED" : "P1");
    if (selectionCursors[1] === index) labels.push(lockedPlayers[1] ? "P2 LOCKED" : "P2");
    card.querySelector(".roster-cursors").textContent = labels.join(" · ");
    card.disabled = selectedCharacters.some((character) => character === CHARACTERS[index]);
  });

  const status = [0, 1].map((player) => {
    const character = selectedCharacters[player] || CHARACTERS[selectionCursors[player]];
    return `P${player + 1} ${lockedPlayers[player] ? "READY" : "choosing"}: ${character.name}`;
  });
  selectionStatusElement.textContent = `${status.join("   ·   ")}${selectionNotice ? `   —   ${selectionNotice}` : ""}`;
  fighters.forEach((fighter, player) => {
    fighter.character = selectedCharacters[player] || CHARACTERS[selectionCursors[player]];
  });
  updateFighterNames();
}

function moveSelectionCursor(player, horizontal, vertical) {
  if (lockedPlayers[player]) return;
  const current = selectionCursors[player];
  let row = Math.floor(current / 5);
  let column = current % 5;
  for (let attempt = 0; attempt < CHARACTERS.length; attempt += 1) {
    column = (column + horizontal + 5) % 5;
    row = (row + vertical + 2) % 2;
    const next = row * 5 + column;
    if (selectedCharacters[1 - player] === CHARACTERS[next]) continue;
    selectionCursors[player] = next;
    selectionNotice = "";
    updateSelectionUI();
    return;
  }
}

function confirmSelection(player) {
  if (lockedPlayers[player]) return;
  const character = CHARACTERS[selectionCursors[player]];
  if (selectedCharacters[1 - player] === character) {
    selectionNotice = `${character.name} is already picked`;
    updateSelectionUI();
    return;
  }
  selectedCharacters[player] = character;
  lockedPlayers[player] = true;
  selectionNotice = "";
  updateSelectionUI();
  if (lockedPlayers[0] && lockedPlayers[1]) resetRound();
}

function handleSelectionKey(key) {
  if (key === "a") moveSelectionCursor(0, -1, 0);
  else if (key === "d") moveSelectionCursor(0, 1, 0);
  else if (key === "w") moveSelectionCursor(0, 0, -1);
  else if (key === "s") moveSelectionCursor(0, 0, 1);
  else if (key === "q") confirmSelection(0);
  else if (key === "j") moveSelectionCursor(1, -1, 0);
  else if (key === "l") moveSelectionCursor(1, 1, 0);
  else if (key === "k") moveSelectionCursor(1, 0, 1);
  else if (key === "i") confirmSelection(1);
}

function normalizeKey(event) {
  return event.key.toLowerCase();
}

function tryAttack(fighter, type) {
  if (roundOver || fighter.cooldown > 0) return;
  fighter.attack = type;
  fighter.attackTime = type === "special" ? 0.42 : 0.27;
  fighter.cooldown = type === "special" ? 0.78 : 0.45;

  const opponent = fighters.find((other) => other !== fighter);
  const distance = Math.abs(opponent.x - fighter.x);
  const range = type === "special" ? 66 : type === "kick" ? 120 : 105;
  if (distance > range || distance < 1) return;

  const facingOpponent = Math.sign(opponent.x - fighter.x) === fighter.direction;
  if (!facingOpponent) return;

  opponent.health = Math.max(0, opponent.health - (type === "special" ? 20 : 10));
  opponent.hitFlash = 0.18;
  opponent.x = Math.min(WIDTH - 90, Math.max(90, opponent.x + fighter.direction * (type === "special" ? 27 : 15)));
  shake = type === "special" ? 9 : 4;
  updateHealth();
  if (opponent.health === 0) finishRound(fighter);
}

function queuePunch(fighter, punchKey, movementKey) {
  const oldTimeout = pendingPunches.get(fighter);
  if (oldTimeout) clearTimeout(oldTimeout);

  const timeout = setTimeout(() => {
    pendingPunches.delete(fighter);
    if (!keys.has(movementKey)) tryAttack(fighter, "punch");
  }, 125);
  pendingPunches.set(fighter, timeout);
}

function triggerSpecial(fighter) {
  const timeout = pendingPunches.get(fighter);
  if (timeout) {
    clearTimeout(timeout);
    pendingPunches.delete(fighter);
  }
  tryAttack(fighter, "special");
}

function updateHealth() {
  healthOneElement.style.width = `${fighters[0].health}%`;
  healthTwoElement.style.width = `${fighters[1].health}%`;
}

function finishRound(winner = null) {
  if (roundOver) return;
  roundOver = true;
  if (winner) {
    messageElement.textContent = `${winner.character.name} wins!`;
    return;
  }
  if (fighters[0].health === fighters[1].health) messageElement.textContent = "Draw!";
  else messageElement.textContent = `${fighters[0].health > fighters[1].health ? fighters[0].character.name : fighters[1].character.name} wins!`;
}

const handledKeys = new Set(["a", "d", "w", "s", "e", "q", "j", "l", "i", "k", "u", "o", "r"]);
const selectionKeys = new Set(["a", "d", "w", "s", "q", "j", "l", "k", "i"]);

window.addEventListener("keydown", (event) => {
  const key = normalizeKey(event);
  if (handledKeys.has(key)) event.preventDefault();
  if (key === "r") {
    resetRound();
    return;
  }
  if (gameMode === "select") {
    if (!selectionKeys.has(key)) return;
    if (keys.has(key)) return;
    keys.add(key);
    handleSelectionKey(key);
    return;
  }
  if (keys.has(key)) return;
  keys.add(key);

  if (roundOver) return;
  if (key === "e") {
    if (keys.has("d")) triggerSpecial(fighters[0]);
    else queuePunch(fighters[0], "e", "d");
  } else if (key === "d" && keys.has("e")) {
    triggerSpecial(fighters[0]);
  } else if (key === "u") {
    if (keys.has("j")) triggerSpecial(fighters[1]);
    else queuePunch(fighters[1], "u", "j");
  } else if (key === "j" && keys.has("u")) {
    triggerSpecial(fighters[1]);
  } else if (key === "q") {
    tryAttack(fighters[0], "kick");
  } else if (key === "o") {
    tryAttack(fighters[1], "kick");
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(normalizeKey(event));
});

window.addEventListener("blur", () => keys.clear());
restartButton.addEventListener("click", resetRound);

function update(delta) {
  if (gameMode !== "fight" || roundOver) return;
  elapsed += delta;
  timeLeft = Math.max(0, ROUND_SECONDS - Math.floor(elapsed));
  timerElement.textContent = timeLeft;
  if (timeLeft === 0) {
    finishRound();
    return;
  }

  const controls = [
    { fighter: fighters[0], left: "a", right: "d", jump: "w", crouch: "s" },
    { fighter: fighters[1], left: "j", right: "l", jump: "i", crouch: "k" },
  ];

  for (const control of controls) {
    const fighter = control.fighter;
    const opponent = fighters.find((other) => other !== fighter);
    fighter.direction = opponent.x >= fighter.x ? 1 : -1;
    fighter.crouching = keys.has(control.crouch) && !fighter.jumping;
    fighter.cooldown = Math.max(0, fighter.cooldown - delta);
    fighter.attackTime = Math.max(0, fighter.attackTime - delta);
    fighter.hitFlash = Math.max(0, fighter.hitFlash - delta);
    if (fighter.attackTime === 0) fighter.attack = "";

    if (keys.has(control.jump) && !fighter.jumping && !fighter.crouching) {
      fighter.jumping = true;
      fighter.jumpVelocity = -470;
    }

    let direction = 0;
    if (keys.has(control.left)) direction -= 1;
    if (keys.has(control.right)) direction += 1;
    if (fighter.crouching) direction = 0;
    if (direction !== 0) {
      fighter.x += direction * 225 * delta;
      fighter.walkTime += delta * 11;
    }
    fighter.x = Math.min(WIDTH - 92, Math.max(92, fighter.x));

    if (fighter.jumping) {
      fighter.jumpVelocity += 1180 * delta;
      fighter.y = (fighter.y || 0) + fighter.jumpVelocity * delta;
      if (fighter.y >= 0) {
        fighter.y = 0;
        fighter.jumping = false;
        fighter.jumpVelocity = 0;
      }
    } else {
      fighter.y = 0;
    }
  }
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#151927");
  sky.addColorStop(0.52, "#39303a");
  sky.addColorStop(1, "#17171d");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#dcae7466";
  ctx.beginPath();
  ctx.arc(503, 153, 55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#eee0bf";
  ctx.beginPath();
  ctx.arc(503, 153, 42, 0, Math.PI * 2);
  ctx.fill();

  drawBuilding(0, 179, 242, 240, "#292630", "#d09546");
  drawBuilding(758, 150, 242, 270, "#26252f", "#76a6aa");
  drawBuilding(210, 222, 174, 178, "#302a33", "#d5a255");
  drawBuilding(616, 212, 178, 188, "#312832", "#d5a255");

  drawSign(41, 286, 172, 36, "龍 門 酒 家", "#742f2c");
  drawSign(786, 263, 151, 34, "老 街", "#24535c");
  drawLantern(286, 268, 0);
  drawLantern(712, 264, 1);
  drawLantern(474, 302, 2);

  ctx.fillStyle = "#17191f";
  ctx.fillRect(0, 375, WIDTH, 102);
  for (let i = 0; i < 13; i += 1) {
    const x = i * 84 - 10;
    ctx.fillStyle = i % 2 ? "#24232a" : "#201f27";
    ctx.fillRect(x, 365 + (i % 3) * 5, 37, 18);
    ctx.fillStyle = "#8b535055";
    ctx.fillRect(x + 5, 382, 3, 92);
  }

  const glow = ctx.createRadialGradient(500, 356, 5, 500, 356, 385);
  glow.addColorStop(0, "#dc92512e");
  glow.addColorStop(1, "#16161d00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 180, WIDTH, 270);

  ctx.fillStyle = "#29242a";
  ctx.fillRect(0, FLOOR, WIDTH, HEIGHT - FLOOR);
  ctx.fillStyle = "#40323a";
  ctx.fillRect(0, FLOOR, WIDTH, 5);
  ctx.strokeStyle = "#78606542";
  ctx.lineWidth = 2;
  for (let x = -70; x < WIDTH + 100; x += 125) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR + 4);
    ctx.lineTo(x + 65, HEIGHT);
    ctx.stroke();
  }
  ctx.strokeStyle = "#b8a09123";
  for (let y = FLOOR + 35; y < HEIGHT; y += 37) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }
}

function drawBuilding(x, y, width, height, color, windowColor) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = "#15151c";
  ctx.fillRect(x + 5, y + 13, width - 10, 11);
  for (let row = y + 47; row < y + height - 23; row += 42) {
    for (let col = x + 17; col < x + width - 14; col += 42) {
      ctx.fillStyle = "#1a1a22";
      ctx.fillRect(col, row, 22, 27);
      ctx.fillStyle = windowColor;
      ctx.globalAlpha = ((Math.floor(col / 42) + Math.floor(row / 42)) % 3 === 0) ? 0.62 : 0.24;
      ctx.fillRect(col + 3, row + 3, 16, 20);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#201e26";
      ctx.fillRect(col + 10, row, 2, 27);
    }
  }
  ctx.fillStyle = "#16151c";
  ctx.fillRect(x - 9, y - 10, width + 18, 12);
  ctx.fillStyle = "#4c3538";
  ctx.fillRect(x - 16, y + 1, width + 32, 7);
  ctx.fillStyle = "#b68a50";
  ctx.fillRect(x - 18, y + 8, width + 36, 3);
}

function drawSign(x, y, width, height, text, color) {
  ctx.fillStyle = "#20191b";
  ctx.fillRect(x - 4, y - 4, width + 8, height + 8);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "#d2a864";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 2, width - 4, height - 4);
  ctx.fillStyle = "#f4d294";
  ctx.font = "bold 18px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + width / 2, y + height / 2 + 1);
}

function drawLantern(x, y, variation) {
  ctx.strokeStyle = "#32262a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 38);
  ctx.lineTo(x, y - 18);
  ctx.stroke();
  const light = ctx.createRadialGradient(x, y, 4, x, y, 58);
  light.addColorStop(0, "#ef9b404b");
  light.addColorStop(1, "#ef9b4000");
  ctx.fillStyle = light;
  ctx.fillRect(x - 60, y - 45, 120, 110);
  ctx.fillStyle = variation === 1 ? "#ad4235" : "#b44932";
  ctx.beginPath();
  ctx.ellipse(x, y, 19, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e9ab56";
  ctx.fillRect(x - 16, y - 4, 32, 3);
  ctx.fillRect(x - 12, y - 19, 24, 3);
  ctx.fillRect(x - 12, y + 19, 24, 3);
  ctx.fillStyle = "#e4b45e";
  ctx.fillRect(x - 5, y - 31, 10, 5);
  ctx.fillRect(x - 5, y + 25, 10, 6);
  ctx.fillStyle = "#e4b45e";
  ctx.fillRect(x - 1, y + 31, 2, 16);
}

function drawFighter(fighter) {
  const pixelSize = 4;
  const x = Math.round(fighter.x / pixelSize) * pixelSize;
  const character = fighter.character || CHARACTERS[0];
  const biker = character.style === "biker";
  const feminine = character.gender === "woman";
  const sleeved = ["biker", "hoodie", "vest", "coat", "street"].includes(character.style);
  const crouch = fighter.crouching ? 3 : 0;
  const active = fighter.attackTime > (fighter.attack === "special" ? 0.16 : 0.12);
  const idleFrame = Math.floor((elapsed * 6 + fighter.player) % 4);
  const moving = fighter.player === 1 ? keys.has("a") || keys.has("d") : keys.has("j") || keys.has("l");
  const bounceFrames = [0, 1, 2, 1];
  const bounce = !fighter.jumping && !moving ? bounceFrames[idleFrame] * pixelSize : 0;
  const y = Math.round((FLOOR + fighter.y - bounce) / pixelSize) * pixelSize;
  const hairSway = feminine ? idleFrame === 1 ? 1 : idleFrame === 3 ? -1 : 0 : 0;
  const pantSway = feminine && idleFrame === 1 ? 1 : feminine && idleFrame === 3 ? -1 : 0;
  const step = moving ? Math.round(Math.sin(fighter.walkTime) * 1.5) : pantSway;
  const jean = character.pants;
  const jeanShadow = character.pantsShade;
  const jacket = character.top;
  const jacketShade = character.shade;
  const skin = character.skin;
  const hairHighlight = character.hairHighlight || character.shade;
  const ink = "#11121a";
  const glow = character.accent;
  const pantHighlight = character.pantsHighlight || (feminine ? "#fffaf0" : "#829bc0");
  const boots = character.boots || (feminine ? "#e5e0d7" : "#171a20");
  const bootHighlight = character.bootHighlight || character.accent;
  const groundGlow = ctx.createRadialGradient(x, FLOOR + 1, 2, x, FLOOR + 1, 94);
  groundGlow.addColorStop(0, `${character.accent}35`);
  groundGlow.addColorStop(1, "#10121b00");
  ctx.fillStyle = groundGlow;
  ctx.fillRect(x - 100, FLOOR - 14, 200, 36);
  ctx.fillStyle = "#09090db0";
  ctx.beginPath();
  ctx.ellipse(x, FLOOR + 4, 40, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(fighter.direction * pixelSize, pixelSize);
  ctx.imageSmoothingEnabled = false;
  const px = (left, top, width, height, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(left, top, width, height);
  };

  if (feminine) {
    px(-7, -43 + crouch, 4, 15, character.hair);
    px(-8, -34 + crouch, 3, 6, hairHighlight);
    px(6 + hairSway, -42 + crouch, 4, 13, character.hair);
    px(8 + hairSway, -32 + crouch, 3, 8, hairHighlight);
    px(-9, -28 + crouch, 3, 4, "#21191d");
  }

  px(-9, -19 + step, 10, 16, ink);
  px(-8, -18 + step, 8, 13, jean);
  px(-7, -15 + step, 2, 8, jeanShadow);
  px(-6, -13 + step, 4, 2, pantHighlight);
  px(-2, -16 + step, 1, 8, pantHighlight);
  px(-10, -5, 13, 4, boots);
  px(-9, -6, 10, 2, bootHighlight);
  px(-10, -2, 13, 1, "#080a10");

  if (fighter.attack === "kick" && active) {
    px(0, -18, 15, 7, ink);
    px(1, -17, 12, 5, jean);
    px(3, -16, 5, 2, pantHighlight);
    px(13, -19, 6, 7, boots);
    px(-1, -19 - step, 10, 16, ink);
    px(0, -18 - step, 8, 13, jean);
  } else {
    px(0, -19 - step, 10, 16, ink);
    px(1, -18 - step, 8, 13, jean);
    px(2, -15 - step, 2, 8, jeanShadow);
    px(4, -13 - step, 4, 2, pantHighlight);
    px(8, -16 - step, 1, 8, pantHighlight);
    px(-1, -5, 13, 4, boots);
    px(0, -6, 10, 2, bootHighlight);
    px(-1, -2, 13, 1, "#080a10");
    if (feminine) {
      px(-10, -8 + pantSway, 12, 3, "#e5e0d7");
      px(-9, -8 + pantSway, 10, 1, "#fffdf6");
      px(-9, -2, 13, 1, "#6b737d");
    }
  }

  px(-9, -21, 19, 4, biker ? "#171a20" : feminine ? "#d1cbc1" : character.shade);
  px(-1, -20, 3, 2, biker ? "#d4ad6d" : character.accent);

  const bodyY = -35 + crouch;
  const torsoWidth = character.build === "heavy" ? 28 : 26;
  px(-torsoWidth / 2, bodyY + 1, torsoWidth, 17, ink);
  px(-torsoWidth / 2 + 1, bodyY + 2, torsoWidth - 2, 14, jacket);
  px(-torsoWidth / 2 + 1, bodyY + 2, 4, 12, jacketShade);
  px(torsoWidth / 2 - 5, bodyY + 2, 4, 12, jacketShade);

  if (biker) {
    px(-11, bodyY - 1, 6, 5, "#444b56");
    px(5, bodyY - 1, 6, 5, "#444b56");
    px(-10, bodyY, 4, 4, "#252a32");
    px(6, bodyY, 4, 4, "#252a32");
    px(-10, bodyY + 4, 20, 12, "#252a32");
    px(-10, bodyY + 4, 3, 10, "#141922");
    px(7, bodyY + 4, 3, 10, "#141922");
    px(-3, bodyY + 4, 6, 10, character.under);
    px(-2, bodyY + 5, 4, 8, "#9a968b");
    px(-1, bodyY + 5, 2, 8, "#655e59");
    px(-7, bodyY + 5, 4, 5, jacketShade);
    px(3, bodyY + 5, 4, 5, jacketShade);
    px(-10, bodyY + 3, 4, 2, "#c8cbd0");
    px(6, bodyY + 3, 4, 2, "#c8cbd0");
    px(-9, bodyY + 6, 2, 1, "#f3f4f2");
    px(7, bodyY + 6, 2, 1, "#f3f4f2");
    px(-11, bodyY + 11, 4, 2, "#858990");
    px(7, bodyY + 11, 4, 2, "#858990");
    px(-14, bodyY + 4, 5, 8, "#272c34");
    px(9, bodyY + 4, 5, 8, "#272c34");
    px(-13, bodyY + 10, 4, 2, "#bfc2c6");
    px(10, bodyY + 10, 4, 2, "#bfc2c6");
  } else if (character.style === "crop") {
    px(-8, bodyY + 1, 3, 3, skin);
    px(5, bodyY + 1, 3, 3, skin);
    px(-7, bodyY + 3, 14, 7, jacket);
    px(-6, bodyY + 4, 2, 4, character.under);
    px(4, bodyY + 4, 2, 4, character.under);
    px(-8, bodyY + 10, 16, 2, jacketShade);
    px(-7, bodyY + 12, 14, 3, skin);
    px(-5, bodyY + 13, 2, 2, "#f2c4a0");
  } else if (character.style === "gi") {
    px(-7, bodyY + 3, 5, 10, jacketShade);
    px(2, bodyY + 3, 5, 10, jacketShade);
    px(-3, bodyY + 3, 6, 8, jacket);
    px(-2, bodyY + 4, 3, 6, character.under);
    px(-8, bodyY + 11, 16, 3, character.accent);
  } else if (character.style === "hoodie") {
    px(-12, bodyY - 3, 5, 5, jacketShade);
    px(7, bodyY - 3, 5, 5, jacketShade);
    px(-2, bodyY + 4, 1, 7, character.under);
    px(2, bodyY + 4, 1, 7, character.under);
    px(-1, bodyY + 11, 3, 1, character.accent);
  } else if (character.style === "vest") {
    px(-10, bodyY + 3, 7, 11, character.under);
    px(3, bodyY + 3, 7, 11, character.under);
    px(-8, bodyY + 3, 5, 11, jacketShade);
    px(3, bodyY + 3, 5, 11, jacketShade);
    px(-2, bodyY + 5, 4, 1, character.accent);
  } else if (character.style === "coat") {
    px(-11, bodyY + 11, 4, 8, jacketShade);
    px(7, bodyY + 11, 4, 8, jacketShade);
    px(-1, bodyY + 5, 2, 8, character.under);
    px(-11, bodyY + 6, 3, 1, character.accent);
  } else if (character.style === "tank") {
    px(-8, bodyY + 3, 4, 2, skin);
    px(4, bodyY + 3, 4, 2, skin);
    px(-6, bodyY + 5, 12, 8, jacketShade);
    px(-2, bodyY + 7, 4, 1, character.accent);
  } else {
    px(-8, bodyY + 4, 5, 8, jacketShade);
    px(3, bodyY + 4, 5, 8, jacketShade);
    px(-2, bodyY + 5, 4, 5, character.under);
    px(5, bodyY + 6, 3, 2, character.accent);
  }

  const armColor = sleeved ? jacket : skin;
  px(-16, bodyY + 3, 6, 9, ink);
  px(-15, bodyY + 4, 4, 7, armColor);
  px(-17, bodyY + 10, 6, 4, ink);
  px(-16, bodyY + 10, 4, 2, skin);
  if (biker) {
    px(-17, bodyY + 8, 6, 2, "#d8d9d7");
    px(-16, bodyY + 9, 4, 1, "#8f969c");
  }

  if (fighter.attack === "punch" || fighter.attack === "special") {
    const reach = fighter.attack === "special" ? 17 : 14;
    px(9, bodyY + 2, reach - 7, 7, ink);
    px(10, bodyY + 3, 3, 5, armColor);
    px(13, bodyY + 4, reach - 13, 4, sleeved ? skin : armColor);
    px(reach, bodyY + 2, 6, 7, ink);
    px(reach + 1, bodyY + 3, 4, 5, skin);
    if (biker) {
      px(8, bodyY + 8, 5, 2, "#d8d9d7");
      px(9, bodyY + 9, 3, 1, "#8f969c");
    }
    if (fighter.attack === "special") {
      px(12, bodyY - 1, 2, 1, glow);
      px(15, bodyY + 1, 2, 1, glow);
      px(18, bodyY + 4, 2, 1, glow);
      px(14, bodyY + 9, 2, 1, glow);
      px(10, bodyY + 7, 2, 1, glow);
    }
  } else {
    px(9, bodyY + 2, 6, 8, ink);
    px(10, bodyY + 3, 4, 6, armColor);
    if (biker) {
      px(11, bodyY + 6, 4, 3, skin);
      px(12, bodyY + 5, 5, 2, "#d8d9d7");
      px(13, bodyY + 6, 3, 1, "#8f969c");
    }
    px(12, bodyY + 7, 5, 4, ink);
    px(13, bodyY + 7, 3, 2, skin);
    if (biker) {
      px(12, bodyY + 5, 5, 2, "#d8d9d7");
      px(13, bodyY + 6, 3, 1, "#8f969c");
    }
  }

  px(-3, bodyY - 3, 6, 5, skin);
  px(-6, bodyY - 13, 12, 12, ink);
  px(-5, bodyY - 12, 10, 9, skin);
  px(-5, bodyY - 12, 2, 7, hairHighlight);
  px(-7, bodyY - 15, 14, 5, ink);
  px(-5, bodyY - 17, 11, 4, character.hair);
  px(3, bodyY - 9, 2, 1, "#36231e");
  px(5, bodyY - 6, 2, 1, "#995c4d");
  if (feminine) {
    px(-7, bodyY - 14, 4, 10, character.hair);
    px(5 + hairSway, bodyY - 14, 4, 11, character.hair);
    px(7 + hairSway, bodyY - 5, 2, 6, hairHighlight);
  } else {
    px(-5, bodyY - 16, 4, 2, hairHighlight);
    px(1, bodyY - 17, 4, 2, character.hair);
  }

  if (fighter.hitFlash > 0) {
    px(-10, bodyY - 15, 20, 30, "#ffffff99");
  }
  ctx.restore();

  if (fighter.attack === "special" && active) {
    ctx.fillStyle = glow;
    ctx.font = "bold 15px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("SPECIAL!", x, y - 180);
  }
}

function draw() {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawBackground();
  for (const fighter of [...fighters].sort((a, b) => a.x - b.x)) drawFighter(fighter);
  ctx.restore();
}

function frame(timestamp) {
  const delta = Math.min((timestamp - (lastFrame || timestamp)) / 1000, 0.04);
  lastFrame = timestamp;
  update(delta);
  shake = Math.max(0, shake - delta * 28);
  draw();
  requestAnimationFrame(frame);
}

buildRoster();
startCharacterSelect();
requestAnimationFrame(frame);
