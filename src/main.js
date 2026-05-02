import { Chess } from "chess.js";
import "./styles.css";

const PIECES = {
  wp: "/pieces/wp.png",
  wn: "/pieces/wn.png",
  wb: "/pieces/wb.png",
  wr: "/pieces/wr.png",
  wq: "/pieces/wq.png",
  wk: "/pieces/wk.png",
  bp: "/pieces/bp.png",
  bn: "/pieces/bn.png",
  bb: "/pieces/bb.png",
  br: "/pieces/br.png",
  bq: "/pieces/bq.png",
  bk: "/pieces/bk.png"
};

const PIECE_LABELS = {
  p: "peon",
  n: "caballo",
  b: "alfil",
  r: "torre",
  q: "reina",
  k: "rey"
};

const PIECE_VALUES = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100
};

const FILE_ALIASES = {
  a: "a",
  b: "b",
  c: "c",
  d: "d",
  e: "e",
  f: "f",
  g: "g",
  h: "h"
};

const SPOKEN_FILE_ALIASES = {
  ah: "a",
  be: "b",
  ce: "c",
  de: "d",
  eh: "e",
  efe: "f",
  ge: "g",
  hache: "h"
};

const app = document.querySelector("#app");

app.innerHTML = `
  <main class="shell">
    <section class="hero">
      <div>
        <p class="eyebrow">BlackMamba Chess Coach</p>
        <h1>Ajedrez que te entrena, te escucha y te hace pensar mejor.</h1>
        <p class="lede">
          Juega contra una IA ligera, recibe consejos defensivos y mueve piezas
          con tu voz diciendo cosas como <strong>"caballo g1 f3"</strong>.
        </p>
      </div>
      <div class="hero-actions">
        <button id="new-game" class="primary">Nueva partida</button>
        <button id="toggle-side" class="secondary">Jugar con negras</button>
        <button id="listen-voice" class="secondary">Hablar a una pieza</button>
      </div>
    </section>

    <section class="workspace">
      <div class="board-panel">
        <div class="board-topline">
          <div>
            <p class="mini-label">Modo</p>
            <strong id="mode-label">Entrenamiento defensivo + IA</strong>
          </div>
          <div>
            <p class="mini-label">Turno</p>
            <strong id="turn-label">Blancas</strong>
          </div>
          <div>
            <p class="mini-label">Estado</p>
            <strong id="status-label">Listo para entrenar</strong>
          </div>
        </div>
        <div id="board" class="board" aria-label="Tablero de ajedrez"></div>
        <div class="board-controls">
          <button id="hint-button" class="secondary">Consejo defensivo</button>
          <button id="ai-move-button" class="secondary">Mover rival ahora</button>
          <button id="undo-button" class="ghost">Deshacer</button>
        </div>
      </div>

      <aside class="coach-panel">
        <section class="card">
          <h2>Coach</h2>
          <p id="coach-message">
            Empieza moviendo una pieza o pídele un consejo defensivo al coach.
          </p>
          <div class="coach-tags" id="coach-tags"></div>
        </section>

        <section class="card">
          <h2>Voz</h2>
          <p id="voice-support">
            Puedes ordenar movimientos por voz o escribirlos abajo si prefieres.
          </p>
          <div class="voice-row">
            <button id="listen-small" class="secondary">Escuchar</button>
            <input
              id="voice-input"
              type="text"
              placeholder="Ejemplo: peon e2 e4"
              autocomplete="off"
            />
            <button id="voice-send" class="primary">Mover</button>
          </div>
        </section>

        <section class="card">
          <h2>Radar defensivo</h2>
          <ul id="danger-list" class="danger-list"></ul>
        </section>

        <section class="card">
          <h2>Historial</h2>
          <ol id="move-list" class="move-list"></ol>
        </section>
      </aside>
    </section>
  </main>
`;

const state = {
  game: new Chess(),
  selectedSquare: null,
  playerColor: "w",
  listening: false,
  recognition: null
};

