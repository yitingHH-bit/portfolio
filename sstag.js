// Second Skin, "Same garment, different knowledge": the table drives a shop price tag.
// Each row is one more thing the player knows about the same garment. The tag flips to the new listing,
// the price counts up, and a meter shows where the trade sits between ordinary commerce and trading in people.
(() => {
	if (new URLSearchParams(location.search).has("slides")) return;
	const table = document.querySelector("#loop table.value");
	if (!table) return;
	const rows = [...table.querySelectorAll("tbody tr")];
	if (rows.length !== 5) return;
	const data = rows.map(r => {
		const t = r.cells[0].textContent.trim(), m = t.match(/^(.*?)\s*\((.*)\)$/);
		const price = r.cells[1].textContent.trim();
		return { title: m ? m[1] : t, buyer: m ? m[2] : "ordinary buyer", price, n: parseInt(price, 10), plus: price.includes("+") };
	});
	const LINE = [0.08, 0.24, 0.4, 0.72, 0.94];   // ordinary commerce (left) ... trading in people (right)
	const PEOPLE = 3;                              // rows from here on sell a person, not a garment

	const box = document.createElement("div");
	box.className = "ss-tagbox";
	box.innerHTML = `<div class="ss-tagwrap" aria-hidden="true"><div class="ss-string"></div><div class="ss-tag"><span class="ss-hole"></span>
<span class="ss-shop">SOLD BY @SECOND_SKIN</span><span class="ss-item">Work garment · used</span><b class="ss-title"></b>
<span class="ss-price"><span class="ss-n"></span> CR</span><span class="ss-buyer"></span></div></div>
<div class="ss-meter" aria-hidden="true"><div class="ss-track"><span class="ss-mid"></span><span class="ss-dot"></span></div>
<div class="ss-ends"><span>Ordinary commerce</span><span>Trading in people</span></div></div>`;
	table.parentNode.insertBefore(box, table);
	box.appendChild(table);
	const tag = box.querySelector(".ss-tag"), nEl = box.querySelector(".ss-n"), tEl = box.querySelector(".ss-title"), bEl = box.querySelector(".ss-buyer"), dot = box.querySelector(".ss-dot");
	const meter = box.querySelector(".ss-meter");

	let cur = -1, raf = 0;
	const count = (from, to, plus) => {
		cancelAnimationFrame(raf);
		const t0 = performance.now(), d = 800;
		const f = now => {
			const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3);
			nEl.textContent = Math.round(from + (to - from) * e) + (k === 1 && plus ? "+" : "");
			if (k < 1) raf = requestAnimationFrame(f);
		};
		raf = requestAnimationFrame(f);
	};
	const go = i => {
		if (i === cur) return;
		const prev = cur < 0 ? data[i].n : data[cur].n;
		cur = i;
		rows.forEach((r, k) => { r.classList.toggle("ss-on", k === i); r.classList.toggle("ss-people", k >= PEOPLE); });
		tag.classList.remove("ss-flip"); void tag.offsetWidth; tag.classList.add("ss-flip");
		setTimeout(() => {
			tEl.textContent = data[i].title;
			bEl.textContent = "Buyer: " + data[i].buyer;
			tag.classList.toggle("ss-dark", i >= PEOPLE);
			count(prev, data[i].n, data[i].plus);
		}, 260);
		dot.style.left = LINE[i] * 100 + "%";
		meter.classList.toggle("ss-cross", i >= PEOPLE);
	};

	let timer = null, held = 0, visible = false;
	const sync = () => {
		if (visible && !timer) timer = setInterval(() => { if (Date.now() > held) go((cur + 1) % rows.length); }, 1800);
		if (!visible && timer) { clearInterval(timer); timer = null; }
	};
	rows.forEach((r, i) => {
		r.tabIndex = 0;
		r.setAttribute("role", "button");
		const pick = () => { go(i); held = Date.now() + 9000; };
		r.addEventListener("click", pick);
		r.addEventListener("mouseenter", pick);
		r.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
	});
	go(0);
	if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
		new IntersectionObserver(es => { visible = es[0].isIntersecting; sync(); }, { threshold: 0.4 }).observe(box);
})();
