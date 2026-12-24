const watch = document.querySelector('#watch');
const playerURL = 'https://www.youtube-nocookie.com/embed/';

watch.addEventListener('click', event => {
  const poster = event.target.closest('a[data-video]');
  if (!poster || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const id = poster.dataset.video;
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
  event.preventDefault();

  const frame = document.createElement('iframe');
  frame.title = poster.closest('article').querySelector('h3').textContent;
  frame.src = `${playerURL}${id}?autoplay=1&playsinline=1`;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  poster.replaceWith(frame);
  frame.focus();
});
