import { EASE_IN_OUT, EASE_OUT } from "../../lib/animation";

const MOVE = `cubic-bezier(${EASE_IN_OUT.join(",")})`;
const ENTER = `cubic-bezier(${EASE_OUT.join(",")})`;
const ROOT = '[data-slot="agent-character"]';
const part = (name: string) => `${ROOT} [data-part="${name}"]`;
const state = (name: string, target: string) =>
  `${ROOT}[data-state="${name}"] [data-part="${target}"]`;

/** Motion only: transforms and opacity, off without `data-motion="on"`. */
export const CHARACTER_STYLES = `
@keyframes agent-breathe { 50% { transform: scale(1.018, 0.978); } }
@keyframes agent-blink { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(0.08); } }
@keyframes agent-pop { 0% { transform: translateY(4%) scale(0.95, 0.9); } 45% { transform: scale(0.98, 1.04); } 100% { transform: none; } }
@keyframes agent-sway { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
@keyframes agent-ponder { 0%, 100% { transform: translate(-4.5%, -5%); } 50% { transform: translate(4%, -5%); } }
@keyframes agent-talk { 30% { transform: scale(0.985, 1.03); } 70% { transform: scale(1.02, 0.98); } }
@keyframes agent-mouth { 0%, 100% { transform: scale(0.75, 0.35); } 50% { transform: scale(1); } }
@keyframes agent-wing-left { 50% { transform: rotate(7deg) scaleX(0.93); } }
@keyframes agent-wing-right { 50% { transform: rotate(-7deg) scaleX(0.93); } }
@keyframes agent-tail { 50% { transform: rotate(-6deg); } }
@keyframes agent-straw { 50% { transform: rotate(4deg); } }
@keyframes agent-float { 50% { transform: translateY(-2%); } }
${part("pop")}, ${part("squash")} { transform-origin: 50% 84%; }
${part("lid")} { transform-origin: var(--agent-eye-x) var(--agent-eye-y); }
${part("mouth")} { transform-origin: var(--agent-mouth-x) var(--agent-mouth-y); }
${part("wing-left")} { transform-origin: 37% 52%; }
${part("wing-right")} { transform-origin: 63% 52%; }
${part("tail")} { transform-origin: 66% 69%; }
${part("straw")} { transform-origin: 59% 25%; }
${part("look")} { transform: translate(var(--agent-gaze-x, 0%), var(--agent-gaze-y, 0%)); }
${part("asleep")}, ${part("mouth")} { opacity: 0; }
${state("thinking", "look")} { transform: translate(0%, -5%); }
${state("speaking", "mouth")}, ${state("sleeping", "asleep")} { opacity: 1; }
${state("sleeping", "awake")} { opacity: 0; }
${state("sleeping", "glow")} { opacity: 0.45; }
${state("sleeping", "look")} { transform: translate(0%, 2.5%); }
@media (prefers-reduced-motion: no-preference) {
${ROOT}[data-motion="on"] :is([data-part="awake"], [data-part="asleep"], [data-part="mouth"], [data-part="glow"]) { transition: opacity 0.2s ${ENTER}; }
${ROOT}[data-motion="on"] [data-part] { animation-delay: var(--agent-phase, 0s); will-change: transform; }
${ROOT}[data-motion="on"] [data-part="pop"][data-changed] { animation: agent-pop 0.4s ${ENTER}; }
${ROOT}[data-motion="on"] [data-part="squash"] { animation: agent-breathe 3.6s ${MOVE} var(--agent-phase, 0s) infinite; }
${ROOT}[data-motion="on"] [data-part="lid"] { animation: agent-blink 5.2s ${MOVE} var(--agent-phase, 0s) infinite; }
${ROOT}[data-motion="on"] [data-part="wing-left"] { animation: agent-wing-left 1.8s ${MOVE} infinite; }
${ROOT}[data-motion="on"] [data-part="wing-right"] { animation: agent-wing-right 1.8s ${MOVE} infinite; }
${ROOT}[data-motion="on"] [data-part="tail"] { animation: agent-tail 3.2s ${MOVE} infinite; }
${ROOT}[data-motion="on"] [data-part="straw"] { animation: agent-straw 3.2s ${MOVE} infinite; }
${ROOT}[data-motion="on"] [data-part="halo"] { animation: agent-float 2.8s ${MOVE} infinite; }
${ROOT}[data-motion="on"][data-state="thinking"] [data-part="squash"] { animation: agent-sway 2.8s ${MOVE} infinite; }
${ROOT}[data-motion="on"][data-state="thinking"] [data-part="look"] { animation: agent-ponder 2.8s ${MOVE} infinite; }
${ROOT}[data-motion="on"][data-state="speaking"] [data-part="squash"] { animation: agent-talk 0.62s ${MOVE} infinite; }
${ROOT}[data-motion="on"][data-state="speaking"] [data-part="mouth"] { animation: agent-mouth 0.44s ${MOVE} infinite; }
${ROOT}[data-motion="on"][data-state="sleeping"] :is([data-part="squash"], [data-part="wing-left"], [data-part="wing-right"]) { animation-duration: 5.5s; }
${ROOT}[data-motion="on"][data-paused] [data-part] { animation-play-state: paused; }
}
`;
