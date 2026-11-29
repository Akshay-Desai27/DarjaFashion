import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, Share2, X } from 'lucide-react';
import { downloadReceiptFile, renderReceipt } from '../data/receiptExport';
import { formatAmount } from '../data/formatAmount';

const money = paise => formatAmount(paise / 100);
const orderDate = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});

export default function OrderConfirmation({ order, onClose }) {
  const modal = useRef(null);
  const [shareStatus, setShareStatus] = useState('');
  const [receiptImage, setReceiptImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const logo = useRef(null);
  const dateLabel = orderDate.format(new Date(order.placedAt)) + ' IST';
  const filename = 'Darja-Fashion-Order-' + order.id;
  useEffect(() => {
    const dialog = modal.current;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  const paid = order.paymentStatus === 'paid';
  const { fullName, street, city, state, pincode, phone } = order.delivery;
  useEffect(() => {
    let active = true;
    async function prepareImage() {
      const image = logo.current;
      try {
        await image?.decode().catch(() => {});
        await document.fonts?.ready;
        if (!active) return;
        const [canvas] = renderReceipt(order, dateLabel, image?.naturalWidth ? image : null);
        canvas.toBlob(blob => {
          if (active && blob) setReceiptImage(new File([blob], filename + '.png', { type: 'image/png' }));
          else if (active) setShareStatus('Could not prepare the receipt image. You can still download the PDF.');
        }, 'image/png');
      } catch {
        if (active) setShareStatus('Could not prepare the receipt image. You can still download the PDF.');
      }
    }
    prepareImage();
    return () => { active = false; };
  }, [order, dateLabel, filename]);

  async function saveReceipt() {
    setSaving(true);
    setShareStatus('');
    try {
      const { jsPDF } = await import('jspdf');
      const image = logo.current;
      await image?.decode().catch(() => {});
      await document.fonts?.ready;
      const pages = renderReceipt(order, dateLabel, image?.naturalWidth ? image : null, true);
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
      pdf.setProperties({ title: 'Darja Fashion receipt · Order #' + order.id });
      pages.forEach((page, index) => {
        if (index) pdf.addPage();
        const pdfWidth = 180;
        pdf.addImage(page, 'PNG', 15, 15, pdfWidth, pdfWidth * page.height / page.width);
      });
      downloadReceiptFile(pdf.output('blob'), filename + '.pdf');
    } catch {
      setShareStatus('Could not download the PDF. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function shareReceipt() {
    if (!receiptImage) return;
    const files = [receiptImage];
    setShareStatus('');
    try {
      if (navigator.canShare?.({ files }) && navigator.share) {
        await navigator.share({ files, title: 'Darja Fashion receipt · Order #' + order.id });
        return;
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
    downloadReceiptFile(receiptImage, receiptImage.name);
    setShareStatus('Receipt image downloaded. Attach it in WhatsApp to share it.');
  }

  return <dialog ref={modal} className="darja-order-confirmation" aria-labelledby="darja-order-confirmation-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="order-confirmation-inner">
      <button type="button" className="order-confirmation-close" aria-label="Close order confirmation" onClick={onClose}><X size={20} /></button>
      <h2 id="darja-order-confirmation-title">Order placed</h2>
      <div className="order-printer-window">
        <article className="order-receipt" aria-label={'Receipt for order ' + order.id}>
          <div className="order-receipt-scroll" role="region" aria-label="Receipt details" tabIndex={0}>
            <header className="order-receipt-brand">
              <img ref={logo} src="/logo.jpg" alt="" width="56" height="56" />
              <strong>Darja Fashion</strong>
              <small>Order #{order.id} · {orderDate.format(new Date(order.placedAt))}</small>
            </header>

            <ul className="order-receipt-items">
              {order.items.map((item, index) => <li key={index}>
                <div>
                  <strong>{item.name}</strong>
                  <small>{[item.category, item.color, item.size].filter(Boolean).join(' · ')}</small>
                  <small>{item.quantity} × {money(item.unitPaise)}</small>
                </div>
                <strong>{money(item.linePaise)}</strong>
              </li>)}
            </ul>
            <dl className="order-receipt-totals">
              <div><dt>Subtotal</dt><dd>{money(order.subtotalPaise)}</dd></div>
              {order.discountPaise > 0 && <div><dt>Discount</dt><dd>−{money(order.discountPaise)}</dd></div>}
              <div><dt>Shipping</dt><dd>{money(order.shippingPaise)}</dd></div>
              <div className="order-receipt-total"><dt>{paid ? 'Total paid' : 'Due on delivery'}</dt><dd>{money(order.totalPaise)}</dd></div>
            </dl>
            <p className="order-receipt-payment">{paid ? 'Razorpay test payment verified' : 'Cash on Delivery'}</p>

            <address className="order-receipt-address">
              <strong>{fullName}</strong>
              <span>{street}, {city}, {state} {pincode}</span>
              <span>{phone}</span>
            </address>
          </div>
        </article>
      </div>
      <div className="order-printer" aria-hidden="true"><span /></div>
      <div className="order-receipt-actions">
        <button type="button" onClick={saveReceipt} disabled={saving}><Download size={15} aria-hidden="true" /> {saving ? 'Preparing PDF…' : 'Download PDF'}</button>
        <button type="button" onClick={shareReceipt} disabled={!receiptImage}><Share2 size={15} aria-hidden="true" /> Share receipt image</button>
      </div>
      {shareStatus && <p className="order-receipt-share-status" role="status">{shareStatus}</p>}
      <button type="button" className="checkout-primary order-confirmation-continue" onClick={onClose}>
        Continue shopping <ArrowRight size={17} aria-hidden="true" />
      </button>
    </div>
  </dialog>;
}
