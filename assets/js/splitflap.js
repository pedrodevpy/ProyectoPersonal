/*
	SplitFlapText — paneles mecánicos de aeropuerto para los titulares.

	Cada carácter se monta como una placa dividida en dos mitades que giran
	sobre un eje horizontal. Un cambio de carácter son dos giros encadenados:
	la hoja superior cae 90° y descubre debajo la mitad alta del carácter
	nuevo; acto seguido la hoja inferior sube desde 90° hasta cerrar sobre la
	mitad baja. No es un rotateY ni un desvanecido sobre el texto completo:
	son dos hojas independientes con su propio eje, su perspectiva y su
	sombra, como en el panel físico.

	Uso:   <h2 data-splitflap>Proyectos</h2>

	Una placa suelta con una imagen dentro gira con el mismo mecanismo:
	       <div data-splitflap-panel><img src="..." alt="..."></div>
	Arranca en blanco, da un par de aletazos y descubre la imagen.

	Ajustes por elemento (atributos data):
	  data-sf-steps    caracteres intermedios antes del definitivo (3)
	  data-sf-step     duración de cada giro, en ms (70)
	  data-sf-stagger  separación entre caracteres, en ms (42)
	  data-sf-delay    espera inicial, en ms (0)

	API pública:
	  SplitFlap.init(root)   monta todos los [data-splitflap] de root
	  SplitFlap.sound        sonido de mecanismo, desactivado por defecto
	  el.__sf                controlador del elemento: .setText(t), .play()

	Accesibilidad: el texto real queda en un nodo oculto para lectores de
	pantalla y las placas se marcan aria-hidden, así que el titular se
	anuncia una sola vez y sin los caracteres intermedios.
*/

