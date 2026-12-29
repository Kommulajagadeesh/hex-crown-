const get = id => document.getElementById(id);
const board = get('board');
const promotion = get('promotion');
const victory = get('victory');
const matchOptions = new URLSearchParams(window.location.search);
const showLegalMoves = matchOptions.get('hints') !== 'off';
const rawOpponent = matchOptions.get('opponent');
const mode = rawOpponent === 'cpu' ? 'cpu' : rawOpponent === 'room' ? 'room' : 'local';
const role = matchOptions.get('role') === 'join' ? 'join' : 'host';
const mySide = mode === 'room' && role === 'join' ? 'b' : 'w';
const rawLevel = matchOptions.get('level');
const level = ['easy', 'medium', 'hard'].includes(rawLevel) ? rawLevel : 'medium';
const levelLabels = {easy: 'Easy', medium: 'Medium', hard: 'Hard'};
const pace = Number(matchOptions.get('pace'));
let matchTime = ([3, 5, 10].includes(pace) ? pace : 10) * 60000;
const rawRoom = (matchOptions.get('room') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
function makeRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({length: 6}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}
let roomCode = mode === 'room' ? (rawRoom || (role === 'host' ? makeRoomCode() : '')) : '';
let roomPeer = null;
let roomConn = null;
let roomConnected = false;
const theme = matchOptions.get('theme');
board.dataset.theme = ['walnut', 'slate'].includes(theme) ? theme : 'teal';
board.dataset.pieceStyle = matchOptions.get('pieces') === 'classic' ? 'classic' : 'solid';
const glyph = {k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const outlinedGlyph = {k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'};
const names = {k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
const sideName = side => side === 'w' ? 'White' : 'Black';
let game = Rules.create();
let captured = {w: [], b: []};
let clock = {w:matchTime,b:matchTime};
let active = false;
let flipped = mode === 'room' && role === 'join';
let selection = null;
let pending = null;
let status = mode === 'room' ? (role === 'host' ? 'Creating room…' : 'Joining room…') : 'Start a match to play.';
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
  if (mode === 'cpu' && game.turn === 'b') return 'Computer is thinking…';
  if (mode === 'room') {
    if (!roomConnected) return role === 'host' ? 'Share room code ' + roomCode + ' to begin.' : 'Joining room ' + roomCode + '…';
    return game.turn === mySide ? 'Your turn (' + sideName(mySide) + ').' : "Opponent's turn (" + sideName(game.turn) + ').';
  }
  return sideName(game.turn) + ' to move.';
}
function botTurn() { return mode === 'cpu' && game.turn === 'b'; }
function available() {
  return active && !botTurn() && !pending && (mode !== 'room' || (roomConnected && game.turn === mySide));
}
const pieceRank = {q:5,r:4,b:3,n:2,p:1};
const piecePoints = {q:9,r:5,b:3,n:3,p:1};
function renderCaptured() {
  const style = board.dataset.pieceStyle;
  const sortTypes = list => list.slice().sort((a, b) => pieceRank[b] - pieceRank[a]);
  const fillList = (id, types, side) => {
    get(id).innerHTML = sortTypes(types).map(type =>
      '<span class="captured-chip" title="' + sideName(side) + ' ' + names[type] + '">' +
      ChessPieces.svg(type, side, style) + '</span>'
    ).join('');
  };
  fillList('captured-by-w', captured.b, 'b');
  fillList('captured-by-b', captured.w, 'w');
  const scoreW = captured.b.reduce((sum, type) => sum + piecePoints[type], 0);
  const scoreB = captured.w.reduce((sum, type) => sum + piecePoints[type], 0);
  get('adv-w').textContent = scoreW > scoreB ? '+' + (scoreW - scoreB) : '';
  get('adv-b').textContent = scoreB > scoreW ? '+' + (scoreB - scoreW) : '';
}
function renderClocks() {
  for (const [side,id] of [['w','white'],['b','black']]) {
    const seconds = Math.ceil(clock[side] / 1000);
    get(id + '-clock').textContent = String(Math.floor(seconds / 60)).padStart(2,'0') + ':' + String(seconds % 60).padStart(2,'0');
  }
}
const gameMenu = get('game-menu');
function setGameMenu(open) {
  document.body.classList.toggle('menu-open', open);
  gameMenu.setAttribute('aria-expanded', String(open));
  gameMenu.textContent = open ? 'Back to game' : 'Menu';
  window.scrollTo(0, 0);
}
gameMenu.addEventListener('click', () => setGameMenu(!document.body.classList.contains('menu-open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('menu-open') && !get('room-menu').open) setGameMenu(false);
});
for (const id of ['flip', 'start', 'fullscreen']) {
  get(id).addEventListener('click', () => setGameMenu(false));
}
function render() {
  if (document.body.classList.toggle('playing', active) !== gameMenu.wasPlaying) {
    gameMenu.wasPlaying = active;
    setGameMenu(false);
  }
  const targets = showLegalMoves && selection !== null ? Rules.moves(game, selection) : [];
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
    button.innerHTML = piece ? '<span aria-hidden="true" class="piece ' + piece.side + '">' +
      ChessPieces.svg(piece.type, piece.side, board.dataset.pieceStyle) + '</span>' : '';
  }
  get('black-seat').style.order = flipped ? 2 : 0;
  board.style.order = 1;
  get('white-seat').style.order = flipped ? 0 : 2;
  for (const [side,id] of [['w','white'],['b','black']]) {
    get(id + '-seat').classList.toggle('active',active && game.turn === side);
  }
  get('status').textContent = status;
  get('resign').disabled = mode === 'room' ? !(active && roomConnected && !pending) : !available();
  get('start').disabled = mode === 'room' && !roomConnected;
  get('start').textContent = active ? 'Restart match' : 'Start match';
  renderCaptured();
  renderClocks();
}
function choose(index) {
  if (!available() || !tick()) return;
  const move = selection === null ? null : Rules.moves(game,selection).find(option => option.to === index);
  if (move?.promotion) {
    pending = move;
    promotion.dataset.side = game.turn;
    for (const button of promotion.querySelectorAll('button')) {
      button.innerHTML = ChessPieces.svg(button.value, game.turn, board.dataset.pieceStyle);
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
  get('play-again').hidden = mode === 'room' && !roomConnected;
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
    if (mode === 'room' && roomConn?.open) roomConn.send({type: 'timeout', winner});
    finish(sideName(winner) + ' wins on time.', winner, 'Time expired');
    return false;
  }
  renderClocks();
  return true;
}
function animateMove(move, captureAt, duration = 420) {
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
    ], {duration, easing: 'cubic-bezier(.2,.75,.3,1)'});
  }
  if (captureAt !== null) {
    const effect = document.createElement('span');
    effect.className = 'capture-effect';
    effect.setAttribute('aria-hidden', 'true');
    squareAt(captureAt).append(effect);
    effect.addEventListener('animationend', () => effect.remove(), {once: true});
  }
}
function applyAndRecordMove(move, promote) {
  const isBotMove = mode === 'cpu' && game.turn === 'b';
  const target = move.captureAt ?? move.to;
  const capturedPiece = game.board[target];
  const captureAt = capturedPiece ? target : null;
  if (capturedPiece) captured[capturedPiece.side].push(capturedPiece.type);
  const entry = document.createElement('li');
  entry.textContent = sideName(game.turn) + ' · ' + Rules.apply(game,move,promote);
  get('moves').append(entry);
  get('moves').scrollTop = get('moves').scrollHeight;
  if (game.winner === 'draw') return finish('Draw by stalemate.');
  if (game.winner) return finish(sideName(game.winner) + ' wins by checkmate.', game.winner, 'Checkmate');
  selection = null;
  status = turnMessage();
  render();
  animateMove(move, captureAt, isBotMove ? 720 : 380);
}
function commit(move, promote) {
  if (!tick()) return;
  if (mode === 'room' && roomConn?.open) roomConn.send({type: 'move', move, promote, clock});
  applyAndRecordMove(move, promote);
  if (botTurn()) botTimer = setTimeout(playBot, 1500);
}
const botValues = {p:100,n:320,b:330,r:500,q:900,k:20000};
const botTables = {
  p:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,12,14,22,32,32,22,14,12,5,6,12,28,28,12,6,5,0,0,4,26,26,4,0,0,5,-5,-10,0,0,-10,-5,5,6,12,12,-24,-24,12,12,6,0,0,0,0,0,0,0,0],
  n:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,12,16,16,12,0,-30,-30,5,16,22,22,16,5,-30,-30,0,16,22,22,16,0,-30,-30,5,12,16,16,12,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
  b:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,8,12,12,8,0,-10,-10,6,6,12,12,6,6,-10,-10,0,12,12,12,12,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
  r:[0,0,0,0,0,0,0,0,8,14,14,14,14,14,14,8,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,10,10,0,0,0],
  q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
  k:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,34,12,0,0,12,34,20],
  ke:[-40,-30,-20,-10,-10,-20,-30,-40,-30,-10,0,10,10,0,-10,-30,-20,0,15,25,25,15,0,-20,-10,10,25,35,35,25,10,-10,-10,10,25,35,35,25,10,-10,-20,0,15,25,25,15,0,-20,-30,-10,0,10,10,0,-10,-30,-40,-30,-20,-10,-10,-20,-30,-40]
};
function evaluateBoard(board) {
  let score = 0, wMat = 0, bMat = 0, wBishops = 0, bBishops = 0;
  let wKing = -1, bKing = -1;
  const wPawnsOnFile = Array(8).fill(0);
  const bPawnsOnFile = Array(8).fill(0);
  for (let index = 0; index < 64; index++) {
    const piece = board[index];
    if (!piece) continue;
    const col = index % 8;
    const row = Math.floor(index / 8);
    if (piece.type === 'k') {
      if (piece.side === 'w') wKing = index;
      else bKing = index;
      continue;
    }
    if (piece.type === 'p') {
      if (piece.side === 'w') wPawnsOnFile[col]++;
      else bPawnsOnFile[col]++;
    }
    const sq = piece.side === 'w' ? index : (7 - row) * 8 + col;
    const mat = botValues[piece.type];
    const pos = botTables[piece.type][sq];
    if (piece.side === 'b') {
      bMat += mat;
      if (piece.type === 'b') bBishops++;
      score += mat + pos;
    } else {
      wMat += mat;
      if (piece.type === 'b') wBishops++;
      score -= mat + pos;
    }
  }
  for (let col = 0; col < 8; col++) {
    if (bPawnsOnFile[col] > 1) score -= 12 * (bPawnsOnFile[col] - 1);
    if (wPawnsOnFile[col] > 1) score += 12 * (wPawnsOnFile[col] - 1);
    if (bPawnsOnFile[col] && !wPawnsOnFile[col] && (col === 0 || !wPawnsOnFile[col - 1]) && (col === 7 || !wPawnsOnFile[col + 1])) score += 22;
    if (wPawnsOnFile[col] && !bPawnsOnFile[col] && (col === 0 || !bPawnsOnFile[col - 1]) && (col === 7 || !bPawnsOnFile[col + 1])) score -= 22;
  }
  const endgame = wMat <= 1300 && bMat <= 1300;
  const kingTable = endgame ? botTables.ke : botTables.k;
  if (bKing >= 0) {
    score += kingTable[(7 - Math.floor(bKing / 8)) * 8 + (bKing % 8)];
    if (!endgame && Math.floor(bKing / 8) === 0) {
      const kCol = bKing % 8;
      for (const c of [kCol - 1, kCol, kCol + 1]) {
        if (c >= 0 && c < 8 && board[8 + c]?.side === 'b' && board[8 + c]?.type === 'p') score += 12;
      }
    }
  }
  if (wKing >= 0) {
    score -= kingTable[wKing];
    if (!endgame && Math.floor(wKing / 8) === 7) {
      const kCol = wKing % 8;
      for (const c of [kCol - 1, kCol, kCol + 1]) {
        if (c >= 0 && c < 8 && board[48 + c]?.side === 'w' && board[48 + c]?.type === 'p') score -= 12;
      }
    }
  }
  if (bBishops >= 2) score += 28;
  if (wBishops >= 2) score -= 28;
  return score;
}
function stepSearch(state, move) {
  const board = state.board.slice();
  const moving = board[move.from];
  board[move.from] = null;
  board[move.to] = {...moving, fresh:false, type:move.promotion ? 'q' : moving.type};
  if (move.captureAt !== undefined) board[move.captureAt] = null;
  if (move.rook !== undefined) {
    board[move.rookTo] = {...board[move.rook], fresh:false};
    board[move.rook] = null;
  }
  return {
    board,
    turn: state.turn === 'w' ? 'b' : 'w',
    ep: move.jump ? {to:(move.from + move.to) / 2, pawn:move.to} : null,
    winner: null
  };
}
function orderSearchMoves(board, moves) {
  return moves.map(move => {
    const captured = board[move.captureAt ?? move.to];
    const moving = board[move.from];
    let priority = captured ? (botValues[captured.type] * 10 - botValues[moving.type]) : 0;
    if (move.promotion) priority += 800;
    if (move.rook !== undefined) priority += 120;
    return {move, priority};
  }).sort((a, b) => b.priority - a.priority).map(entry => entry.move);
}
function quiesce(state, alpha, beta, maximizing, qDepth, deadline) {
  const stand = evaluateBoard(state.board);
  if (qDepth <= 0 || performance.now() > deadline) return stand;
  if (maximizing) {
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    const captures = orderSearchMoves(state.board, Rules.allMoves(state).filter(m => state.board[m.captureAt ?? m.to] || m.promotion));
    for (const move of captures) {
      const score = quiesce(stepSearch(state, move), alpha, beta, false, qDepth - 1, deadline);
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    return alpha;
  }
  if (stand <= alpha) return alpha;
  if (stand < beta) beta = stand;
  const captures = orderSearchMoves(state.board, Rules.allMoves(state).filter(m => state.board[m.captureAt ?? m.to] || m.promotion));
  for (const move of captures) {
    const score = quiesce(stepSearch(state, move), alpha, beta, true, qDepth - 1, deadline);
    if (score < beta) beta = score;
    if (alpha >= beta) break;
  }
  return beta;
}
function alphaBeta(state, depth, alpha, beta, maximizing, qDepth, deadline, stateOut) {
  if (performance.now() > deadline) { stateOut.aborted = true; return 0; }
  if (depth <= 0) return quiesce(state, alpha, beta, maximizing, qDepth, deadline);
  const moves = orderSearchMoves(state.board, Rules.allMoves(state));
  if (!moves.length) return Rules.inCheck(state) ? (maximizing ? -99000 - depth * 100 : 99000 + depth * 100) : 0;
  if (maximizing) {
    let best = -Infinity;
    for (const move of moves) {
      const val = alphaBeta(stepSearch(state, move), depth - 1, alpha, beta, false, qDepth, deadline, stateOut);
      if (stateOut.aborted) return 0;
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const move of moves) {
    const val = alphaBeta(stepSearch(state, move), depth - 1, alpha, beta, true, qDepth, deadline, stateOut);
    if (stateOut.aborted) return 0;
    if (val < best) best = val;
    if (best < beta) beta = best;
    if (alpha >= beta) break;
  }
  return best;
}
function searchBestMove(depth, qDepth, jitter, deadline, preferredFirst) {
  const ordered = orderSearchMoves(game.board, Rules.allMoves(game));
  if (preferredFirst) {
    const idx = ordered.findIndex(m => m.from === preferredFirst.from && m.to === preferredFirst.to && m.promotion === preferredFirst.promotion);
    if (idx > 0) ordered.unshift(ordered.splice(idx, 1)[0]);
  }
  const stateOut = {aborted: false};
  let bestMove = ordered[0] || null;
  let bestScore = -Infinity;
  for (const move of ordered) {
    const base = alphaBeta(stepSearch(game, move), depth - 1, bestScore - jitter - 1, Infinity, false, qDepth, deadline, stateOut);
    if (stateOut.aborted) return null;
    const score = base + (jitter ? Math.random() * jitter : 0);
    if (score > bestScore) { bestScore = score; bestMove = move; }
  }
  return bestMove;
}
function pickEasyMove() {
  const legal = Rules.allMoves(game);
  if (!legal.length) return null;
  const ranked = legal.map(move => {
    const cap = game.board[move.captureAt ?? move.to];
    const pos = stepSearch(game, move);
    const hangs = Rules.allMoves(pos).some(r => (r.captureAt ?? r.to) === move.to);
    let score = Math.random() * 140;
    if (cap) score -= (botValues[cap.type] ?? 0) * 0.15;
    if (hangs) score += 25;
    return {move, score};
  }).sort((a, b) => b.score - a.score);
  const pool = ranked.slice(0, Math.min(5, ranked.length));
  return pool[Math.floor(Math.random() * pool.length)].move;
}
function playBot() {
  if (!active || !botTurn()) return;
  if (level === 'easy') {
    const move = pickEasyMove();
    if (move) commit(move);
    return;
  }
  const startMs = performance.now();
  const d2 = searchBestMove(2, 2, level === 'medium' ? 3 : 0, startMs + 450) || Rules.allMoves(game)[0];
  const d3 = searchBestMove(3, 2, level === 'medium' ? 2 : 0, startMs + (level === 'medium' ? 650 : 900), d2) || d2;
  if (level === 'medium') {
    if (d3) commit(d3);
    return;
  }
  const d4 = searchBestMove(4, 2, 0, startMs + 1450, d3) || d3;
  if (d4) commit(d4);
}
function resetMatch(broadcast = false) {
  clearTimeout(botTimer);
  game = Rules.create();
  captured = {w: [], b: []};
  clock = {w:matchTime,b:matchTime};
  selection = pending = null;
  if (victory.open) victory.close();
  if (promotion.open) promotion.close();
  get('moves').replaceChildren();
  active = true;
  baseline = performance.now();
  status = turnMessage();
  render();
  if (broadcast && mode === 'room' && roomConn?.open) roomConn.send({type: 'restart'});
}
function start() {
  if (mode === 'room' && !roomConnected) return;
  if (active && !confirm('Restart this match?')) return;
  resetMatch(true);
}
promotion.addEventListener('close', () => {
  const move = pending;
  pending = null;
  if (move && ['q','r','b','n'].includes(promotion.returnValue)) commit(move,promotion.returnValue);
});
get('start').addEventListener('click',start);
get('play-again').addEventListener('click',() => {
  if (mode === 'room' && !roomConnected) {
    victory.close();
    return;
  }
  resetMatch(true);
});
const fullscreen = get('fullscreen');
fullscreen.disabled = !document.fullscreenEnabled;
if (window.Capacitor?.isNativePlatform?.() || !document.fullscreenEnabled) fullscreen.hidden = true;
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
document.querySelectorAll('.panel-toggle').forEach(button => {
  const panel = get(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden && panel.id === 'history-panel') {
      get('moves').scrollTop = get('moves').scrollHeight;
    }
  });
});

