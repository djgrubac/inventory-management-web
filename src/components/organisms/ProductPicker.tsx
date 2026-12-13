import { useEffect, useState } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import type { SxProps, Theme } from '@mui/material/styles';
import { useInventoryData } from '../../context/InventoryDataContext';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import type { Product } from '../../types/product';

const PAGE_SIZE = 20;

interface ProductPickerProps {
  value: Product | null;
  onChange: (product: Product | null) => void;
  // Search only this category.
  categoryUid?: string;
  label?: string;
  placeholder?: string;
  sx?: SxProps<Theme>;
}

// Picks a product by searching the API as the user types. Nothing is fetched
// until the list opens, so a page with a picker doesn't load products it may never show.
export function ProductPicker({ value, onChange, categoryUid, label = 'Product', placeholder, sx }: ProductPickerProps) {
  const { fetchProducts } = useInventoryData();
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  // After a pick the input shows the product's name: that's a label, not a search.
  const term = inputValue === (value?.name ?? '') ? '' : inputValue.trim();
  const search = useDebouncedValue(term);

  useEffect(() => {
    if (!open) return;

    let ignore = false;
    setLoading(true);
    fetchProducts({ search: search || undefined, categoryUid, pageSize: PAGE_SIZE })
      .then((page) => {
        if (!ignore) setResults(page.products);
      })
      .catch((err) => {
        console.error(err);
        if (!ignore) setResults([]);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [open, search, categoryUid, fetchProducts]);

  // The chosen product stays among the options (hidden from the list by
  // filterSelectedOptions) so the Autocomplete always recognises its value.
  const options = value && !results.some((p) => p.uid === value.uid) ? [value, ...results] : results;

  return (
    <Autocomplete
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => {
        setOpen(false);
        // Next time it opens, wait for fresh results (the category may have changed)
        // rather than offering the last list for a moment.
        setResults([]);
      }}
      options={options}
      value={value}
      onChange={(_, product) => onChange(product)}
      inputValue={inputValue}
      onInputChange={(_, text) => setInputValue(text)}
      // The server already filtered by the search.
      filterOptions={(x) => x}
      filterSelectedOptions
      getOptionLabel={(p) => p.name}
      isOptionEqualToValue={(a, b) => a.uid === b.uid}
      loading={loading}
      noOptionsText="No products found"
      size="small"
      sx={sx}
      renderInput={(params) => <TextField {...params} label={label} placeholder={placeholder} />}
    />
  );
}
