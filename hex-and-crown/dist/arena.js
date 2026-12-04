const get = id => document.getElementById(id);
const board = get('board');
const promotion = get('promotion');
const victory = get('victory');
const showLegalMoves = get('show-legal-moves');
const matchOptions = new URLSearchParams(window.location.search);
const mode = matchOptions.get('opponent') === 'cpu' ? 'cpu' : 'local';
const pace = Number(matchOptions.get('pace'));
const matchTime = ([3, 5, 10].includes(pace) ? pace : 5) * 60000;
const theme = matchOptions.get('theme');
board.dataset.theme = ['walnut', 'slate'].includes(theme) ? theme : 'teal';
board.dataset.pieceStyle = matchOptions.get('pieces') === 'classic' ? 'classic' : 'solid';
const glyph = {k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const outlinedGlyph = {k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'};
const names = {k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
const sideName = side => side === 'w' ? 'White' : 'Black';
let game = Rules.create();
let clock = {w:matchTime,b:matchTime};
let active = false;
let flipped = false;
let selection = null;
let pending = null;
let status = 'Start a match to play.';
let baseline = 0;
let botTimer;
const squares = Array.from({length:64}, (_,position) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.addEventListener('click', () => choose(flipped ? 63 - position : position));
  board.append(button);
  return button;
});
function turnMessage() {
  if (Rules.inCheck(game)) return sideName(game.turn) + ' is in check.';
  return mode === 'cpu' && game.turn === 'b' ? 'Computer is thinking…' : sideName(game.turn) + ' to move.';
}
function botTurn() { return mode === 'cpu' && game.turn === 'b'; }
function available() { return active && !botTurn() && !pending; }
function renderClocks() {
  for (const [side,id] of [['w','white'],['b','black']]) {
    const seconds = Math.ceil(clock[side] / 1000);
    get(id + '-clock').textContent = String(Math.floor(seconds / 60)).padStart(2,'0') + ':' + String(seconds % 60).padStart(2,'0');
  }
}
function render() {
  const targets = showLegalMoves.checked && selection !== null ? Rules.moves(game, selection) : [];
  const checkedSide = (active || (game.winner && game.winner !== 'draw')) && Rules.inCheck(game) ? game.turn : null;
  for (let position = 0; position < 64; position++) {
    const index = flipped ? 63 - position : position;
    const button = squares[position];
    const piece = game.board[index];
    const coordinate = Rules.square(index);
    button.className = 'square';
    button.classList.toggle('dark',(Math.floor(index / 8) + index % 8) % 2 === 1);
    button.classList.toggle('occupied', Boolean(piece));
    button.classList.toggle('selected', index === selection);
    button.classList.toggle('target', targets.some(move => move.to === index));
    button.classList.toggle('last', index === game.last?.from || index === game.last?.to);
    const checked = piece?.type === 'k' && piece.side === checkedSide;
    button.classList.toggle('in-check', checked);
    button.setAttribute('aria-label', coordinate + (piece ? ', ' + sideName(piece.side) + ' ' + names[piece.type] : ', empty') +
      (checked ? ', in check' : ''));
    button.setAttribute('aria-pressed', String(index === selection));
    const symbols = board.dataset.pieceStyle === 'classic' && piece?.side === 'w' ? outlinedGlyph : glyph;
    button.innerHTML = piece ? '<span aria-hidden="true" class="piece ' + piece.side + '">' + symbols[piece.type] + '</span>' : '';
  }
  get('black-seat').style.order = flipped ? 2 : 0;
  board.style.order = 1;
  get('white-seat').style.order = flipped ? 0 : 2;
  for (const [side,id] of [['w','white'],['b','black']]) {
    get(id + '-seat').classList.toggle('active',active && game.turn === side);
  }
  get('status').textContent = status;
  get('resign').disabled = !available();
  showLegalMoves.disabled = active;
  get('start').textContent = active ? 'Restart match' : 'Start match';
  renderClocks();
}
function choose(index) {
  if (!available() || !tick()) return;
  const move = selection === null ? null : Rules.moves(game,selection).find(option => option.to === index);
  if (move?.promotion) {
    pending = move;
    promotion.dataset.side = game.turn;
    const symbols = board.dataset.pieceStyle === 'classic' && game.turn === 'w' ? outlinedGlyph : glyph;
    for (const button of promotion.querySelectorAll('button')) {
      button.textContent = symbols[button.value];
    }
    promotion.returnValue = '';
    promotion.showModal();
    return;
  }
  if (move) return commit(move);
  if (index === selection) selection = null;
  else if (game.board[index]?.side === game.turn) selection = index;
  else selection = null;
  status = turnMessage();
  render();
}
function celebrate(winner, reason) {
  get('victory-title').textContent = sideName(winner) + ' wins!';
  get('victory-detail').textContent = reason;
  const confetti = victory.querySelector('.victory-confetti');
  const colors = ['#ffcd83', '#f3a751', '#fff0c6', '#66d4c2'];
  confetti.replaceChildren(...Array.from({length:40}, () => {
    const piece = document.createElement('span');
    piece.style.left = Math.random() * 100 + '%';
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDelay = Math.random() * 1.4 + 's';
    piece.style.animationDuration = 2.2 + Math.random() * 1.6 + 's';
    return piece;
  }));
  victory.showModal();
}
function finish(message, winner, reason) {
  active = false;
  clearTimeout(botTimer);
  pending = selection = null;
  if (promotion.open) promotion.close();
  status = message;
  render();
  if (winner) celebrate(winner, reason);
}
function tick() {
  if (!active) return false;
  const now = performance.now();
  clock[game.turn] = Math.max(0,clock[game.turn] - (now - baseline));
  baseline = now;
  if (clock[game.turn] === 0) {
    const winner = Rules.other(game.turn);
    finish(sideName(winner) + ' wins on time.', winner, 'Time expired');
    return false;
  }
  renderClocks();
  return true;
}
function animateMove(move, captureAt) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const squareAt = index => squares[flipped ? 63 - index : index];
  const slides = [[move.from, move.to]];
  if (move.rook !== undefined) slides.push([move.rook, move.rookTo]);
  for (const [from, to] of slides) {
    const origin = squareAt(from).getBoundingClientRect();
    const destination = squareAt(to);
    const end = destination.getBoundingClientRect();
    destination.querySelector('.piece').animate([
      {transform: 'translate(' + (origin.left - end.left) + 'px, ' + (origin.top - end.top) + 'px)'},
      {transform: 'translate(0, 0)'}
    ], {duration: 240, easing: 'cubic-bezier(.2,.75,.3,1)'});
  }
  if (captureAt !== null) {
    const effect = document.createElement('span');
    effect.className = 'capture-effect';
    effect.setAttribute('aria-hidden', 'true');
    squareAt(captureAt).append(effect);
    effect.addEventListener('animationend', () => effect.remove(), {once: true});
  }
}
function commit(move, promote) {
  if (!tick()) return;
  const target = move.captureAt ?? move.to;
  const captureAt = game.board[target] ? target : null;
  const entry = document.createElement('li');
  entry.textContent = sideName(game.turn) + ' · ' + Rules.apply(game,move,promote);
  get('moves').append(entry);
  get('moves').scrollTop = get('moves').scrollHeight;
  if (game.winner === 'draw') return finish('Draw by stalemate.');
  if (game.winner) return finish(sideName(game.winner) + ' wins by checkmate.', game.winner, 'Checkmate');
  selection = null;
  status = turnMessage();
  render();
  animateMove(move, captureAt);
  if (botTurn()) botTimer = setTimeout(playBot,450);
}
function playBot() {
  if (!active || !botTurn()) return;
  const values = {p:10,n:32,b:33,r:50,q:90,k:10000};
  const ranked = Rules.allMoves(game).map(move => {
    const capture = game.board[move.captureAt ?? move.to];
    const position = structuredClone(game);
    Rules.apply(position,move);
    const replies = Rules.allMoves(position);
    const biggestThreat = replies.reduce((max,reply) => {
      const threatened = position.board[reply.captureAt ?? reply.to];
      return Math.max(max,values[threatened?.type] ?? 0);
    },0);
    const score = (values[capture?.type] ?? 0) + (move.promotion ? 80 : 0) -
      biggestThreat * .85 + Math.random() * 8;
    return {move,score};
  });
  ranked.sort((a,b) => b.score - a.score);
  if (ranked.length) commit(ranked[0].move);
}
function start() {
  if (active && !confirm('Restart this match?')) return;
  clearTimeout(botTimer);
  game = Rules.create();
  clock = {w:matchTime,b:matchTime};
  selection = pending = null;
  get('moves').replaceChildren();
  active = true;
  baseline = performance.now();
  status = turnMessage();
  render();
}
promotion.addEventListener('close', () => {
  const move = pending;
  pending = null;
  if (move && ['q','r','b','n'].includes(promotion.returnValue)) commit(move,promotion.returnValue);
});
get('start').addEventListener('click',start);
const fullscreen = get('fullscreen');
fullscreen.disabled = !document.fullscreenEnabled;
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    get('fullscreen-status').textContent = 'Fullscreen is unavailable.';
  }
});
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
  get('fullscreen-status').textContent = '';
});
get('flip').addEventListener('click',() => { flipped = !flipped; render(); });
get('resign').addEventListener('click',() => {
  const side = game.turn;
  if (confirm(sideName(side) + ' resigns?') && tick()) {
    const winner = Rules.other(side);
    finish(sideName(winner) + ' wins by resignation.', winner, sideName(side) + ' resigned');
  }
});
setInterval(tick,150);
get('black-name').textContent = mode === 'cpu' ? 'Black · Computer' : 'Black';
render();
