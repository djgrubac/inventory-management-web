import { useEffect, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { Stock } from '../../types/stock';
import { ADJUST_NOTE_MAX_LENGTH, AdjustmentReason, type StockAdjustValues } from '../../types/stockMovement';
import { adjustmentReasonLabel, formatSignedQuantity, signedQuantityColor } from '../../lib/stockMovementLabels';

interface StockAdjustDialogProps {
  open: boolean;
  stock: Stock | null;
  onClose: () => void;
  onSubmit: (values: StockAdjustValues) => Promise<void>;
}

// The user enters what they counted, not the change: the difference from the
// current quantity is shown live and is what the API records.
export function StockAdjustDialog({ open, stock, onClose, onSubmit }: StockAdjustDialogProps) {
  const [counted, setCounted] = useState('');
  const [reason, setReason] = useState<AdjustmentReason | ''>('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Starts empty so nobody saves the current figure by accident.
  useEffect(() => {
    if (open) {
      setCounted('');
      setReason('');
      setNote('');
      setError(null);
    }
  }, [open, stock]);

  const current = stock?.quantity ?? 0;
  const countedNumber = Number(counted);
  const countValid = counted.trim() !== '' && Number.isInteger(countedNumber) && countedNumber >= 0;
  const difference = countValid ? countedNumber - current : null;
  const noteRequired = reason === AdjustmentReason.Other;
  const noteMissing = noteRequired && note.trim() === '';

  const isValid = countValid && difference !== 0 && reason !== '' && !noteMissing;

  const handleSubmit = async () => {
    if (!isValid) return;
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ countedQuantity: countedNumber, reason, note });
      onClose();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const countHelper =
    counted.trim() === '' ? ' ' : !countValid ? 'Enter a whole number, 0 or more.' : difference === 0 ? 'Quantity unchanged' : ' ';

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Adjust stock</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          {stock?.productName} @ {stock?.warehouseName}
        </Typography>
        <Typography variant="body2" sx={{ mb: 2 }}>
          Current quantity: {current}
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <Stack spacing={2}>
          <TextField
            label="Counted quantity"
            type="number"
            value={counted}
            onChange={(e) => setCounted(e.target.value)}
            error={counted.trim() !== '' && (!countValid || difference === 0)}
            helperText={countHelper}
            fullWidth
            autoFocus
            slotProps={{ htmlInput: { min: 0, step: 1 } }}
          />
          {difference !== null && difference !== 0 && (
            <Typography variant="body2" sx={{ mt: -1 }}>
              Difference:{' '}
              <Typography component="span" variant="body2" sx={{ fontWeight: 600, color: signedQuantityColor(difference) }}>
                {formatSignedQuantity(difference)}
              </Typography>
            </Typography>
          )}
          <TextField
            label="Reason"
            select
            value={reason}
            onChange={(e) => setReason(e.target.value === '' ? '' : (Number(e.target.value) as AdjustmentReason))}
            helperText={countValid && difference !== 0 && reason === '' ? 'Choose a reason' : ' '}
            fullWidth
          >
            {Object.values(AdjustmentReason).map((r) => (
              <MenuItem key={r} value={r}>
                {adjustmentReasonLabel(r)}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            error={noteMissing && note !== ''}
            helperText={`${noteRequired ? 'Required when the reason is Other · ' : ''}${note.length}/${ADJUST_NOTE_MAX_LENGTH}`}
            fullWidth
            multiline
            minRows={2}
            slotProps={{ htmlInput: { maxLength: ADJUST_NOTE_MAX_LENGTH } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" disabled={!isValid || saving}>
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
