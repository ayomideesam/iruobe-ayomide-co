// Iruobe Ayomide Co.: reveal-on-scroll.
// Marks elements with an attribute, not a class: Angular resets their classes when it starts, which hid them again.
// Kept outside Angular on purpose. The hero stays hidden until this runs, so it must not wait for the framework to load.
(function () {
  var items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.setAttribute('data-revealed', ''); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var siblings = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) { return c.hasAttribute('data-reveal'); }) : [];
        var index = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = Math.min(index * 80, 400) + 'ms';
        el.setAttribute('data-revealed', '');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }
  document.documentElement.classList.add('js-ready'); // tells the inline script in index.html that reveals are running
})();
