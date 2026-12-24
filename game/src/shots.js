// Deterministic staging for screenshots: ?shot=cover|map|vehicle|dusk
// Each scene places the real game state; rendering stays the game's own.
export function applyShotStaging(state, shot) {
  if (!shot) return false;
  state.mode = "play";
  state.staged = true;
  state.time = 12.5;
  state.elapsed = 214;
  state.toast = "";
  state.dialog = null;
  if (shot === "cover") {
    // Riding east out of Saltmere Village toward the bridge and windmill.
    state.questStage = 2;
    state.carrying = true;
    state.coins = 70;
    state.shells = 4;
    state.sunT = state.sunTarget = 0.42;
    state.player.x = 1128; state.player.y = 1246;
    state.cart.x = 1128; state.cart.y = 1246;
    state.cart.angle = -0.08; state.cart.speed = 330;
    state.player.mounted = true;
    state.player.face = -0.08;
    state.cam.x = 1086; state.cam.y = 1206; state.cam.zoom = 0.88;
    state.player.speed = 330;
    state.discovered = new Set(["village", "dock", "market", "stable"]);
  } else if (shot === "map") {
    state.questStage = 2;
    state.carrying = true;
    state.coins = 70;
    state.shells = 4;
    state.sunT = state.sunTarget = 0.42;
    state.player.x = 1240; state.player.y = 1248;
    state.cart.x = 1240; state.cart.y = 1248;
    state.cart.angle = 0; state.player.mounted = true; state.player.face = 0;
    state.cam.x = 1240; state.cam.y = 1248; state.cam.zoom = 0.92;
    state.showMap = true;
    state.discovered = new Set(["village", "dock", "market", "stable"]);
  } else if (shot === "vehicle") {
    // Galloping over the river bridge toward Amber Fields and the ruins.
    state.questStage = 3;
    state.carrying = true;
    state.coins = 110;
    state.shells = 7;
    state.sunT = state.sunTarget = 0.62;
    state.player.x = 1296; state.player.y = 1258;
    state.cart.x = 1296; state.cart.y = 1258;
    state.cart.angle = -0.2; state.cart.speed = 398; state.cart.onRoad = true;
    state.player.mounted = true;
    state.player.face = -0.2;
    state.cam.x = 1384; state.cam.y = 1208; state.cam.zoom = 0.96;
    state.player.speed = 398;
    state.discovered = new Set(["village", "dock", "market", "stable", "windmill", "farm"]);
    for (let i = 0; i < 16; i++)
      state.particles.push({
        x: 1330 - i * 13, y: 1268 + (i % 4) * 7, vx: -40, vy: -18,
        life: 0.75, max: 0.8, size: 6 + (i % 5), color: "rgba(216,190,145,0.6)",
      });
  } else if (shot === "dusk") {
    // Final delivery at the lighthouse as the lamp wakes.
    state.questStage = 5;
    state.carrying = false;
    state.finished = true;
    state.finishTime = 486;
    state.elapsed = 486;
    state.distance = 23800;
    state.coins = 240;
    state.shells = 9;
    state.sunT = state.sunTarget = 0.94;
    state.player.x = 585; state.player.y = 408;
    state.cart.x = 660; state.cart.y = 452;
    state.cart.angle = -2.5; state.cart.speed = 0;
    state.player.mounted = false;
    state.player.face = -2.35;
    state.cam.x = 545; state.cam.y = 462; state.cam.zoom = 1.02;
    state.discovered = new Set(["village", "dock", "market", "stable", "windmill", "farm", "ruins", "lighthouse", "waterfall"]);
    state.dialog = {
      name: "Keeper Wren",
      text: "The lens! Tonight Saltmere shines from dock to tower. The valley thanks you, courier of the crossing.",
      until: state.time + 60,
    };
  } else {
    return false;
  }
  return true;
}
