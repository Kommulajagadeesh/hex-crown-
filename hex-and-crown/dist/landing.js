const board = document.getElementById('demo-board');
const demoButton = document.getElementById('demo-button');
const demoStatus = document.getElementById('demo-status');
const position = {
  0:'r', 3:'q', 4:'k', 5:'b', 9:'p', 10:'p', 13:'p', 14:'p', 18:'n', 28:'p',
  35:'p', 42:'b', 49:'p', 50:'p', 53:'p', 54:'p', 56:'r', 59:'q', 62:'k'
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
    const piece = position[index] || (index === (moved ? 29 : 44) ? 'n' : null);
    if (piece) {
      const isDark = darkPieces.has(index);
      const symbol = document.createElement('span');
      symbol.className = isDark ? 'onyx' : 'ivory';
      symbol.innerHTML = ChessPieces.svg(piece, isDark ? 'b' : 'w', 'solid');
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

