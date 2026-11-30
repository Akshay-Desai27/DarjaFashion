import { useSearchParams } from 'react-router-dom';
import PagedProductGrid from './PagedProductGrid';
import { getPrintTheme, printThemes } from '../data/printThemes';
import { bestSellersFirst } from '../utils/productBadges';
import '../styles/collection-prints.css';

export default function CollectionPrints({ category, products }) {
  const [params, setParams] = useSearchParams();
  const themes = printThemes[category];
  const selected = themes.find(theme => theme.id === params.get('print'));
  const visible = selected ? products.filter(product => getPrintTheme(product) === selected.id) : products;

  function selectTheme(theme) {
    if (theme === selected) return;
    const next = new URLSearchParams(params);
    next.delete('page');
    if (theme) next.set('print', theme.id);
    else next.delete('print');
    if (next.toString() !== params.toString()) setParams(next);
  }

  return (
    <>
      <div className="collection-print-filters" role="group" aria-label={category + ' T-shirt print themes'}>
        <button type="button" aria-pressed={!selected} onClick={() => selectTheme()}>
          All prints
        </button>
        {themes.map(theme => (
          <button key={theme.id} type="button" aria-pressed={selected === theme} onClick={() => selectTheme(theme)}>
            {theme.label}
          </button>
        ))}
      </div>
      <p className="collection-print-status" role="status">
        {visible.length
          ? visible.length + (visible.length === 1 ? ' design' : ' designs')
          : 'No designs in this selection.'}
      </p>
      <PagedProductGrid products={bestSellersFirst(visible)} />
    </>
  );
}
