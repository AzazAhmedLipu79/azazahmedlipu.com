/** Headline word snap, article contents sidebar, copy buttons on code blocks, and the newsletter form. */
(function () {
  'use strict';

  function notify(message, type) {
    var n = document.createElement('div');
    n.className = 'notification notification-' + (type || 'info');
    n.setAttribute('role', 'status');
    n.textContent = message;
    document.body.appendChild(n);
    setTimeout(function () { n.remove(); }, 3500);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var prose = document.getElementById('article-content');
    var wrap = prose && prose.parentElement;
    if (prose) {
      var heads = Array.prototype.slice.call(prose.querySelectorAll('h2'));
      if (heads.length >= 3 && wrap) {
        var used = {};
        var aside = document.createElement('aside');
        aside.className = 'toc';
        aside.setAttribute('aria-label', 'Contents');
        var inner = document.createElement('div');
        inner.innerHTML = '<p>Contents</p>';
        var ol = document.createElement('ol');
        var links = [];
        heads.forEach(function (h) {
          var id = h.id || h.textContent.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'section';
          while (used[id]) id += '-2';
          used[id] = true;
          h.id = id;
          var li = document.createElement('li');
          var a = document.createElement('a');
          a.href = '#' + id;
          a.textContent = h.textContent;
          li.appendChild(a);
          ol.appendChild(li);
          links.push({ a: a, h: h });
        });
        inner.appendChild(ol);
        aside.appendChild(inner);
        wrap.appendChild(aside);

        var onScroll = function () {
          var current = links[0];
          links.forEach(function (l) { if (l.h.getBoundingClientRect().top < 140) current = l; });
          links.forEach(function (l) { l.a.classList.toggle('on', l === current); });
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
      }
    }

    document.querySelectorAll('.prose pre').forEach(function (pre) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.textContent = 'Copy';
      btn.addEventListener('click', function () {
        var code = pre.querySelector('code');
        navigator.clipboard.writeText((code || pre).innerText).then(function () {
          btn.textContent = 'Copied';
          setTimeout(function () { btn.textContent = 'Copy'; }, 1500);
        });
      });
      pre.appendChild(btn);
    });

    // Headline: the word turns to dust and blows away, then the next word appears.
    var word = document.querySelector('.flip-word');
    if (word && word.dataset.words && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var words = word.dataset.words.split('|');
      var n = 0;
      var busy = false;

      var disintegrate = function (done) {
        var host = word.parentElement;
        var rect = word.getBoundingClientRect();
        var cs = getComputedStyle(word);
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var padL = 24, padR = Math.max(120, rect.width * 0.7), padT = 130, padB = 70;
        var W = rect.width + padL + padR, H = rect.height + padT + padB;

        var canvas = document.createElement('canvas');
        canvas.width = W * dpr; canvas.height = H * dpr;
        canvas.style.cssText = 'position:absolute;pointer-events:none;width:' + W + 'px;height:' + H + 'px;left:' + (-padL) + 'px;top:' + (-padT) + 'px';
        canvas.setAttribute('aria-hidden', 'true');
        var ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        // Draw the word exactly where the real one sits, then sample its pixels.
        ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
        ctx.fillStyle = cs.color;
        ctx.textBaseline = 'alphabetic';
        var m = ctx.measureText(word.textContent);
        var asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.9;
        var desc = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.25;
        ctx.fillText(word.textContent, padL, padT + (rect.height - (asc + desc)) / 2 + asc);

        var img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        var step = Math.max(2, Math.round(2.4 * dpr));
        var parts = [];
        for (var y = 0; y < canvas.height; y += step) {
          for (var x = 0; x < canvas.width; x += step) {
            var i = (y * canvas.width + x) * 4;
            if (img[i + 3] > 140) {
              var nx = (x / dpr - padL) / rect.width;      // 0 (left) .. 1 (right)
              parts.push({
                x: x / dpr, y: y / dpr,
                delay: nx * 0.9 + Math.random() * 0.35,      // crumbles left to right
                vx: 30 + Math.random() * 110,                // drifts on the wind
                vy: -20 - Math.random() * 90,
                wob: Math.random() * 6.28,
                life: 0.9 + Math.random() * 0.6,
                size: 1.2 + Math.random() * 1.6
              });
            }
          }
        }

        host.appendChild(canvas);
        word.style.visibility = 'hidden';
        var color = cs.color, start = null, swapped = false;

        var frame = function (now) {
          if (start === null) start = now;
          var t = (now - start) / 1000;
          ctx.clearRect(0, 0, W, H);
          ctx.fillStyle = color;
          var alive = 0;
          for (var k = 0; k < parts.length; k++) {
            var p = parts[k], local = t - p.delay;
            if (local < 0) {                                  // not yet touched
              ctx.globalAlpha = 1;
              ctx.fillRect(p.x, p.y, 2.4, 2.4);
              alive++;
            } else if (local < p.life) {
              var u = local / p.life;
              ctx.globalAlpha = (1 - u) * (1 - u);
              ctx.fillRect(p.x + p.vx * u * u * 2.2 + Math.sin(p.wob + u * 5) * 4,
                           p.y + p.vy * u * 1.6 + u * u * 18,
                           p.size * (1 - u * 0.5), p.size * (1 - u * 0.5));
              alive++;
            }
          }
          ctx.globalAlpha = 1;
          if (!swapped && t > 1.1) { swapped = true; done(); }  // next word emerges as the dust clears
          if (alive > 0) requestAnimationFrame(frame); else canvas.remove();
        };
        requestAnimationFrame(frame);
      };

      setInterval(function () {
        if (document.hidden || busy) return;
        busy = true;
        disintegrate(function () {
          n = (n + 1) % words.length;
          word.textContent = words[n];
          word.style.transition = 'none';
          word.style.opacity = '0';
          word.style.visibility = 'visible';
          void word.offsetWidth;
          word.style.transition = '';
          word.style.opacity = '1';
          setTimeout(function () { busy = false; }, 1200);
        });
      }, 5200);
    }

    var form = document.getElementById('newsletter-form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('subscribe-email');
      var button = form.querySelector('button');
      var data = new FormData();
      data.append('email', input.value);
      var hp = form.querySelector('[name=website]'); if (hp) data.append('website', hp.value);
      button.disabled = true;
      fetch('/api/newsletter.php', { method: 'POST', body: data })
        .then(function (res) { return res.json(); })
        .then(function (json) {
          if (json.success) { notify(json.message, 'success'); input.value = ''; }
          else { notify('Error: ' + json.message, 'error'); }
        })
        .catch(function () { notify('Connection error', 'error'); })
        .finally(function () { button.disabled = false; });
    });
  });
})();
