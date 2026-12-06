// Gravity Room board: the player-flow panel plays the level's own rules.
// A lantern light picks out one step at a time (every hint is light), a chain links the step to the
// design goal it serves, and at "The house turns" the room flips: floor to ceiling, gravity arrows
// reverse, the cards drop "up". Text never rotates, so it is always readable.
(() => {
	if (new URLSearchParams(location.search).has("slides")) return;
	const board = document.querySelector(".board.gravity");
	if (!board) return;
	const flowPnl = board.querySelector(".flow")?.closest(".pnl");
	const nodes = [...board.querySelectorAll(".flow .node")];
	const goals = [...board.querySelectorAll("ul.ticks li")];
	if (!flowPnl || nodes.length !== 4 || goals.length < 3) return;
	const MAP = [0, 0, 1, 2];
	const NS = "http://www.w3.org/2000/svg";
	const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

	board.classList.add("gr-live");
	const room = document.createElementNS(NS, "svg");
	room.setAttribute("class", "gr-room");
	room.setAttribute("aria-hidden", "true");
	const dark = document.createElement("div");
	dark.className = "gr-dark";
	dark.setAttribute("aria-hidden", "true");
	flowPnl.prepend(room);
	flowPnl.appendChild(dark);

	const chain = document.createElementNS(NS, "svg");
	chain.setAttribute("class", "gr-chain");
	chain.setAttribute("aria-hidden", "true");
	chain.innerHTML = '<defs><mask id="grMask" maskUnits="userSpaceOnUse"><path class="gr-reveal" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"/></mask></defs>' +
		'<g mask="url(#grMask)"><path class="gr-link-a" fill="none"/><path class="gr-link-b" fill="none"/></g><circle class="gr-hook" r="5"/>';
	board.appendChild(chain);
	const reveal = chain.querySelector(".gr-reveal"), la = chain.querySelector(".gr-link-a"), lb = chain.querySelector(".gr-link-b"), hook = chain.querySelector(".gr-hook");

	// board-local coordinates, valid under CSS zoom / fit scaling
	const local = (el, ref) => {
		const r = el.getBoundingClientRect(), b = ref.getBoundingClientRect(), k = ref.offsetWidth / b.width || 1;
		return { l: (r.left - b.left) * k, t: (r.top - b.top) * k, w: r.width * k, h: r.height * k };
	};

	const drawRoom = () => {
		const w = flowPnl.offsetWidth, h = flowPnl.offsetHeight;
		room.setAttribute("viewBox", `0 0 ${w} ${h}`);
		let s = `<line x1="14" y1="${h - 7}" x2="${w - 14}" y2="${h - 7}" class="gr-floor"/>`;
		for (let x = 230; x < w - 30; x += 46) s += `<path d="M${x - 6} 24 l6 7 l6 -7" class="gr-arrow"/>`;
		room.innerHTML = s;
	};

	let cur = -1;
	const drawChain = () => {
		if (cur < 0) return;
		const n = local(nodes[cur], board), g = local(goals[MAP[cur]], board), fp = local(flowPnl, board);
		const x0 = n.l + n.w / 2, y0 = n.t + n.h, sag = fp.t + fp.h - 7;
		const gx = fp.l + fp.w + 7, gy = g.t + 13, ex = g.l + 4, r = 10;
		const d = `M${x0} ${y0} V${sag - r} Q${x0} ${sag} ${x0 + r} ${sag} H${gx - r} Q${gx} ${sag} ${gx} ${sag - r} V${gy + r} Q${gx} ${gy} ${gx + r} ${gy} H${ex}`;
		chain.setAttribute("viewBox", `0 0 ${board.offsetWidth} ${board.offsetHeight}`);
		[reveal, la, lb].forEach(p => p.setAttribute("d", d));
		hook.setAttribute("cx", ex); hook.setAttribute("cy", gy);
		const L = reveal.getTotalLength();
		reveal.style.transition = "none";
		reveal.style.strokeDasharray = L;
		reveal.style.strokeDashoffset = calm ? 0 : L;
		reveal.getBoundingClientRect();
		reveal.style.transition = "stroke-dashoffset 1.1s cubic-bezier(.3,.7,.2,1)";
		reveal.style.strokeDashoffset = 0;
	};

	const lightAt = (x, y, rx, ry) => {
		dark.style.setProperty("--lx", x + "px");
		dark.style.setProperty("--ly", y + "px");
		dark.style.setProperty("--rx", rx + "px");
		dark.style.setProperty("--ry", ry + "px");
	};
	const lightNode = i => {
		const n = local(nodes[i], flowPnl);
		lightAt(n.l + n.w / 2, n.t + n.h / 2, n.w * 0.95, n.h * 0.95);
	};

	const go = i => {
		const flipNow = i === 1, was = flowPnl.classList.contains("gr-flip");
		cur = i;
		nodes.forEach((n, k) => n.classList.toggle("gr-on", k === i));
		goals.forEach((g, k) => g.classList.toggle("gr-on", k === MAP[i]));
		if (flipNow !== was) {
			flowPnl.classList.toggle("gr-flip", flipNow);
			if (!calm) {
				flowPnl.classList.remove("gr-fall");
				void flowPnl.offsetWidth;
				flowPnl.classList.add("gr-fall");
			}
		}
		lightNode(i);
		drawChain();
	};

	// autoplay while the board is on screen and the mouse is not on the flow panel
	let timer = null, hovering = false, visible = false;
	const tick = () => { if (Date.now() > held) go((cur + 1) % 4); };
	const sync = () => {
		const run = visible && !hovering && !calm;
		if (run && !timer) { if (cur < 0) go(0); timer = setInterval(tick, 3400); }
		if (!run && timer) { clearInterval(timer); timer = null; }
	};
	new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && cur < 0) go(0); sync(); }, { threshold: 0.35 }).observe(flowPnl);

	// a chosen step stays lit for a while before autoplay moves on
	let held = 0;
	const pick = i => { go(i); held = Date.now() + 9000; };
	nodes.forEach((n, i) => {
		n.tabIndex = 0;
		n.setAttribute("role", "button");
		n.setAttribute("aria-label", n.querySelector("b").textContent);
		n.addEventListener("click", () => pick(i));
		n.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(i); } });
	});
	flowPnl.addEventListener("mouseenter", () => { hovering = true; sync(); });
	flowPnl.addEventListener("mouseleave", () => { hovering = false; if (cur >= 0) lightNode(cur); sync(); });
	flowPnl.addEventListener("mousemove", e => {
		const b = flowPnl.getBoundingClientRect(), k = flowPnl.offsetWidth / b.width || 1;
		lightAt((e.clientX - b.left) * k, (e.clientY - b.top) * k, 190, 150);
	});

	const relayout = () => { drawRoom(); if (cur >= 0) { lightNode(cur); drawChain(); } };
	new ResizeObserver(relayout).observe(board);
	relayout();
})();
