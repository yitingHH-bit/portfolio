(() => {
	// mobile menu
	const burger = document.getElementById("burger");
	const links = document.getElementById("nav-links");
	if (burger && links) {
		burger.addEventListener("click", () => {
			const open = links.classList.toggle("open");
			burger.setAttribute("aria-expanded", String(open));
		});
		links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => links.classList.remove("open")));
	}

	// reveal on scroll
	const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const reveals = document.querySelectorAll("[data-reveal]");
	if (reduce || !("IntersectionObserver" in window)) {
		reveals.forEach(el => el.classList.add("in"));
	} else {
		const io = new IntersectionObserver(entries => {
			entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
		}, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
		reveals.forEach(el => io.observe(el));
	}

	// videos: load and play only while on screen, pause when scrolled away (keeps page weight low)
	const vids = document.querySelectorAll("video[data-auto]");
	if (!("IntersectionObserver" in window)) {
		vids.forEach(v => { v.autoplay = true; v.load(); });
	} else {
		const vio = new IntersectionObserver(entries => {
			entries.forEach(e => {
				const v = e.target;
				if (e.isIntersecting) { if (!reduce) v.play().catch(() => {}); }
				else if (!v.paused) v.pause();
			});
		}, { threshold: 0.25 });
		vids.forEach(v => vio.observe(v));
	}

	// lightbox for galleries and zoomable screenshots
	const box = document.getElementById("lightbox");
	if (box) {
		const img = box.querySelector("img");
		document.addEventListener("click", e => {
			const t = e.target.closest("[data-full]");
			if (!t) return;
			img.src = t.getAttribute("data-full");
			img.alt = (t.querySelector("img") || {}).alt || "";
			box.classList.add("open");
		});
		box.addEventListener("click", () => box.classList.remove("open"));
		document.addEventListener("keydown", e => { if (e.key === "Escape") box.classList.remove("open"); });
	}
})();

// Slide mode for PPT: open index.html?slides, then print to PDF (1920×1080 pages) or screenshot each slide.
(() => {
	if (!new URLSearchParams(location.search).has("slides")) return;
	document.body.classList.add("slides");
	document.querySelectorAll("[data-reveal]").forEach(el => el.classList.add("in"));
	document.querySelectorAll("img[loading=lazy]").forEach(img => img.loading = "eager");
	document.querySelectorAll("video").forEach(v => v.removeAttribute("controls"));   // clean frames for PPT/PDF
	// on screen: fit each slide to the window width; when printing: exact 1920×1080
	const fit = () => document.body.style.setProperty("--slide-zoom", Math.min(1.2, (innerWidth - 20) / 1600));
	// ?slides&only=N shows just slide N (1-based) at exactly 1920×1080, for PPT screenshots
	const only = parseInt(new URLSearchParams(location.search).get("only"), 10);
	if (only > 0) {
		document.querySelectorAll(".slide").forEach((el, i) => { if (i !== only - 1) el.style.display = "none"; else el.style.margin = "0"; });
		document.body.style.margin = "0";
		document.body.style.setProperty("--slide-zoom", 1.2);
		document.querySelectorAll("video").forEach(v => { v.removeAttribute("src"); v.load(); });   // show the poster still
		return;
	}
	fit(); addEventListener("resize", fit);
	addEventListener("beforeprint", () => document.body.style.setProperty("--slide-zoom", 1.2));
	addEventListener("afterprint", fit);
	// flag any slide whose content does not fit (magenta outline, screen only)
	addEventListener("load", () => document.querySelectorAll(".slide > .wrap").forEach(w => {
		if (w.scrollHeight > w.parentElement.clientHeight - 60) w.parentElement.classList.add("over");
	}));
})();

// Fit mode (desktop): each .slide module is scaled to fill exactly one screen under the header,
// and scrolling snaps one whole module at a time. Small screens keep the normal flowing page.
(() => {
	if (document.body.classList.contains("slides")) return;
	const hdr = document.querySelector(".header");
	const apply = () => {
		const w = document.documentElement.clientWidth, on = w >= 1000 && innerHeight >= 560 && document.querySelector(".slide");
		document.body.classList.toggle("fit", !!on);
		document.documentElement.classList.toggle("fit-html", !!on);
		if (!on) return;
		const h = hdr ? hdr.offsetHeight : 0, avail = innerHeight - h;
		const z = Math.min(w / 1600, avail / 900);
		const s = document.body.style;
		s.setProperty("--fit-zoom", z);
		s.setProperty("--fit-w", (w / z) + "px");
		s.setProperty("--fit-h", (avail / z) + "px");
		document.documentElement.style.setProperty("--hdr", h + "px");
	};
	apply(); addEventListener("resize", apply);
})();

// Channel picture: Bilibili / YouTube tabs swap the screenshot and where it links to
document.querySelectorAll(".chan").forEach(chan => {
	const thumb = chan.querySelector(".thumb");
	chan.querySelectorAll(".chan-tabs button").forEach(btn => btn.addEventListener("click", () => {
		chan.querySelectorAll(".chan-tabs button").forEach(b => { b.classList.toggle("on", b === btn); b.setAttribute("aria-selected", b === btn); });
		thumb.style.backgroundImage = `url('${btn.dataset.img}')`;
		thumb.href = btn.dataset.href;
	}));
});
