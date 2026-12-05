// Second Skin clickable UI tour. Hotspot boxes are % of the 16:9 screenshot.
(() => {
	const NAV = [
		{ x: 79.4, y: 1.9, w: 3.8, h: 3.0, go: "desk", tag: "DESK", below: true },
		{ x: 83.8, y: 1.9, w: 4.4, h: 3.0, go: "briefing", tag: "COMBAT", below: true },
	];
	const STEPS = [
		{
			id: "intro", tab: "0 · Arrival", img: "intro", title: "Nadir-9 is being abandoned",
			doing: "Read a short slideshow: the colony was never destroyed, people just kept leaving. Richer worlds dumped living cargo, relics and unstable products here.",
			why: "The setting is the rule. “Trade without custody”, meaning sell it on and never ask who is responsible, is how the world fell apart, and it is exactly what the player is about to do for a living.",
			spots: [{ x: 35, y: 92.6, w: 25, h: 3.6, go: "desk", tag: "CLICK TO CONTINUE" }],
		},
		{
			id: "desk", tab: "1 · Desk", img: "desk", title: "The shop desk",
			doing: "Left: your listings and incoming buyers. Centre: a live remote session, here with the shop AI PAL-900. Right: live operations, living cargo and the task queue. You answer through the Response Deck.",
			why: "No avatar walking around a shop. The whole game is a workstation, because the real fantasy of online resale is reading people through a screen. Every answer is a line of dialogue, not a system button.",
			spots: [
				{ x: 0.6, y: 15.8, w: 17.6, h: 5.2, go: "market", tag: "YOUR LISTINGS" },
				{ x: 0.6, y: 40.4, w: 17.6, h: 4.9, go: "messages", tag: "INCOMING BUYER" },
				{ x: 75.2, y: 14.8, w: 24.4, h: 14.5, go: "warehouse", tag: "LIVING CARGO" },
			],
		},
		{
			id: "messages", tab: "2 · Buyers", img: "messages", title: "Every buyer is a person",
			doing: "Open a thread. Buyers, suppliers and contacts each have a portrait, an account history and an agenda. Price is argued in dialogue: accept, counter, explain the condition, ask what they need it for.",
			why: "This is the Tori.fi moment. When I sold my own things, the strange part was never the price but the person on the other side. Negotiation is the story channel: what you learn about a buyer changes what you can sell them.",
			spots: [{ x: 0.4, y: 7.5, w: 5.2, h: 76, go: "desk", tag: "THREADS" }],
		},
		{
			id: "market", tab: "3 · Market", img: "market", title: "Market pulse",
			doing: "Watch demand move by category (Ritual Textiles +120%) and see what is selling. Featured listings show what is on your shelves right now.",
			why: "Demand is driven by world events and story, so a cheap item you held onto can suddenly become valuable. Holding is a strategy with a storage cost, not a waiting room.",
			spots: [
				{ x: 0.5, y: 40, w: 24.3, h: 29, go: "scanner", tag: "INSPECT AN ITEM" },
				{ x: 28.5, y: 87, w: 18, h: 9.5, go: "warehouse", tag: "LIVING STOCK" },
			],
		},
		{
			id: "scanner", tab: "4 · Scanner", img: "scanner", title: "Appraise before you sell",
			doing: "Scan an item: basic scan, species, forensic, anomaly, history. Each finding unlocks a claim you could put in the listing.",
			why: "The item never changes. Only your knowledge of it does. Findings raise value, but some of what you find is a stranger's private life. Knowing something is not the same as having the right to sell it.",
			spots: [{ x: 0.6, y: 21.9, w: 26, h: 3.4, go: "warehouse", tag: "MAWFLOWER-7" }],
		},
		{
			id: "warehouse", tab: "5 · Warehouse", img: "warehouse", title: "The warehouse is capital",
			doing: "Eight zones (receiving, cold storage, living bay, secure cage, anomaly isolation…) each with capacity, integrity, security and containment. Living stock gets hungry, stressed and can escape.",
			why: "Storage is money, evidence, risk and memory at once. Mawflower-7 costs you every day to feed, but on the night of a break-in it can hold an intruder. An item that loses money can still save the shop.",
			spots: [{ x: 90.3, y: 26, w: 9.4, h: 3.4, go: "briefing", tag: "ALERT" }],
		},
		{
			id: "briefing", tab: "6 · Incident", img: "briefing", title: "Someone came for the cargo",
			doing: "A security-feed briefing from PAL-900: motion inside a sealed bay. Step through the feed or skip it.",
			why: "Conflict comes from trade. A seller who regrets the sale, a buyer you exposed, a thief who found your address. Cheap shipping raised your Address Exposure, and this is the bill.",
			spots: [{ x: 20, y: 78.8, w: 53.5, h: 2.8, go: "combat", tag: "CONTINUE" }],
		},
		{
			id: "combat", tab: "7 · Conflict", img: "combat", title: "Talk, or deploy what you own",
			doing: "There is no player fighter. You either talk (regular, bargain, a personal secret, offer an item) or deploy a creature you actually own from the warehouse. The target has Vitality, Resolve and an Objective.",
			why: "Combat stays inside the economy. You can only deploy what you stocked and kept alive, and injuries carry back into the warehouse. The Ash Widow is not a monster. She wants back the reliquary she sold in grief.",
			spots: [{ x: 20, y: 78.8, w: 53.5, h: 2.8, go: "desk", tag: "DEPLOY · back to desk" }],
		},
	];

	const root = document.getElementById("tour");
	if (!root) return;
	const tabs = root.querySelector(".tour-tabs");
	const screen = root.querySelector(".screen");
	const img = screen.querySelector("img");
	const note = root.querySelector(".tour-note");
	const prev = root.querySelector("[data-prev]");
	const next = root.querySelector("[data-next]");
	const zoom = root.querySelector("[data-zoom]");
	let index = 0;

	STEPS.forEach((s, i) => {
		const b = document.createElement("button");
		b.type = "button"; b.role = "tab"; b.textContent = s.tab;
		b.addEventListener("click", () => show(i));
		tabs.appendChild(b);
	});

	function spot(s) {
		const b = document.createElement("button");
		b.type = "button"; b.className = "hotspot" + (s.below ? " below" : "");
		Object.assign(b.style, { left: s.x + "%", top: s.y + "%", width: s.w + "%", height: s.h + "%" });
		b.setAttribute("aria-label", s.tag);
		b.innerHTML = `<span class="tag">${s.tag}</span>`;
		b.addEventListener("click", () => show(STEPS.findIndex(t => t.id === s.go)));
		return b;
	}

	function show(i) {
		if (i < 0 || i >= STEPS.length) return;
		index = i;
		const s = STEPS[i];
		img.src = `assets/secondskin/${s.img}.webp`;
		img.alt = `Second Skin in-game screen: ${s.title}`;
		zoom.dataset.full = img.src;
		screen.querySelectorAll(".hotspot").forEach(h => h.remove());
		const spots = s.id === "intro" ? s.spots : s.spots.concat(NAV.filter(n => n.go !== s.id));
		spots.forEach(p => screen.appendChild(spot(p)));
		tabs.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-selected", String(j === i)));
		note.querySelector(".step-no").textContent = `SCREEN ${i} / ${STEPS.length - 1}`;
		note.querySelector("h4").textContent = s.title;
		note.querySelector("[data-doing]").textContent = s.doing;
		note.querySelector("[data-why]").textContent = s.why;
		prev.disabled = i === 0;
		next.disabled = i === STEPS.length - 1;
		STEPS.slice(i + 1, i + 2).forEach(n => { const p = new Image(); p.src = `assets/secondskin/${n.img}.webp`; });
	}
	prev.addEventListener("click", () => show(index - 1));
	next.addEventListener("click", () => show(index + 1));
	root.addEventListener("keydown", e => {
		if (e.key === "ArrowRight") show(index + 1);
		if (e.key === "ArrowLeft") show(index - 1);
	});
	show(0);
})();