get('resign').addEventListener('click',() => {
  const side = mode === 'room' ? mySide : game.turn;
  if (confirm(sideName(side) + ' resigns?') && tick()) {
    const winner = Rules.other(side);
    if (mode === 'room' && roomConn?.open) roomConn.send({type: 'resign', side});
    finish(sideName(winner) + ' wins by resignation.', winner, sideName(side) + ' resigned');
  }
});
function copyText(text, button, label) {
  const finishCopy = () => {
    button.textContent = 'Copied!';
    setTimeout(() => { button.textContent = label; }, 1400);
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(finishCopy).catch(() => fallbackCopy(text, finishCopy));
  } else fallbackCopy(text, finishCopy);
}
function fallbackCopy(text, done) {
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();
  try { document.execCommand('copy'); done(); } catch {}
  area.remove();
}
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}
async function loadPeerLibrary() {
  if (window.Peer) return;
  try {
    await loadScript('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js');
  } catch {
    await loadScript('https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js');
  }
}
function roomPeerId(code) { return 'hexcrown-2026-' + code; }
function setRoomState(text) {
  get('room-state').textContent = text;
}
let unreadChat = 0;
function updateChatControls() {
  const canSend = mode === 'room' && roomConnected;
  get('chat-input').disabled = !canSend;
  get('chat-send').disabled = !canSend;
}
function cleanChatText(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9 .,!?'"()-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
}
function appendChatMessage(sender, text, mine) {
  const item = document.createElement('li');
  if (mine) item.className = 'mine';
  item.textContent = sender + ': ' + text;
  const log = get('chat-log');
  log.append(item);
  log.scrollTop = log.scrollHeight;
  if (!mine && get('chat-panel').hidden) {
    unreadChat++;
    const badge = get('chat-badge');
    badge.textContent = String(unreadChat);
    badge.hidden = false;
  }
}
function setChatOpen(open) {
  get('chat-panel').hidden = !open;
  if (open) {
    unreadChat = 0;
    get('chat-badge').hidden = true;
    if (!get('chat-input').disabled) get('chat-input').focus();
  }
}
function bindConnection(conn) {
  roomConn = conn;
  let connectTimer;
  if (role === 'join') {
    connectTimer = setTimeout(() => {
      if (!roomConnected) {
        setRoomState('Room not found or offline.');
        status = 'Could not reach room ' + roomCode + '. Check the code and ask the host to keep the room open.';
        render();
      }
    }, 12000);
  }
  conn.on('open', () => {
    clearTimeout(connectTimer);
    if (role === 'join') conn.send({type: 'hello'});
  });
  conn.on('data', data => {
    if (!data || typeof data !== 'object') return;
    if (data.type === 'hello' && role === 'host') {
      roomConnected = true;
      updateChatControls();
      setRoomState('Connected · You play White');
      resetMatch(false);
      conn.send({type: 'sync', pace: matchTime / 60000, game, clock, captured});
    } else if (data.type === 'sync' && role === 'join') {
      roomConnected = true;
      updateChatControls();
      matchTime = ([3, 5, 10].includes(data.pace) ? data.pace : 5) * 60000;
      game = data.game;
      captured = data.captured || {w: [], b: []};
      clock = data.clock;
      selection = pending = null;
      get('moves').replaceChildren();
      active = true;
      baseline = performance.now();
      setRoomState('Connected · You play Black');
      status = turnMessage();
      render();
    } else if (data.type === 'move' && data.move) {
      if (!active || game.turn === mySide) return;
      const legal = Rules.moves(game, data.move.from).find(option => option.to === data.move.to);
      if (!legal) return;
      if (data.clock) clock = {...data.clock};
      baseline = performance.now();
      applyAndRecordMove(legal, data.promote);
    } else if (data.type === 'restart') {
      resetMatch(false);
    } else if (data.type === 'resign' && data.side) {
      const winner = Rules.other(data.side);
      finish(sideName(winner) + ' wins by resignation.', winner, sideName(data.side) + ' resigned');
    } else if (data.type === 'timeout' && data.winner) {
      clock[Rules.other(data.winner)] = 0;
      finish(sideName(data.winner) + ' wins on time.', data.winner, 'Time expired');
    } else if (data.type === 'chat' && typeof data.text === 'string') {
      const clean = cleanChatText(data.text);
      if (clean) appendChatMessage('Opponent', clean, false);
    }
  });
  conn.on('close', () => {
    clearTimeout(connectTimer);
    roomConnected = false;
    active = false;
    updateChatControls();
    setRoomState('Opponent disconnected');
    status = 'Opponent disconnected.';
    render();
  });
}
function syncRoomUrl() {
  const updated = new URL(window.location.href);
  updated.searchParams.set('opponent', 'room');
  updated.searchParams.set('role', 'host');
  updated.searchParams.set('room', roomCode);
  history.replaceState(null, '', updated.toString());
}
async function initRoom() {
  get('room-bar').hidden = false;
  const menu = get('room-menu');
  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (menu.open && event.key === 'Escape') {
      menu.open = false;
      menu.querySelector('summary').focus();
      event.stopImmediatePropagation();
    }
  }, true);
  get('room-code').textContent = roomCode || '------';
  if (role === 'host') syncRoomUrl();
  if (window.Capacitor?.isNativePlatform?.()) get('copy-link').style.display = 'none';
  get('copy-code').addEventListener('click', () => copyText(roomCode, get('copy-code'), 'Copy code'));
  get('copy-link').addEventListener('click', () => {
    const invite = new URL(window.location.href);
    invite.searchParams.set('opponent', 'room');
    invite.searchParams.set('role', 'join');
    invite.searchParams.set('room', roomCode);
    copyText(invite.toString(), get('copy-link'), 'Copy invite link');
  });
  get('toggle-chat').addEventListener('click', () => setChatOpen(get('chat-panel').hidden));
  get('close-chat').addEventListener('click', () => setChatOpen(false));
  get('chat-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!roomConnected || !roomConn?.open) return;
    const input = get('chat-input');
    const clean = cleanChatText(input.value);
    if (!clean) return;
    roomConn.send({type: 'chat', text: clean});
    appendChatMessage('You', clean, true);
    input.value = '';
  });
  if (!roomCode) {
    setRoomState('Missing room code');
    status = 'Go back to the lobby and paste a valid room code.';
    render();
    return;
  }
  setRoomState(role === 'host' ? 'Opening room…' : 'Connecting to ' + roomCode + '…');
  try {
    await loadPeerLibrary();
  } catch {
    setRoomState('Connection unavailable');
    status = 'Could not load multiplayer service. Check your internet connection.';
    render();
    return;
  }
  const createPeer = () => {
    roomPeer = new Peer(role === 'host' ? roomPeerId(roomCode) : undefined, {
      config: {iceServers: [{urls: 'stun:stun.l.google.com:19302'}, {urls: 'stun:stun1.l.google.com:19302'}]}
    });
    roomPeer.on('open', () => {
      if (role === 'host') {
        setRoomState('Waiting for opponent…');
        status = turnMessage();
        render();
      } else {
        setRoomState('Joining room ' + roomCode + '…');
        bindConnection(roomPeer.connect(roomPeerId(roomCode), {reliable: true}));
      }
    });
    roomPeer.on('connection', conn => {
      if (role !== 'host' || (roomConn && roomConn.open)) {
        conn.close();
        return;
      }
      bindConnection(conn);
    });
    roomPeer.on('error', err => {
      if (role === 'host' && err.type === 'unavailable-id') {
        roomCode = makeRoomCode();
        get('room-code').textContent = roomCode;
        syncRoomUrl();
        roomPeer.destroy();
        createPeer();
        return;
      }
      setRoomState('Connection error');
      status = err.type === 'peer-unavailable'
        ? 'Room ' + roomCode + ' was not found. Check the code and ensure the host has the room open.'
        : 'Room connection failed (' + err.type + ').';
      render();
    });
  };
  createPeer();
}
setInterval(tick,150);
if (mode === 'room') {
  get('white-name').textContent = role === 'host' ? 'White (You)' : 'White · Opponent';
  get('black-name').textContent = role === 'join' ? 'Black (You)' : 'Black · Opponent';
  initRoom();
  render();
} else {
  get('black-name').textContent = mode === 'cpu' ? 'Black · Computer (' + levelLabels[level] + ')' : 'Black';
  resetMatch();
}
