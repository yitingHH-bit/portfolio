// Small Shrine: the "Mechanic" diagram becomes the real puzzle, with the same rules as the game
// (TempleTrialController.cs): level = clamp(base + sum of awake steles' pulls, 0, 2). The eight trial cages never
// open: the steles must be touched in one order (the order the verses of the book, Song of the Dead, tell it); a wrong stele, or more than
// two awake, makes the floor shiver and everything returns to the start. The full order leaves the cages at the
// carved heights and the reward cage - the only cage that ever opens - comes down.
// Hover a stele to see the four cages it pulls. "Replay the order" plays the 7 touches and lights the step table.
(() => {
	if (new URLSearchParams(location.search).has("slides")) return;
	const sec = document.getElementById("shrine-rules");
	const svg = sec?.querySelector("svg.diagram");
	const pnl = svg?.closest(".pnl");
	if (!svg || !pnl) return;
	const rounds = [...sec.querySelectorAll("ol.rounds li:not(.keys)")];

	const N = ["Stone", "Child", "Serpent", "Sword"], L = "ABCDEFGH";
	const BASE = [0, 2, 1, 1, 2, 0, 1, 1], TARGET = [1, 2, 0, 1, 1, 0, 2, 1];
	const PULL = [[1, 1, 0, 0], [0, -1, -1, 0], [0, 0, 1, -1], [-1, 0, 0, 1], [-1, -1, 0, 0], [0, 1, 1, 0], [0, 0, -1, 1], [1, 0, 0, -1]];
	const SEQ = [1, 0, 2, 1, 3, 2, 0];   // Child, Stone, Serpent, Child, Sword, Serpent, Stone
	const X = c => 130 + c * 134, TOP = l => 346 - l * 100, SX = s => 255 + s * 240;

	let sw, won, prog = 0, failing = false, failT = null, hov = -1, timer = null, touched = false;
	const lv = c => Math.max(0, Math.min(2, BASE[c] + sw.reduce((a, on, s) => a + (on ? PULL[c][s] : 0), 0)));

	// ---- build
	let h = `<g class="sp-floorg"><line x1="60" y1="420" x2="1160" y2="420" class="sp-floor"/></g>
<text x="20" y="414" class="dg-lv">0</text><line x1="60" y1="320" x2="1160" y2="320" stroke="rgba(233,228,216,0.12)" stroke-dasharray="4 6"/>
<text x="20" y="314" class="dg-lv">1</text><line x1="60" y1="220" x2="1160" y2="220" stroke="rgba(233,228,216,0.12)" stroke-dasharray="4 6"/>
<text x="20" y="214" class="dg-lv">2</text><text x="64" y="444" class="dg-note">level 0 = lowest · the eight trial cages never open</text><g class="sp-links"></g>`;
	for (let c = 0; c < 8; c++) {
		const x = X(c);
		h += `<rect class="sp-ghost" id="spg${c}" x="${x - 28}" y="${TOP(TARGET[c]) - 4}" width="56" height="82" rx="12"/>
<g class="sp-cage" id="spc${c}" aria-label="Cage ${L[c]}">
<line x1="${x}" y1="-600" x2="${x}" y2="0" class="sp-chain"/>
<rect class="sp-hit" x="${x - 40}" y="-40" width="80" height="120"/>
<rect class="sp-body" x="${x - 24}" y="0" width="48" height="74" rx="10"/>
<line x1="${x - 12}" y1="4" x2="${x - 12}" y2="70" class="sp-bar"/><line x1="${x}" y1="4" x2="${x}" y2="70" class="sp-bar"/><line x1="${x + 12}" y1="4" x2="${x + 12}" y2="70" class="sp-bar"/>
<rect class="sp-door" x="${x - 24}" y="0" width="24" height="74" rx="6" style="transform-origin:${x - 24}px 37px"/>
<text x="${x}" y="-10" class="dg-name">${L[c]}</text>
<text x="${x + 44}" y="44" class="sp-arrow" id="spa${c}"></text></g>`;
	}
	// the reward cage: hidden above the hall until the trial is solved, then it drops to the floor between D and E
	const RX = 599, sparks = [...Array(12)].map((_, i) => `<circle class="sp-spark" cx="${RX - 40 + (i * 37) % 80}" cy="${360 + (i * 13) % 40}" r="${2 + i % 3}" style="animation-delay:${1 + i * .13}s"/>`).join("");
	const dust = [-1, 1].flatMap(d => [0, 1, 2].map(k => `<ellipse class="sp-dust" cx="${RX + d * 30}" cy="418" rx="${10 - k * 2}" ry="${5 - k}" style="--dx:${d * (40 + k * 26)}px;animation-delay:${.78 + k * .05}s"/>`)).join("");
	const rays = [...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return `<line x1="${RX + Math.cos(a) * 58}" y1="${374 + Math.sin(a) * 58}" x2="${RX + Math.cos(a) * 128}" y2="${374 + Math.sin(a) * 128}"/>`; }).join("");
	h += `<defs><radialGradient id="spRewGlow"><stop offset="0" stop-color="#ffe08a" stop-opacity=".75"/><stop offset=".45" stop-color="#e9b44c" stop-opacity=".25"/><stop offset="1" stop-color="#e9b44c" stop-opacity="0"/></radialGradient></defs>
<g class="sp-reward" aria-hidden="true"><circle class="sp-rglow" cx="${RX}" cy="374" r="150" fill="url(#spRewGlow)"/><g class="sp-rays" style="transform-origin:${RX}px 374px">${rays}</g>${dust}
<g class="sp-rfall"><line x1="${RX}" y1="-700" x2="${RX}" y2="326" class="sp-rchain"/>
<rect class="sp-rbody" x="${RX - 34}" y="326" width="68" height="94" rx="12"/>
<path class="sp-relic" d="M${RX} 350 L${RX + 14} 373 L${RX} 396 L${RX - 14} 373 Z"/>
<line x1="${RX - 17}" y1="330" x2="${RX - 17}" y2="416" class="sp-rbar"/><line x1="${RX + 17}" y1="330" x2="${RX + 17}" y2="416" class="sp-rbar"/>
<rect class="sp-rdoor" x="${RX - 34}" y="326" width="34" height="94" rx="8" style="transform-origin:${RX - 34}px 373px"/>
<text x="${RX}" y="314" class="sp-rname">REWARD</text></g>${sparks}</g>`;
	N.forEach((n, s) => {
		h += `<g class="sp-stele" id="sps${s}" tabindex="0" role="button" aria-label="${n} stele"><rect x="${SX(s) - 52}" y="482" width="104" height="44" rx="6"/><text x="${SX(s)}" y="511">${n}</text></g>`;
	});
	h += `<text x="1160" y="552" class="dg-note sp-msg" text-anchor="end"></text>`;
	svg.innerHTML = svg.querySelector("defs").outerHTML + h;
	svg.setAttribute("aria-label", "Playable cage trial: touch the steles in the right order to bring the cages to the carved heights.");
	pnl.classList.add("sp-live");

	const bar = document.createElement("div");
	bar.className = "sp-bar-ctl";
	bar.innerHTML = '<button type="button" data-a="ghost">Show wall carving</button><button type="button" data-a="play">▶ Replay the order</button><button type="button" data-a="reset">Reset</button>';
	pnl.appendChild(bar);
	const msgEl = svg.querySelector(".sp-msg"), links = svg.querySelector(".sp-links"), floorG = svg.querySelector(".sp-floorg");
	const say = t => { msgEl.textContent = t; };

	// ---- draw
	const draw = () => {
		for (let c = 0; c < 8; c++) {
			const g = svg.querySelector("#spc" + c);
			const k = hov >= 0 ? PULL[c][hov] : 0;
			g.style.transform = `translateY(${TOP(lv(c))}px)`;
			g.classList.toggle("dim", hov >= 0 && !k);
			const a = svg.querySelector("#spa" + c);
			a.textContent = k > 0 ? "↑" : k < 0 ? "↓" : "";
			a.setAttribute("class", "sp-arrow " + (k > 0 ? "up" : "down"));
		}
		N.forEach((_, s) => svg.querySelector("#sps" + s).classList.toggle("on", sw[s]));
		svg.querySelectorAll(".sp-stele").forEach((e, s) => e.classList.toggle("hov", s === hov));
		links.innerHTML = hov < 0 ? "" : PULL.map((p, c) => p[hov] ? `<path d="M${SX(hov)} 482 C ${SX(hov)} 450, ${X(c)} ${TOP(lv(c)) + 110}, ${X(c)} ${TOP(lv(c)) + 78}" class="${p[hov] > 0 ? "up" : "down"}"/>` : "").join("");
		const awake = sw.filter(Boolean).length;
		floorG.classList.toggle("shiver", awake > 2 || failing);
		pnl.classList.toggle("sp-won", won);
	};

	// the order is checked on every touch: a wrong stele (or more than two awake) is shown, the floor shivers,
	// then everything returns to the very first state (only Stone awake, start heights), not to the step before
	const toggle = s => {
		if (won || failing) return;
		const right = SEQ[prog] === s;
		sw[s] = !sw[s];
		const awake = sw.filter(Boolean).length;
		if (!right || awake > 2) {
			failing = true;
			say(awake > 2 ? "Too many marks awaken: the floor shivers beneath you." : `${N[s]} is the wrong mark: the floor shivers beneath you.`);
			draw();
			failT = setTimeout(() => {
				sw = [true, false, false, false]; prog = 0; failing = false;
				say("Everything returns to how it began: only Stone awake, every cage at its first height. Start again.");
				markRound(-1); draw();
			}, 1300);
			return;
		}
		prog++;
		say(`${N[s]} ${sw[s] ? "awakens" : "falls silent"}. (${prog} / ${SEQ.length})`);
		check(); draw();
	};
	let rewT = [];
	const check = () => {
		if (!won && prog === SEQ.length && TARGET.every((t, c) => lv(c) === t)) {
			won = true; say("Eight voices fall silent. Something descends from above.");
			// the eight cages finish moving first, then the reward cage drops, lands with a thud, and opens
			rewT.push(setTimeout(() => pnl.classList.add("sp-rew"), 900));
			rewT.push(setTimeout(() => { floorG.classList.remove("thud"); void floorG.getBBox(); floorG.classList.add("thud"); }, 900 + 780));
			rewT.push(setTimeout(() => say("The reward cage comes down, and its door opens: the only cage that ever opens."), 900 + 1500));
			rounds[rounds.length - 1]?.classList.add("sp-gift");
		}
	};
	const markRound = i => rounds.forEach((r, k) => { r.classList.toggle("sp-now", k === i); r.classList.toggle("sp-done", i >= 0 && k < i); });
	const reset = () => { rewT.forEach(clearTimeout); rewT = []; pnl.classList.remove("sp-rew"); floorG.classList.remove("thud"); rounds.forEach(r => r.classList.remove("sp-gift")); clearTimeout(failT); failing = false; sw = [true, false, false, false]; prog = 0; won = false; hov = -1; markRound(-1); draw(); };
	const stop = () => { clearTimeout(timer); timer = null; bar.querySelector('[data-a="play"]').textContent = "▶ Replay the order"; };

	// one step as timed actions: show the stele's links, touch it, wait for the cages to land
	const roundSteps = (i, q) => {
		const s = SEQ[i];
		q.push([() => { hov = s; draw(); }, 480]);
		q.push([() => { toggle(s); }, 900]);
		q.push([() => { hov = -1; draw(); }, 120]);
	};
	const run = (q, done) => {
		const step = () => { if (!q.length) { timer = null; done?.(); return; } const [fn, ms] = q.shift(); fn(); timer = setTimeout(step, ms); };
		timer = setTimeout(step, 300);
	};
	const play = () => {
		stop(); reset();
		const q = [];
		SEQ.forEach((_, i) => {
			q.push([() => { markRound(i); hov = -1; draw(); say(`Touch ${i + 1} of ${SEQ.length}`); }, 350]);
			roundSteps(i, q);
		});
		bar.querySelector('[data-a="play"]').textContent = "■ Stop";
		run(q, () => { bar.querySelector('[data-a="play"]').textContent = "▶ Replay the order"; });
	};

	// ---- input
	const act = fn => e => { if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); touched = true; stop(); markRound(-1); fn(); };
	N.forEach((_, s) => {
		const g = svg.querySelector("#sps" + s);
		g.addEventListener("click", act(() => toggle(s)));
		g.addEventListener("keydown", act(() => toggle(s)));
		g.addEventListener("mouseenter", () => { if (!timer) { hov = s; draw(); } });
		g.addEventListener("mouseleave", () => { if (!timer) { hov = -1; draw(); } });
		g.addEventListener("focus", () => { if (!timer) { hov = s; draw(); } });
		g.addEventListener("blur", () => { if (!timer) { hov = -1; draw(); } });
	});
	for (let c = 0; c < 8; c++) svg.querySelector("#spc" + c).addEventListener("click", () => say(`Cage ${L[c]} stays shut. Only the reward cage will ever open.`));
	bar.addEventListener("click", e => {
		const a = e.target.closest("button")?.dataset.a; if (!a) return;
		touched = true;
		if (a === "ghost") { pnl.classList.toggle("sp-ghosts"); e.target.textContent = pnl.classList.contains("sp-ghosts") ? "Hide wall carving" : "Show wall carving"; }
		if (a === "play") { if (timer) stop(); else play(); }
		if (a === "reset") { stop(); reset(); say("Reset. Only Stone is awake, as at the start."); }
	});

	// click a step in the order table: jump straight to it (earlier touches applied at once), then play just that step
	const jump = i => {
		stop(); touched = true; reset();
		for (let r = 0; r < i; r++) { sw[SEQ[r]] = !sw[SEQ[r]]; prog++; }
		check(); markRound(i); hov = -1; draw(); say(`Touch ${i + 1} of ${SEQ.length}`);
		const q = [];
		roundSteps(i, q);
		run(q);
	};
	rounds.forEach((r, i) => {
		r.classList.add("sp-pick"); r.tabIndex = 0; r.setAttribute("role", "button"); r.setAttribute("aria-label", `Show touch ${i + 1}`);
		r.addEventListener("click", () => jump(i));
		r.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jump(i); } });
	});

	reset();
	say("Hover a stele to see its four cages. Touch the steles in the right order; a wrong one resets everything.");
	// the solution replays by itself the first time the puzzle comes on screen (good for screen recording)
	new IntersectionObserver((es, io) => {
		if (es[0].isIntersecting && !touched && !matchMedia("(prefers-reduced-motion: reduce)").matches) { io.disconnect(); setTimeout(() => { if (!touched) play(); }, 900); }
	}, { threshold: 0.5 }).observe(pnl);
})();
