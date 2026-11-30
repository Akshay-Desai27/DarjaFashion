import { useState } from 'react';
import { getPrintTheme, printThemes } from '../data/printThemes';

export const productCategories = ['Adults', 'Kids', 'Celebrities'];

export default function AdminProductClassification({ initialCategory, product }) {
  const [category, setCategory] = useState(initialCategory);
  const [theme, setTheme] = useState(product?.printTheme ?? 'auto');
  const themes = printThemes[category];
  const automaticTheme = product && category === initialCategory
    ? themes?.find(option => option.id === getPrintTheme({ ...product, printTheme: 'auto' }))
    : undefined;

  return (
    <>
      <label>Category
        <select name="category" value={category} required onChange={event => {
          setCategory(event.target.value);
          setTheme('auto');
        }}>
          <option value="">Choose category</option>
          {productCategories.map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      {themes ? (
        <label>Print subcategory
          <select name="printTheme" value={themes.some(option => option.id === theme) ? theme : 'auto'}
            onChange={event => setTheme(event.target.value)}>
            <option value="auto">{automaticTheme ? 'Automatic · ' + automaticTheme.label : 'Automatic'}</option>
            {themes.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
        </label>
      ) : <input type="hidden" name="printTheme" value="auto" />}
    </>
  );
}
