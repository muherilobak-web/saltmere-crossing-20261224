// The five-delivery quest chain across the valley, village to lighthouse.
import { QUESTS, landmarkById } from "./world-data.js";
import { questBell, coinChime, finishFanfare } from "./audio.js";

export function currentQuest(state) {
  return state.questStage < QUESTS.length ? QUESTS[state.questStage] : null;
}
export function objectivePoint(state) {
  const q = currentQuest(state);
  return q ? { x: q.npcX, y: q.npcY, name: landmarkById(q.from).name } : null;
}
export function nearQuestNpc(state) {
  const q = currentQuest(state);
  if (!q) return false;
  return Math.hypot(state.player.x - q.npcX, state.player.y - q.npcY) < 92;
}

// Talk to the quest giver: collect or deliver, earn coins, advance the day.
export function talkToQuestNpc(state) {
  const q = currentQuest(state);
  if (!q || !nearQuestNpc(state)) return false;
  state.dialog = { name: q.npc, text: q.say, until: state.time + 7 };
  state.coins += q.reward;
  if (q.reward > 0) coinChime();
  state.questStage++;
  state.carrying = state.questStage > 0 && state.questStage < QUESTS.length;
  state.sunTarget = 0.18 + (state.questStage / QUESTS.length) * 0.78;
  state.discovered.add(q.from);
  if (state.questStage >= QUESTS.length) {
    state.finished = true;
    state.finishTime = state.elapsed;
    state.dialog = { name: q.npc, text: q.say, until: state.time + 10 };
    finishFanfare();
  } else {
    questBell();
  }
  const next = currentQuest(state);
  state.toast = next
    ? (q.reward ? `+${q.reward} coins · ` : "") + `New task: ${next.objective}`
    : "Delivery chain complete — Saltmere shines tonight!";
  state.toastUntil = state.time + 5;
  return true;
}

export function checkSaltStars(state, stars) {
  for (const s of stars) {
    if (s.taken) continue;
    if (Math.hypot(state.player.x - s.x, state.player.y - s.y) < 42) {
      s.taken = true;
      state.shells++;
      state.coins += 5;
      coinChime();
      state.toast = `Salt star found! ${state.shells}/12 · +5 coins`;
      state.toastUntil = state.time + 3.5;
      for (let i = 0; i < 14; i++)
        state.particles.push({
          x: s.x, y: s.y, vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90,
          life: 0.8, max: 0.8, size: 4, color: "rgba(255,223,107,0.95)",
        });
    }
  }
}