const refs = {
  board: document.querySelector("#board"),
  turnLabel: document.querySelector("#turn-label"),
  statusLabel: document.querySelector("#status-label"),
  coachMessage: document.querySelector("#coach-message"),
  coachTags: document.querySelector("#coach-tags"),
  dangerList: document.querySelector("#danger-list"),
  moveList: document.querySelector("#move-list"),
  modeLabel: document.querySelector("#mode-label"),
  voiceSupport: document.querySelector("#voice-support"),
  voiceInput: document.querySelector("#voice-input"),
  newGame: document.querySelector("#new-game"),
  toggleSide: document.querySelector("#toggle-side"),
  hintButton: document.querySelector("#hint-button"),
  aiMoveButton: document.querySelector("#ai-move-button"),
  undoButton: document.querySelector("#undo-button"),
  listenVoice: document.querySelector("#listen-voice"),
  listenSmall: document.querySelector("#listen-small"),
  voiceSend: document.querySelector("#voice-send")
};

function getSquares() {
  const ranks = state.playerColor === "w"
    ? ["8", "7", "6", "5", "4", "3", "2", "1"]
    : ["1", "2", "3", "4", "5", "6", "7", "8"];
  const files = state.playerColor === "w"
    ? ["a", "b", "c", "d", "e", "f", "g", "h"]
    : ["h", "g", "f", "e", "d", "c", "b", "a"];

  return ranks.flatMap((rank) => files.map((file) => `${file}${rank}`));
}

function renderBoard() {
  const squares = getSquares();
  refs.board.innerHTML = "";

  for (const square of squares) {
    const piece = state.game.get(square);
    const squareButton = document.createElement("button");
    squareButton.className = "square";
    squareButton.dataset.square = square;
    squareButton.dataset.light =
      ((square.charCodeAt(0) - 97) + Number(square[1])) % 2 === 0 ? "true" : "false";

    if (square === state.selectedSquare) {
      squareButton.classList.add("selected");
    }

    const legalTargets = state.selectedSquare
      ? state.game.moves({ square: state.selectedSquare, verbose: true }).map((move) => move.to)
      : [];

    if (legalTargets.includes(square)) {
      squareButton.classList.add("target");
    }

    if (piece) {
      const pieceImg = document.createElement("img");
      pieceImg.className = "piece-image";
      pieceImg.src = PIECES[`${piece.color}${piece.type}`];
      pieceImg.alt = `${PIECE_LABELS[piece.type]} ${piece.color === "w" ? "blanca" : "negra"}`;
      pieceImg.draggable = false;
      squareButton.appendChild(pieceImg);
      squareButton.dataset.pieceColor = piece.color;
    } else {
      squareButton.innerHTML = `<span class="coordinate">${square}</span>`;
    }

    squareButton.addEventListener("click", () => onSquareClick(square));
    refs.board.appendChild(squareButton);
  }
}

function onSquareClick(square) {
  const piece = state.game.get(square);
  const currentTurn = state.game.turn();

  if (currentTurn !== state.playerColor) {
    updateCoach("Es turno del rival. Puedes pedir consejo mientras la IA mueve.", [
      "espera",
      "turno rival"
    ]);
    return;
  }

  if (state.selectedSquare) {
    const move = tryMove(state.selectedSquare, square);
    if (move) {
      state.selectedSquare = null;
      afterPlayerMove(move);
      return;
    }
  }

  if (piece && piece.color === currentTurn) {
    state.selectedSquare = square;
    const lesson = describePieceDefense(piece.type, square);
    updateCoach(lesson.message, lesson.tags);
    renderBoard();
  } else {
    state.selectedSquare = null;
    renderBoard();
  }
}

function tryMove(from, to, promotion = "q") {
  try {
    return state.game.move({ from, to, promotion });
  } catch {
    return null;
  }
}

function afterPlayerMove(move) {
  renderAll();
  const feedback = describeMoveQuality(move);
  updateCoach(feedback.message, feedback.tags);

  if (!state.game.isGameOver() && state.game.turn() !== state.playerColor) {
    window.setTimeout(() => {
      const aiMove = makeAIMove();
      if (aiMove) {
        const aiFeedback = buildThreatSummary();
        updateCoach(
          `El rival jugó ${aiMove.san}. ${aiFeedback.summary}`,
          aiFeedback.tags
        );
        renderAll();
      }
    }, 350);
  }
}

