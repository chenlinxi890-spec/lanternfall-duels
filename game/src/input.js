// input.js — mouse and keyboard: click or 1-5 to select, Enter/Space to
// play, D to rest, H for help, M to mute. Double-click plays at once.

export function bindInput(handlers) {
  const hand = document.getElementById("player-hand");
  hand.addEventListener("click", (event) => {
    const cardEl = event.target.closest(".card");
    if (cardEl?.dataset.index !== undefined)
      handlers.select(Number(cardEl.dataset.index));
  });
  hand.addEventListener("dblclick", (event) => {
    const cardEl = event.target.closest(".card");
    if (cardEl?.dataset.index !== undefined) {
      handlers.select(Number(cardEl.dataset.index));
      handlers.play();
    }
  });

  document.getElementById("btn-play").addEventListener("click", handlers.play);
  document.getElementById("btn-rest").addEventListener("click", handlers.rest);
  document.getElementById("btn-start").addEventListener("click", handlers.start);
  document.getElementById("btn-again").addEventListener("click", handlers.start);
  document.getElementById("btn-help").addEventListener("click", handlers.help);
  document.getElementById("btn-close-help").addEventListener("click", handlers.closeHelp);

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "9") handlers.select(Number(key) - 1);
    else if (key === "enter" || key === " ") { event.preventDefault(); handlers.confirm(); }
    else if (key === "d") handlers.rest();
    else if (key === "h") handlers.help();
    else if (key === "m") handlers.mute();
    else if (key === "escape") handlers.closeHelp();
    else if (key === "arrowleft") handlers.moveSelection(-1);
    else if (key === "arrowright") handlers.moveSelection(1);
  });
}
