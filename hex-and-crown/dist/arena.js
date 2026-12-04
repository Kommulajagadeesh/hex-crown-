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
let matchTime = ([3, 5, 10].includes(pace) ? pace : 5) * 60000;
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
function renderClocks() {
  for (const [side,id] of [['w','white'],['b','black']]) {
    const seconds = Math.ceil(clock[side] / 1000);
    get(id + '-clock').textContent = String(Math.floor(seconds / 60)).padStart(2,'0') + ':' + String(seconds % 60).padStart(2,'0');
  }
}
function render() {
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
  get('resign').disabled = mode === 'room' ? !(active && roomConnected && !pending) : !available();
  get('start').disabled = mode === 'room' && !roomConnected;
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
    if (mode === 'room' && roomConn?.open) roomConn.send({type: 'timeout', winner});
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
function applyAndRecordMove(move, promote) {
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
}
function commit(move, promote) {
  if (!tick()) return;
  if (mode === 'room' && roomConn?.open) roomConn.send({type: 'move', move, promote, clock});
  applyAndRecordMove(move, promote);
  if (botTurn()) botTimer = setTimeout(playBot,450);
}
const botValues = {p:100,n:320,b:330,r:500,q:900,k:20000};
function evaluateBoard(board) {
  let score = 0;
  for (let index = 0; index < 64; index++) {
    const piece = board[index];
    if (!piece) continue;
    const row = Math.floor(index / 8);
    const col = index % 8;
    const sign = piece.side === 'b' ? 1 : -1;
    let value = botValues[piece.type];
    if (row >= 3 && row <= 4 && col >= 3 && col <= 4) value += 18;
    else if (row >= 2 && row <= 5 && col >= 2 && col <= 5) value += 7;
    if (piece.type === 'p') value += (piece.side === 'b' ? row - 1 : 6 - row) * 8;
    if ((piece.type === 'n' || piece.type === 'b') && row === (piece.side === 'b' ? 0 : 7)) value -= 14;
    score += sign * value;
  }
  return score;
}
function applyFast(board, move) {
  const next = board.slice();
  const moving = next[move.from];
  next[move.from] = null;
  next[move.to] = {...moving, fresh:false, type:move.promotion ? 'q' : moving.type};
  if (move.captureAt !== undefined) next[move.captureAt] = null;
  if (move.rook !== undefined) {
    next[move.rookTo] = {...next[move.rook], fresh:false};
    next[move.rook] = null;
  }
  return next;
}
function scoreEasy(move) {
  const capture = game.board[move.captureAt ?? move.to];
  return (botValues[capture?.type] ?? 0) * 0.35 + (move.promotion ? 120 : 0) + Math.random() * 240;
}
function scoreMedium(move) {
  const position = structuredClone(game);
  Rules.apply(position, move);
  if (position.winner === 'b') return 1e6;
  if (position.winner === 'draw') return 0;
  const biggestThreat = Rules.allMoves(position).reduce((max, reply) => {
    const threatened = position.board[reply.captureAt ?? reply.to];
    return Math.max(max, botValues[threatened?.type] ?? 0);
  }, 0);
  return evaluateBoard(position.board) * 0.4 - biggestThreat * 0.85 + Math.random() * 30;
}
function scoreHard(move) {
  const pos1 = structuredClone(game);
  Rules.apply(pos1, move);
  if (pos1.winner === 'b') return 1e6;
  if (pos1.winner === 'draw') return 0;
  const replies = Rules.allMoves(pos1);
  let worst = Infinity;
  for (const reply of replies) {
    const captured = pos1.board[reply.captureAt ?? reply.to];
    const sim = applyFast(pos1.board, reply);
    const givesCheck = Rules.inCheck({board: sim, turn: 'w'}, 'b');
    let evalScore = evaluateBoard(sim);
    if (captured || givesCheck || reply.promotion) {
      const pos2 = structuredClone(pos1);
      Rules.apply(pos2, reply);
      if (pos2.winner === 'w') return -1e6;
      if (pos2.winner === 'draw') evalScore = 0;
      else {
        const bestRecapture = Rules.allMoves(pos2).reduce((best, r2) => {
          const target = pos2.board[r2.captureAt ?? r2.to];
          return Math.max(best, (botValues[target?.type] ?? 0) * 0.75);
        }, 0);
        evalScore = evaluateBoard(pos2.board) + bestRecapture - (givesCheck ? 25 : 0);
      }
    }
    if (evalScore < worst) worst = evalScore;
  }
  return worst + (move.rook !== undefined ? 35 : 0) + Math.random() * 3;
}
function playBot() {
  if (!active || !botTurn()) return;
  const scorer = level === 'easy' ? scoreEasy : level === 'hard' ? scoreHard : scoreMedium;
  const ranked = Rules.allMoves(game).map(move => ({move, score: scorer(move)}));
  ranked.sort((a, b) => b.score - a.score);
  if (ranked.length) commit(ranked[0].move);
}
function resetMatch(broadcast = false) {
  clearTimeout(botTimer);
  game = Rules.create();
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
      setRoomState('Connected · You play White');
      resetMatch(false);
      conn.send({type: 'sync', pace: matchTime / 60000, game, clock});
    } else if (data.type === 'sync' && role === 'join') {
      roomConnected = true;
      matchTime = ([3, 5, 10].includes(data.pace) ? data.pace : 5) * 60000;
      game = data.game;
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
    }
  });
  conn.on('close', () => {
    clearTimeout(connectTimer);
    roomConnected = false;
    active = false;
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
  get('room-code').textContent = roomCode || '------';
  if (role === 'host') syncRoomUrl();
  get('copy-code').addEventListener('click', () => copyText(roomCode, get('copy-code'), 'Copy code'));
  get('copy-link').addEventListener('click', () => {
    const invite = new URL(window.location.href);
    invite.searchParams.set('opponent', 'room');
    invite.searchParams.set('role', 'join');
    invite.searchParams.set('room', roomCode);
    copyText(invite.toString(), get('copy-link'), 'Copy invite link');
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
} else {
  get('black-name').textContent = mode === 'cpu' ? 'Black · Computer (' + levelLabels[level] + ')' : 'Black';
}
render();