function makeAIMove() {
  const legalMoves = state.game.moves({ verbose: true });
  if (!legalMoves.length) {
    return null;
  }

  let bestMove = legalMoves[0];
  let bestScore = -Infinity;

  for (const move of legalMoves) {
    const next = new Chess(state.game.fen());
    next.move(move);
    const score = scorePosition(next, move, state.game.turn());
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return state.game.move(bestMove);
}

function maybeTriggerAIOpeningMove() {
  if (!state.game.isGameOver() && state.game.turn() !== state.playerColor) {
    const move = makeAIMove();
    if (move) {
      updateCoach(
        `La IA abrió con ${move.san}. Ahora te toca responder con criterio defensivo.`,
        ["ia", "apertura"]
      );
      renderAll();
    }
  }
}

function scorePosition(game, move, moverColor) {
  const board = game.board();
  let material = 0;

  for (const row of board) {
    for (const piece of row) {
      if (!piece) continue;
      const value = PIECE_VALUES[piece.type];
      material += piece.color === moverColor ? value : -value;
    }
  }

  let bonus = 0;
  if (move.captured) bonus += PIECE_VALUES[move.captured] * 2.2;
  if (move.san.includes("+")) bonus += 1.5;
  if (move.san.includes("#")) bonus += 1000;
  if (["d4", "d5", "e4", "e5", "c4", "c5", "f4", "f5"].includes(move.to)) bonus += 0.6;
  if (move.flags.includes("k") || move.flags.includes("q")) bonus += 1.2;

  const moverTurnClone = forceTurn(game.fen(), moverColor);
  const dangers = getHangingPieces(moverTurnClone, moverColor);
  bonus -= dangers.length * 1.3;

  return material + bonus;
}

function forceTurn(fen, color) {
  const parts = fen.split(" ");
  parts[1] = color;
  return new Chess(parts.join(" "));
}

function getMovesForColor(game, color) {
  const clone = forceTurn(game.fen(), color);
  return clone.moves({ verbose: true });
}

function countAttackers(game, square, attackerColor) {
  return getMovesForColor(game, attackerColor).filter((move) => move.to === square).length;
}

function getHangingPieces(game, color) {
  const hanging = [];
  for (const row of game.board()) {
    for (const piece of row) {
      if (!piece || piece.color !== color) continue;
      const square = piece.square;
      const attackers = countAttackers(game, square, color === "w" ? "b" : "w");
      const defenders = countAttackers(game, square, color);
      if (attackers > defenders && piece.type !== "k") {
        hanging.push({ square, piece });
      }
    }
  }
  return hanging;
}

function buildThreatSummary() {
  const sideToProtect = state.game.turn();
  const hanging = getHangingPieces(state.game, sideToProtect);
  if (!hanging.length) {
    return {
      summary: "Tu posicion no tiene piezas colgando en este momento.",
      tags: ["defensa estable", "sin piezas colgando"]
    };
  }

  const first = hanging[0];
  return {
    summary: `Ojo: tu ${PIECE_LABELS[first.piece.type]} en ${first.square} necesita refuerzo.`,
    tags: ["alerta", `${first.square}`, PIECE_LABELS[first.piece.type]]
  };
}

function findBestDefensiveMove() {
  const legalMoves = state.game.moves({ verbose: true });
  if (!legalMoves.length) {
    return null;
  }

  let bestMove = legalMoves[0];
  let bestScore = -Infinity;

  for (const move of legalMoves) {
    const next = new Chess(state.game.fen());
    next.move(move);

    const hangingBefore = getHangingPieces(state.game, state.game.turn()).length;
    const hangingAfter = getHangingPieces(next, next.turn()).length;
    const savedPieceBonus = (hangingBefore - hangingAfter) * 3;

    let score = savedPieceBonus;
    if (move.flags.includes("k") || move.flags.includes("q")) score += 2.5;
    if (move.piece === "n" || move.piece === "b") score += 0.4;
    if (move.to === "f3" || move.to === "c3" || move.to === "f6" || move.to === "c6") score += 0.3;
    if (move.san.includes("+")) score += 0.4;

    const ownColor = next.turn() === "w" ? "b" : "w";
    const ownHanging = getHangingPieces(next, ownColor);
    score -= ownHanging.length * 1.7;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}

function describeMoveQuality(move) {
  const nextPosition = new Chess(state.game.fen());
  const playerColor = nextPosition.turn() === "w" ? "b" : "w";
  const hanging = getHangingPieces(nextPosition, playerColor);

  if (move.flags.includes("k") || move.flags.includes("q")) {
    return {
      message: `Buen recurso: ${move.san} mejora la seguridad de tu rey y ordena la defensa.`,
      tags: ["enroque", "rey seguro", "defensa"]
    };
  }

  if (hanging.length === 0) {
    return {
      message: `${move.san} mantiene tu posicion estable. No dejaste piezas colgando.`,
      tags: ["estable", "seguro", "bien calculado"]
    };
  }

  const first = hanging[0];
  return {
    message: `${move.san} fue legal, pero revisa ${first.square}: tu ${PIECE_LABELS[first.piece.type]} queda sensible.`,
    tags: ["revisar defensa", first.square, PIECE_LABELS[first.piece.type]]
  };
}

function describePieceDefense(pieceType, square) {
  const lessons = {
    p: {
      message: `El peon en ${square} es una pared y una llave de casillas. Muévelo solo si no deja huecos cerca de tu rey o tu centro.`,
      tags: ["peon", "estructura", square]
    },
    n: {
      message: `El caballo en ${square} defiende saltando. Busca casillas donde cubra centro, rey y piezas débiles al mismo tiempo.`,
      tags: ["caballo", "casillas fuertes", square]
    },
    b: {
      message: `El alfil en ${square} protege diagonales largas. Cuídalo para que no quede encerrado detrás de tus propios peones.`,
      tags: ["alfil", "diagonales", square]
    },
    r: {
      message: `La torre en ${square} brilla cuando las columnas se abren. Defensivamente, sirve mucho para sostener peones avanzados o la séptima fila.`,
      tags: ["torre", "columnas", square]
    },
    q: {
      message: `La reina en ${square} es poderosa pero delicada. No la expongas temprano si todavía no tienes piezas menores coordinadas.`,
      tags: ["reina", "coordinacion", square]
    },
    k: {
      message: `El rey en ${square} necesita aire y escudo. Si puedes enrocar y conectar torres, tu defensa normalmente mejora mucho.`,
      tags: ["rey", "seguridad", square]
    }
  };

  return lessons[pieceType];
}

function updateCoach(message, tags = []) {
  refs.coachMessage.textContent = message;
  refs.coachTags.innerHTML = "";
  for (const tag of tags) {
    const tagEl = document.createElement("span");
    tagEl.className = "tag";
    tagEl.textContent = tag;
    refs.coachTags.appendChild(tagEl);
  }
}

function renderThreats() {
  const side = state.game.turn();
  const hanging = getHangingPieces(state.game, side);
  refs.dangerList.innerHTML = "";

  if (!hanging.length) {
    const item = document.createElement("li");
    item.textContent = "Sin piezas colgando. Puedes pensar en desarrollo o iniciativa.";
    refs.dangerList.appendChild(item);
    return;
  }

  for (const danger of hanging) {
    const item = document.createElement("li");
    item.textContent = `${PIECE_LABELS[danger.piece.type]} en ${danger.square} necesita proteccion extra.`;
    refs.dangerList.appendChild(item);
  }
}

function renderMoves() {
  const history = state.game.history();
  refs.moveList.innerHTML = "";

  history.forEach((move, index) => {
    const item = document.createElement("li");
    item.textContent = `${index + 1}. ${move}`;
    refs.moveList.appendChild(item);
  });
}

function renderStatus() {
  refs.turnLabel.textContent = state.game.turn() === "w" ? "Blancas" : "Negras";

  if (state.game.isCheckmate()) {
    refs.statusLabel.textContent = "Jaque mate";
    return;
  }

  if (state.game.isDraw()) {
    refs.statusLabel.textContent = "Tablas";
    return;
  }

  refs.statusLabel.textContent = state.game.inCheck() ? "Jaque" : "Partida activa";
}

function renderAll() {
  renderBoard();
  renderMoves();
  renderThreats();
  renderStatus();
}

function normalizeTranscript(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseVoiceCommand(rawText) {
  const text = normalizeTranscript(rawText);
  const tokens = text.split(" ");
  const squares = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const next = tokens[i + 1];

    if (/^[a-h][1-8]$/.test(token)) {
      squares.push(token);
      continue;
    }

    const file = FILE_ALIASES[token] || SPOKEN_FILE_ALIASES[token];
    if (file && next && /^[1-8]$/.test(next)) {
      squares.push(`${file}${next}`);
    }
  }

  const pieceMap = {
    peon: "p",
    peones: "p",
    pawn: "p",
    caballo: "n",
    knight: "n",
    alfil: "b",
    bishop: "b",
    torre: "r",
    rook: "r",
    reina: "q",
    dama: "q",
    queen: "q",
    rey: "k",
    king: "k"
  };

  const pieceType = tokens.map((token) => pieceMap[token]).find(Boolean) || null;

  if (squares.length >= 2) {
    return { from: squares[0], to: squares[1], pieceType };
  }

  if (squares.length === 1 && pieceType) {
    return { from: null, to: squares[0], pieceType };
  }

  return null;
}

function resolveMoveFromCommand(command) {
  if (!command) return null;

  if (command.from && command.to) {
    return tryMove(command.from, command.to);
  }

  if (command.to && command.pieceType) {
    const candidates = state.game
      .moves({ verbose: true })
      .filter((move) => move.to === command.to && move.piece === command.pieceType);

    if (candidates.length === 1) {
      return tryMove(candidates[0].from, candidates[0].to);
    }
  }

  return null;
}

function useVoiceCommand(text) {
  refs.voiceInput.value = text;
  const parsed = parseVoiceCommand(text);
  const move = resolveMoveFromCommand(parsed);

  if (!move) {
    updateCoach(
      `No pude resolver "${text}". Intenta con "caballo g1 f3" o "peon e2 e4".`,
      ["voz", "reintentar"]
    );
    renderAll();
    return;
  }

  afterPlayerMove(move);
}

function setupSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    refs.voiceSupport.textContent =
      "Tu navegador no expone reconocimiento de voz. Puedes usar el cuadro de texto.";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "es-MX";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    state.listening = true;
    refs.voiceSupport.textContent = "Escuchando movimiento...";
  };

  recognition.onend = () => {
    state.listening = false;
    refs.voiceSupport.textContent =
      "Puedes ordenar movimientos por voz o escribirlos abajo si prefieres.";
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    useVoiceCommand(transcript);
  };

  recognition.onerror = () => {
    updateCoach("La escucha falló esta vez. Prueba otra vez o escríbelo abajo.", [
      "voz",
      "error"
    ]);
  };

  state.recognition = recognition;
}