(function () {
	'use strict';

	var POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

	var DEFAULTS = { steps: 3, step: 70, stagger: 42, delay: 0 };

	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	var canvas = document.createElement('canvas');
	var ctx = canvas.getContext('2d');

	/* ---------------------------------------------------------------------
	   Sonido del mecanismo (opcional, apagado por defecto)
	   --------------------------------------------------------------------- */

	var actx = null;

	function clack() {
		if (!SplitFlap.sound) return;
		try {
			var Ctor = window.AudioContext || window.webkitAudioContext;
			if (!Ctor) return;
			if (!actx) actx = new Ctor();
			var t = actx.currentTime;
			var osc = actx.createOscillator();
			var gain = actx.createGain();
			osc.type = 'square';
			osc.frequency.setValueAtTime(1500 + Math.random() * 600, t);
			gain.gain.setValueAtTime(0.025, t);
			gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
			osc.connect(gain);
			gain.connect(actx.destination);
			osc.start(t);
			osc.stop(t + 0.035);
		} catch (e) {}
	}

	/* ---------------------------------------------------------------------
	   Métrica: anchos de avance y geometría de la placa

	   La placa tiene que caer donde caería el texto normal, así que todo se
	   mide contra la línea base real de la fuente ya cargada.
	   --------------------------------------------------------------------- */

	function metrics(el) {
		var cs = getComputedStyle(el);
		var fs = parseFloat(cs.fontSize) || 16;
		var lh = parseFloat(cs.lineHeight);
		if (!lh) lh = fs * 1.2;

		ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;

		var probe = ctx.measureText('Hg');
		var fAsc = probe.fontBoundingBoxAscent || fs * 0.95;
		var fDesc = probe.fontBoundingBoxDescent || fs * 0.25;

		// Línea base medida desde el borde superior de la caja de línea.
		var baseline = (lh - (fAsc + fDesc)) / 2 + fAsc;

		return {
			fs: fs,
			lh: lh,
			baseline: baseline,
			upper: cs.textTransform === 'uppercase',
			width: function (ch) { return ctx.measureText(ch).width; },
			ink: function (sample) {
				var m = ctx.measureText(sample);
				return {
					asc: m.actualBoundingBoxAscent || fs * 0.72,
					desc: Math.max(m.actualBoundingBoxDescent || 0, 0)
				};
			}
		};
	}

	/* ---------------------------------------------------------------------
	   Easing: caída por gravedad y cierre con freno
	   --------------------------------------------------------------------- */

	function easeFall(q) { return q * q; }
	function easeSnap(q) { var r = 1 - q; return 1 - r * r * r; }

	/* ---------------------------------------------------------------------
	   Bucle único para todos los paneles en marcha
	   --------------------------------------------------------------------- */

	var running = [];
	var rafId = 0;

	function frame(now) {
		rafId = 0;
		for (var i = running.length - 1; i >= 0; i--) {
			if (!running[i].tick(now)) running.splice(i, 1);
		}
		if (running.length) rafId = window.requestAnimationFrame(frame);
	}

	function enqueue(ctrl) {
		if (running.indexOf(ctrl) === -1) running.push(ctrl);
		if (!rafId) rafId = window.requestAnimationFrame(frame);
	}

	/* ---------------------------------------------------------------------
	   Controlador de un titular
	   --------------------------------------------------------------------- */

	function Controller(el) {
		this.el = el;
		this.text = normalize(el.textContent);
		this.opts = readOpts(el);
		this.cells = [];
		this.played = false;
		this.t0 = 0;
		this.build();
	}

	function normalize(s) {
		return String(s).replace(/\s+/g, ' ').trim();
	}

	function readOpts(el) {
		function num(name, fallback) {
			var v = parseFloat(el.getAttribute('data-sf-' + name));
			return isNaN(v) ? fallback : v;
		}
		return {
			steps: num('steps', DEFAULTS.steps),
			step: num('step', DEFAULTS.step),
			stagger: num('stagger', DEFAULTS.stagger),
			delay: num('delay', DEFAULTS.delay)
		};
	}

	function span(cls) {
		var s = document.createElement('span');
		if (cls) s.className = cls;
		return s;
	}

	Controller.prototype.build = function () {
		var el = this.el;
		var text = this.text;
		var o = this.opts;

		// Ancho que ocupa el texto tal y como lo compone el navegador. Al
		// partirlo en celdas se pierde el kerning entre pares, así que se
		// guarda para devolverle después su medida exacta.
		var targetW = 0;
		try {
			var range = document.createRange();
			range.selectNodeContents(el);
			if (range.getClientRects().length === 1) targetW = range.getBoundingClientRect().width;
		} catch (e) {}

		// Se mide con el elemento en su estado natural, antes de sustituir
		// el contenido, para que la tipografía heredada sea la real.
		var m = metrics(el);
		var sample = m.upper ? text.toUpperCase() : text;
		var ink = m.ink(sample || 'H');
		var pad = m.fs * 0.07;
		var panelTop = m.baseline - ink.asc - pad;
		var panelH = ink.asc + ink.desc + 2 * pad;

		el.style.setProperty('--sf-lh', m.lh + 'px');
		el.style.setProperty('--sf-pt', panelTop + 'px');
		el.style.setProperty('--sf-ph', panelH + 'px');

		// Caracteres del repertorio que caben en cada placa, para que los
		// intermedios nunca sean más anchos que la celda y no haya recortes
		// ni saltos de layout.
		var poolW = [];
		for (var p = 0; p < POOL.length; p++) poolW.push({ ch: POOL[p], w: m.width(POOL[p]) });

		var frag = document.createDocumentFragment();

		var sr = span('sf-sr');
		sr.textContent = text;
		frag.appendChild(sr);

		var board = span('sf-board');
		board.setAttribute('aria-hidden', 'true');

		this.cells = [];
		var order = 0;

		for (var i = 0; i < text.length; i++) {
			var ch = text[i];
			var shown = m.upper ? ch.toUpperCase() : ch;
			var w = m.width(shown);

			var cell = span('sf-c');
			cell.style.setProperty('--w', w + 'px');

			if (ch === ' ') {
				cell.className = 'sf-c sf-c-gap';
				board.appendChild(cell);
				continue;
			}

			var panel = span('sf-p');
			var statT = span('sf-h sf-h-t');
			var statB = span('sf-h sf-h-b');
			var leafT = span('sf-h sf-h-t sf-l sf-l-t');
			var leafB = span('sf-h sf-h-b sf-l sf-l-b');
			var glyphs = [];
			var parts = [statT, statB, leafT, leafB];
			for (var k = 0; k < 4; k++) {
				var g = span('sf-g');
				parts[k].appendChild(g);
				panel.appendChild(parts[k]);
				glyphs.push(g);
			}
			cell.appendChild(panel);
			board.appendChild(cell);

			this.cells.push({
				target: ch,
				topG: glyphs[0],
				botG: glyphs[1],
				leafT: leafT,
				leafB: leafB,
				leafTG: glyphs[2],
				leafBG: glyphs[3],
				seq: sequence(poolW, w, ch, o.steps),
				// Retraso escalonado con una pizca de azar: un mecanismo real
				// nunca arranca todas sus placas al mismo compás.
				delay: o.delay + order * o.stagger + Math.random() * o.stagger * 0.7,
				i: -2
			});
			order++;
		}

		frag.appendChild(board);
		el.textContent = '';
		el.appendChild(frag);
		el.classList.add('sf-on');

		track(board, targetW);
		this.blank();
	};

	/* Compensación de kerning: la diferencia entre el ancho original y el del
	   panel se reparte como un ajuste uniforme entre celdas, de modo que el
	   titular conserva exactamente la medida que tenía. */
	function track(board, targetW) {
		if (!targetW) return;
		var cells = board.children;
		if (cells.length < 2) return;
		var r = document.createRange();
		r.selectNodeContents(board);
		var boardW = r.getBoundingClientRect().width;
		var delta = (targetW - boardW) / (cells.length - 1);
		if (!isFinite(delta) || Math.abs(delta) < 0.01) return;
		for (var i = 0; i < cells.length - 1; i++) {
			cells[i].style.marginRight = delta + 'px';
		}
	}

	function sequence(poolW, maxW, target, steps) {
		var fits = [];
		for (var i = 0; i < poolW.length; i++) {
			if (poolW[i].w <= maxW + 0.5) fits.push(poolW[i].ch);
		}
		if (fits.length < 3) fits = [target];

		// seq[0] es la placa en blanco: el primer giro la sustituye.
		var seq = [''];
		for (var s = 0; s < steps; s++) {
			seq.push(fits[(Math.random() * fits.length) | 0]);
		}
		return seq;
	}

	Controller.prototype.blank = function () {
		for (var i = 0; i < this.cells.length; i++) {
			var c = this.cells[i];
			c.i = -2;
			c.topG.textContent = '';
			c.botG.textContent = '';
			c.leafT.style.display = 'none';
			c.leafB.style.display = 'none';
		}
	};

	Controller.prototype.settle = function () {
		for (var i = 0; i < this.cells.length; i++) {
			var c = this.cells[i];
			c.i = -1;
			c.topG.textContent = c.target;
			c.botG.textContent = c.target;
			c.leafT.style.display = 'none';
			c.leafB.style.display = 'none';
		}
		this.played = true;
	};

	Controller.prototype.play = function () {
		if (reduceMotion) { this.settle(); return; }
		this.played = true;
		this.blank();
		this.t0 = 0;
		enqueue(this);
	};

	Controller.prototype.tick = function (now) {
		if (!this.t0) this.t0 = now;
		var t = now - this.t0;
		var step = this.opts.step;
		var alive = false;

		for (var i = 0; i < this.cells.length; i++) {
			var c = this.cells[i];
			var ct = t - c.delay;

			if (ct < 0) { alive = true; continue; }

			var idx = Math.floor(ct / step);
			if (idx >= c.seq.length) {
				if (c.i !== -1) {
					c.i = -1;
					c.topG.textContent = c.target;
					c.botG.textContent = c.target;
					c.leafT.style.display = 'none';
					c.leafB.style.display = 'none';
				}
				continue;
			}

			alive = true;
			var cur = c.seq[idx];
			var next = idx + 1 < c.seq.length ? c.seq[idx + 1] : c.target;

			if (c.i !== idx) {
				c.i = idx;
				c.topG.textContent = next;   // bajo la hoja ya espera el nuevo
				c.botG.textContent = cur;
				c.leafTG.textContent = cur;
				c.leafBG.textContent = next;
				c.leafT.style.display = 'block';
				c.leafB.style.display = 'block';
				clack();
			}

			var p = (ct % step) / step;
			if (p < 0.5) {
				var q = p * 2;
				c.leafT.style.transform = 'rotateX(' + (-90 * easeFall(q)) + 'deg)';
				c.leafT.style.setProperty('--s', (q * 0.8).toFixed(3));
				c.leafB.style.transform = 'rotateX(90deg)';
			} else {
				var r = (p - 0.5) * 2;
				c.leafT.style.transform = 'rotateX(-90deg)';
				c.leafB.style.transform = 'rotateX(' + (90 * (1 - easeSnap(r))) + 'deg)';
				c.leafB.style.setProperty('--s', ((1 - r) * 0.65).toFixed(3));
			}
		}

		return alive;
	};

	Controller.prototype.setText = function (text) {
		var next = normalize(text);
		if (next === this.text) return;
		var replay = this.played;
		this.text = next;
		this.el.classList.remove('sf-on');
		this.el.textContent = next;   // se vuelve a medir sobre texto limpio
		this.build();
		if (replay) this.play();
	};

	Controller.prototype.relayout = function () {
		var wasPlayed = this.played;
		var text = this.text;
		this.el.classList.remove('sf-on');
		this.el.textContent = text;
		this.build();
		if (wasPlayed) this.settle();
	};

	/* ---------------------------------------------------------------------
	   Placa suelta: una sola celda cuyas caras son una imagen

	   Mismo mecanismo y mismo easing que los titulares, pero en vez de
	   caracteres alterna entre la placa en blanco y la imagen: unos
	   aletazos y la descubre.
	   --------------------------------------------------------------------- */

	function PanelController(el) {
		this.el = el;
		this.opts = readOpts(el);
		this.played = false;
		this.t0 = 0;
		this.build();
	}

	PanelController.prototype.build = function () {
		var el = this.el;
		var img = el.querySelector('img');
		if (!img) return;

		var panel = span('sfp');
		var parts = [
			span('sfp-h sfp-h-t'),
			span('sfp-h sfp-h-b'),
			span('sfp-h sfp-h-t sfp-l sfp-l-t'),
			span('sfp-h sfp-h-b sfp-l sfp-l-b')
		];
		var faces = [];
		for (var i = 0; i < parts.length; i++) {
			var face = span('sfp-f is-blank');
			// La primera cara se queda con la imagen original para no
			// duplicar la descarga ni perder su texto alternativo.
			face.appendChild(i === 0 ? img : img.cloneNode(true));
			parts[i].appendChild(face);
			panel.appendChild(parts[i]);
			faces.push(face);
		}
		el.appendChild(panel);
		el.classList.add('sfp-on');

		this.cell = {
			topF: faces[0],
			botF: faces[1],
			leafT: parts[2],
			leafB: parts[3],
			leafTF: faces[2],
			leafBF: faces[3],
			// Una secuencia de placas en blanco; el último giro descubre la
			// imagen. steps controla cuántos aletazos van antes.
			steps: Math.max(1, this.opts.steps),
			i: -2
		};
		this.blank();
	};

	function faceShows(face, on) {
		face.classList.toggle('is-blank', !on);
	}

	PanelController.prototype.blank = function () {
		var c = this.cell;
		if (!c) return;
		c.i = -2;
		faceShows(c.topF, false);
		faceShows(c.botF, false);
		c.leafT.style.display = 'none';
		c.leafB.style.display = 'none';
	};

	PanelController.prototype.settle = function () {
		var c = this.cell;
		this.played = true;
		if (!c) return;
		c.i = -1;
		faceShows(c.topF, true);
		faceShows(c.botF, true);
		c.leafT.style.display = 'none';
		c.leafB.style.display = 'none';
	};

	PanelController.prototype.play = function () {
		if (!this.cell || reduceMotion) { this.settle(); return; }
		this.played = true;
		this.blank();
		this.t0 = 0;
		enqueue(this);
	};

	PanelController.prototype.tick = function (now) {
		var c = this.cell;
		if (!c) return false;
		if (!this.t0) this.t0 = now;

		var step = this.opts.step;
		var ct = now - this.t0 - this.opts.delay;
		if (ct < 0) return true;

		var idx = Math.floor(ct / step);
		if (idx >= c.steps) {
			if (c.i !== -1) this.settle();
			return false;
		}

		var last = idx === c.steps - 1;   // sólo el último giro trae la imagen
		if (c.i !== idx) {
			c.i = idx;
			faceShows(c.topF, last);
			faceShows(c.botF, false);
			faceShows(c.leafTF, false);
			faceShows(c.leafBF, last);
			c.leafT.style.display = 'block';
			c.leafB.style.display = 'block';
			clack();
		}

		var p = (ct % step) / step;
		if (p < 0.5) {
			var q = p * 2;
			c.leafT.style.transform = 'rotateX(' + (-90 * easeFall(q)) + 'deg)';
			c.leafT.style.setProperty('--s', (q * 0.8).toFixed(3));
			c.leafB.style.transform = 'rotateX(90deg)';
		} else {
			var r = (p - 0.5) * 2;
			c.leafT.style.transform = 'rotateX(-90deg)';
			c.leafB.style.transform = 'rotateX(' + (90 * (1 - easeSnap(r))) + 'deg)';
			c.leafB.style.setProperty('--s', ((1 - r) * 0.65).toFixed(3));
		}
		return true;
	};

	PanelController.prototype.relayout = function () {};

	/* ---------------------------------------------------------------------
	   Montaje
	   --------------------------------------------------------------------- */

	var controllers = [];
	var observer = null;

	function mount(root) {
		var scope = root || document;
		var nodes = scope.querySelectorAll('[data-splitflap]');
		var panels = scope.querySelectorAll('[data-splitflap-panel]');
		if (!nodes.length && !panels.length) return;

		if (!observer && 'IntersectionObserver' in window) {
			observer = new IntersectionObserver(function (entries) {
				entries.forEach(function (entry) {
					if (!entry.isIntersecting) return;
					observer.unobserve(entry.target);
					// Una sola vez por titular: no se reinicia al volver a subir.
					if (entry.target.__sf) entry.target.__sf.play();
				});
			}, { threshold: 0.25, rootMargin: '0px 0px -10% 0px' });
		}

		function attach(el, ctrl) {
			el.__sf = ctrl;
			controllers.push(ctrl);
			if (reduceMotion || !observer) ctrl.settle();
			else observer.observe(el);
		}

		Array.prototype.forEach.call(nodes, function (el) {
			if (!el.__sf) attach(el, new Controller(el));
		});
		Array.prototype.forEach.call(panels, function (el) {
			if (!el.__sf) attach(el, new PanelController(el));
		});

		// Red de seguridad: hasta que un titular gira, sus placas están en
		// blanco. Si el observador no llegara a entregar su aviso, el texto
		// se quedaría invisible, así que lo que ya esté en pantalla arranca
		// igualmente pasado un margen prudente.
		window.setTimeout(function () {
			var h = window.innerHeight || document.documentElement.clientHeight;
			controllers.forEach(function (c) {
				if (c.played) return;
				var r = c.el.getBoundingClientRect();
				if (r.top < h && r.bottom > 0) c.play();
			});
		}, 2500);
	}

	var resizeW = 0;
	var lastW = window.innerWidth;

	window.addEventListener('resize', function () {
		// Los tamaños vienen de clamp()/vw, así que un cambio de ancho invalida
		// las medidas; la altura sola (barra del navegador en móvil) no.
		if (window.innerWidth === lastW) return;
		lastW = window.innerWidth;
		window.clearTimeout(resizeW);
		resizeW = window.setTimeout(function () {
			controllers.forEach(function (c) { c.relayout(); });
		}, 180);
	}, { passive: true });

	/* Las medidas dependen de la tipografía definitiva, así que se espera a
	   que cargue; pero no indefinidamente: si tardara o no resolviera nunca,
	   los titulares se quedarían ocultos. Se monta con lo que haya a los
	   1,5 s y se vuelve a medir cuando la fuente llega. */
	function whenReady(cb) {
		var fired = false;
		function go() {
			if (fired) return;
			fired = true;
			cb();
		}
		if (document.fonts && document.fonts.ready) {
			document.fonts.ready.then(function () {
				if (fired) remeasure();
				else go();
			});
			window.setTimeout(go, 1500);
		} else {
			go();
		}
	}

	function remeasure() {
		controllers.forEach(function (c) {
			if (running.indexOf(c) === -1) c.relayout();
		});
	}

	var SplitFlap = {
		sound: false,
		init: function (root) {
			whenReady(function () { mount(root); });
		}
	};

	window.SplitFlap = SplitFlap;
})();
