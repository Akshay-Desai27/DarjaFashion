import { formatAmount } from './formatAmount.js';

const money = paise => formatAmount(paise / 100);
const width = 480;
const padding = 24;
const font = 'Arial, "Noto Sans Devanagari", sans-serif';
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;

function wrap(context, value, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of value.split(/\s+/)) {
    const combined = line ? line + ' ' + word : word;
    if (line && context.measureText(combined).width > maxWidth) {
      lines.push(line);
      line = '';
    }
    if (context.measureText(word).width > maxWidth) {
      const segments = segmenter ? [...segmenter.segment(word)].map(({ segment }) => segment) : Array.from(word);
      for (const segment of segments) {
        if (line && context.measureText(line + segment).width > maxWidth) {
          lines.push(line);
          line = '';
        }
        line += segment;
      }
    } else {
      line = line ? line + ' ' + word : word;
    }
  }
  return [...lines, line];
}

export function renderReceipt(order, dateLabel, logo, paginate = false) {
  const paid = order.paymentStatus === 'paid';
  const { fullName, street, city, state, pincode, phone } = order.delivery;
  const measure = document.createElement('canvas').getContext('2d');
  const blocks = [];
  const add = (rows, rule = false) => {
    const entries = rows.flatMap(([label, value, size = 15, bold = false]) => {
      const type = `${bold ? 700 : 400} ${size}px ${font}`;
      measure.font = type;
      const reserved = value ? measure.measureText(value).width + 16 : 0;
      return wrap(measure, label, width - padding * 2 - reserved)
        .map((line, index) => ({ line, value: index === 0 ? value : null, type, height: size + 7 }));
    });
    blocks.push({ entries, rule, height: entries.reduce((sum, row) => sum + row.height, 0) + 12 });
  };

  for (const item of order.items) add([
    [item.name, money(item.linePaise), 16, true],
    [[item.category, item.color, item.size].filter(Boolean).join(' · ')],
    [`${item.quantity} × ${money(item.unitPaise)}`],
  ]);
  add([
    ['Subtotal', money(order.subtotalPaise)],
    ...(order.discountPaise > 0 ? [['Discount', '−' + money(order.discountPaise)]] : []),
    ['Shipping', money(order.shippingPaise)],
    [paid ? 'Total paid' : 'Due on delivery', money(order.totalPaise), 18, true],
    [paid ? 'Razorpay test payment verified' : 'Cash on Delivery'],
  ], true);
  add([['Deliver to', null, 15, true], [fullName], [`${street}, ${city}, ${state} ${pincode}`], [phone]], true);

  const header = 145;
  const pages = [[]];
  let position = header;
  for (const block of blocks) {
    if (paginate && position + block.height > 650) {
      pages.push([]);
      position = header;
    }
    pages.at(-1).push(block);
    position += block.height;
  }

  return pages.map((page, index) => {
    const height = header + padding + page.reduce((sum, block) => sum + block.height, 0);
    const canvas = document.createElement('canvas');
    const scale = Math.min(2, Math.sqrt(14000000 / (width * height)), 8192 / height);
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const context = canvas.getContext('2d');
    context.scale(scale, scale);
    context.fillStyle = '#fffcf5';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#8e3349';
    context.fillRect(0, 0, width, 5);
    if (logo) context.drawImage(logo, width / 2 - 28, 18, 56, 56);
    context.fillStyle = '#33201f';
    context.textAlign = 'center';
    context.font = '700 22px ' + font;
    context.fillText('Darja Fashion', width / 2, 97);
    context.font = '14px ' + font;
    context.fillText(`Order #${order.id} · ${dateLabel}`, width / 2, 120);
    if (pages.length > 1) context.fillText(`Page ${index + 1} of ${pages.length}`, width / 2, height - 9);
    function rule(y) {
      context.strokeStyle = '#ae8a7e';
      context.setLineDash([4, 4]);
      context.beginPath();
      context.moveTo(padding, y);
      context.lineTo(width - padding, y);
      context.stroke();
    }
    rule(header - 10);
    let y = header;
    for (const block of page) {
      if (block.rule) rule(y - 5);
      for (const row of block.entries) {
        context.textAlign = 'left';
        context.textBaseline = 'top';
        context.font = row.type;
        context.fillText(row.line, padding, y);
        if (row.value) {
          context.textAlign = 'right';
          context.fillText(row.value, width - padding, y);
        }
        y += row.height;
      }
      y += 12;
    }
    return canvas;
  });
}

export function downloadReceiptFile(file, name) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