function startListening() {
  if (!state.recognition || state.listening) return;
  state.recognition.start();
}

refs.newGame.addEventListener("click", () => {
  state.game = new Chess();
  state.selectedSquare = null;
  updateCoach("Partida reiniciada. Vamos a cuidar la estructura desde la apertura.", [
    "reinicio",
    "coach"
  ]);
  renderAll();
  maybeTriggerAIOpeningMove();
});

refs.toggleSide.addEventListener("click", () => {
  state.playerColor = state.playerColor === "w" ? "b" : "w";
  refs.toggleSide.textContent =
    state.playerColor === "w" ? "Jugar con negras" : "Jugar con blancas";
  state.selectedSquare = null;
  renderAll();
  maybeTriggerAIOpeningMove();
});

refs.hintButton.addEventListener("click", () => {
  if (state.game.turn() !== state.playerColor) {
    updateCoach("Espera tu turno para calcular tu mejor recurso defensivo.", [
      "turno rival"
    ]);
    return;
  }

  const move = findBestDefensiveMove();
  if (!move) {
    updateCoach("No hay jugadas legales disponibles.", ["fin"]);
    return;
  }

  updateCoach(
    `Mi consejo defensivo es ${move.san}. Busca seguridad del rey, piezas defendidas y casillas estables.`,
    ["coach", move.from, move.to]
  );
});

refs.aiMoveButton.addEventListener("click", () => {
  const move = makeAIMove();
  if (!move) return;
  const feedback = buildThreatSummary();
  updateCoach(`Forcé al rival a mover: ${move.san}. ${feedback.summary}`, feedback.tags);
  renderAll();
});

refs.undoButton.addEventListener("click", () => {
  state.game.undo();
  state.game.undo();
  state.selectedSquare = null;
  updateCoach("Deshice la última secuencia para volver a calcular mejor.", ["undo"]);
  renderAll();
});

refs.listenVoice.addEventListener("click", startListening);
refs.listenSmall.addEventListener("click", startListening);
refs.voiceSend.addEventListener("click", () => useVoiceCommand(refs.voiceInput.value));
refs.voiceInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    useVoiceCommand(refs.voiceInput.value);
  }
});

setupSpeechRecognition();
renderAll();
updateCoach(
  "Abre desarrollando, protege el centro y revisa siempre qué pieza tuya queda menos defendida.",
  ["apertura", "defensa", "vision"]
);
