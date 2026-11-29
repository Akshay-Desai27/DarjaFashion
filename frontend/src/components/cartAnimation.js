const arrivalEffects = new WeakMap();

function pulseCart(cart) {
  arrivalEffects.get(cart)?.cancel();
  const pulse = cart.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.2)', offset: 0.35 }, { transform: 'scale(1)' }],
    { duration: 320, easing: 'ease-out' },
  );
  arrivalEffects.set(cart, pulse);
}

export function animateToCart({ image, origin, previewImage, fallbackImage }) {
  const target = document.getElementById('site-cart');
  if (!target || !Element.prototype.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const destination = target.getBoundingClientRect();
  if (!destination.width || !destination.height) return;
  const source = image?.getBoundingClientRect();
  const photoVisible = source?.width && source.bottom > 0 && source.top < window.innerHeight;
  const start = photoVisible ? source : origin?.getBoundingClientRect();
  const src = previewImage || image?.currentSrc || image?.src || fallbackImage;
  if (!start || !src) {
    pulseCart(target);
    return;
  }

  const width = Math.min(photoVisible ? 132 : 76, start.width);
  const height = photoVisible ? Math.min(150, width * source.height / source.width) : width;
  const startX = start.left + start.width / 2 - width / 2;
  const startY = Math.max(0, Math.min(start.top + start.height / 2 - height / 2, window.innerHeight - height));
  const dx = destination.left + destination.width / 2 - startX - width / 2;
  const dy = destination.top + destination.height / 2 - startY - height / 2;

  const thumbnail = document.createElement('img');
  thumbnail.src = src;
  thumbnail.alt = '';
  thumbnail.setAttribute('aria-hidden', 'true');
  thumbnail.className = 'cart-flight-thumbnail';
  Object.assign(thumbnail.style, {
    width: `${width}px`,
    height: `${height}px`,
    left: `${startX}px`,
    top: `${startY}px`,
  });
  document.body.append(thumbnail);

  const flight = thumbnail.animate([
    { transform: 'translate3d(0, 0, 0) scale(.84)', opacity: 0.65 },
    { transform: `translate3d(${dx * 0.22}px, ${dy * 0.3 - 18}px, 0) scale(1) rotate(-6deg)`, opacity: 1, offset: 0.22 },
    { transform: `translate3d(${dx * 0.78}px, ${dy * 0.88 - 18}px, 0) scale(.52) rotate(6deg)`, opacity: 1, offset: 0.72 },
    { transform: `translate3d(${dx}px, ${dy}px, 0) scale(.12) rotate(12deg)`, opacity: 0.15 },
  ], { duration: 650, easing: 'cubic-bezier(.22,.63,.36,1)' });

  flight.onfinish = () => {
    thumbnail.remove();
    if (target.isConnected) pulseCart(target);
  };
  flight.oncancel = () => thumbnail.remove();
  thumbnail.onerror = () => {
    flight.cancel();
    if (target.isConnected) pulseCart(target);
  };
}
