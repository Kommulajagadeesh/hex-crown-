const Rules = (() => {
  const files = 'abcdefgh';
  const other = side => side === 'w' ? 'b' : 'w';
  const square = index => files[index % 8] + (8 - Math.floor(index / 8));
  const row = index => Math.floor(index / 8);
  const col = index => index % 8;
  function create() {
    const board = Array(64).fill(null);
    for (const [rank, pieces, side] of [[0,'rnbqkbnr','b'],[1,'pppppppp','b'],[6,'pppppppp','w'],[7,'rnbqkbnr','w']]) {
      [...pieces].forEach((type, file) => { board[rank * 8 + file] = {type, side, fresh:true}; });
    }
    return {board, turn:'w', ep:null, last:null, winner:null};
  }
  function moves(game, from) {
    const side = game.turn;
    return candidateMoves(game, from).filter(move => {
      if (game.board[move.to]?.type === 'k') return false;
      if (move.rook !== undefined && (inCheck(game) ||
        inCheck(afterMove(game, {from, to:move.rookTo}), side))) return false;
      return !inCheck(afterMove(game, move), side);
    });
  }
  function inCheck(game, side = game.turn) {
    const king = game.board.findIndex(piece => piece?.side === side && piece.type === 'k');
    const attacker = other(side);
    const position = {board:game.board, turn:attacker};
    return game.board.some((piece, from) => piece?.side === attacker &&
      candidateMoves(position, from, false).some(move => move.to === king));
  }
  function afterMove(game, move) {
    const board = game.board.slice();
    movePieces(board, move, 'q');
    return {board};
  }
  function candidateMoves(game, from, allowCastle = true) {
    const piece = game.board[from];
    if (!piece || piece.side !== game.turn || game.winner) return [];
    const {board} = game;
    const {side, type, fresh} = piece;
    const result = [];
    const direction = side === 'w' ? -1 : 1;
    const index = (dr, dc) => {
      const r = row(from) + dr;
      const c = col(from) + dc;
      return r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : null;
    };
    function offer(to, extra = {}) {
      if (to !== null) result.push({from, to, promotion:type === 'p' && (row(to) === 0 || row(to) === 7), ...extra});
    }
    if (type === 'p') {
      const next = index(direction,0);
      if (next !== null && !board[next]) {
        offer(next);
        const jump = index(direction * 2,0);
        if (fresh && row(from) === (side === 'w' ? 6 : 1) && !board[jump]) offer(jump,{jump:true});
      }
      for (const dc of [-1,1]) {
        const to = index(direction,dc);
        if (to === null) continue;
        if (board[to] && board[to].side !== side) offer(to);
        else if (!board[to] && game.ep?.to === to) offer(to,{captureAt:game.ep.pawn});
      }
      return result;
    }
    const straight = [[1,0],[-1,0],[0,1],[0,-1]];
    const diagonal = [[1,1],[1,-1],[-1,1],[-1,-1]];
    const knight = [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
    const directions = {r:straight,b:diagonal,q:[...straight,...diagonal],k:[...straight,...diagonal],n:knight};
    for (const [dr,dc] of directions[type]) {
      const reach = 'kn'.includes(type) ? 1 : 7;
      for (let step = 1; step <= reach; step++) {
        const to = index(dr * step,dc * step);
        if (to === null || board[to]?.side === side) break;
        offer(to);
        if (board[to]) break;
      }
    }
    if (allowCastle && type === 'k' && fresh && col(from) === 4 && row(from) === (side === 'w' ? 7 : 0)) {
      for (const dc of [-1,1]) {
        const rook = index(0,dc === -1 ? -4 : 3);
        const target = board[rook];
        if (target?.side !== side || target.type !== 'r' || !target.fresh) continue;
        const path = dc === -1 ? [-1,-2,-3] : [1,2];
        if (path.every(offset => !board[index(0,offset)])) {
          offer(index(0,2*dc),{rook,rookTo:index(0,dc)});
        }
      }
    }
    return result;
  }
  function movePieces(board, move, promotion) {
    const moving = board[move.from];
    board[move.from] = null;
    board[move.to] = {...moving, fresh:false, type:move.promotion ? promotion : moving.type};
    if (move.captureAt !== undefined) board[move.captureAt] = null;
    if (move.rook !== undefined) {
      board[move.rookTo] = {...board[move.rook], fresh:false};
      board[move.rook] = null;
    }
  }
  function apply(game, move, promotion = 'q') {
    const {board, turn} = game;
    const target = board[move.captureAt ?? move.to];
    movePieces(board, move, promotion);
    game.ep = move.jump ? {to:(move.from + move.to) / 2,pawn:move.to} : null;
    game.last = move;
    game.turn = other(turn);
    if (!allMoves(game).length) game.winner = inCheck(game) ? turn : 'draw';
    return square(move.from) + (target ? ' × ' : ' – ') + square(move.to) +
      (move.promotion ? ' = ' + promotion.toUpperCase() : '');
  }
  function allMoves(game) {
    return game.board.flatMap((piece,from) => piece?.side === game.turn ?
      moves(game,from) : []);
  }
  return {create,moves,apply,allMoves,inCheck,square,other};
})();
