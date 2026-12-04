const board = document.getElementById('demo-board');
const demoButton = document.getElementById('demo-button');
const demoStatus = document.getElementById('demo-status');
const position = {
  0:'♜', 3:'♛', 4:'♚', 5:'♝', 9:'♟', 10:'♟', 13:'♟', 14:'♟', 18:'♞', 28:'♟',
  35:'♟', 42:'♝', 49:'♟', 50:'♟', 53:'♟', 54:'♟', 56:'♜', 59:'♛', 62:'♚'
};
const darkPieces = new Set([0,3,4,5,9,10,13,14,18,28]);
let moved = false;
function draw() {
  const tiles = Array.from({length:64}, (_,index) => {
    const tile = document.createElement('span');
    tile.className = 'tile';
    tile.classList.toggle('dark',(Math.floor(index / 8) + index % 8) % 2 === 1);
    tile.classList.toggle('origin',index === 44);
    tile.classList.toggle('target',index === 29);
    const piece = position[index] || (index === (moved ? 29 : 44) ? '♞' : null);
    if (piece) {
      const symbol = document.createElement('span');
      symbol.className = darkPieces.has(index) ? 'onyx' : 'ivory';
      symbol.textContent = piece;
      tile.append(symbol);
    }
    return tile;
  });
  board.replaceChildren(...tiles);
  board.setAttribute('aria-label',moved ? 'Illustrative board after the white knight moves from e3 to f5' : 'Illustrative board with a white knight on e3 and f5 highlighted');
}
demoButton.addEventListener('click',() => {
  moved = !moved;
  demoButton.textContent = moved ? 'Reset demo' : 'Try a knight move';
  demoStatus.textContent = moved ? 'The knight moved from e3 to f5.' : 'A knight moves in an L shape.';
  draw();
});
draw();

