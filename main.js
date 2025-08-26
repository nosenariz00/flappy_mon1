// main.js
// Entry point: ensures order, starts flow after loading DOM and listens to events

import { checkIfUserHasNFT } from './nftCheck.js';
import { contract, getCurrentAccount, connectWallet } from './wallet.js';

console.log('🚀 Starting application...');

document.addEventListener('DOMContentLoaded', () => {
  console.log('📄 DOM loaded');

  const playBtn = document.getElementById('playBtn');
  const gameScreen = document.getElementById('gameScreen');
  const lobby = document.getElementById('lobby');
  const gameCanvas = document.getElementById('gameCanvas');
  const flappyContainer = document.getElementById('flappyContainer');

  function removeOldCanvas() {
    // Removes any residual p5.js canvas
    const canvases = flappyContainer.querySelectorAll('canvas');
    canvases.forEach(c => {
      if (c !== gameCanvas) c.remove();
    });
    // Hides the main canvas by default
    gameCanvas.style.display = 'none';
  }

  // Utility to dynamically load scripts
  const loadScript = (src, attr) => {
    return new Promise(resolve => {
      const script = document.createElement("script");
      script.src = src;
      if (attr) script.setAttribute(attr, "true");
      script.onload = resolve;
      document.body.appendChild(script);
    });
  };

  // Launch the game only if the user has NFT
  playBtn.addEventListener('click', async () => {
    const user = getCurrentAccount();
    if (!contract || !user) {
      alert('Connect your wallet before playing.');
      return;
    }

    const hasNFT = await checkIfUserHasNFT(contract, user);
    if (hasNFT) {
      lobby.classList.add('hidden');
      gameScreen.classList.remove('hidden');
      document.body.classList.add('game-active');
      removeOldCanvas();

      // Load dependencies and the game
      try {
        // Espera a que p5.js esté listo si ya está en el HTML
        if (!window.createCanvas) {
          await new Promise((resolve, reject) => {
            let tries = 0;
            function checkP5() {
              if (window.createCanvas) return resolve();
              tries++;
              if (tries > 400) return reject(new Error("p5.js not initialized"));
              setTimeout(checkP5, 25); // Espera menos tiempo pero más intentos
            }
            checkP5();
          });
        }
        // Only load scripts if not already loaded
        if (!window.Circle || !window.Rectangle) {
          await loadScript("rectCircle.js");
        }
        // Elimina cualquier script previo de flappyGame.js para forzar recarga
        document.querySelectorAll('script[src="flappyGame.js"]').forEach(s => s.remove());
        // Borra la función global para forzar nueva carga
        window.startGame = undefined;
        await loadScript("flappyGame.js");
        // Run the game
        if (typeof window.startGame === 'function') {
          window.startGame();
        }
        gameCanvas.style.display = '';
      } catch (e) {
        alert('Error loading the game. Check the console and script paths.');
        console.error('Error loading game scripts:', e);
      }
    } else {
      alert('You need at least 1 NFT to play.');
    }
  });

  // Restart the game (reloads the page to clear p5.js)
  document.getElementById('restartBtn').addEventListener('click', () => {
    window.location.reload();
  });

  // Exit the game and return to the lobby
  document.getElementById('backBtn').addEventListener('click', () => {
    gameScreen.classList.add('hidden');
    lobby.classList.remove('hidden');
    document.body.classList.remove('game-active');
    document.getElementById('controls')?.classList.remove('hidden');

    // Clear p5 instance and canvas
    if (window.p5 && window.p5.instance) {
      try { window.p5.instance.remove(); } catch (e) {}
    }
    const flappyContainer = document.getElementById('flappyContainer');
    if (flappyContainer) {
      const canvases = flappyContainer.getElementsByTagName('canvas');
      while (canvases.length > 0) {
        canvases[0].remove();
      }
    }
  });

  // On load, show only the lobby and hide the game
  lobby.classList.remove('hidden');
  gameScreen.classList.add('hidden');

  console.log('✅ Application ready to connect wallet and mint.');

  window.addEventListener("load", () => {
    const playBtn = document.getElementById("playBtn");
    if (window.walletConnected) {
      playBtn.style.display = "block";
    }
    playBtn.addEventListener("click", () => {
      if (window.walletConnected) {
        if (typeof window.startGame === 'function') {
          window.startGame();
        }
      } else {
        alert("Connect your wallet first");
      }
    });
  });
});
