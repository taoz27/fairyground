import Module from "ffish-es6";

let ffish = null;
const wasmUrl = new URL("../ffish.wasm?v=20261230-mix", self.location.href)
  .href;

const readyPromise = new Module({
  locateFile: (file) => (file.endsWith(".wasm") ? wasmUrl : "../" + file),
}).then((loaded) => {
  ffish = loaded;
  self.postMessage({ type: "ready" });
  return loaded;
});

self.onmessage = async (ev) => {
  const data = ev.data || {};
  if (data.type === "search") {
    await readyPromise;
    const bestmove = ffish.searchBestMove(
      data.variant,
      data.fen || "",
      data.moves || "",
      data.movetime || 1000,
    );
    self.postMessage({ type: "result", id: data.id, bestmove });
  }
};
